// Testovi cijelog toka: prijava → aktivacija novčanika → menza → napadi → opoziv → admin → HQ.
// Pokretanje: npm test (iz korijena). Diže vlastiti server na :4599 s praznom bazom.
import { spawn } from 'node:child_process';
import { webcrypto as wc } from 'node:crypto';
import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';

const PORT = 4599, B = `http://127.0.0.1:${PORT}/api`;
const DB = join(tmpdir(), `dekod-test-${process.pid}.db`);
let srv;
const sha = (s) => createHash('sha256').update(s).digest('hex');
const call = async (path, body, token) => {
  const r = await fetch(B + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json();
  return { status: r.status, ...j, _arr: Array.isArray(j) ? j : undefined };
};

before(async () => {
  for (const f of [DB, DB + '-wal', DB + '-shm']) rmSync(f, { force: true });
  srv = spawn(process.execPath, ['--no-warnings', new URL('../index.js', import.meta.url).pathname], { env: { ...process.env, PORT, DEKOD_DB: DB }, stdio: ['ignore', 'pipe', 'inherit'] });
  await new Promise((res) => srv.stdout.on('data', (d) => String(d).includes('Moj SUM →') && res()));
});
after(() => srv.kill());

const S = {};
async function login(email) {
  const a = await call('/auth/start', { email });
  const v = await call('/auth/verify', { email: a.email, code: a.demoKod });
  return v.token;
}
async function present(token, keys, cred, profil, tamper) {
  const st = await call('/wallet/present/start', { profil }, token);
  const want = { menza: ['status_aktivan', 'pravo_subvencija'], popust: ['status_aktivan', 'mladji_od_26'] }[profil];
  const share = cred.disclosures.filter((d) => want.includes(d.name)).map(({ salt, name, value }) => ({ salt, name, value }));
  const digests = share.map((d) => sha(`${d.salt}|${d.name}|${JSON.stringify(d.value)}`)).sort().join(',');
  const sig = await wc.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, new TextEncoder().encode(`${st.nonce}|${cred.credHash}|${digests}`));
  if (tamper) share[1].value = !share[1].value;
  const sub = await call('/wallet/present/submit', { token: st.token, presentation: { credential: cred.credential, disclosures: share, holderSignature: Buffer.from(sig).toString('base64url') } }, token);
  return sub;
}

test('prijava kodom i pogrešan kod', async () => {
  const a = await call('/auth/start', { email: 'ana.kovac@fsre.sum.ba' });
  assert.match(a.demoKod, /^\d{6}$/);
  const bad = await call('/auth/verify', { email: a.email, code: '000000' });
  assert.equal(bad.status, 401);
  const ok = await call('/auth/verify', { email: a.email, code: a.demoKod });
  assert.ok(ok.token);
  S.ana = ok.token;
});

test('početna i moduli', async () => {
  const h = await call('/home', null, S.ana);
  assert.equal(h.student.ime, 'Ana');
  assert.ok(h.jelovnik.length > 0);
  assert.ok(h.sljedeciIspit);
  assert.ok((await call('/schedule', null, S.ana))._arr.length >= 8);
  assert.ok((await call('/guide', null, S.ana))._arr.length >= 3);
});

test('aktivacija novčanika izdaje potpisanu iskaznicu', async () => {
  S.keys = await wc.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await wc.subtle.exportKey('jwk', S.keys.publicKey);
  S.cred = await call('/wallet/activate', { publicJwk: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y } }, S.ana);
  assert.equal(S.cred.disclosures.length, 11);
  const v = await call('/auth/verifier', { deviceId: 'menza-rodoc', pin: '1111' });
  S.menza = v.token;
  S.kino = (await call('/auth/verifier', { deviceId: 'kino', pin: '3333' })).token;
});

test('menza: odobreno, vidi 2 podatka, obrok evidentiran', async () => {
  const p = await present(S.ana, S.keys, S.cred, 'menza');
  const r = await call('/verify', { qr: p.qr }, S.menza);
  assert.equal(r.ok, true, JSON.stringify(r.steps.filter((s) => !s.ok)));
  assert.equal(r.revealed.length, 2);
  assert.equal(r.hidden, 9);
  assert.match(r.posljedica, /Obrok evidentiran/);
  S.lastQr = p.qr;
});

test('napad: isti QR drugi put → odbijeno', async () => {
  const r = await call('/verify', { qr: S.lastQr }, S.menza);
  assert.equal(r.ok, false);
  assert.ok(r.steps.some((s) => s.title === 'Kod je jednokratan' && !s.ok));
});

test('napad: promijenjen podatak → odbijeno', async () => {
  const p = await present(S.ana, S.keys, S.cred, 'menza', true);
  const r = await call('/verify', { code: p.code }, S.menza);
  assert.equal(r.ok, false);
  assert.ok(r.steps.some((s) => s.title === 'Podaci odgovaraju potpisu' && !s.ok));
});

test('napad: kod za menzu pokazan u kinu → odbijeno', async () => {
  const p = await present(S.ana, S.keys, S.cred, 'menza');
  const r = await call('/verify', { qr: p.qr }, S.kino);
  assert.equal(r.ok, false);
});

test('kino: mlađi od 26 bez datuma rođenja', async () => {
  const p = await present(S.ana, S.keys, S.cred, 'popust');
  const r = await call('/verify', { qr: p.qr }, S.kino);
  assert.equal(r.ok, true);
  assert.ok(!r.revealed.some((x) => x.name === 'datum_rodjenja'));
});

test('opoziv iz referade → iskaznica više ne prolazi, lanac je cijel', async () => {
  const admin = (await call('/auth/admin', { pin: '2026' })).token;
  await call('/admin/revoke', { studentId: 1, razlog: 'Izgubljen mobitel' }, admin);
  const p = await present(S.ana, S.keys, S.cred, 'menza');
  const r = await call('/verify', { qr: p.qr }, S.menza);
  assert.equal(r.ok, false);
  assert.ok(r.steps.some((s) => s.title === 'Iskaznica je opozvana'));
  const stats = await call('/admin/stats', null, admin);
  assert.equal(stats.lanac.ok, true);
  assert.ok(stats.provjeraDanas >= 5);
});

test('admin bez PIN-a nema pristup', async () => {
  assert.equal((await call('/admin/stats', null, S.ana)).status, 401);
});

test('HQ: član tima vidi zadatke i mijenja status', async () => {
  const t = (await call('/auth/team', { id: 'maki', pin: '1003' })).token;
  const hq = await call('/hq', null, t);
  assert.equal(hq.team.length, 5);
  const task = hq.tasks.find((x) => x.owner === 'maki');
  await call('/hq/task', { id: task.id, status: 'doing' }, t);
  const hq2 = await call('/hq', null, t);
  assert.ok(hq2.activity.some((a) => a.who === 'maki' && a.text.includes('radi na')));
});

test('SUM AI odgovara (bez ključa iz vodiča) i traži prijavu', async () => {
  const no = await fetch(B + '/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: [{ role: 'user', content: 'menza?' }] }) });
  assert.equal(no.status, 401);
  const t = await login('marko.zovko@ef.sum.ba');
  const r = await fetch(B + '/ai/chat', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ messages: [{ role: 'user', content: 'Kako prijavim ispit?' }] }) });
  const txt = await r.text();
  assert.match(txt, /event: done/);
  assert.match(txt, /Ispiti|ispit/);
});

test('sigurnosna zaglavlja i odjava', async () => {
  const r = await fetch(B + '/health');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const t = await login('marko.zovko@ef.sum.ba');
  assert.equal((await call('/me', null, t)).ime, 'Marko');
  await call('/auth/logout', {}, t);
  assert.equal((await call('/me', null, t)).status, 401);
});

test('HQ odbija nepoznat status i prazan naslov', async () => {
  const t = (await call('/auth/team', { id: 'bosa', pin: '1004' })).token;
  assert.equal((await call('/hq/task', { naslov: '' }, t)).status, 400);
  assert.equal((await call('/hq/task', { id: 1, status: 'hakiran' }, t)).status, 400);
});

test('CORS samo za nativnu aplikaciju', async () => {
  const ok = await fetch(B + '/health', { headers: { Origin: 'capacitor://localhost' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'capacitor://localhost');
  const pre = await fetch(B + '/me', { method: 'OPTIONS', headers: { Origin: 'https://localhost', 'Access-Control-Request-Method': 'GET' } });
  assert.equal(pre.status, 204);
  const evil = await fetch(B + '/health', { headers: { Origin: 'https://zli-site.com' } });
  assert.equal(evil.headers.get('access-control-allow-origin'), null);
});

test('brisanje podataka iz aplikacije', async () => {
  const t = await login('marko.zovko@ef.sum.ba');
  assert.equal((await call('/me/delete', {}, t)).status, 400);
  assert.equal((await call('/me/delete', { potvrda: 'OBRISI' }, t)).ok, true);
  assert.equal((await call('/me', null, t)).status, 401);
});

test('sigurnost: tuđi ispit, reset bez referade, lažni X-Forwarded-For', async () => {
  const t = await login('marko.zovko@ef.sum.ba');
  assert.equal((await call('/exams/register', { examId: 1 }, t)).status, 400); // ispit FSRE-a, Marko je na EF-u
  assert.equal((await call('/demo/reset', { pin: '2026' })).status, 401); // bez sesije referade nema reseta
  let blocked = false;
  for (let i = 0; i < 70; i++) {
    const r = await fetch(B + '/auth/admin', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `10.0.${i}.1` }, body: JSON.stringify({ pin: '0000' }) });
    if (r.status === 429) { blocked = true; break; }
  }
  assert.ok(blocked, 'ograničenje pokušaja se ne smije zaobići lažnim X-Forwarded-For');
});

test('punomoć za AI agenta: izdaj, radi do limita, opozovi', async () => {
  const t = await login('0036541300'); // generirani student (prijava JMBAG-om)
  const keys = await wc.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await wc.subtle.exportKey('jwk', keys.publicKey);
  await call('/wallet/activate', { publicJwk: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y } }, t);

  const prop = await call('/agent/propose', { text: 'Plaćaj mi ručak u menzi ovaj tjedan do 5 KM' }, t);
  assert.equal(prop.limitKM, 5, JSON.stringify(prop));
  assert.deepEqual(prop.actions.map((a) => a.id), ['placanje_menze']);
  const canon = (p) => JSON.stringify({ v: 1, owner: p.owner, agent: p.agent, actions: p.actions.map((a) => ({ id: a.id, predmet: a.predmet || null })), limitKM: p.limitKM, expires: p.expires, nonce: p.nonce });
  const sign = async (p) => Buffer.from(await wc.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, new TextEncoder().encode(canon(p)))).toString('base64url');

  // krivotvoren potpis (drugi ključ) → odbijeno
  const evil = await wc.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const bad = Buffer.from(await wc.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, evil.privateKey, new TextEncoder().encode(canon(prop)))).toString('base64url');
  assert.equal((await call('/agent/mandate', { payload: prop, signature: bad }, t)).status, 401);

  const m = await call('/agent/mandate', { payload: prop, signature: await sign(prop) }, t);
  assert.equal(m.status, 'aktivna');
  assert.ok(m.agentToken);

  // dopušteno: obrok 2 KM
  const r1 = await call('/agent/run', { id: m.id }, t);
  assert.equal(r1.rezultati[0].ok, true, JSON.stringify(r1.rezultati[0].steps.filter((s) => !s.ok)));
  assert.equal(r1.punomoc.spent, 2);
  // preko limita (50 KM) → odbijeno
  assert.equal((await call('/agent/run', { id: m.id, test: 'preko_limita' }, t)).rezultati[0].ok, false);
  // radnja koja nije u punomoći → odbijeno
  assert.equal((await call('/agent/run', { id: m.id, test: 'nedopusteno' }, t)).rezultati[0].ok, false);
  // vanjski agent samo s tokenom punomoći
  assert.equal((await call('/agent/act', { mandateToken: m.agentToken, action: 'placanje_menze', amountKM: 2 })).ok, true);
  assert.equal((await call('/agent/act', { mandateToken: 'krivi', action: 'placanje_menze', amountKM: 2 })).status, 401);

  // opoziv → zapis na lancu i agent više ne može ništa
  const rv = await call('/agent/revoke', { id: m.id }, t);
  assert.equal(rv.status, 'opozvana');
  const after = await call('/agent/act', { mandateToken: m.agentToken, action: 'placanje_menze', amountKM: 2 });
  assert.equal(after.ok, false);
  assert.ok(after.steps.some((s) => s.title.includes('OPOZVANA')));
  const chain = await call('/public/ledger'); // javni lanac: svatko može provjeriti opoziv
  assert.ok(chain.blocks.some((b) => b.type === 'OPOZIV_PUNOMOCI'));
  assert.equal(chain.integritet.ok, true);
  // na lancu nema osobnih podataka
  assert.ok(!JSON.stringify(chain.blocks).includes('0036541300'));
});
