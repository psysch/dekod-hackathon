// Početni (demo) podaci. Kad SUM da pristup, ovo zamjenjuje sinkronizacija iz ISS-a (vidi sum-integracija.js).
const crypto = require('crypto');
const { FACULTIES } = require('./content/sum');

const IMENA = ['Ana', 'Marko', 'Ivana', 'Luka', 'Petra', 'Ivan', 'Marija', 'Josip', 'Lucija', 'Mate', 'Katarina', 'Ante', 'Sara', 'Filip', 'Ema', 'Toni', 'Nika', 'Dario', 'Lea', 'Stipe'];
const PREZIMENA = ['Kovač', 'Marić', 'Zovko', 'Ćorić', 'Jurić', 'Bošnjak', 'Pavlović', 'Rozić', 'Soldo', 'Vidović', 'Knezović', 'Ramljak', 'Primorac', 'Bevanda', 'Musa', 'Galić'];

const pick = (a, i) => a[i % a.length];
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z]/g, '');

function seed(db) {
  const ins = (sql) => db.prepare(sql);
  const today = new Date();

  // fakulteti
  const fac = ins('INSERT INTO faculties (id,naziv,kratica,lokacija) VALUES (?,?,?,?)');
  for (const f of FACULTIES) fac.run(f.id, f.naziv, f.kratica, f.lokacija);

  // studenti: glavni demo student + generirani
  const st = ins('INSERT INTO students (jmbag,email,ime,prezime,datum_rodjenja,fakultet_id,studij,godina,pravo_subvencija,obroka_mjesecno) VALUES (?,?,?,?,?,?,?,?,?,?)');
  st.run('0036541297', 'ana.kovac@fsre.sum.ba', 'Ana', 'Kovač', '2007-05-14', 'fsre', 'Računarstvo', 1, 1, 30);
  st.run('0036541298', 'marko.zovko@ef.sum.ba', 'Marko', 'Zovko', '2003-02-02', 'ef', 'Poslovna ekonomija', 3, 0, 0);
  for (let i = 0; i < 120; i++) {
    const ime = pick(IMENA, i * 7 + 3), prez = pick(PREZIMENA, i * 5 + 1), f = FACULTIES[i % FACULTIES.length];
    const god = (i % 5) + 1;
    st.run(String(36541300 + i).padStart(10, '0'), `${slug(ime)}.${slug(prez)}${i}@${f.id}.sum.ba`, ime, prez,
      `${2007 - god + 1 - (i % 2)}-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
      f.id, f.primjerStudija || 'Preddiplomski studij', god, i % 3 ? 1 : 0, i % 3 ? 30 : 0);
  }

  // kolegiji i raspored (FSRE Računarstvo 1. godina = Anin raspored)
  const c = ins('INSERT INTO courses (fakultet_id,studij,godina,semestar,naziv,ects,nastavnik) VALUES (?,?,?,?,?,?,?)');
  const kolegiji = [
    ['Matematika I', 7, 'prof. dr. sc. M. Ivić'],
    ['Osnove elektrotehnike', 6, 'izv. prof. dr. sc. D. Bevanda'],
    ['Programiranje I', 6, 'doc. dr. sc. T. Marić'],
    ['Digitalna elektronika', 5, 'prof. dr. sc. S. Rozić'],
    ['Fizika I', 4, 'doc. dr. sc. I. Galić'],
    ['Engleski jezik I', 2, 'v. pred. A. Musa'],
  ];
  const ids = kolegiji.map(([n, e, p]) => c.run('fsre', 'Računarstvo', 1, 1, n, e, p).lastInsertRowid);
  const s = ins('INSERT INTO schedule (course_id,dan,od,do,dvorana,tip) VALUES (?,?,?,?,?,?)');
  const R = [
    [0, 1, '08:00', '10:00', 'A-101', 'Predavanje'], [0, 3, '10:00', '12:00', 'A-101', 'Vježbe'],
    [1, 1, '10:15', '12:00', 'A-205', 'Predavanje'], [1, 4, '08:00', '10:00', 'Lab E-2', 'Laboratorij'],
    [2, 2, '08:00', '10:00', 'A-101', 'Predavanje'], [2, 2, '12:00', '14:00', 'Lab R-1', 'Vježbe'],
    [3, 3, '12:15', '14:00', 'A-205', 'Predavanje'], [3, 5, '10:00', '12:00', 'Lab E-1', 'Laboratorij'],
    [4, 4, '12:00', '14:00', 'A-101', 'Predavanje'], [5, 5, '08:00', '09:30', 'B-12', 'Seminar'],
  ];
  for (const [k, d, od, doo, dv, t] of R) s.run(ids[k], d, od, doo, dv, t);

  // ispiti i kolokviji
  const e = ins('INSERT INTO exams (course_id,vrsta,datum,vrijeme,dvorana,prijave_do) VALUES (?,?,?,?,?,?)');
  const ex = [
    [0, 'Kolokvij 2', iso(addDays(today, 8)), '10:00', 'A-101'],
    [1, 'Kolokvij 2', iso(addDays(today, 12)), '12:00', 'A-205'],
    [2, 'Kolokvij 2', iso(addDays(today, 15)), '08:00', 'Lab R-1'],
    [0, 'Ispit · zimski rok', '2027-01-27', '09:00', 'Velika dvorana'],
    [1, 'Ispit · zimski rok', '2027-02-01', '09:00', 'Velika dvorana'],
    [2, 'Ispit · zimski rok', '2027-02-04', '10:00', 'Lab R-1'],
    [3, 'Ispit · zimski rok', '2027-02-09', '09:00', 'A-205'],
    [4, 'Ispit · zimski rok', '2027-02-15', '11:00', 'A-101'],
  ];
  for (const [k, vrsta, datum, t, dv] of ex) e.run(ids[k], vrsta, datum, t, dv, iso(addDays(new Date(datum), -5)));
  // Ana je prijavila prvi kolokvij
  db.prepare('INSERT INTO exam_registrations (student_id,exam_id) VALUES (1,1)').run();

  // ocjene (1. kolokvij / završene stavke kao primjer; Marko ima ocjene s prošlih godina)
  db.prepare('INSERT INTO grades VALUES (2,?,?,?)').run(ids[5], 5, iso(addDays(today, -300)));

  // obavijesti
  const no = ins('INSERT INTO notices (fakultet_id,naslov,tekst,kategorija,autor,created) VALUES (?,?,?,?,?,?)');
  no.run(null, 'Hackathon by SUMIT 9.–10.12.', 'Rad u timovima 9.12. od 8 do 22 h u SUMIT zgradi, predstavljanje rješenja 10.12. od 12 h. Pobjednici idu na MoStart i u Split.', 'Događaj', 'SUMIT', iso(addDays(today, -2)) + ' 09:00:00');
  no.run('fsre', 'Rezultati 1. kolokvija iz Matematike I', 'Rezultati su objavljeni na SUMARUM-u. Uvid u radove u srijedu od 12 do 13 h u A-101.', 'Nastava', 'Referada FSRE', iso(addDays(today, -1)) + ' 14:20:00');
  no.run('fsre', 'Prijava ispita za zimski rok', 'Zimski ispitni rok je od 25.1. do 26.2.2027. Ispite prijavi na vrijeme, bez prijave ne možeš pristupiti ispitu.', 'Referada', 'Referada FSRE', iso(today) + ' 08:10:00');
  no.run(null, 'Menza: produženo radno vrijeme u ispitnom roku', 'Tijekom zimskog ispitnog roka (25.1.–26.2.) menza radi duže. Točno radno vrijeme objavljuje Studentski centar.', 'Menza', 'Studentski centar', iso(addDays(today, -3)) + ' 11:00:00');
  no.run(null, 'Erasmus+ natječaj za ljetni semestar', 'Natječaj za razmjenu studenata otvoren je do kraja mjeseca. Informacije u Uredu za međunarodnu suradnju.', 'Erasmus', 'Ured za međunarodnu suradnju', iso(addDays(today, -4)) + ' 10:00:00');

  // jelovnik za 21 dan
  const jela = {
    'Doručak': [['Sendvič sa šunkom i sirom', 3.0, 1.0], ['Burek sa sirom + jogurt', 3.5, 1.0], ['Kajgana s kruhom', 3.0, 1.0]],
    'Ručak': [['Grah s kobasicom, salata, kruh', 7.0, 2.0], ['Piletina s rižom i povrćem', 8.0, 2.0], ['Tjestenina bolognese', 7.0, 2.0], ['Riba, blitva s krumpirom (petak)', 8.5, 2.0], ['Sarma s pire krumpirom', 8.0, 2.0], ['Vegetarijanski rižoto s gljivama', 7.0, 2.0]],
    'Večera': [['Pizza margherita', 5.0, 1.5], ['Ćevapi u lepinji', 6.0, 1.5], ['Juha + pita krumpiruša', 5.0, 1.5]],
  };
  const m = ins('INSERT INTO menu VALUES (?,?,?,?,?)');
  for (let d = -3; d < 21; d++) {
    const day = iso(addDays(today, d));
    for (const [obrok, lista] of Object.entries(jela)) {
      const j = lista[(d + 30 + obrok.length) % lista.length];
      m.run(day, obrok, j[0], j[1], j[2]);
      if (obrok === 'Ručak') { const j2 = lista[(d + 33) % lista.length]; if (j2 !== j) m.run(day, obrok, j2[0], j2[1], j2[2]); }
    }
  }
  // Ana je ovaj mjesec već jela 7 puta
  for (let i = 0; i < 7; i++) db.prepare('INSERT INTO meals (student_id,lokacija,ts) VALUES (1,?,?)').run('Studentska menza', iso(addDays(today, -i - 1)) + ' 12:30:00');

  // knjižnica
  const lo = ins('INSERT INTO loans (student_id,naslov,autor,posudjeno,rok) VALUES (?,?,?,?,?)');
  lo.run(1, 'Matematika 1 — zbirka riješenih zadataka', 'B. Apsen', iso(addDays(today, -20)), iso(addDays(today, 3)));
  lo.run(1, 'Programiranje u C-u', 'K. N. King', iso(addDays(today, -10)), iso(addDays(today, 20)));

  // događaji
  const ev = ins('INSERT INTO events (naziv,datum,mjesto,opis,organizator) VALUES (?,?,?,?,?)');
  ev.run('Hackathon by SUMIT', '2026-12-09', 'SUMIT zgrada, Kampus Rodoč', 'Dvodnevno natjecanje timova, pitch 10.12. od 12 h.', 'SUMIT');
  ev.run('Dan karijera SUM', iso(addDays(today, 14)), 'Sveučilišna aula', 'Poslodavci, prakse i radionice za životopis.', 'Centar za karijere');
  ev.run('Brucošijada', iso(addDays(today, 9)), 'Mostar', 'Zabava za brucoše. Ulaz uz provjeru 18+.', 'Studentski zbor');
  ev.run('Radionica: kako učiti za ispit', iso(addDays(today, 5)), 'FSRE, A-101', 'Tehnike učenja, planiranje rokova, Pomodoro.', 'Studentski zbor');
  db.prepare("INSERT INTO event_badges (student_id,event_id,hash) VALUES (1,4,?)").run(crypto.createHash('sha256').update('1|4|seed').digest('hex'));

  // partneri s popustom
  const p = ins('INSERT INTO partners (naziv,kategorija,popust,adresa,profil) VALUES (?,?,?,?,?)');
  p.run('Kino Mostar (demo partner)', 'Kultura', '−30 % na ulaznicu', 'Mostar', 'popust');
  p.run('Gradski prijevoz (demo partner)', 'Prijevoz', 'Studentska mjesečna karta', 'Mostar', 'popust');
  p.run('Teretana Kampus (demo partner)', 'Sport', '−20 % članarina', 'Rodoč', 'popust');
  p.run('Kopirnica Rodoč (demo partner)', 'Studij', '−15 % ispis i uvez', 'Kampus Rodoč', 'popust');
  p.run('Knjižara (demo partner)', 'Studij', '−10 % udžbenici', 'Mostar', 'popust');

  // uređaji za provjeru (blagajna menze, pult knjižnice, partner)
  const v = ins('INSERT INTO verifier_devices VALUES (?,?,?,?,?)');
  v.run('menza-rodoc', 'Menza Rodoč · blagajna 1', 'menza', 'Kampus Rodoč', '1111');
  v.run('knjiznica', 'Sveučilišna knjižnica · pult', 'knjiznica', 'Sveučilišna knjižnica', '2222');
  v.run('kino', 'Kino Mostar · blagajna', 'popust', 'Mostar', '3333');
  v.run('brucosijada', 'Brucošijada · ulaz', 'ulaz18', 'Mostar', '4444');
  v.run('dogadjaj', 'Događaji · prijava sudionika', 'dogadjaj', 'Kampus', '5555');
}

module.exports = { seed };

// Tim Dekod + početni zadaci (Dekod HQ)
function seedTeam(db) {
  const t = db.prepare('INSERT INTO team (id,ime,uloga,boja,pin) VALUES (?,?,?,?,?)');
  t.run('jure', 'Jure', 'Glavni inženjer · sigurnost', '#004379', '1000');
  t.run('ante', 'Ante', 'Frontend · dizajn', '#E4232B', '1001');
  t.run('slavica', 'Slavica', 'Frontend · dizajn · pitch', '#B45309', '1002');
  t.run('maki', 'Maki', 'Backend', '#047857', '1003');
  t.run('bosa', 'Boša', 'Backend', '#6D28D9', '1004');
  const k = db.prepare('INSERT INTO tasks (naslov,opis,podrucje,owner,status,prioritet,rok,updated) VALUES (?,?,?,?,?,?,?,?)');
  const now = Date.now();
  const T = [
    ['Pročitati docs/ARHITEKTURA.md i pokrenuti app lokalno', 'Svi: npm run dev, proći demo tok od prijave do menze.', 'Svi', null, 'todo', 1, '2026-12-05'],
    ['Threat model na 1 stranici', 'Tko napada, što želi, kako ga zaustavljamo. Ide na slajd Sigurnost.', 'Sigurnost', 'jure', 'todo', 1, '2026-12-07'],
    ['Testnet deploy ugovora (Remix)', 'contracts/StudentCredentialRegistry.sol na Base Sepolia, zapisati adresu.', 'Web3', 'jure', 'todo', 2, '2026-12-08'],
    ['Code review svih PR-ova', 'Glavni inženjer odobrava merge u main.', 'Sigurnost', 'jure', 'doing', 1, '2026-12-09'],
    ['Polirati ekran Iskaznica', 'Animacija kartice, haptika, tamni način.', 'Frontend', 'ante', 'todo', 2, '2026-12-07'],
    ['Ekrani Raspored i Ispiti na mobitelu', 'Provjeriti na iPhoneu i Androidu, popraviti razmake.', 'Frontend', 'ante', 'todo', 2, '2026-12-07'],
    ['Logo Dekod i ikona aplikacije', 'Znak + ikona 512×512 za instalaciju na mobitel.', 'Dizajn', 'slavica', 'todo', 1, '2026-12-06'],
    ['Pitch deck i skripta', 'docs/PITCH.md, uvježbati 5 min s demom.', 'Pitch', 'slavica', 'todo', 1, '2026-12-08'],
    ['eduID prijava (OIDC) — plan', 'Kako bi se prava prijava spojila na eduid.sum.ba. Dokument + mock.', 'Backend', 'maki', 'todo', 1, '2026-12-07'],
    ['Testovi za /api/verify', 'Svih 9 provjera + napadi (replay, promjena podatka, opoziv).', 'Backend', 'maki', 'todo', 2, '2026-12-08'],
    ['Adapter za ISS/Studomat', 'server/integracije: sučelje + mock, isto za SUMARUM.', 'Backend', 'bosa', 'todo', 2, '2026-12-08'],
    ['Postgres umjesto SQLite za produkciju', 'Ista shema, drugi driver; deploy plan.', 'Backend', 'bosa', 'todo', 3, '2026-12-09'],
  ];
  for (const r of T) k.run(...r, now);
  db.prepare('INSERT INTO activity (ts,who,kind,text) VALUES (?,?,?,?)').run(now, 'jure', 'start', 'Pokrenut Dekod HQ i podijeljeni zadaci');
}
module.exports.seedTeam = seedTeam;
