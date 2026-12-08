// Kriptografija iskaznice: izdavanje (sveučilište), provjera (menza, knjižnica, partner), lanac (javni zapis).
// Model je isti kao EU digitalni novčanik (EUDI): izdavatelj → nositelj → provjeritelj, SD-JWT selektivno otkrivanje.
const crypto = require('crypto');
const D = require('./db');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const b64u = (b) => Buffer.from(b).toString('base64url');

// Tko smije tražiti što. Provjeritelj NE može tražiti više od svog profila.
const PROFILES = {
  menza: { naziv: 'Studentska menza', svrha: 'Subvencionirani obrok', claims: ['status_aktivan', 'pravo_subvencija'] },
  knjiznica: { naziv: 'Sveučilišna knjižnica', svrha: 'Posudba i ulaz u čitaonicu', claims: ['ime', 'prezime', 'jmbag', 'status_aktivan'] },
  popust: { naziv: 'Studentski popust', svrha: 'Popust kod partnera', claims: ['status_aktivan', 'mladji_od_26'] },
  ulaz18: { naziv: 'Ulaz 18+', svrha: 'Provjera punoljetnosti', claims: ['stariji_od_18'] },
  dogadjaj: { naziv: 'Prijava na događaj', svrha: 'Potvrda o sudjelovanju', claims: ['status_aktivan', 'fakultet'] },
};

const LABELS = {
  ime: 'Ime', prezime: 'Prezime', jmbag: 'JMBAG', fakultet: 'Fakultet', studij: 'Studij', godina_studija: 'Godina studija',
  datum_rodjenja: 'Datum rođenja', status_aktivan: 'Aktivan student', pravo_subvencija: 'Pravo na subvenciju prehrane',
  stariji_od_18: 'Stariji od 18', mladji_od_26: 'Mlađi od 26',
};

function ageOn(dob, date = new Date()) {
  const d = new Date(dob);
  let a = date.getFullYear() - d.getFullYear();
  const m = date.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && date.getDate() < d.getDate())) a--;
  return a;
}

// ---------- lanac (lokalni hash-lanac; ista logika kao contracts/StudentCredentialRegistry.sol) ----------
function appendBlock(type, data) {
  const last = D.get('SELECT * FROM ledger ORDER BY n DESC LIMIT 1');
  const n = last ? last.n + 1 : 0;
  const block = { n, ts: new Date().toISOString(), type, data, prev: last ? last.hash : '0'.repeat(64) };
  block.hash = sha256(JSON.stringify(block));
  D.run('INSERT INTO ledger VALUES (?,?,?,?,?,?)', n, block.ts, type, JSON.stringify(data), block.prev, block.hash);
  return block;
}
const ledger = (limit = 50) => D.all('SELECT * FROM ledger ORDER BY n DESC LIMIT ?', limit).map((b) => ({ ...b, data: JSON.parse(b.data) }));
function verifyChain() {
  let prev = '0'.repeat(64);
  for (const b of D.all('SELECT * FROM ledger ORDER BY n')) {
    const h = sha256(JSON.stringify({ n: b.n, ts: b.ts, type: b.type, data: JSON.parse(b.data), prev: b.prev }));
    if (b.prev !== prev || h !== b.hash) return { ok: false, brokenAt: b.n };
    prev = b.hash;
  }
  return { ok: true };
}
const isRevokedOnChain = (credHash) => !!D.get("SELECT 1 FROM ledger WHERE type='OPOZIV' AND json_extract(data,'$.credHash')=?", credHash);

// ---------- ključ izdavatelja ----------
function issuerKey() {
  let k = D.get('SELECT * FROM issuer_keys WHERE active=1');
  if (k) return k;
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const pub = publicKey.export({ format: 'jwk' });
  const did = 'did:web:sum.ba:dekod:' + sha256(pub.x).slice(0, 12);
  D.run('INSERT INTO issuer_keys (did,naziv,public_jwk,private_pem) VALUES (?,?,?,?)', did, 'Sveučilište u Mostaru', JSON.stringify(pub), privateKey.export({ format: 'pem', type: 'pkcs8' }));
  appendBlock('REGISTRACIJA_IZDAVATELJA', { did, naziv: 'Sveučilište u Mostaru', kljuc: sha256(JSON.stringify(pub)) });
  return D.get('SELECT * FROM issuer_keys WHERE active=1');
}

// ---------- izdavanje ----------
function issueFor(studentId, deviceId, holderJwk) {
  const s = D.get('SELECT s.*, f.naziv fakultet FROM students s JOIN faculties f ON f.id=s.fakultet_id WHERE s.id=?', studentId);
  if (!s) throw new Error('Student ne postoji');
  if (s.status !== 'aktivan') throw new Error('Student nema aktivan status');
  const key = issuerKey();
  const age = ageOn(s.datum_rodjenja);
  const claims = {
    ime: s.ime, prezime: s.prezime, jmbag: s.jmbag, fakultet: s.fakultet, studij: s.studij, godina_studija: s.godina,
    datum_rodjenja: s.datum_rodjenja, status_aktivan: true, pravo_subvencija: !!s.pravo_subvencija,
    stariji_od_18: age >= 18, mladji_od_26: age < 26,
  };
  const disclosures = Object.entries(claims).map(([name, value]) => {
    const salt = b64u(crypto.randomBytes(16));
    return { salt, name, value, digest: sha256(`${salt}|${name}|${JSON.stringify(value)}`) };
  });
  const now = Math.floor(Date.now() / 1000);
  const exp = Math.floor(new Date('2027-09-30T23:59:59Z').getTime() / 1000); // do kraja akademske godine
  const payload = { vct: 'https://sum.ba/vct/studentska-iskaznica', iss: key.did, iat: now, exp, cnf: { jwk: holderJwk }, _sd: disclosures.map((d) => d.digest).sort() };
  const header = { alg: 'EdDSA', typ: 'vc+sd-jwt' };
  const input = JSON.stringify(header) + '.' + JSON.stringify(payload);
  const signature = b64u(crypto.sign(null, Buffer.from(input), crypto.createPrivateKey(key.private_pem)));
  const credHash = sha256(input + '.' + signature);

  // stara iskaznica na drugom uređaju se opoziva (izgubljen mobitel, novi uređaj)
  for (const old of D.all('SELECT cred_hash FROM credentials WHERE student_id=? AND revoked=0', studentId)) revoke(old.cred_hash, 'Izdana nova iskaznica na drugom uređaju');
  D.run('INSERT INTO credentials (cred_hash,student_id,device_id,expires) VALUES (?,?,?,?)', credHash, studentId, deviceId, new Date(exp * 1000).toISOString());
  appendBlock('IZDAVANJE', { ukupnoIzdano: D.get('SELECT COUNT(*) c FROM credentials').c });
  return { credential: { header, payload, signature }, disclosures, credHash, issuer: { did: key.did, naziv: key.naziv } };
}

function revoke(credHash, reason) {
  const c = D.get('SELECT * FROM credentials WHERE cred_hash=?', credHash);
  if (!c) throw new Error('Iskaznica ne postoji');
  if (c.revoked) return c;
  D.run('UPDATE credentials SET revoked=1, revoked_reason=? WHERE cred_hash=?', reason || 'Opozvano', credHash);
  appendBlock('OPOZIV', { credHash }); // na lanac ide samo hash, bez razloga i bez osobe
  return D.get('SELECT * FROM credentials WHERE cred_hash=?', credHash);
}

// ---------- provjera ----------
// presentation = { credential, disclosures:[{salt,name,value}], holderSignature }, nonce = jednokratni kod
function verifyPresentation({ presentation, nonce, profil, alreadyUsed }) {
  const steps = [];
  const step = (ok, title, detail) => steps.push({ ok: !!ok, title, detail });
  const P = PROFILES[profil];
  const { credential, disclosures = [], holderSignature } = presentation || {};
  const { header, payload, signature } = credential || {};
  const input = JSON.stringify(header) + '.' + JSON.stringify(payload);
  const credHash = sha256(input + '.' + signature);

  const key = D.get('SELECT * FROM issuer_keys WHERE did=?', payload?.iss);
  const onChain = !!D.get("SELECT 1 FROM ledger WHERE type='REGISTRACIJA_IZDAVATELJA' AND json_extract(data,'$.did')=?", payload?.iss);
  step(key && onChain, 'Izdavatelj je Sveučilište u Mostaru', 'ključ registriran na javnom lancu');

  let sigOk = false;
  try { sigOk = crypto.verify(null, Buffer.from(input), crypto.createPublicKey({ key: JSON.parse(key.public_jwk), format: 'jwk' }), Buffer.from(signature, 'base64url')); } catch {}
  step(sigOk, 'Potpis sveučilišta je ispravan', 'iskaznica nije mijenjana');

  step(payload?.exp > Date.now() / 1000, 'Iskaznica vrijedi', payload ? 'do ' + new Date(payload.exp * 1000).toLocaleDateString('hr-HR') : '');
  const revoked = isRevokedOnChain(credHash);
  step(!revoked, revoked ? 'Iskaznica je opozvana' : 'Iskaznica nije opozvana', 'registar opoziva na lancu');

  const revealed = {};
  let discOk = true;
  for (const d of disclosures) {
    if (!payload._sd.includes(sha256(`${d.salt}|${d.name}|${JSON.stringify(d.value)}`))) discOk = false;
    revealed[d.name] = d.value;
  }
  step(discOk && disclosures.length, 'Podaci odgovaraju potpisu', `${disclosures.length} otkriveno · ${(payload?._sd.length || 0) - disclosures.length} skriveno`);

  const exact = P.claims.every((c) => c in revealed) && Object.keys(revealed).every((c) => P.claims.includes(c));
  step(exact, 'Podijeljeno samo traženo', P.claims.map((c) => LABELS[c]).join(', '));

  let holderOk = false;
  try {
    const digests = disclosures.map((d) => sha256(`${d.salt}|${d.name}|${JSON.stringify(d.value)}`)).sort().join(',');
    holderOk = crypto.verify('sha256', Buffer.from(`${nonce}|${credHash}|${digests}`),
      { key: crypto.createPublicKey({ key: payload.cnf.jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(holderSignature, 'base64url'));
  } catch {}
  step(holderOk, 'Pokazuje je vlasnik', 'potpis ključem mobitela (Face ID / otisak)');
  step(!alreadyUsed, 'Kod je jednokratan', alreadyUsed ? 'već iskorišten — pokušaj ponovne upotrebe' : 'prvi put korišten');

  const ruleOk = P.claims.every((c) => revealed[c] !== false);
  step(ruleOk, 'Uvjet ispunjen', ruleOk ? P.svrha : 'ne ispunjava uvjet');

  return {
    ok: steps.every((s) => s.ok), steps, credHash,
    revealed: Object.entries(revealed).map(([k, v]) => ({ name: k, label: LABELS[k], value: v })),
    hidden: (payload?._sd.length || 0) - disclosures.length,
  };
}

module.exports = { PROFILES, LABELS, issueFor, revoke, verifyPresentation, ledger, verifyChain, issuerKey, appendBlock, sha256, b64u };
