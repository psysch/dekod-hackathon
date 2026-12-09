// Tim agenata u Moj SUM-u (isti način rada kao Affluo Flow: glavni agent + odjeli).
// Vito sluša studenta i prosljeđuje pitanje agentu koji zna taj posao.
// Agent koji nešto RADI u ime studenta (šalje molbu, plaća, prijavljuje) radi samo preko e-Punomoći.
const fs = require('fs');
const path = require('path');

// Javni podaci o SUM-u i Gradu Mostaru (mjesta, obrasci, kontakti). Ako datoteke nema, radi s praznim.
function loadMostar() {
  try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'content', 'mostar.json'), 'utf8')); }
  catch { return { mjesta: [], obrasci: [], kontakti: [], grad: [] }; }
}
const MOSTAR = loadMostar();

const AGENTI = [
  { id: 'vito', ime: 'Vito', uloga: 'Glavni asistent', opis: 'Sluša te i šalje pitanje pravom agentu.', boja: '#1e3a8a', re: null },
  { id: 'referada', ime: 'Rea', uloga: 'Referada', opis: 'Potvrde, mirovanje, ispis, prijelaz, priznavanje ispita. Piše molbu i šalje je uz tvoju punomoć.', boja: '#0f766e',
    re: /referad|potvrd|mirovanj|zamrz|ispis|prijelaz|priznavanj|upis|molb|uvjerenj|status studenta|indeks|diplom/ },
  { id: 'smjestaj', ime: 'Dino', uloga: 'Smještaj', opis: 'Studentski dom, stanovi, cimeri, prijava boravka.', boja: '#b45309',
    re: /dom\b|domu|smje[sš]taj|stan\b|stana|stanodav|cimer|kirij|najam|boravi[sš]t|prijava boravka/ },
  { id: 'kampus', ime: 'Mia', uloga: 'Kampus', opis: 'Menza, iskaznica, knjižnica, raspored, ispiti.', boja: '#7c3aed',
    re: /menz|ru[čc]|obrok|jelovnik|iskaznic|knji[žz]nic|raspored|ispit|kolokvij|ocjen|ects|eduid|studomat|lozink/ },
  { id: 'grad', ime: 'Bruno', uloga: 'Grad Mostar', opis: 'Stipendije, javni prijevoz, osobna, žalbe, javni dokumenti i natječaji.', boja: '#be123c',
    re: /grad\b|grada|mostar|stipendij|autobus|prijevoz|karta za bus|osobn|cips|mup|putovnic|[žz]alb|natje[čc]aj|op[ćc]in|javn/ },
  { id: 'karta', ime: 'Luka', uloga: 'Karta', opis: 'Gdje je što i kako doći: fakulteti, menza, dom, bolnica, šalteri.', boja: '#0369a1',
    re: /gdje|kako do[ćc]i|adres|lokacij|karta|mapa|maps|blizu|udaljen|stanica|kolodvor|bolnic|hitn|pošt|posta|banka|bankomat/ },
];

function odaberi(text) {
  const t = String(text || '').toLowerCase();
  const at = /@([a-zčćšđž]+)/.exec(t)?.[1];
  const izbor = at && AGENTI.find((a) => a.ime.toLowerCase() === at || a.id === at);
  if (izbor) return izbor;
  // karta ima prednost kad se pita "gdje je ..."
  if (/^gdje|gdje je|kako do[ćc]i/.test(t)) return AGENTI.find((a) => a.id === 'karta');
  return AGENTI.find((a) => a.re && a.re.test(t)) || AGENTI[0];
}

// Obrazac koji najbolje odgovara rečenici (za molbe koje agent sastavlja)
const OBRASCI_DEMO = [
  { id: 'potvrda_statusa', naziv: 'Potvrda o statusu studenta', re: /potvrd|uvjerenj|status/, tko: 'referada' },
  { id: 'mirovanje', naziv: 'Zahtjev za mirovanje studija', re: /mirovanj|zamrz/, tko: 'referada' },
  { id: 'ispis', naziv: 'Zahtjev za ispis sa studija', re: /ispis/, tko: 'referada' },
  { id: 'priznavanje', naziv: 'Zahtjev za priznavanje ispita', re: /priznavanj/, tko: 'referada' },
  { id: 'dom', naziv: 'Zahtjev za smještaj u studentski dom', re: /\bdom\b|domu|smje[sš]taj/, tko: 'studentski centar' },
  { id: 'stipendija', naziv: 'Prijava na stipendiju Grada Mostara', re: /stipendij/, tko: 'Grad Mostar' },
  { id: 'zalba', naziv: 'Žalba / prigovor Gradu Mostaru', re: /[žz]alb|prigovor/, tko: 'Grad Mostar' },
];
function obrazac(text) {
  const t = String(text || '').toLowerCase();
  return OBRASCI_DEMO.find((o) => o.re.test(t)) || null;
}

// Tekst molbe iz predloška i podataka iz iskaznice (agent ne izmišlja podatke)
function sastaviMolbu(o, s, razlog) {
  const datum = new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Sarajevo', dateStyle: 'long' }).format(new Date());
  const primatelj = o.tko === 'referada' ? `Referada, ${s.fakultet}` : o.tko === 'Grad Mostar' ? 'Grad Mostar, Gradska uprava' : 'Studentski centar Sveučilišta u Mostaru';
  const svrha = {
    potvrda_statusa: 'Molim izdavanje potvrde o statusu redovitog studenta.',
    mirovanje: 'Molim odobrenje mirovanja studija u tekućoj akademskoj godini.',
    ispis: 'Molim ispis sa studija.',
    priznavanje: 'Molim priznavanje položenih ispita.',
    dom: 'Molim smještaj u studentski dom u akademskoj godini 2026./27.',
    stipendija: 'Prijavljujem se na natječaj za stipendiju Grada Mostara.',
    zalba: 'Podnosim prigovor.',
  }[o.id];
  return [
    `${s.ime} ${s.prezime}`,
    `JMBAG: ${s.jmbag || '—'}`,
    `${s.studij}, ${s.godina}. godina, ${s.fakultet}`,
    `E-mail: ${s.email || '—'}`,
    '',
    `Za: ${primatelj}`,
    `Predmet: ${o.naziv}`,
    '',
    svrha,
    razlog ? `Razlog: ${razlog}` : null,
    '',
    `Mostar, ${datum}`,
    `Poslao: SUM agent u ime studenta, uz e-Punomoć (provjerljivo).`,
  ].filter((x) => x !== null).join('\n');
}

module.exports = { AGENTI, odaberi, obrazac, OBRASCI_DEMO, sastaviMolbu, MOSTAR, loadMostar };
