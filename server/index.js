// Dekod API — jedan Node proces, bez frameworka, da ga svatko u timu može pročitati od vrha do dna.
// Pokretanje: npm run dev (iz korijena repoa)  ·  API na :4510, web (Vite) na :5173 s proxyjem na /api
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const D = require('./db');
const W = require('./wallet');
const SUM = require('./content/sum');
const AI = require('./ai');

D.init();
W.issuerKey();
// PIN-ovi iz okruženja (produkcija): DEKOD_PIN_JURE=..., DEKOD_PIN_MAKI=..., DEKOD_PIN_MENZA_RODOC=...
for (const m of D.all('SELECT id FROM team')) { const v = process.env['DEKOD_PIN_' + m.id.toUpperCase()]; if (v) D.run('UPDATE team SET pin=? WHERE id=?', v, m.id); }
for (const d of D.all('SELECT id FROM verifier_devices')) { const v = process.env['DEKOD_PIN_' + d.id.toUpperCase().replace(/-/g, '_')]; if (v) D.run('UPDATE verifier_devices SET pin=? WHERE id=?', v, d.id); }
const PROD = process.env.NODE_ENV === 'production';
if (PROD && !process.env.DEKOD_ADMIN_PIN) { console.error('GREŠKA: u produkciji mora biti postavljen DEKOD_ADMIN_PIN.'); process.exit(1); }

const PORT = Number(process.env.PORT || 4510);
// Demo način (kod za prijavu na ekranu): lokalno uključen, u produkciji samo ako se izričito postavi DEKOD_DEMO=1
const DEMO = PROD ? process.env.DEKOD_DEMO === '1' : process.env.DEKOD_DEMO !== '0';
const ADMIN_PIN = process.env.DEKOD_ADMIN_PIN || '2026';
const DIST = path.join(__dirname, '..', 'web', 'dist');
const rnd = (n = 24) => crypto.randomBytes(n).toString('base64url');
// Sve datume računamo po vremenu u Mostaru, ne po UTC-u servera
const TZ = 'Europe/Sarajevo';
const ymd = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const today = () => ymd();
const nowLocal = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`; };
const dowLocal = () => { const w = new Intl.DateTimeFormat('en-US', { timeZone: TZ, weekday: 'short' }).format(new Date()); return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(w) + 1; };

// ---------------- uživo (Server-Sent Events) ----------------
const clients = new Set(); // { res, role, subject }
function emit(filter, event, data) {
  for (const c of clients) if (filter(c)) c.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
const toStudent = (id) => (c) => c.role === 'student' && c.subject === String(id);
const toRole = (r) => (c) => c.role === r;

function log(who, kind, text, ref) {
  const row = { ts: Date.now(), who, kind, text, ref: ref || null };
  D.run('INSERT INTO activity (ts,who,kind,text,ref) VALUES (?,?,?,?,?)', row.ts, who, kind, text, row.ref);
  emit(toRole('team'), 'activity', row);
}

// ---------------- sesije ----------------
function newSession(role, subject, hours = 24 * 30) {
  const token = rnd();
  D.run('INSERT INTO sessions VALUES (?,?,?,?,?)', token, role, String(subject), Date.now(), Date.now() + hours * 3600e3);
  return token;
}
function auth(req, role) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : new URL(req.url, 'http://x').searchParams.get('token');
  const s = token && D.get('SELECT * FROM sessions WHERE token=? AND expires>?', token, Date.now());
  if (!s || (role && s.role !== role)) { const e = new Error('Niste prijavljeni'); e.code = 401; throw e; }
  return s;
}

// ---------------- pomoćno ----------------
function studentView(id) {
  const s = D.get('SELECT s.*, f.naziv fakultet, f.kratica, f.lokacija FROM students s JOIN faculties f ON f.id=s.fakultet_id WHERE s.id=?', id);
  const cred = D.get('SELECT cred_hash, issued, expires, revoked, revoked_reason, device_id FROM credentials WHERE student_id=? ORDER BY issued DESC LIMIT 1', id);
  const month = today().slice(0, 7);
  const used = D.get("SELECT COUNT(*) c FROM meals WHERE student_id=? AND substr(ts,1,7)=?", id, month).c;
  return { ...s, iskaznica: cred || null, obroka: { iskoristeno: used, ukupno: s.obroka_mjesecno, preostalo: Math.max(0, s.obroka_mjesecno - used) } };
}
function scheduleFor(s) {
  return D.all(`SELECT sc.*, c.naziv, c.nastavnik, c.ects FROM schedule sc JOIN courses c ON c.id=sc.course_id
    WHERE c.fakultet_id=? AND c.studij=? AND c.godina=? ORDER BY sc.dan, sc.od`, s.fakultet_id, s.studij, s.godina);
}
function examsFor(s) {
  return D.all(`SELECT e.*, c.naziv, c.ects, (SELECT 1 FROM exam_registrations r WHERE r.exam_id=e.id AND r.student_id=?) prijavljen
    FROM exams e JOIN courses c ON c.id=e.course_id WHERE c.fakultet_id=? AND c.studij=? AND c.godina=? ORDER BY e.datum`, s.id, s.fakultet_id, s.studij, s.godina);
}

// ---------------- rute ----------------
const routes = {
  // ---- javno ----
  'GET /api/public/info': () => ({ stats: SUM.STATS, faculties: SUM.FACULTIES, calendar: SUM.CALENDAR, systems: SUM.SYSTEMS, demo: DEMO }),
  'GET /api/health': () => ({ ok: true, lanac: W.verifyChain().ok }),
  'GET /api/ai/status': () => ({ ai: AI.hasKey() }),
  'GET /api/public/tim': () => { const T = require('./tim'); return { agenti: T.AGENTI.map(({ re, ...a }) => a), put: require('./content/put.json'), mostar: (() => { const m = T.loadMostar(); if (!m.mjesta?.length) m.mjesta = SUM.PLACES.map((p) => ({ id: p.id, naziv: p.naziv, vrsta: 'ostalo', adresa: p.adresa, lat: p.lat, lng: p.lng, zasto: p.opis, radnoVrijeme: p.radnoVrijeme })); return m; })(), obrasci: T.OBRASCI_DEMO.map(({ re, ...o }) => o) }; },
  'GET /api/public/dokument': ({ url }) => {
    // javna provjera: je li otisak dokumenta na lancu i je li punomoć iza njega još važeća
    const h = String(url.searchParams.get('hash') || '');
    const b = D.get(`SELECT * FROM ledger WHERE type='MOLBA_POSLANA' AND json_extract(data,'$.dokument')=?`, h);
    if (!b) return { naLancu: false };
    const pun = JSON.parse(b.data).punomoc;
    const opozvana = !!D.get(`SELECT 1 FROM ledger WHERE type='OPOZIV_PUNOMOCI' AND json_extract(data,'$.hash')=?`, pun);
    return { naLancu: true, blok: b.n, blokHash: b.hash, ts: b.ts, punomoc: pun, opozvana };
  },
  'GET /api/public/ledger': () => ({ blocks: W.ledger(40), integritet: W.verifyChain() }),

  // ---- prijava studenta (u produkciji: eduID / OIDC preko eduid.sum.ba) ----
  'POST /api/auth/start': ({ body }) => {
    const email = String(body.email || '').trim().toLowerCase();
    const s = D.get('SELECT id FROM students WHERE email=? OR jmbag=?', email, email);
    if (!s) throw Object.assign(new Error('Nema studenta s tim e-mailom ili JMBAG-om'), { code: 404 });
    const row = D.get('SELECT email FROM students WHERE id=?', s.id);
    // demo račun (Ana) na hackathonu koristi puno ljudi odjednom, pa je u demo načinu ograničenje šire
    if (!rateOk('otp:' + row.email, DEMO ? 200 : 5, 10 * 60e3)) throw Object.assign(new Error('Previše zahtjeva za kod. Pričekaj 10 minuta.'), { code: 429 });
    const old = D.get('SELECT * FROM otp WHERE email=?', row.email);
    if (!DEMO && old && old.tries >= 5 && old.expires > Date.now()) throw Object.assign(new Error('Previše pogrešnih pokušaja. Pričekaj 10 minuta.'), { code: 429 });
    const code = String(crypto.randomInt(100000, 999999));
    // broj pogrešnih pokušaja se ne poništava novim kodom
    D.run('INSERT OR REPLACE INTO otp VALUES (?,?,?,?)', row.email, code, Date.now() + 10 * 60e3, !DEMO && old && old.expires > Date.now() ? old.tries : 0);
    return { email: row.email, ...(DEMO ? { demoKod: code } : {}) };
  },
  'POST /api/auth/verify': ({ body }) => {
    const o = D.get('SELECT * FROM otp WHERE email=?', String(body.email || '').toLowerCase());
    if (!o || o.expires < Date.now()) throw Object.assign(new Error('Kod je istekao, zatraži novi'), { code: 401 });
    if (o.tries >= 5) throw Object.assign(new Error('Previše pokušaja'), { code: 429 });
    if (o.code !== String(body.code)) { D.run('UPDATE otp SET tries=tries+1 WHERE email=?', o.email); throw Object.assign(new Error('Pogrešan kod'), { code: 401 }); }
    D.run('DELETE FROM otp WHERE email=?', o.email);
    const s = D.get('SELECT id FROM students WHERE email=?', o.email);
    return { token: newSession('student', s.id), student: studentView(s.id) };
  },
  'POST /api/auth/verifier': ({ body }) => {
    const v = D.get('SELECT * FROM verifier_devices WHERE id=? AND pin=?', body.deviceId, String(body.pin));
    if (!v) throw Object.assign(new Error('Pogrešan uređaj ili PIN'), { code: 401 });
    return { token: newSession('verifier', v.id, 24 * 7), device: { ...W.PROFILES[v.profil], id: v.id, naziv: v.naziv, profil: v.profil } };
  },
  'GET /api/auth/verifier-devices': () => D.all('SELECT id, naziv, profil, lokacija FROM verifier_devices'),
  'POST /api/auth/admin': ({ body }) => {
    if (String(body.pin) !== ADMIN_PIN) throw Object.assign(new Error('Pogrešan PIN'), { code: 401 });
    return { token: newSession('admin', 'referada', 12) };
  },
  'POST /api/auth/team': ({ body }) => {
    const m = D.get('SELECT * FROM team WHERE id=? AND pin=?', body.id, String(body.pin));
    if (!m) throw Object.assign(new Error('Pogrešan PIN'), { code: 401 });
    log(m.id, "login", "je ušao u HQ");
    return { token: newSession('team', m.id, 24 * 14), member: { id: m.id, ime: m.ime, uloga: m.uloga, boja: m.boja } };
  },
  'POST /api/auth/logout': ({ req }) => {
    const h = req.headers.authorization || '';
    if (h.startsWith('Bearer ')) D.run('DELETE FROM sessions WHERE token=?', h.slice(7));
    return { ok: true };
  },
  'GET /api/auth/team-members': () => D.all('SELECT id, ime, uloga, boja FROM team'),

  // ---- student ----
  'GET /api/me': ({ req }) => studentView(auth(req, 'student').subject),
  'GET /api/home': ({ req }) => {
    const s = studentView(auth(req, 'student').subject);
    const dow = dowLocal(); // pon=1, po vremenu u Mostaru
    const sched = scheduleFor(s);
    const exams = examsFor(s).filter((e) => e.datum >= today());
    return {
      student: s,
      danas: sched.filter((x) => x.dan === dow),
      sutra: sched.filter((x) => x.dan === (dow % 7) + 1),
      sljedeciIspit: exams[0] || null,
      jelovnik: D.all('SELECT * FROM menu WHERE datum=? ORDER BY obrok', today()),
      obavijesti: D.all('SELECT * FROM notices WHERE fakultet_id IS NULL OR fakultet_id=? ORDER BY created DESC LIMIT 3', s.fakultet_id),
      knjige: D.all('SELECT * FROM loans WHERE student_id=? AND vraceno=0 ORDER BY rok', s.id),
      razdoblje: SUM.CALENDAR.find((c) => c.od <= today() && c.do >= today()) || null,
      sljedeceRazdoblje: SUM.CALENDAR.find((c) => c.od > today()) || null,
    };
  },
  'POST /api/me/delete': ({ req, body }) => {
    const sid = auth(req, 'student').subject;
    if (body.potvrda !== 'OBRISI') throw new Error('Nedostaje potvrda');
    for (const c of D.all('SELECT cred_hash FROM credentials WHERE student_id=? AND revoked=0', sid)) W.revoke(c.cred_hash, 'Student obrisao podatke iz aplikacije');
    D.run('DELETE FROM devices WHERE student_id=?', sid);
    D.run('DELETE FROM guide_progress WHERE student_id=?', sid);
    D.run('DELETE FROM presentations WHERE student_id=?', sid);
    D.run("DELETE FROM sessions WHERE role='student' AND subject=?", String(sid));
    return { ok: true };
  },
  'GET /api/schedule': ({ req }) => scheduleFor(studentView(auth(req, 'student').subject)),
  'GET /api/exams': ({ req }) => examsFor(studentView(auth(req, 'student').subject)),
  'POST /api/exams/register': ({ req, body }) => {
    const sid = auth(req, 'student').subject;
    // samo ispiti iz studentovih predmeta
    const e = examsFor(studentView(sid)).find((x) => x.id === Number(body.examId));
    if (!e) throw new Error('Nema tog ispita u tvom studiju');
    if (e.prijave_do < today()) throw new Error(body.odjava ? 'Rok za odjavu je prošao' : 'Prijave su zatvorene');
    if (body.odjava) D.run('DELETE FROM exam_registrations WHERE student_id=? AND exam_id=?', sid, e.id);
    else {
      D.run('INSERT OR IGNORE INTO exam_registrations (student_id,exam_id) VALUES (?,?)', sid, e.id);
    }
    return { ok: true };
  },
  'GET /api/grades': ({ req }) => {
    const s = studentView(auth(req, 'student').subject);
    const courses = D.all(`SELECT c.*, g.ocjena, g.datum FROM courses c LEFT JOIN grades g ON g.course_id=c.id AND g.student_id=?
      WHERE c.fakultet_id=? AND c.studij=? AND c.godina=?`, s.id, s.fakultet_id, s.studij, s.godina);
    const done = courses.filter((c) => c.ocjena);
    return { predmeti: courses, ects: { polozeno: done.reduce((a, c) => a + c.ects, 0), ukupno: courses.reduce((a, c) => a + c.ects, 0) }, prosjek: done.length ? +(done.reduce((a, c) => a + c.ocjena, 0) / done.length).toFixed(2) : null };
  },
  'GET /api/menu': ({ url }) => {
    const od = url.searchParams.get('od') || today();
    return D.all('SELECT * FROM menu WHERE datum>=? ORDER BY datum, obrok LIMIT 60', od);
  },
  'GET /api/notices': ({ req }) => {
    const s = studentView(auth(req, 'student').subject);
    return D.all('SELECT * FROM notices WHERE fakultet_id IS NULL OR fakultet_id=? ORDER BY created DESC', s.fakultet_id);
  },
  'GET /api/library': ({ req }) => D.all('SELECT * FROM loans WHERE student_id=? ORDER BY vraceno, rok', auth(req, 'student').subject),
  'GET /api/events': ({ req }) => {
    const sid = auth(req, 'student').subject;
    return D.all('SELECT e.*, b.ts badge_ts, b.hash badge_hash FROM events e LEFT JOIN event_badges b ON b.event_id=e.id AND b.student_id=? ORDER BY e.datum', sid);
  },
  'GET /api/partners': () => D.all('SELECT * FROM partners'),
  'GET /api/campus': () => ({ mjesta: SUM.PLACES, sustavi: SUM.SYSTEMS, kalendar: SUM.CALENDAR }),
  'GET /api/guide': ({ req }) => {
    const sid = auth(req, 'student').subject;
    const done = new Set(D.all('SELECT item_id FROM guide_progress WHERE student_id=?', sid).map((r) => r.item_id));
    return SUM.GUIDE.map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, done: done.has(i.id) })) }));
  },
  'POST /api/guide/toggle': ({ req, body }) => {
    const sid = auth(req, 'student').subject;
    const id = String(body.id || '').slice(0, 40);
    if (!SUM.GUIDE.some((g) => g.items.some((i) => i.id === id))) throw new Error('Nepoznata stavka');
    // klijent šalje željeno stanje (done), pa nema razilaženja kad zahtjev zakasni ili se ponovi
    const want = body.done === undefined ? !D.get('SELECT 1 FROM guide_progress WHERE student_id=? AND item_id=?', sid, id) : !!body.done;
    if (want) D.run('INSERT OR IGNORE INTO guide_progress VALUES (?,?)', sid, id);
    else D.run('DELETE FROM guide_progress WHERE student_id=? AND item_id=?', sid, id);
    return { ok: true, done: want };
  },

  // ---- novčanik ----
  'POST /api/wallet/activate': ({ req, body }) => {
    const sid = auth(req, 'student').subject;
    if (!body.publicJwk?.x || !body.publicJwk?.y) throw new Error('Nedostaje ključ uređaja');
    const deviceId = rnd(9);
    D.run('UPDATE devices SET active=0 WHERE student_id=?', sid);
    D.run('INSERT INTO devices (id,student_id,public_jwk,naziv) VALUES (?,?,?,?)', deviceId, sid, JSON.stringify(body.publicJwk), String(body.naziv || 'Mobitel').slice(0, 60));
    const res = W.issueFor(Number(sid), deviceId, body.publicJwk);
    emit(toRole('admin'), 'izdano', { at: Date.now() });
    return res;
  },
  'POST /api/wallet/present/start': ({ req, body }) => {
    const sid = auth(req, 'student').subject;
    if (!W.PROFILES[body.profil]) throw new Error('Nepoznata svrha');
    const token = rnd(18);
    const code = Array.from({ length: 6 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');
    const nonce = rnd(16);
    D.run('INSERT INTO presentations (token,code,student_id,profil,nonce,created,expires) VALUES (?,?,?,?,?,?,?)', token, code, sid, body.profil, nonce, Date.now(), Date.now() + 120e3);
    return { token, code, nonce, expires: Date.now() + 120e3, profil: { id: body.profil, ...W.PROFILES[body.profil] } };
  },
  'POST /api/wallet/present/submit': ({ req, body }) => {
    const sid = auth(req, 'student').subject;
    const p = D.get('SELECT * FROM presentations WHERE token=? AND student_id=?', body.token, sid);
    if (!p || p.expires < Date.now()) throw new Error('Kod je istekao');
    D.run('UPDATE presentations SET payload=? WHERE token=?', JSON.stringify(body.presentation), p.token);
    return { qr: `DEKOD1:${p.token}`, code: p.code, expires: p.expires };
  },

  // ---- provjeritelj (blagajna menze, knjižnica, partner) ----
  'POST /api/verify': ({ req, body }) => {
    const s = auth(req, 'verifier');
    const dev = D.get('SELECT * FROM verifier_devices WHERE id=?', s.subject);
    const raw = String(body.qr || body.code || '').trim();
    const p = raw.startsWith('DEKOD1:') ? D.get('SELECT * FROM presentations WHERE token=?', raw.slice(7)) : D.get('SELECT * FROM presentations WHERE code=?', raw.toUpperCase());
    const t0 = performance.now();
    if (!p || !p.payload) return finish({ ok: false, steps: [{ ok: false, title: 'Kod nije pronađen', detail: 'student treba ponovno otvoriti iskaznicu' }], revealed: [], hidden: 0 });
    if (p.expires < Date.now()) return finish({ ok: false, steps: [{ ok: false, title: 'Kod je istekao', detail: 'vrijedi 2 minute' }], revealed: [], hidden: 0 });
    if (p.profil !== dev.profil) return finish({ ok: false, steps: [{ ok: false, title: 'Pogrešna svrha', detail: `student je pokazao za "${W.PROFILES[p.profil].naziv}", a ovo je ${W.PROFILES[dev.profil].naziv}` }], revealed: [], hidden: 0 });

    const r = W.verifyPresentation({ presentation: JSON.parse(p.payload), nonce: p.nonce, profil: dev.profil, alreadyUsed: !!p.used });
    D.run('UPDATE presentations SET used=1 WHERE token=?', p.token);
    // iskaznica mora pripadati studentu koji je pokazuje
    const owner = D.get('SELECT student_id FROM credentials WHERE cred_hash=?', r.credHash);
    if (!owner || String(owner.student_id) !== String(p.student_id)) { r.ok = false; r.steps.push({ ok: false, title: 'Iskaznica ne pripada ovom studentu', detail: 'odbijeno' }); }

    // poslovna pravila po mjestu
    let posljedica = null;
    if (r.ok && dev.profil === 'menza') {
      const st = studentView(p.student_id);
      if (st.obroka.preostalo <= 0) { r.ok = false; r.steps.push({ ok: false, title: 'Nema preostalih obroka', detail: 'mjesečna kvota iskorištena' }); }
      else { D.run('INSERT INTO meals (student_id,lokacija,ts) VALUES (?,?,?)', p.student_id, dev.naziv, nowLocal()); posljedica = `Obrok evidentiran · preostalo ${st.obroka.preostalo - 1}`; }
    }
    if (r.ok && dev.profil === 'dogadjaj') {
      const ev = D.get('SELECT * FROM events WHERE datum=? ORDER BY id LIMIT 1', today());
      if (!ev) posljedica = 'Danas nema događaja za potvrdu sudjelovanja';
      else { D.run('INSERT OR IGNORE INTO event_badges (student_id,event_id,hash) VALUES (?,?,?)', p.student_id, ev.id, W.sha256(`${p.student_id}|${ev.id}|${Date.now()}`)); posljedica = `Potvrda o sudjelovanju: ${ev.naziv}`; }
    }
    emit(toStudent(p.student_id), 'provjera', { ok: r.ok, mjesto: dev.naziv, posljedica });
    return finish(r, posljedica);

    function finish(res, posl) {
      D.run('INSERT INTO verifications (ts,device_id,profil,ok,razlog) VALUES (?,?,?,?,?)', nowLocal(), dev.id, dev.profil, res.ok ? 1 : 0, res.ok ? null : (res.steps.find((x) => !x.ok) || {}).title);
      emit(toRole('admin'), 'provjera', { mjesto: dev.naziv, ok: res.ok, at: Date.now() });
      return { ...res, posljedica: posl || null, ms: Math.round(performance.now() - t0), mjesto: dev.naziv };
    }
  },

  // ---- referada / admin ----
  'GET /api/admin/stats': ({ req }) => {
    auth(req, 'admin');
    const n = (sql, ...a) => D.get(sql, ...a).c;
    return {
      sum: SUM.STATS,
      uSustavu: n('SELECT COUNT(*) c FROM students'),
      aktiviranih: n('SELECT COUNT(DISTINCT student_id) c FROM credentials WHERE revoked=0'),
      opozvanih: n('SELECT COUNT(*) c FROM credentials WHERE revoked=1'),
      provjeraDanas: n("SELECT COUNT(*) c FROM verifications WHERE substr(ts,1,10)=?", today()),
      odbijenoDanas: n("SELECT COUNT(*) c FROM verifications WHERE ok=0 AND substr(ts,1,10)=?", today()),
      obrokaDanas: n("SELECT COUNT(*) c FROM meals WHERE substr(ts,1,10)=?", today()),
      poMjestu: D.all("SELECT device_id, profil, COUNT(*) c, SUM(ok) ok FROM verifications GROUP BY device_id"),
      zadnje: D.all('SELECT * FROM verifications ORDER BY id DESC LIMIT 12'),
      poFakultetu: D.all('SELECT f.kratica, COUNT(s.id) c FROM faculties f LEFT JOIN students s ON s.fakultet_id=f.id GROUP BY f.id ORDER BY c DESC'),
      lanac: W.verifyChain(),
    };
  },
  'GET /api/admin/students': ({ req, url }) => {
    auth(req, 'admin');
    const q = `%${url.searchParams.get('q') || ''}%`;
    return D.all(`SELECT s.id, s.ime, s.prezime, s.jmbag, s.email, s.godina, s.status, f.kratica,
      (SELECT cred_hash FROM credentials c WHERE c.student_id=s.id AND c.revoked=0 LIMIT 1) aktivna
      FROM students s JOIN faculties f ON f.id=s.fakultet_id WHERE s.ime||' '||s.prezime||s.jmbag LIKE ? ORDER BY s.id LIMIT 50`, q);
  },
  'POST /api/admin/revoke': ({ req, body }) => {
    auth(req, 'admin');
    const c = D.get('SELECT * FROM credentials WHERE student_id=? AND revoked=0', body.studentId);
    if (!c) throw new Error('Student nema aktivnu iskaznicu');
    W.revoke(c.cred_hash, body.razlog || 'Opozvala referada');
    emit(toStudent(body.studentId), 'opozvano', { razlog: body.razlog });
    return { ok: true };
  },
  'POST /api/admin/notice': ({ req, body }) => {
    auth(req, 'admin');
    if (!body.naslov || !body.tekst) throw new Error('Naslov i tekst su obavezni');
    D.run('INSERT INTO notices (fakultet_id,naslov,tekst,kategorija,autor) VALUES (?,?,?,?,?)', body.fakultet_id || null, String(body.naslov).slice(0, 160), String(body.tekst).slice(0, 4000), body.kategorija || 'Obavijest', 'Referada');
    emit((c) => c.role === 'student', 'obavijest', { naslov: body.naslov });
    return { ok: true };
  },
  'GET /api/admin/ledger': ({ req }) => { auth(req, 'admin'); return { blocks: W.ledger(60), integritet: W.verifyChain() }; },

  // ---- Dekod HQ (tim) ----
  'GET /api/hq': ({ req }) => {
    auth(req, 'team');
    const online = Date.now() - 2 * 60e3;
    return {
      team: D.all('SELECT id, ime, uloga, boja, last_seen, (last_seen>?) online FROM team', online),
      tasks: D.all('SELECT * FROM tasks ORDER BY status, prioritet, rok'),
      activity: D.all('SELECT * FROM activity ORDER BY id DESC LIMIT 80'),
      github: githubState,
    };
  },
  'POST /api/hq/task': ({ req, body }) => {
    const s = auth(req, 'team');
    const lim = { naslov: 140, opis: 1000, podrucje: 30, owner: 20, status: 10, rok: 10 };
    for (const [k, n] of Object.entries(lim)) if (typeof body[k] === 'string') body[k] = body[k].slice(0, n);
    if (body.status && !['todo', 'doing', 'review', 'done'].includes(body.status)) throw new Error('Nepoznat status');
    if (!body.id && !String(body.naslov || '').trim()) throw new Error('Naslov je obavezan');
    if (body.id) {
      const old = D.get('SELECT * FROM tasks WHERE id=?', body.id);
      if (!old) throw new Error('Zadatak ne postoji');
      const f = ['naslov', 'opis', 'podrucje', 'owner', 'status', 'prioritet', 'rok'];
      for (const k of f) if (k in body) D.run(`UPDATE tasks SET ${k}=?, updated=? WHERE id=?`, body[k], Date.now(), body.id);
      if (body.status && body.status !== old.status) log(s.subject, 'task', `${{ todo: 'vratio u Za napraviti', doing: 'radi na', review: 'poslao na pregled', done: 'završio' }[body.status]}: ${old.naslov}`, String(old.id));
      else log(s.subject, 'task', `uredio zadatak: ${old.naslov}`, String(old.id));
    } else {
      const r = D.run('INSERT INTO tasks (naslov,opis,podrucje,owner,status,prioritet,rok,updated) VALUES (?,?,?,?,?,?,?,?)', body.naslov, body.opis || '', body.podrucje || 'Općenito', body.owner || null, 'todo', body.prioritet || 2, body.rok || null, Date.now());
      log(s.subject, 'task', `dodao zadatak: ${body.naslov}`, String(r.lastInsertRowid));
    }
    emit(toRole('team'), 'tasks', {});
    return { ok: true };
  },
  'POST /api/hq/note': ({ req, body }) => {
    const s = auth(req, 'team');
    log(s.subject, body.kind === 'agent' ? 'agent' : 'note', String(body.text || '').slice(0, 500));
    return { ok: true };
  },

  // ---- demo ----
  // samo u demo načinu i samo za prijavljenu referadu
  'POST /api/demo/reset': ({ req }) => {
    if (!DEMO) throw Object.assign(new Error('Nema rute'), { code: 404 });
    auth(req, 'admin');
    D.reset();
    W.issuerKey();
    return { ok: true };
  },
};

// ---------------- punomoć za AI agenta (server/agent.js) ----------------
Object.assign(routes, require('./agent')({ D, W, auth, studentView, examsFor, emit, toStudent, today, nowLocal }));

// ---------------- GitHub praćenje (commitovi i PR-ovi u HQ) ----------------
// Postavi DEKOD_GITHUB_REPO=vlasnik/dekod (i GITHUB_TOKEN ako je repo privatan)
const githubState = { repo: process.env.DEKOD_GITHUB_REPO || null, lastSync: null, error: null };
const seen = new Set(D.all("SELECT ref FROM activity WHERE kind IN ('commit','pr')").map((r) => r.ref));
async function syncGithub() {
  if (!githubState.repo) return;
  const h = { 'User-Agent': 'dekod-hq', Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN } : {}) };
  try {
    const [commits, prs] = await Promise.all([
      fetch(`https://api.github.com/repos/${githubState.repo}/commits?per_page=20`, { headers: h }).then((r) => r.json()),
      fetch(`https://api.github.com/repos/${githubState.repo}/pulls?state=all&per_page=15`, { headers: h }).then((r) => r.json()),
    ]);
    for (const c of (Array.isArray(commits) ? commits : []).reverse()) {
      if (seen.has(c.sha)) continue; seen.add(c.sha);
      log(c.author?.login || c.commit.author.name, 'commit', c.commit.message.split('\n')[0], c.sha);
    }
    for (const p of (Array.isArray(prs) ? prs : []).reverse()) {
      const key = `pr${p.number}-${p.state}-${p.merged_at ? 'm' : ''}`;
      if (seen.has(key)) continue; seen.add(key);
      log(p.user.login, 'pr', `${p.merged_at ? 'spojio' : p.state === 'open' ? 'otvorio' : 'zatvorio'} PR #${p.number}: ${p.title}`, key);
    }
    githubState.lastSync = Date.now(); githubState.error = null;
  } catch (e) { githubState.error = e.message; }
}
setInterval(syncGithub, 60e3); syncGithub();

// ---------------- ograničenje broja zahtjeva (u memoriji) ----------------
const hits = new Map();
// Iza proxyja (Railway) vjerujemo samo ZADNJOJ adresi koju je dodao proxy; klijent ne može podmetnuti prvu.
const TRUST_PROXY = PROD || process.env.DEKOD_TRUST_PROXY === '1';
const clientIp = (req) => {
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
  return TRUST_PROXY && xff.length ? xff[xff.length - 1] : String(req.socket.remoteAddress || '');
};
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some((t) => now - t < 15 * 60e3)) hits.delete(k); }, 5 * 60e3).unref();
function rateOk(key, max, windowMs) {
  const now = Date.now(), arr = (hits.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now); hits.set(key, arr);
  return arr.length <= max;
}

// ---------------- HTTP ----------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const SEC_HEADERS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Permissions-Policy': 'camera=(self), geolocation=(), microphone=()', 'Cross-Origin-Opener-Policy': 'same-origin' };
const CSP_APP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://tile.openstreetmap.org; connect-src 'self'; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";
const CSP_PITCH = CSP_APP.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'");
function secHeaders(req, extra = {}) {
  const h = { ...SEC_HEADERS, ...extra };
  if (req.headers['x-forwarded-proto'] === 'https') h['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  return h;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 1e6) { reject(Object.assign(new Error('Prevelik zahtjev'), { code: 413 })); req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch { reject(Object.assign(new Error('Neispravan JSON'), { code: 400 })); } });
  });
}

// Nativna aplikacija (iPhone/Android) zove API s ovih adresa. Ništa drugo ne dobiva CORS.
const APP_ORIGINS = new Set((process.env.DEKOD_APP_ORIGINS || 'capacitor://localhost,https://localhost,http://localhost').split(',').map((x) => x.trim()));

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const origin = req.headers.origin;
  if (origin && APP_ORIGINS.has(origin) && url.pathname.startsWith('/api/')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  }
  try {
    if (url.pathname === '/api/stream') {
      const s = auth(req);
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('retry: 3000\n\n');
      const c = { res, role: s.role, subject: s.subject };
      clients.add(c);
      const ping = setInterval(() => {
        res.write(': ping\n\n');
        if (s.role === 'team') D.run('UPDATE team SET last_seen=? WHERE id=?', Date.now(), s.subject);
      }, 25e3);
      if (s.role === 'team') { D.run('UPDATE team SET last_seen=? WHERE id=?', Date.now(), s.subject); emit(toRole('team'), 'presence', {}); }
      req.on('close', () => { clients.delete(c); clearInterval(ping); });
      return;
    }
    if (url.pathname === '/api/ai/chat' && req.method === 'POST') {
      const s = auth(req, 'student');
      if (!rateOk('ai:' + s.subject, 30, 10 * 60e3)) throw Object.assign(new Error('Previše pitanja. Pokušaj za nekoliko minuta.'), { code: 429 });
      const body = await readBody(req);
      return AI.chat(req, res, { messages: body.messages, student: studentView(s.subject) });
    }
    if (url.pathname.startsWith('/api/')) {
      // Cijeli kampus često izlazi na internet s ISTE IP adrese, pa je opće ograničenje široko,
      // a pogađanje PIN-a (referada, skener, tim) usko: 10 pokušaja po IP-u i cilju u 10 minuta.
      if (url.pathname.startsWith('/api/auth/') && !rateOk('auth:' + clientIp(req), 600, 10 * 60e3)) throw Object.assign(new Error('Previše pokušaja prijave. Pričekaj 10 minuta.'), { code: 429 });
      if (['/api/auth/admin', '/api/auth/verifier', '/api/auth/team'].includes(url.pathname)) {
        const peek = await readBody(req).catch(() => ({}));
        req._body = peek;
        if (!rateOk(`pin:${url.pathname}:${peek.id || peek.deviceId || 'admin'}:${clientIp(req)}`, DEMO ? 60 : 10, 10 * 60e3)) throw Object.assign(new Error('Previše pogrešnih PIN-ova. Pričekaj 10 minuta.'), { code: 429 });
      }
      const fn = routes[req.method + ' ' + url.pathname];
      if (!fn) throw Object.assign(new Error('Nema rute'), { code: 404 });
      const body = req._body || (req.method === 'POST' ? await readBody(req) : {});
      const out = await fn({ req, body, url });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...secHeaders(req) });
      return res.end(JSON.stringify(out));
    }
    // hq.<domena> otvara ravno timsku ploču
    if (String(req.headers.host || '').startsWith('hq.') && url.pathname === '/') { res.writeHead(302, { Location: '/hq' }); return res.end(); }
    // produkcija: posluži izgrađeni web (web/dist), SPA fallback na index.html
    let p = path.normalize(path.join(DIST, url.pathname));
    if (!p.startsWith(DIST)) throw Object.assign(new Error('zabranjeno'), { code: 403 });
    if (fs.existsSync(p) && fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, 'index.html'))) p = path.join(p, 'index.html');
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html');
    if (!fs.existsSync(p)) { res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Dekod API radi. Web: cd web && npm run dev'); }
    const ext = path.extname(p);
    const cache = ext === '.html' || p.endsWith('sw.js') ? 'no-cache' : p.includes(`${path.sep}assets${path.sep}`) ? 'public, max-age=31536000, immutable' : 'public, max-age=3600';
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': cache, ...secHeaders(req, ext === '.html' ? { 'Content-Security-Policy': p.includes(`${path.sep}pitch${path.sep}`) ? CSP_PITCH : CSP_APP } : {}) });
    fs.createReadStream(p).pipe(res);
  } catch (e) {
    res.writeHead(e.code && e.code >= 400 && e.code < 600 ? e.code : 400, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: e.message }));
  }
}).on('error', (e) => {
  if (e.code === 'EADDRINUSE') { console.log(`\nMoj SUM već radi na http://localhost:${PORT} — samo ga otvori (ili ugasi drugi proces: lsof -ti:${PORT} | xargs kill).\n`); process.exit(0); }
  throw e;
}).listen(PORT, () => console.log(`Moj SUM → http://localhost:${PORT}${DEMO ? ' (demo način)' : ''}`));
