// Baza podataka (SQLite ugrađen u Node 22, bez instalacije).
// U produkciji: PostgreSQL. Shema je ista, mijenja se samo driver.
const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const FILE = process.env.DEKOD_DB || path.join(__dirname, 'data', 'dekod.db');
fs.mkdirSync(path.dirname(FILE), { recursive: true });

let db = open();

function open() {
  const d = new DatabaseSync(FILE);
  d.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;');
  return d;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS faculties (id TEXT PRIMARY KEY, naziv TEXT, kratica TEXT, lokacija TEXT);
CREATE TABLE IF NOT EXISTS students (
  id INTEGER PRIMARY KEY, jmbag TEXT UNIQUE, email TEXT UNIQUE, ime TEXT, prezime TEXT,
  datum_rodjenja TEXT, fakultet_id TEXT REFERENCES faculties(id), studij TEXT, godina INTEGER,
  status TEXT DEFAULT 'aktivan', pravo_subvencija INTEGER DEFAULT 1, obroka_mjesecno INTEGER DEFAULT 30,
  created TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS otp (email TEXT PRIMARY KEY, code TEXT, expires INTEGER, tries INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, role TEXT, subject TEXT, created INTEGER, expires INTEGER);
CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, student_id INTEGER REFERENCES students(id), public_jwk TEXT, naziv TEXT, created TEXT DEFAULT (datetime('now')), active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS credentials (cred_hash TEXT PRIMARY KEY, student_id INTEGER, device_id TEXT, issued TEXT DEFAULT (datetime('now')), expires TEXT, revoked INTEGER DEFAULT 0, revoked_reason TEXT);
CREATE TABLE IF NOT EXISTS courses (id INTEGER PRIMARY KEY, fakultet_id TEXT, studij TEXT, godina INTEGER, semestar INTEGER, naziv TEXT, ects INTEGER, nastavnik TEXT);
CREATE TABLE IF NOT EXISTS schedule (id INTEGER PRIMARY KEY, course_id INTEGER REFERENCES courses(id), dan INTEGER, od TEXT, do TEXT, dvorana TEXT, tip TEXT);
CREATE TABLE IF NOT EXISTS exams (id INTEGER PRIMARY KEY, course_id INTEGER REFERENCES courses(id), vrsta TEXT, datum TEXT, vrijeme TEXT, dvorana TEXT, prijave_do TEXT);
CREATE TABLE IF NOT EXISTS exam_registrations (student_id INTEGER, exam_id INTEGER, created TEXT DEFAULT (datetime('now')), PRIMARY KEY (student_id, exam_id));
CREATE TABLE IF NOT EXISTS grades (student_id INTEGER, course_id INTEGER, ocjena INTEGER, datum TEXT, PRIMARY KEY (student_id, course_id));
CREATE TABLE IF NOT EXISTS notices (id INTEGER PRIMARY KEY, fakultet_id TEXT, naslov TEXT, tekst TEXT, kategorija TEXT, autor TEXT, created TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS menu (datum TEXT, obrok TEXT, jelo TEXT, cijena_puna REAL, cijena_subv REAL, PRIMARY KEY (datum, obrok, jelo));
CREATE TABLE IF NOT EXISTS meals (id INTEGER PRIMARY KEY, student_id INTEGER, lokacija TEXT, ts TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS loans (id INTEGER PRIMARY KEY, student_id INTEGER, naslov TEXT, autor TEXT, posudjeno TEXT, rok TEXT, vraceno INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, naziv TEXT, datum TEXT, mjesto TEXT, opis TEXT, organizator TEXT);
CREATE TABLE IF NOT EXISTS event_badges (student_id INTEGER, event_id INTEGER, ts TEXT DEFAULT (datetime('now')), hash TEXT, PRIMARY KEY (student_id, event_id));
CREATE TABLE IF NOT EXISTS partners (id INTEGER PRIMARY KEY, naziv TEXT, kategorija TEXT, popust TEXT, adresa TEXT, profil TEXT);
CREATE TABLE IF NOT EXISTS verifier_devices (id TEXT PRIMARY KEY, naziv TEXT, profil TEXT, lokacija TEXT, pin TEXT);
CREATE TABLE IF NOT EXISTS presentations (token TEXT PRIMARY KEY, code TEXT UNIQUE, student_id INTEGER, profil TEXT, nonce TEXT, payload TEXT, created INTEGER, expires INTEGER, used INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS verifications (id INTEGER PRIMARY KEY, ts TEXT DEFAULT (datetime('now')), device_id TEXT, profil TEXT, ok INTEGER, razlog TEXT);
CREATE TABLE IF NOT EXISTS ledger (n INTEGER PRIMARY KEY, ts TEXT, type TEXT, data TEXT, prev TEXT, hash TEXT);
CREATE TABLE IF NOT EXISTS issuer_keys (did TEXT PRIMARY KEY, naziv TEXT, public_jwk TEXT, private_pem TEXT, active INTEGER DEFAULT 1, created TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS guide_progress (student_id INTEGER, item_id TEXT, PRIMARY KEY (student_id, item_id));
-- Dekod HQ: timski rad i praćenje uživo
CREATE TABLE IF NOT EXISTS team (id TEXT PRIMARY KEY, ime TEXT, uloga TEXT, boja TEXT, pin TEXT, last_seen INTEGER);
CREATE TABLE IF NOT EXISTS tasks (id INTEGER PRIMARY KEY, naslov TEXT, opis TEXT, podrucje TEXT, owner TEXT, status TEXT DEFAULT 'todo', prioritet INTEGER DEFAULT 2, rok TEXT, updated INTEGER);
CREATE TABLE IF NOT EXISTS activity (id INTEGER PRIMARY KEY, ts INTEGER, who TEXT, kind TEXT, text TEXT, ref TEXT);
`;

function init() {
  db.exec(SCHEMA);
  const n = db.prepare('SELECT COUNT(*) c FROM faculties').get().c;
  if (!n) require('./seed').seed(db);
  if (!db.prepare('SELECT COUNT(*) c FROM team').get().c) require('./seed').seedTeam(db);
}

function reset() {
  db.close();
  for (const f of [FILE, FILE + '-wal', FILE + '-shm']) try { fs.unlinkSync(f); } catch {}
  db = open();
  init();
}

module.exports = {
  get db() { return db; },
  init,
  reset,
  all: (sql, ...a) => db.prepare(sql).all(...a),
  get: (sql, ...a) => db.prepare(sql).get(...a),
  run: (sql, ...a) => db.prepare(sql).run(...a),
};
