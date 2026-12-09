// e-Punomoć: ograničena, potpisana i opoziva punomoć za AI agente.
// Zasebna aplikacija (nema veze s Moj SUM). Node 22, bez ovisnosti.
//
// Tko što drži:
//  - KORISNIK: tajni ključ na svom mobitelu (u pregledniku). Njime potpisuje punomoć.
//  - AGENT: svoj tajni ključ. Njime potpisuje svaku radnju. e-Punomoć je vezana za JAVNI ključ agenta,
//    pa ukradeni ID punomoći bez agentovog ključa ne vrijedi ništa.
//  - SERVER (posrednik/trgovac): ne drži nijedan tajni ključ. Samo provjerava potpise i granice.
//  - LANAC: samo otisci (hash) izdanih i opozvanih punomoći. Nikad ime, iznos ni sadržaj.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const IME = process.env.PUNOMOC_IME || 'e-Punomoć';
const PORT = Number(process.env.PORT || 4520);
const DB_FILE = process.env.PUNOMOC_DB || path.join(__dirname, 'data', 'punomoc.db');
fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
const db = new DatabaseSync(DB_FILE);
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, name TEXT, jwk TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS agents (id TEXT PRIMARY KEY, name TEXT, jwk TEXT, fp TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS mandates (id TEXT PRIMARY KEY, user_id TEXT, agent_id TEXT, payload TEXT, sig TEXT, hash TEXT,
  spent REAL DEFAULT 0, status TEXT DEFAULT 'aktivna', created INTEGER, revoked_at INTEGER);
CREATE TABLE IF NOT EXISTS actions (id INTEGER PRIMARY KEY, mandate_id TEXT, ts INTEGER, kind TEXT, merchant TEXT, amount REAL,
  ok INTEGER, reason TEXT, by_agent INTEGER);
CREATE TABLE IF NOT EXISTS nonces (nonce TEXT PRIMARY KEY, ts INTEGER);
CREATE TABLE IF NOT EXISTS ledger (n INTEGER PRIMARY KEY, ts INTEGER, type TEXT, data TEXT, prev TEXT, hash TEXT);
`);
const get = (q, ...a) => db.prepare(q).get(...a);
const all = (q, ...a) => db.prepare(q).all(...a);
const run = (q, ...a) => db.prepare(q).run(...a);

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const rnd = (n = 9) => crypto.randomBytes(n).toString('base64url');
const fail = (msg, code = 400) => Object.assign(new Error(msg), { code });

// ---------------- katalog radnji (općenito, ne vezano za jednu ustanovu) ----------------
const RADNJE = {
  hrana: { label: 'Hrana i dostava', primjeri: ['Restoran Kod Mate', 'Dostava Brzo', 'Menza'] },
  kupovina: { label: 'Online kupovina', primjeri: ['Webshop Tehno', 'Knjižara Slovo'] },
  racuni: { label: 'Režije i računi', primjeri: ['Elektro d.d.', 'Vodovod', 'Telekom'] },
  putovanja: { label: 'Karte i putovanja', primjeri: ['Autobusni kolodvor', 'Zračna luka'] },
};

// ---------------- lanac (hash-lanac; svaki blok nosi hash prethodnog) ----------------
function appendBlock(type, data) {
  const last = get('SELECT * FROM ledger ORDER BY n DESC LIMIT 1');
  const n = last ? last.n + 1 : 0;
  const prev = last ? last.hash : '0'.repeat(64);
  const ts = Date.now();
  const hash = sha(JSON.stringify({ n, ts, type, data, prev }));
  run('INSERT INTO ledger (n,ts,type,data,prev,hash) VALUES (?,?,?,?,?,?)', n, ts, type, JSON.stringify(data), prev, hash);
  return { n, hash };
}
function verifyChain() {
  let prev = '0'.repeat(64);
  for (const b of all('SELECT * FROM ledger ORDER BY n')) {
    if (b.prev !== prev || sha(JSON.stringify({ n: b.n, ts: b.ts, type: b.type, data: JSON.parse(b.data), prev: b.prev })) !== b.hash) return { ok: false, n: b.n };
    prev = b.hash;
  }
  return { ok: true };
}
const onChain = (type, hash) => !!get(`SELECT 1 FROM ledger WHERE type=? AND json_extract(data,'$.hash')=?`, type, hash);
if (!get('SELECT 1 FROM ledger')) appendBlock('POCETAK', { sustav: IME });

// ---------------- potpisi ----------------
const cleanJwk = (j) => ({ kty: j?.kty, crv: j?.crv, x: j?.x, y: j?.y });
function verify(jwk, data, sigB64u) {
  try {
    return crypto.verify('sha256', Buffer.from(data), { key: crypto.createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(String(sigB64u), 'base64url'));
  } catch { return false; }
}
const fingerprint = (jwk) => sha(JSON.stringify(cleanJwk(jwk))).slice(0, 16);

// Kanonski zapis punomoći: isti redoslijed polja u pregledniku i na serveru.
const canonMandate = (p) => JSON.stringify({ v: 1, korisnik: p.korisnik, agent: p.agent, agentKljuc: p.agentKljuc, radnje: p.radnje, limitKM: p.limitKM, maxPoPlacanju: p.maxPoPlacanju, vrijediDo: p.vrijediDo, nonce: p.nonce });
// Kanonski zapis radnje agenta.
const canonAction = (a) => JSON.stringify({ punomoc: a.punomoc, radnja: a.radnja, trgovac: a.trgovac, iznosKM: a.iznosKM, nonce: a.nonce, ts: a.ts });

// ---------------- prijedlog punomoći iz rečenice ----------------
function prijedlog(text) {
  const t = String(text || '').toLowerCase();
  const radnje = [];
  if (/hran|ruč|ruc|dostav|menz|restoran|jel/.test(t)) radnje.push('hrana');
  if (/kup|naruč|naruc|shop|knjig|dućan|ducan/.test(t)) radnje.push('kupovina');
  if (/račun|racun|struj|režij|rezij|vod|telefon|internet/.test(t)) radnje.push('racuni');
  if (/kart|let|avion|bus|vlak|put/.test(t)) radnje.push('putovanja');
  if (!radnje.length) throw fail('Ne vidim što agent smije raditi. Probaj: "Plaćaj mi dostavu hrane ovaj tjedan do 30 KM."');
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(km|eur|€)/);
  const limitKM = m ? Number(m[1].replace(',', '.')) : 20;
  const po = t.match(/po (?:plaćanju|placanju|narudžbi|narudzbi)[^\d]*(\d+(?:[.,]\d+)?)/);
  const maxPoPlacanju = po ? Number(po[1].replace(',', '.')) : limitKM;
  const now = Date.now();
  let dana = 7;
  if (/danas/.test(t)) dana = 1;
  else if (/tjed/.test(t)) dana = 7;
  else if (/mjesec/.test(t)) dana = 30;
  return { radnje, limitKM, maxPoPlacanju: Math.min(maxPoPlacanju, limitKM), vrijediDo: new Date(now + dana * 864e5).toISOString(), nonce: rnd(12) };
}

// ---------------- provjera radnje (jedina vrata za agenta) ----------------
function provjeri(body, { demoKradja = false } = {}) {
  const koraci = [];
  const k = (ok, naslov) => { koraci.push({ ok: !!ok, naslov }); return !!ok; };
  const m = get('SELECT * FROM mandates WHERE id=?', String(body.punomoc || ''));
  if (!k(m, 'e-Punomoć postoji')) return { ok: false, koraci };
  const p = JSON.parse(m.payload);
  const user = get('SELECT * FROM users WHERE id=?', m.user_id);
  const agent = get('SELECT * FROM agents WHERE id=?', m.agent_id);

  const potpisVl = verify(JSON.parse(user.jwk), canonMandate(p), m.sig);
  k(potpisVl, potpisVl ? 'e-Punomoć je potpisao vlasnik (njegov mobitel)' : 'Potpis vlasnika NE VALJA');
  const naLancu = onChain('PUNOMOC_IZDANA', m.hash);
  k(naLancu, naLancu ? 'e-Punomoć je zapisana na lancu' : 'e-Punomoći NEMA na lancu');
  k(m.status === 'aktivna' && !onChain('PUNOMOC_OPOZVANA', m.hash), m.status === 'aktivna' ? 'e-Punomoć nije opozvana' : 'e-Punomoć je OPOZVANA');
  const vrijedi = new Date(p.vrijediDo).getTime() > Date.now();
  k(vrijedi, vrijedi ? 'e-Punomoć nije istekla' : 'e-Punomoć je ISTEKLA');
  // TOČKA 4: radnju mora potpisati baš onaj agent čiji je javni ključ upisan u punomoć
  const agentOk = verify(JSON.parse(agent.jwk), canonAction(body), body.potpis);
  k(agentOk, agentOk ? `Radnju je potpisao baš agent iz punomoći (ključ ${p.agentKljuc.slice(0, 8)}…)` : `Potpis NIJE od agenta iz punomoći (očekivan ključ ${p.agentKljuc.slice(0, 8)}…)`);
  const svjez = Math.abs(Date.now() - Number(body.ts)) < 2 * 60e3;
  const nov = !get('SELECT 1 FROM nonces WHERE nonce=?', String(body.nonce));
  k(svjez && nov, svjez && nov ? 'Zahtjev je svjež i nije ponovljen' : 'Zahtjev je STAR ili PONOVLJEN');
  k(p.radnje.includes(body.radnja), p.radnje.includes(body.radnja) ? `Dopušteno: ${RADNJE[body.radnja].label}` : `NIJE dopušteno: ${RADNJE[body.radnja]?.label || body.radnja}`);
  const iznos = Number(body.iznosKM) || 0;
  const poOk = iznos > 0 && iznos <= p.maxPoPlacanju + 1e-9;
  k(poOk, `Po plaćanju: ${iznos.toFixed(2)} KM ${poOk ? 'u granici od' : 'PREKO granice od'} ${p.maxPoPlacanju.toFixed(2)} KM`);
  const ukOk = m.spent + iznos <= p.limitKM + 1e-9;
  k(ukOk, `Ukupno: ${(m.spent + iznos).toFixed(2)} KM ${ukOk ? 'u limitu od' : 'PREKO limita od'} ${p.limitKM.toFixed(2)} KM`);

  const ok = koraci.every((x) => x.ok);
  if (nov) run('INSERT OR IGNORE INTO nonces (nonce,ts) VALUES (?,?)', String(body.nonce), Date.now());
  if (ok) run('UPDATE mandates SET spent=spent+? WHERE id=?', iznos, m.id);
  const razlog = ok ? null : koraci.find((x) => !x.ok).naslov;
  run('INSERT INTO actions (mandate_id,ts,kind,merchant,amount,ok,reason,by_agent) VALUES (?,?,?,?,?,?,?,?)', m.id, Date.now(), String(body.radnja), String(body.trgovac || '').slice(0, 60), iznos, ok ? 1 : 0, razlog, demoKradja ? 0 : 1);
  push(m.user_id, { tip: 'radnja', ok, razlog });
  return { ok, koraci, razlog };
}

function view(m) {
  const p = JSON.parse(m.payload);
  const agent = get('SELECT id,name,fp FROM agents WHERE id=?', m.agent_id);
  return {
    id: m.id, status: m.status, spent: m.spent, hash: m.hash, created: m.created, revoked_at: m.revoked_at,
    istekla: new Date(p.vrijediDo).getTime() < Date.now(), agent, ...p,
    radnjeLabel: p.radnje.map((r) => RADNJE[r]?.label || r),
    log: all('SELECT * FROM actions WHERE mandate_id=? ORDER BY id DESC LIMIT 40', m.id),
  };
}

// ================= v2: dokumenti, ustanove, provjera zahtjeva =================
const DOKUMENTI = {
  // dijaspora → brat → šalter u upravnom postupku (ZUP FBiH: punomoć ne mora biti ovjerena)
  registracija: 'Produženje registracije auta',
  osobna_preuzimanje: 'Preuzimanje gotove osobne iskaznice',
  pio_zahtjev: 'Predaja zahtjeva za mirovinu (PIO)',
  prodaja_auta: 'Odjava i prodaja auta',
  // matični ured: ZMK FBiH čl. 64 dopušta punomoćnika; obitelj može i bez punomoći, pa je ovo za AI asistenta i osobe izvan obitelji
  izvod_mk: 'Izvod iz matične knjige rođenih',
  drzavljanstvo: 'Uvjerenje o državljanstvu',
  // MUP: smije li punomoćnik i treba li notar, NEPOTVRĐENO (provjeriti u MUP-u HNŽ)
  nekaznjavanje: 'Uvjerenje o nekažnjavanju',
  // baka → unuk → pošta (Pravilnik o poštanskim uslugama: ovjerena punomoć, smije je ovjeriti i pošta)
  povratnica: 'Preporučena pošiljka s povratnicom',
  paket: 'Paket koji čeka u pošti',
  uputnica: 'Novčana uputnica preko 100 KM',
  // firma → AI agent → dobavljač
  materijal: 'Narudžba materijala do 500 KM',
  alat: 'Narudžba alata',
  placanje: 'Plaćanje računa s firminog računa',
};
const USTANOVE = {
  mup: 'Šalter za registraciju vozila (demo)', opcina: 'Općina, šalter upravnog postupka (demo)',
  pio: 'PIO/MIO, šalter (demo)', posta: 'Pošta, šalter (demo)',
  maticni: 'Matični ured, Grad Mostar (demo)', mup_kazn: 'MUP HNŽ, kaznena evidencija (demo)',
  dobavljac: 'Dobavljač građevinskog materijala (demo)', banka: 'Poslovna banka (demo)',
};
const canonOvlast = (p) => JSON.stringify({ v: 2, gradjanin: p.gradjanin, gradjaninIme: p.gradjaninIme, agent: p.agent, agentKljuc: p.agentKljuc, dokument: p.dokument, ustanova: p.ustanova, svrha: p.svrha, maxPuta: p.maxPuta, vrijediDo: p.vrijediDo, nonce: p.nonce });
const canonZahtjev = (z) => JSON.stringify({ ovlast: z.ovlast, dokument: z.dokument, ustanova: z.ustanova, svrha: z.svrha, nonce: z.nonce, ts: z.ts });

function iskoristeno(id) { return get('SELECT COUNT(*) c FROM actions WHERE mandate_id=? AND ok=1', id).c; }
function viewOvlast(m) {
  const p = JSON.parse(m.payload);
  const agent = get('SELECT id,name,fp FROM agents WHERE id=?', m.agent_id);
  return {
    id: m.id, status: m.status, hash: m.hash, created: m.created, revoked_at: m.revoked_at,
    istekla: new Date(p.vrijediDo).getTime() < Date.now(), agentIme: agent?.name, ...p,
    dokumentNaziv: DOKUMENTI[p.dokument], ustanovaNaziv: USTANOVE[p.ustanova], iskoristeno: iskoristeno(m.id),
    log: all('SELECT * FROM actions WHERE mandate_id=? ORDER BY id DESC LIMIT 30', m.id),
  };
}

function provjeriZahtjev(z, { napadac }) {
  const koraci = [];
  // svaki korak: naslov kad prolazi, i ljudska rečenica kad padne
  const k = (ok, da, ne) => { koraci.push({ ok: !!ok, naslov: ok ? da : ne }); return !!ok; };
  const m = get('SELECT * FROM mandates WHERE id=?', String(z.ovlast || ''));
  if (!k(m, 'Ovlast postoji', 'Ovlast ne postoji')) return { ok: false, razlog: 'Ovlast ne postoji', koraci };
  const p = JSON.parse(m.payload);
  const user = get('SELECT * FROM users WHERE id=?', m.user_id);
  const agent = get('SELECT * FROM agents WHERE id=?', m.agent_id);
  const ime = p.gradjaninIme;

  k(verify(JSON.parse(user.jwk), canonOvlast(p), m.sig), `Ovlast je potpisao vlasnik (${ime}) svojim mobitelom`, 'Potpis vlasnika ne valja');
  k(onChain('OVLAST_IZDANA', m.hash), 'Ovlast je upisana u javni registar', 'Ovlasti nema u javnom registru');
  k(m.status === 'aktivna' && !onChain('OVLAST_POVUCENA', m.hash), 'Ovlast nije povučena', `Vlasnik (${ime}) je povukao ovlast`);
  k(new Date(p.vrijediDo).getTime() > Date.now(), 'Ovlast nije istekla', 'Ovlast je istekla');
  k(verify(JSON.parse(agent.jwk), canonZahtjev(z), z.potpis), `Zahtjev je poslao baš ovlašteni zastupnik (ključ ${p.agentKljuc.slice(0, 6)}…)`, 'Zahtjev nije poslao ovlašteni zastupnik (krivi ključ)');
  const svjez = Math.abs(Date.now() - Number(z.ts)) < 2 * 60e3;
  const nov = !get('SELECT 1 FROM nonces WHERE nonce=?', String(z.nonce));
  k(svjez && nov, 'Zahtjev je svjež i nije ponovljen', 'Zahtjev je star ili ponovljen');
  k(z.dokument === p.dokument, `Smije tražiti: ${DOKUMENTI[p.dokument]}`, `Ne smije tražiti: ${DOKUMENTI[z.dokument] || z.dokument}`);
  k(z.ustanova === p.ustanova, `Smije se obratiti: ${USTANOVE[p.ustanova]}`, `Ne smije se obratiti: ${USTANOVE[z.ustanova] || z.ustanova}`);
  const used = iskoristeno(m.id);
  k(used < p.maxPuta, `Ima još korištenja (${p.maxPuta - used} od ${p.maxPuta})`, `Ovlast je već iskorištena (${used} od ${p.maxPuta})`);

  const ok = koraci.every((x) => x.ok);
  if (nov) run('INSERT OR IGNORE INTO nonces (nonce,ts) VALUES (?,?)', String(z.nonce), Date.now());
  const razlog = ok ? null : koraci.find((x) => !x.ok).naslov;
  const broj = ok ? `${String(Date.now()).slice(-6)}/2026` : null;
  run('INSERT INTO actions (mandate_id,ts,kind,merchant,amount,ok,reason,by_agent) VALUES (?,?,?,?,?,?,?,?)',
    m.id, Date.now(), String(z.dokument), USTANOVE[z.ustanova] || String(z.ustanova), 0, ok ? 1 : 0, ok ? `Izdano, broj ${broj}` : razlog, napadac ? 0 : 1);
  push(m.user_id, { tip: 'zahtjev', ok });
  return { ok, razlog, koraci, broj, dokumentNaziv: DOKUMENTI[z.dokument] || z.dokument, gradjaninIme: ime, svrha: z.svrha, zastupnikIme: agent.name, ustanovaNaziv: USTANOVE[z.ustanova] || z.ustanova, vrijediDo: p.vrijediDo, maxPuta: p.maxPuta, iskoristeno: iskoristeno(m.id) };
}

// ---------------- uživo obavijesti (SSE) ----------------
const subs = new Map();
function push(userId, ev) { for (const res of subs.get(userId) || []) res.write(`data: ${JSON.stringify(ev)}\n\n`); }

// ---------------- rute ----------------
const routes = {
  'GET /api/info': () => ({ ime: IME, radnje: RADNJE }),

  // Korisnik: registrira javni ključ svog mobitela. Tajni ključ nikad ne napušta uređaj.
  'POST /api/korisnik': (b) => {
    const jwk = cleanJwk(b.jwk);
    if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y) throw fail('Neispravan ključ');
    const id = 'k_' + rnd(8);
    run('INSERT INTO users (id,name,jwk,created) VALUES (?,?,?,?)', id, String(b.ime || 'Ja').slice(0, 40), JSON.stringify(jwk), Date.now());
    return { id };
  },

  // Agent: registrira svoj javni ključ. U stvarnosti ovo radi sam agent (npr. AI asistent) kod sebe.
  'POST /api/agent': (b) => {
    const jwk = cleanJwk(b.jwk);
    if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y) throw fail('Neispravan ključ');
    const id = 'a_' + rnd(8);
    const fp = fingerprint(jwk);
    run('INSERT INTO agents (id,name,jwk,fp,created) VALUES (?,?,?,?,?)', id, String(b.ime || 'AI agent').slice(0, 40), JSON.stringify(jwk), fp, Date.now());
    return { id, fp };
  },

  'POST /api/prijedlog': (b) => {
    const user = get('SELECT id FROM users WHERE id=?', String(b.korisnik));
    const agent = get('SELECT * FROM agents WHERE id=?', String(b.agent));
    if (!user || !agent) throw fail('Nepoznat korisnik ili agent');
    return { korisnik: user.id, agent: agent.id, agentKljuc: agent.fp, ...prijedlog(String(b.tekst || '').slice(0, 500)) };
  },

  'POST /api/punomoc': (b) => {
    const p = b.punomoc || {};
    const user = get('SELECT * FROM users WHERE id=?', String(p.korisnik));
    const agent = get('SELECT * FROM agents WHERE id=?', String(p.agent));
    if (!user || !agent) throw fail('Nepoznat korisnik ili agent');
    if (agent.fp !== p.agentKljuc) throw fail('Ključ agenta ne odgovara');
    if (!Array.isArray(p.radnje) || !p.radnje.length || p.radnje.some((r) => !RADNJE[r])) throw fail('Neispravne radnje');
    if (!(p.limitKM > 0 && p.limitKM <= 1000)) throw fail('Limit mora biti između 0 i 1000 KM');
    if (!(p.maxPoPlacanju > 0 && p.maxPoPlacanju <= p.limitKM)) throw fail('Najviše po plaćanju mora biti do ukupnog limita');
    const exp = new Date(p.vrijediDo).getTime();
    if (!(exp > Date.now() && exp < Date.now() + 31 * 864e5)) throw fail('Rok mora biti u sljedećih 30 dana');
    const payload = canonMandate(p);
    if (!verify(JSON.parse(user.jwk), payload, b.potpis)) throw fail('Potpis mobitela nije ispravan', 401);
    const hash = sha(payload + '.' + b.potpis);
    const id = 'p_' + rnd(8);
    run('INSERT INTO mandates (id,user_id,agent_id,payload,sig,hash,created) VALUES (?,?,?,?,?,?,?)', id, user.id, agent.id, payload, String(b.potpis), hash, Date.now());
    appendBlock('PUNOMOC_IZDANA', { hash });
    return view(get('SELECT * FROM mandates WHERE id=?', id));
  },

  'POST /api/moje': (b) => all('SELECT * FROM mandates WHERE user_id=? ORDER BY created DESC LIMIT 10', String(b.korisnik)).map(view),

  // Agent djeluje: šalje radnju potpisanu SVOJIM ključem.
  'POST /api/radnja': (b) => provjeri(b),
  // Demo napadača: netko ima ID punomoći, ali potpisuje svojim (krivim) ključem.
  'POST /api/radnja-kradja': (b) => provjeri(b, { demoKradja: true }),

  // Opoziv: vlasnik ga potpisuje svojim ključem, pa ga nitko drugi ne može napraviti.
  'POST /api/opoziv': (b) => {
    const m = get('SELECT * FROM mandates WHERE id=?', String(b.punomoc));
    if (!m) throw fail('e-Punomoć ne postoji', 404);
    const user = get('SELECT * FROM users WHERE id=?', m.user_id);
    if (!verify(JSON.parse(user.jwk), 'OPOZIV:' + m.id, b.potpis)) throw fail('Opoziv može potpisati samo vlasnik', 401);
    if (m.status !== 'opozvana') {
      run("UPDATE mandates SET status='opozvana', revoked_at=? WHERE id=?", Date.now(), m.id);
      appendBlock('PUNOMOC_OPOZVANA', { hash: m.hash });
    }
    push(m.user_id, { tip: 'opoziv' });
    return view(get('SELECT * FROM mandates WHERE id=?', m.id));
  },

  // ================= v2: ovlast za javnu uslugu (dijaspora → AI agent → općina) =================
  'GET /api/v2/info': () => ({ ime: IME, dokumenti: DOKUMENTI, ustanove: USTANOVE }),

  // Osoba ili agent: registrira javni ključ (tajni ostaje na uređaju).
  'POST /api/v2/kljuc': (b) => {
    const jwk = cleanJwk(b.jwk);
    if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y) throw fail('Neispravan ključ');
    const id = (b.vrsta === 'agent' ? 'a_' : 'k_') + rnd(8);
    const fp = fingerprint(jwk);
    if (b.vrsta === 'agent') run('INSERT INTO agents (id,name,jwk,fp,created) VALUES (?,?,?,?,?)', id, String(b.ime || 'AI asistent').slice(0, 40), JSON.stringify(jwk), fp, Date.now());
    else run('INSERT INTO users (id,name,jwk,created) VALUES (?,?,?,?)', id, String(b.ime || 'Građanin').slice(0, 40), JSON.stringify(jwk), Date.now());
    return { id, fp };
  },

  'POST /api/v2/ovlast': (b) => {
    const p = b.ovlast || {};
    const user = get('SELECT * FROM users WHERE id=?', String(p.gradjanin));
    const agent = get('SELECT * FROM agents WHERE id=?', String(p.agent));
    if (!user || !agent) throw fail('Nepoznat građanin ili agent');
    if (agent.fp !== p.agentKljuc) throw fail('Ključ agenta ne odgovara');
    if (!DOKUMENTI[p.dokument]) throw fail('Nepoznat dokument');
    if (!USTANOVE[p.ustanova]) throw fail('Nepoznata ustanova');
    if (!(Number.isInteger(p.maxPuta) && p.maxPuta >= 1 && p.maxPuta <= 5)) throw fail('Broj korištenja 1–5');
    const exp = new Date(p.vrijediDo).getTime();
    if (!(exp > Date.now() && exp < Date.now() + 31 * 864e5)) throw fail('Rok mora biti u sljedećih 30 dana');
    const payload = canonOvlast(p);
    if (!verify(JSON.parse(user.jwk), payload, b.potpis)) throw fail('Potpis građanina nije ispravan', 401);
    const hash = sha(payload + '.' + b.potpis);
    const id = 'o_' + rnd(8);
    run('INSERT INTO mandates (id,user_id,agent_id,payload,sig,hash,created) VALUES (?,?,?,?,?,?,?)', id, user.id, agent.id, payload, String(b.potpis), hash, Date.now());
    appendBlock('OVLAST_IZDANA', { hash });
    push(user.id, { tip: 'ovlast' });
    return viewOvlast(get('SELECT * FROM mandates WHERE id=?', id));
  },

  // Sve za demo ekran: ovlasti građanina + zahtjevi koje je općina primila.
  'POST /api/v2/stanje': (b) => {
    const ovlasti = all("SELECT * FROM mandates WHERE user_id=? AND json_extract(payload,'$.v')=2 ORDER BY created DESC LIMIT 20", String(b.gradjanin)).map(viewOvlast);
    return { ovlasti };
  },

  // Zastupnik: ovlasti koje je primio (bez tajnih podataka; QR potpisuje sam svojim ključem).
  'POST /api/v2/primljene': (b) => {
    const ovlasti = all("SELECT * FROM mandates WHERE agent_id=? AND json_extract(payload,'$.v')=2 ORDER BY created DESC LIMIT 20", String(b.agent)).map(viewOvlast);
    return { ovlasti };
  },

  // Agent šalje zahtjev općini, potpisan SVOJIM ključem. Općina (adapter) provjerava ovlast.
  'POST /api/v2/zahtjev': (b) => provjeriZahtjev(b, { napadac: false }),
  'POST /api/v2/zahtjev-napadac': (b) => provjeriZahtjev(b, { napadac: true }),

  'POST /api/v2/povuci': (b) => {
    const m = get('SELECT * FROM mandates WHERE id=?', String(b.ovlast));
    if (!m) throw fail('Ovlast ne postoji', 404);
    const user = get('SELECT * FROM users WHERE id=?', m.user_id);
    if (!verify(JSON.parse(user.jwk), 'POVUCI:' + m.id, b.potpis)) throw fail('Ovlast može povući samo građanin', 401);
    if (m.status !== 'opozvana') {
      run("UPDATE mandates SET status='opozvana', revoked_at=? WHERE id=?", Date.now(), m.id);
      appendBlock('OVLAST_POVUCENA', { hash: m.hash });
    }
    push(m.user_id, { tip: 'povuceno' });
    return viewOvlast(get('SELECT * FROM mandates WHERE id=?', m.id));
  },

  // Javni lanac: svatko ga može čitati i provjeriti. Nema osobnih podataka.
  'GET /api/lanac': () => ({ blokovi: all('SELECT * FROM ledger ORDER BY n DESC LIMIT 50').map((b) => ({ ...b, data: JSON.parse(b.data) })), integritet: verifyChain() }),
};

// ---------------- HTTP ----------------
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const hits = new Map();
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  if (url.pathname === '/api/uzivo') {
    const id = url.searchParams.get('korisnik') || '';
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(': ok\n\n');
    if (!subs.has(id)) subs.set(id, new Set());
    subs.get(id).add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 25e3);
    req.on('close', () => { clearInterval(ping); subs.get(id)?.delete(res); });
    return;
  }
  if (url.pathname.startsWith('/api/')) {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim();
    const now = Date.now();
    const h = (hits.get(ip) || []).filter((t) => now - t < 60e3); h.push(now); hits.set(ip, h);
    const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
    if (h.length > 300) return send(429, { error: 'Previše zahtjeva, pričekaj minutu' });
    const fn = routes[`${req.method} ${url.pathname}`];
    if (!fn) return send(404, { error: 'Nema te rute' });
    let raw = '';
    for await (const c of req) { raw += c; if (raw.length > 64e3) return send(413, { error: 'Preveliko' }); }
    try { send(200, await fn(raw ? JSON.parse(raw) : {})); }
    catch (e) { send(e.code || 500, { error: e.code ? e.message : 'Greška na serveru' }); if (!e.code) console.error(e); }
    return;
  }
  let f = path.normalize(path.join(PUB, url.pathname === '/' ? 'index.html' : url.pathname));
  if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUB, 'index.html');
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'self'" });
  fs.createReadStream(f).pipe(res);
});

if (require.main === module) {
  server.on('error', (e) => { if (e.code === 'EADDRINUSE') { console.error(`Port ${PORT} je zauzet. Već radi? Otvori http://localhost:${PORT}`); process.exit(1); } throw e; });
  server.listen(PORT, () => console.log(`${IME} radi na http://localhost:${PORT}`));
}
module.exports = { server, canonMandate, canonAction, canonOvlast, canonZahtjev };
