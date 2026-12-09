// Punomoć za AI agenta.
// Student iz svoje iskaznice izdaje agentu ograničenu punomoć: što smije, do kojeg iznosa i do kada.
// Punomoć potpisuje KLJUČ STUDENTOVOG MOBITELA (isti koji potpisuje dijeljenje iskaznice), pa je ni server ni
// agent ne mogu sami izmisliti ni proširiti. Agent dobiva samo token punomoći, nikad studentov ključ ni prijavu.
// Na lanac idu samo otisci: izdavanje i opoziv punomoći, bez imena i iznosa.
const crypto = require('crypto');

const TIM = require('./tim');
const ACTIONS = {
  prijava_ispita: { label: 'Prijava ispita', placa: false },
  placanje_menze: { label: 'Plaćanje u menzi', placa: true },
  slanje_molbe: { label: 'Slanje molbe u moje ime', placa: false },
};
// "Spoji dvije točke": svaka poslana molba ide i na webhook (Make, Zapier, n8n), npr. u mail ili tablicu referade.
const WEBHOOK = process.env.MOLBE_WEBHOOK_URL || '';
const CIJENA_OBROKA = 2; // KM, subvencionirani ručak (demo)

module.exports = function agentRoutes({ D, W, auth, studentView, examsFor, emit, toStudent, today, nowLocal }) {
  // tablice se (ponovno) stvaraju i nakon reseta demo baze
  const ensure = () => D.db.exec(`
    CREATE TABLE IF NOT EXISTS mandates (id TEXT PRIMARY KEY, student_id INTEGER, hash TEXT, payload TEXT, signature TEXT,
      agent_token TEXT UNIQUE, spent REAL DEFAULT 0, status TEXT DEFAULT 'aktivna', created INTEGER, revoked_at INTEGER);
    CREATE TABLE IF NOT EXISTS mandate_actions (id INTEGER PRIMARY KEY, mandate_id TEXT, ts INTEGER, action TEXT,
      detail TEXT, amount REAL, ok INTEGER, reason TEXT);
    CREATE TABLE IF NOT EXISTS zahtjevi (id TEXT PRIMARY KEY, student_id INTEGER, mandate_id TEXT, mandate_hash TEXT, vrsta TEXT,
      primatelj TEXT, tekst TEXT, status TEXT, ts INTEGER, rijeseno INTEGER);`);
  ensure();

  const rnd = (n = 18) => crypto.randomBytes(n).toString('base64url');
  const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
  const fail = (msg, code = 400) => Object.assign(new Error(msg), { code });

  // ---------- prijedlog punomoći iz rečenice (radi i bez AI ključa) ----------
  function proposal(text, sid) {
    const t = String(text || '').toLowerCase();
    const actions = [];
    const s = studentView(sid);
    if (/ispit|kolokvij|prijav/.test(t)) {
      const predmeti = [...new Set(examsFor(s).map((e) => e.naziv))];
      const predmet = predmeti.find((p) => t.includes(p.toLowerCase().split(' ')[0].slice(0, 6))) || null;
      actions.push({ id: 'prijava_ispita', label: ACTIONS.prijava_ispita.label, predmet, detail: predmet ? `samo ${predmet}` : 'bilo koji moj predmet' });
    }
    if (/menz|ruč|ruc|obrok|jel/.test(t)) actions.push({ id: 'placanje_menze', label: ACTIONS.placanje_menze.label, detail: `obrok ${CIJENA_OBROKA.toFixed(2)} KM` });
    const o = TIM.obrazac(t);
    if (o) actions.push({ id: 'slanje_molbe', label: ACTIONS.slanje_molbe.label, predmet: o.naziv, detail: `samo: ${o.naziv} (${o.tko})` });
    if (!actions.length) throw fail('Ne znam koju radnju želiš dati agentu. Probaj: "Pošalji referadi molbu za potvrdu o statusu studenta" ili "Prijavi mi ispit iz Matematike i plaćaj ručak u menzi ovaj tjedan."');

    const km = t.match(/(\d+(?:[.,]\d+)?)\s*km/);
    const limitKM = actions.some((a) => ACTIONS[a.id].placa) ? (km ? Number(km[1].replace(',', '.')) : 10) : 0;

    // rok: "danas" → večeras, "tjedan"/"petak" → petak 18:00, "mjesec" → 30 dana, inače 7 dana (po vremenu u Mostaru)
    const now = new Date();
    let expires;
    if (/danas/.test(t)) expires = endOfLocalDay(now, 0);
    else if (/tjed|petak/.test(t)) expires = fridayEvening(now);
    else if (/mjesec/.test(t)) expires = new Date(now.getTime() + 30 * 864e5);
    else expires = new Date(now.getTime() + 7 * 864e5);

    return { agent: 'SUM AI pomoćnik', actions, limitKM, expires: expires.toISOString() };
  }
  function localParts(d) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sarajevo', weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]));
    return { dow: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1, hour: Number(p.hour) };
  }
  // približno: dovoljno točno za rok punomoći (vremenska zona Mostar = UTC+1 zimi)
  function endOfLocalDay(d, plusDays) { const x = new Date(d.getTime() + plusDays * 864e5); x.setUTCHours(22, 59, 0, 0); return x; }
  function fridayEvening(d) {
    const { dow, hour } = localParts(d);
    let add = (5 - dow + 7) % 7;
    if (add === 0 && hour >= 18) add = 7;
    const x = new Date(d.getTime() + add * 864e5); x.setUTCHours(17, 0, 0, 0); return x; // 18:00 u Mostaru
  }

  // ---------- kanonski zapis punomoći (isti redoslijed polja na mobitelu i serveru) ----------
  const canon = (p) => JSON.stringify({ v: 1, owner: p.owner, agent: p.agent, actions: p.actions.map((a) => ({ id: a.id, predmet: a.predmet || null })), limitKM: p.limitKM, expires: p.expires, nonce: p.nonce });

  function verifySignature(m, sid) {
    const dev = D.get('SELECT public_jwk FROM devices WHERE student_id=? AND active=1 ORDER BY created DESC LIMIT 1', sid);
    if (!dev) return false;
    try {
      return crypto.verify('sha256', Buffer.from(canon(JSON.parse(m.payload))),
        { key: crypto.createPublicKey({ key: JSON.parse(dev.public_jwk), format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(m.signature, 'base64url'));
    } catch { return false; }
  }
  const onChain = (type, hash) => !!D.get(`SELECT 1 FROM ledger WHERE type=? AND json_extract(data,'$.hash')=?`, type, hash);

  function view(m) {
    const p = JSON.parse(m.payload);
    return {
      id: m.id, status: m.status, spent: m.spent, limitKM: p.limitKM, expires: p.expires, agent: p.agent, created: m.created, revoked_at: m.revoked_at, hash: m.hash,
      istekla: new Date(p.expires).getTime() < Date.now(),
      actions: p.actions.map((a) => ({ ...a, label: ACTIONS[a.id]?.label || a.id })),
      log: D.all('SELECT * FROM mandate_actions WHERE mandate_id=? ORDER BY id DESC LIMIT 30', m.id),
    };
  }

  // ---------- jedina vrata kroz koja agent smije djelovati ----------
  function act(m, { action, amountKM = 0, predmet, razlog }) {
    const steps = [];
    const step = (ok, title) => steps.push({ ok: !!ok, title });
    const p = JSON.parse(m.payload);
    const cred = D.get('SELECT * FROM credentials WHERE cred_hash=?', p.owner);

    step(verifySignature(m, m.student_id), 'Punomoć je potpisao vlasnik (ključ mobitela)');
    step(cred && !cred.revoked, 'Iskaznica vlasnika vrijedi');
    step(onChain('IZDAVANJE_PUNOMOCI', m.hash), 'Punomoć je zapisana na lancu');
    step(m.status === 'aktivna' && !onChain('OPOZIV_PUNOMOCI', m.hash), m.status === 'aktivna' ? 'Punomoć nije opozvana' : 'Punomoć je OPOZVANA');
    step(new Date(p.expires).getTime() > Date.now(), 'Punomoć nije istekla');
    const dozvoljena = p.actions.find((a) => a.id === action);
    step(dozvoljena, dozvoljena ? `Radnja je dopuštena: ${ACTIONS[action].label}` : `Radnja NIJE dopuštena: ${ACTIONS[action]?.label || action}`);
    const iznos = Number(amountKM) || 0;
    step(m.spent + iznos <= p.limitKM + 1e-9, `Limit: ${(m.spent + iznos).toFixed(2)} od ${p.limitKM.toFixed(2)} KM`);

    let ok = steps.every((s) => s.ok);
    let detail = ACTIONS[action]?.label || action;
    if (ok && action === 'prijava_ispita') {
      const want = (predmet || dozvoljena.predmet || '').toLowerCase();
      const s = studentView(m.student_id);
      const svi = examsFor(s).filter((e) => (!want || e.naziv.toLowerCase().includes(want)) && e.prijave_do >= today());
      const ex = svi.find((e) => !e.prijavljen);
      const vec = svi.find((e) => e.prijavljen);
      if (!ex && vec) detail = `Već si prijavljen: ${vec.naziv}, ${vec.datum}`;
      else if (!ex) { ok = false; steps.push({ ok: false, title: 'Nema otvorene prijave za taj predmet' }); }
      else {
        D.run('INSERT OR IGNORE INTO exam_registrations (student_id,exam_id) VALUES (?,?)', m.student_id, ex.id);
        detail = `Prijavljen ${ex.vrsta}: ${ex.naziv}, ${ex.datum}`;
      }
    }
    if (ok && action === 'placanje_menze') {
      const st = studentView(m.student_id);
      if (st.obroka.ukupno > 0 && st.obroka.preostalo <= 0) { ok = false; steps.push({ ok: false, title: 'Nema preostalih subvencioniranih obroka' }); }
      else {
        const meal = D.run('INSERT INTO meals (student_id,lokacija,ts) VALUES (?,?,?)', m.student_id, 'Menza (platio agent)', nowLocal());
        // Web3: na javni lanac ide otisak plaćanja vezan za punomoć (bez imena i iznosa po osobi)
        W.appendBlock('PLACANJE_MENZE', { punomoc: m.hash, racun: sha(m.hash + ':' + (meal?.lastInsertRowid ?? Date.now())) });
        D.run('UPDATE mandates SET spent=spent+? WHERE id=?', iznos, m.id);
        detail = `Plaćen obrok ${iznos.toFixed(2)} KM`;
      }
    }
    if (ok && action === 'slanje_molbe') {
      const naziv = dozvoljena.predmet;
      if (predmet && predmet !== naziv) { ok = false; steps.push({ ok: false, title: `Punomoć vrijedi samo za: ${naziv}` }); }
      else {
        const ob = TIM.OBRASCI_DEMO.find((x) => x.naziv === naziv) || { id: 'potvrda_statusa', naziv, tko: 'referada' };
        const s = studentView(m.student_id);
        const tekst = TIM.sastaviMolbu(ob, s, razlog);
        const id = rnd(6);
        // Web3: otisak dokumenta ide na lanac, pa referada (ili bilo tko) može provjeriti da molba nije mijenjana
        W.appendBlock('MOLBA_POSLANA', { punomoc: m.hash, dokument: sha(tekst) });
        D.run('INSERT INTO zahtjevi (id,student_id,mandate_id,mandate_hash,vrsta,primatelj,tekst,status,ts) VALUES (?,?,?,?,?,?,?,?,?)', id, m.student_id, m.id, m.hash, naziv, ob.tko, tekst, 'poslano', Date.now());
        detail = `Molba poslana (${ob.tko}): ${naziv}`;
        emit((c) => c.role === 'admin', 'zahtjev', { id });
        if (WEBHOOK) fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, vrsta: naziv, primatelj: ob.tko, student: `${s.ime} ${s.prezime}`, jmbag: s.jmbag, tekst, punomoc: m.hash, ts: new Date().toISOString() }) }).catch(() => {});
      }
    }
    const reason = ok ? null : (steps.find((s) => !s.ok) || {}).title;
    D.run('INSERT INTO mandate_actions (mandate_id,ts,action,detail,amount,ok,reason) VALUES (?,?,?,?,?,?,?)', m.id, Date.now(), action, ok ? detail : (ACTIONS[action]?.label || action), iznos, ok ? 1 : 0, reason);
    emit(toStudent(m.student_id), 'agent', { ok, detail: ok ? detail : reason });
    return { ok, steps, detail: ok ? detail : reason };
  }

  const mine = (id, sid) => {
    const m = D.get('SELECT * FROM mandates WHERE id=? AND student_id=?', id, sid);
    if (!m) throw fail('Punomoć ne postoji', 404);
    return m;
  };

  return {
    'POST /api/agent/propose': ({ req, body }) => {
      ensure();
      const sid = auth(req, 'student').subject;
      const cred = D.get('SELECT cred_hash FROM credentials WHERE student_id=? AND revoked=0 ORDER BY issued DESC LIMIT 1', sid);
      if (!cred) throw fail('Prvo aktiviraj iskaznicu na ovom mobitelu');
      return { ...proposal(String(body.text || '').slice(0, 500), sid), owner: cred.cred_hash, nonce: rnd(12) };
    },

    'POST /api/agent/mandate': ({ req, body }) => {
      ensure();
      const sid = auth(req, 'student').subject;
      const p = body.payload || {};
      if (!Array.isArray(p.actions) || !p.actions.length || p.actions.some((a) => !ACTIONS[a.id])) throw fail('Neispravne radnje');
      if (!(p.limitKM >= 0 && p.limitKM <= 200)) throw fail('Limit mora biti između 0 i 200 KM');
      const exp = new Date(p.expires).getTime();
      if (!(exp > Date.now() && exp < Date.now() + 31 * 864e5)) throw fail('Rok mora biti u sljedećih 30 dana');
      const cred = D.get('SELECT * FROM credentials WHERE cred_hash=? AND student_id=? AND revoked=0', p.owner, sid);
      if (!cred) throw fail('Punomoć se može izdati samo iz tvoje važeće iskaznice');
      const payload = canon(p);
      const m = { id: rnd(9), student_id: sid, payload, signature: String(body.signature || '') };
      if (!verifySignature(m, sid)) throw fail('Potpis mobitela nije ispravan', 401);
      m.hash = sha(payload + '.' + m.signature);
      // jedna aktivna punomoć po agentu: stara se opoziva
      for (const old of D.all("SELECT * FROM mandates WHERE student_id=? AND status='aktivna'", sid)) {
        D.run("UPDATE mandates SET status='opozvana', revoked_at=? WHERE id=?", Date.now(), old.id);
        W.appendBlock('OPOZIV_PUNOMOCI', { hash: old.hash });
      }
      const agentToken = rnd(24);
      D.run('INSERT INTO mandates (id,student_id,hash,payload,signature,agent_token,created) VALUES (?,?,?,?,?,?,?)', m.id, sid, m.hash, payload, m.signature, agentToken, Date.now());
      W.appendBlock('IZDAVANJE_PUNOMOCI', { hash: m.hash });
      return { ...view(D.get('SELECT * FROM mandates WHERE id=?', m.id)), agentToken };
    },

    'GET /api/agent': ({ req }) => {
      ensure();
      const sid = auth(req, 'student').subject;
      return D.all('SELECT * FROM mandates WHERE student_id=? ORDER BY created DESC LIMIT 5', sid).map(view);
    },

    // Demo: agent (SUM AI) izvrši zadatke iz punomoći. U stvarnosti agent zove /api/agent/act sa svojim tokenom.
    'POST /api/agent/run': ({ req, body }) => {
      ensure();
      const sid = auth(req, 'student').subject;
      const m = mine(body.id, sid);
      const p = JSON.parse(m.payload);
      const out = [];
      if (body.test === 'preko_limita') out.push(act(m, { action: 'placanje_menze', amountKM: 50 }));
      else if (body.test === 'nedopusteno') {
        const imaMolbu = p.actions.some((a) => a.id === 'slanje_molbe');
        out.push(imaMolbu && p.actions.some((a) => a.id === 'prijava_ispita') ? act(m, { action: 'placanje_menze', amountKM: 2 })
          : imaMolbu ? act(m, { action: 'slanje_molbe', predmet: 'Zahtjev za ispis sa studija' }) : act(m, { action: 'prijava_ispita' }));
      }
      else for (const a of p.actions) {
        const fresh = D.get('SELECT * FROM mandates WHERE id=?', m.id);
        out.push(act(fresh, { action: a.id, amountKM: a.id === 'placanje_menze' ? CIJENA_OBROKA : 0, predmet: a.predmet, razlog: body.razlog }));
      }
      return { rezultati: out, punomoc: view(D.get('SELECT * FROM mandates WHERE id=?', m.id)) };
    },

    // Vrata za vanjskog agenta: dovoljan je token punomoći, nikakva studentova prijava.
    'POST /api/agent/act': ({ body }) => {
      ensure();
      const m = D.get('SELECT * FROM mandates WHERE agent_token=?', String(body.mandateToken || ''));
      if (!m) throw fail('Nepoznata punomoć', 401);
      return act(m, { action: String(body.action || ''), amountKM: Number(body.amountKM) || 0, predmet: body.predmet });
    },

    // Referada: molbe koje su agenti poslali, s provjerom punomoći uživo (potpis, lanac, opoziv, opseg)
    'GET /api/admin/zahtjevi': ({ req }) => {
      ensure(); auth(req, 'admin');
      return D.all('SELECT z.*, s.ime, s.prezime FROM zahtjevi z LEFT JOIN students s ON s.id=z.student_id ORDER BY z.ts DESC LIMIT 30').map((z) => {
        const m = D.get('SELECT * FROM mandates WHERE id=?', z.mandate_id);
        const p = m ? JSON.parse(m.payload) : null;
        const provjera = m ? [
          { ok: verifySignature(m, m.student_id), title: 'Potpisao student (ključ mobitela)' },
          { ok: onChain('IZDAVANJE_PUNOMOCI', m.hash), title: 'Punomoć je na javnom lancu' },
          { ok: m.status === 'aktivna' && !onChain('OPOZIV_PUNOMOCI', m.hash), title: m.status === 'aktivna' ? 'Nije opozvana' : 'OPOZVANA' },
          { ok: p.actions.some((a) => a.id === 'slanje_molbe' && a.predmet === z.vrsta), title: `Vrijedi baš za: ${z.vrsta}` },
        ] : [{ ok: false, title: 'Punomoć ne postoji' }];
        return { ...z, provjera, vrijedi: provjera.every((x) => x.ok) };
      });
    },
    'POST /api/admin/zahtjevi/rijesi': ({ req, body }) => {
      ensure(); auth(req, 'admin');
      const z = D.get('SELECT * FROM zahtjevi WHERE id=?', String(body.id || ''));
      if (!z) throw fail('Nema te molbe', 404);
      D.run("UPDATE zahtjevi SET status='riješeno', rijeseno=? WHERE id=?", Date.now(), z.id);
      emit(toStudent(z.student_id), 'agent', { ok: true, detail: `Referada je riješila: ${z.vrsta}` });
      return { ok: true };
    },
    'GET /api/agent/zahtjevi': ({ req }) => {
      ensure();
      const sid = auth(req, 'student').subject;
      return D.all('SELECT id,vrsta,primatelj,tekst,status,ts FROM zahtjevi WHERE student_id=? ORDER BY ts DESC LIMIT 10', sid);
    },

    'POST /api/agent/revoke': ({ req, body }) => {
      ensure();
      const sid = auth(req, 'student').subject;
      const m = mine(body.id, sid);
      if (m.status !== 'opozvana') {
        D.run("UPDATE mandates SET status='opozvana', revoked_at=? WHERE id=?", Date.now(), m.id);
        W.appendBlock('OPOZIV_PUNOMOCI', { hash: m.hash });
      }
      return view(D.get('SELECT * FROM mandates WHERE id=?', m.id));
    },
  };
};
