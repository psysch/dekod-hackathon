// node --test punomoc/test.mjs
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'punomoc-'));
process.env.PUNOMOC_DB = path.join(dir, 't.db');
const require = createRequire(import.meta.url);
const { server, canonMandate, canonAction } = require('./server.js');
const wc = globalThis.crypto;
let base;
before(() => new Promise((r) => server.listen(0, () => { base = `http://127.0.0.1:${server.address().port}`; r(); })));
after(() => new Promise((r) => server.close(r)));

const call = async (p, body) => {
  const r = await fetch(base + '/api/' + p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  return { status: r.status, ...(await r.json()) };
};
const key = async () => {
  const k = await wc.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const j = await wc.subtle.exportKey('jwk', k.publicKey);
  return { k, pub: { kty: j.kty, crv: j.crv, x: j.x, y: j.y } };
};
const sign = async (k, text) => Buffer.from(await wc.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, new TextEncoder().encode(text))).toString('base64url');
const act = async (agentKey, punomoc, radnja, iznosKM, extra = {}) => {
  const a = { punomoc, radnja, trgovac: 'Test', iznosKM, nonce: wc.randomUUID(), ts: Date.now(), ...extra };
  a.potpis = await sign(agentKey, canonAction(a));
  return a;
};

test('cijeli tok: izdaj, radi u granicama, odbij preko granica, opozovi', async () => {
  const ja = await key(); const ag = await key();
  const u = await call('korisnik', { jwk: ja.pub });
  const a = await call('agent', { jwk: ag.pub });

  const p = await call('prijedlog', { korisnik: u.id, agent: a.id, tekst: 'Plaćaj mi dostavu hrane ovaj tjedan do 40 KM, po narudžbi najviše 15 KM' });
  assert.deepEqual(p.radnje, ['hrana']);
  assert.equal(p.limitKM, 40);
  assert.equal(p.maxPoPlacanju, 15);
  assert.equal(p.agentKljuc, a.fp);
  delete p.status;

  // tuđi potpis punomoći → odbijeno
  const evil = await key();
  assert.equal((await call('punomoc', { punomoc: p, potpis: await sign(evil.k, canonMandate(p)) })).status, 401);
  // proširena punomoć (limit 1000) s potpisom za 40 → odbijeno
  const sig = await sign(ja.k, canonMandate(p));
  assert.equal((await call('punomoc', { punomoc: { ...p, limitKM: 1000 }, potpis: sig })).status, 401);

  const m = await call('punomoc', { punomoc: p, potpis: sig });
  assert.equal(m.status, 'aktivna');

  // u granicama → prolazi
  assert.equal((await call('radnja', await act(ag.k, m.id, 'hrana', 12))).ok, true);
  // preko limita po plaćanju
  const r2 = await call('radnja', await act(ag.k, m.id, 'hrana', 20));
  assert.equal(r2.ok, false); assert.match(r2.razlog, /Po plaćanju/);
  // radnja koja nije dopuštena
  assert.equal((await call('radnja', await act(ag.k, m.id, 'kupovina', 5))).ok, false);
  // TOČKA 4: ukradeni ID punomoći, potpisan tuđim ključem
  const r4 = await call('radnja-kradja', await act(evil.k, m.id, 'hrana', 5));
  assert.equal(r4.ok, false); assert.match(r4.razlog, /NIJE od agenta/);
  // ponovljeni (replay) zahtjev
  const same = await act(ag.k, m.id, 'hrana', 5);
  assert.equal((await call('radnja', same)).ok, true);
  assert.equal((await call('radnja', same)).ok, false);
  // ukupni limit: 12 + 5 = 17, još 15 + 15 = 47 > 40
  assert.equal((await call('radnja', await act(ag.k, m.id, 'hrana', 15))).ok, true);
  const r6 = await call('radnja', await act(ag.k, m.id, 'hrana', 15));
  assert.equal(r6.ok, false); assert.match(r6.razlog, /Ukupno/);

  // opoziv može samo vlasnik
  assert.equal((await call('opoziv', { punomoc: m.id, potpis: await sign(evil.k, 'OPOZIV:' + m.id) })).status, 401);
  assert.equal((await call('opoziv', { punomoc: m.id, potpis: await sign(ja.k, 'OPOZIV:' + m.id) })).status, 'opozvana');
  const r7 = await call('radnja', await act(ag.k, m.id, 'hrana', 1));
  assert.equal(r7.ok, false); assert.match(r7.razlog, /OPOZVANA/);

  // lanac: cijel, ima izdavanje i opoziv, bez osobnih podataka i iznosa
  const l = await call('lanac');
  assert.equal(l.integritet.ok, true);
  const types = l.blokovi.map((b) => b.type);
  assert.ok(types.includes('PUNOMOC_IZDANA') && types.includes('PUNOMOC_OPOZVANA'));
  const txt = JSON.stringify(l.blokovi);
  assert.ok(!txt.includes(u.id) && !txt.includes('hrana'));
  // svaki blok punomoći nosi SAMO otisak, ništa drugo
  for (const b of l.blokovi.filter((x) => x.type.startsWith('PUNOMOC'))) assert.deepEqual(Object.keys(b.data), ['hash']);
});

test('stari zahtjev (stariji od 2 min) se odbija', async () => {
  const ja = await key(); const ag = await key();
  const u = await call('korisnik', { jwk: ja.pub });
  const a = await call('agent', { jwk: ag.pub });
  const p = await call('prijedlog', { korisnik: u.id, agent: a.id, tekst: 'plati režije ovaj mjesec do 100 KM' });
  const m = await call('punomoc', { punomoc: p, potpis: await sign(ja.k, canonMandate(p)) });
  const r = await call('radnja', await act(ag.k, m.id, 'racuni', 10, { ts: Date.now() - 10 * 60e3 }));
  assert.equal(r.ok, false); assert.match(r.razlog, /STAR/);
});
