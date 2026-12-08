// Stvarni podaci o SUM-u (izvori: Vodič za buduće studente 2026./27., Priručnik za studente SUMIT, sum.ba).
// Sve što nije potvrđeno označeno je s "provjeriti".

const STUDENT_EMAIL_DOMAIN = 'fsre.sum.ba'; // stvarni oblik: ime.prezime@<sastavnica>.sum.ba

const FACULTIES = [
  { id: 'aptf', kratica: 'APTF', naziv: 'Agronomski i prehrambeno-tehnološki fakultet', lokacija: 'Biskupa Čule b.b.', primjerStudija: 'Agronomija' },
  { id: 'alu', kratica: 'ALU', naziv: 'Akademija likovnih umjetnosti', lokacija: 'Kardinala Stepinca 16, Široki Brijeg', primjerStudija: 'Likovna kultura' },
  { id: 'ef', kratica: 'EF', naziv: 'Ekonomski fakultet', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Poslovna ekonomija' },
  { id: 'fgag', kratica: 'FGAG', naziv: 'Fakultet građevinarstva, arhitekture i geodezije', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Građevinarstvo' },
  { id: 'fpmoz', kratica: 'FPMOZ', naziv: 'Fakultet prirodoslovno-matematičkih i odgojnih znanosti', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Informatika' },
  { id: 'fsre', kratica: 'FSRE', naziv: 'Fakultet strojarstva, računarstva i elektrotehnike', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Računarstvo' },
  { id: 'fzs', kratica: 'FZS', naziv: 'Fakultet zdravstvenih studija', lokacija: 'Zrinskog Frankopana 34', primjerStudija: 'Sestrinstvo' },
  { id: 'farf', kratica: 'FARF', naziv: 'Farmaceutski fakultet', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Farmacija' },
  { id: 'ff', kratica: 'FF', naziv: 'Filozofski fakultet', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Psihologija' },
  { id: 'mef', kratica: 'MEF', naziv: 'Medicinski fakultet', lokacija: 'Kralja Petra Krešimira IV, Bijeli Brijeg', primjerStudija: 'Medicina' },
  { id: 'pf', kratica: 'PF', naziv: 'Pravni fakultet', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Pravo' },
  { id: 'tki', kratica: 'TKI', naziv: 'Teološko-katehetski institut', lokacija: 'Nikole Šubića Zrinskog 7', primjerStudija: 'Teologija' },
  { id: 'pil', kratica: 'PiL', naziv: 'Sveučilišni odjel Promet i logistika', lokacija: 'Kampus Rodoč, Matice hrvatske b.b.', primjerStudija: 'Promet i logistika' },
];

const STATS = {
  studenata: 7311, // 2025./26., izvor: Wikipedia (sekundarno) — službenu brojku provjeriti sa SUM-om
  studenataIzvor: '2025./26. · provjeriti službeno',
  sastavnica: 14,
  menzaObrokaDnevno: 2000, // izvor: članak iz 2017.
};

const CALENDAR = [
  { od: '2026-10-01', do: '2027-01-22', naziv: 'Nastava · zimski semestar' },
  { od: '2026-12-24', do: '2027-01-06', naziv: 'Božićni i novogodišnji praznici' },
  { od: '2027-01-25', do: '2027-02-26', naziv: 'Zimski ispitni rok' },
  { od: '2027-03-01', do: '2027-06-11', naziv: 'Nastava · ljetni semestar' },
  { od: '2027-06-14', do: '2027-07-16', naziv: 'Ljetni ispitni rok' },
  { od: '2027-08-23', do: '2027-09-17', naziv: 'Jesenski ispitni rok' },
  { od: '2027-09-20', do: '2027-09-29', naziv: 'Izvanredni ispitni rok' },
];

const PLACES = [
  { id: 'rodoc', naziv: 'Kampus Rodoč', vrsta: 'Kampus', adresa: 'Matice hrvatske b.b., Mostar', opis: 'EF, FGAG, FPMOZ, FSRE, Farmaceutski, Filozofski, Pravni, Promet i logistika', lat: 43.3243, lng: 17.8131 },
  { id: 'knjiznica', naziv: 'Sveučilišna knjižnica', vrsta: 'Knjižnica', adresa: 'Kampus Rodoč', opis: 'Čitaonica, računala, online katalog, međuknjižnična posudba. knjiznica@sum.ba · 036 325 443', radnoVrijeme: 'pon–pet (provjeriti)' },
  { id: 'menza', naziv: 'Studentska menza (Studentski centar)', vrsta: 'Menza', adresa: 'Stjepana Radića 84a (provjeriti)', opis: 'Ručak i večera za sve studente SUM-a, doručak za stanare doma.', radnoVrijeme: 'provjeriti' },
  { id: 'zbor', naziv: 'Studentski zbor', vrsta: 'Studentski život', adresa: 'Matice hrvatske b.b. (amfiteatar FF-a)', opis: 'studentski.zbor@sum.ba', radnoVrijeme: 'pon–pet 10–14 h' },
  { id: 'rektorat', naziv: 'Rektorat · Ured za međunarodnu suradnju', vrsta: 'Uprava', adresa: 'Trg hrvatskih velikana 1', opis: 'Erasmus+, EUPeace savez' },
  { id: 'mef', naziv: 'Medicinski fakultet', vrsta: 'Fakultet', adresa: 'Kralja Petra Krešimira IV, Bijeli Brijeg' },
  { id: 'fzs', naziv: 'Fakultet zdravstvenih studija', vrsta: 'Fakultet', adresa: 'Zrinskog Frankopana 34' },
  { id: 'aptf', naziv: 'Agronomski i prehrambeno-tehnološki', vrsta: 'Fakultet', adresa: 'Biskupa Čule b.b.' },
  { id: 'sumit', naziv: 'SUMIT · IT podrška', vrsta: 'Podrška', adresa: 'Kampus Rodoč', opis: 'eduID, e-mail, SUMARUM, iskaznica' },
];

// Sustavi s kojima se aplikacija spaja (svi koriste eduID prijavu)
const SYSTEMS = [
  { id: 'eduid', naziv: 'eduID', url: 'https://eduid.sum.ba', opis: 'Jedna prijava za sve sveučilišne sustave' },
  { id: 'is', naziv: 'Informacijski sustav', url: 'https://is.sum.ba', opis: 'Upisi, predmeti, ocjene' },
  { id: 'studomat', naziv: 'Studomat', url: 'https://studomat.sum.ba', opis: 'Prijava ispita, eIndeks' },
  { id: 'sumarum', naziv: 'SUMARUM', url: 'https://sumarum.sum.ba', opis: 'E-učenje: materijali, kvizovi, predaja radova' },
  { id: 'issi', naziv: 'Sveučilišna iskaznica', url: 'https://issi.sum.ba', opis: 'NFC/QR iskaznica — Dekod je nadograđuje provjerljivim podacima' },
];

// Vodič za brucoše (tekst je naš, prilagođen SUM-u).
const GUIDE = [
  { sekcija: 'Prvi tjedan', items: [
    { id: 'eduid', naslov: 'Preuzmi eduID', tekst: 'Na eduid.sum.ba preuzmi identitet, promijeni lozinku i učitaj fotografiju u roku od 48 sati. Bez toga nema ISS-a, SUMARUM-a ni e-maila.', link: 'https://eduid.sum.ba/preuzimanje-identiteta' },
    { id: 'mail', naslov: 'Aktiviraj studentski e-mail', tekst: 'Oblik je ime.prezime@sastavnica.sum.ba. Profesori i referada šalju sve tamo, uključi obavijesti na mobitelu.' },
    { id: 'iskaznica', naslov: 'Aktiviraj iskaznicu u aplikaciji', tekst: 'Jednom potvrdiš licem i iskaznica je na mobitelu: menza, knjižnica, popusti.' },
    { id: 'raspored', naslov: 'Spremi raspored', tekst: 'Raspored je u aplikaciji. Provjeri dvorane prvi dan, Kampus Rodoč ima više zgrada.' },
    { id: 'buddy', naslov: 'Nađi starijeg kolegu', tekst: 'Jedan student s 2. ili 3. godine vrijedi više od deset foruma. Pitaj ga koji predmet ne smiješ podcijeniti.' },
  ]},
  { sekcija: 'Učenje i ispiti', items: [
    { id: 'kontinuirano', naslov: 'Kolokviji prije rokova', tekst: 'Kontinuirano polaganje kroz kolokvije gotovo je uvijek lakše od cijelog gradiva u roku. Zimski rok je 25.1.–26.2.2027.' },
    { id: 'koliko', naslov: 'Malo svaki dan', tekst: 'Sat-dva svaki dan pobjeđuje cijelu noć prije kolokvija. Aplikacija ti pokazuje koliko dana imaš do sljedećeg.' },
    { id: 'uvidi', naslov: 'Idi na uvide', tekst: 'Na uvidu vidiš što profesor stvarno traži. To je najbrže učenje za sljedeći kolokvij.' },
    { id: 'materijali', naslov: 'Materijali na SUMARUM-u', tekst: 'Skripte, prošli rokovi i obavijesti predmeta su na SUMARUM-u. Spremi ih na vrijeme, ne tjedan prije ispita.' },
    { id: 'prepisivanje', naslov: 'Ne prepisuj', tekst: 'Rizik je disciplinski postupak, a znanje ti treba za sljedeće godine. Nije vrijedno.' },
    { id: 'prijava', naslov: 'Prijavi ispit na vrijeme', tekst: 'Prijava se zatvara prije roka. Bez prijave ne možeš pristupiti ispitu. Dekod te podsjeća.' },
  ]},
  { sekcija: 'Život na kampusu', items: [
    { id: 'menza', naslov: 'Menza', tekst: 'Subvencionirani ručak i večera za sve studente SUM-a. Jelovnik je u aplikaciji, iskaznica na mobitelu.' },
    { id: 'drustvo', naslov: 'Društveni život je dio studija', tekst: 'Ljudi s kojima studiraš postat će ti tim, kolege i mreža. Izađi, upoznaj ljude, idi na događaje.' },
    { id: 'udruge', naslov: 'Učlani se u udrugu', tekst: 'Studentski zbor, udruge i projekti kao SUMIT hackathon daju ti iskustvo koje poslodavac traži.' },
    { id: 'posao', naslov: 'Studentski posao: pametno', tekst: 'Posao uz studij daje novac i iskustvo, ali ne smije pojesti ispite. Planiraj ga oko kalendara rokova.' },
    { id: 'erasmus', naslov: 'Erasmus+', tekst: 'Semestar u inozemstvu preko Ureda za međunarodnu suradnju. Preporučeni engleski: B1. SUM je član saveza EUPeace.' },
  ]},
  { sekcija: 'Pomoć', items: [
    { id: 'podrska', naslov: 'Ured za podršku studentima', tekst: 'Ako ti je teško, nisi jedini. Razgovor je besplatan i povjerljiv.' },
    { id: 'zaklada', naslov: 'Zaklada SUM', tekst: 'Potpora socijalno ugroženim studentima: zaklada@sum.ba.' },
    { id: 'it', naslov: 'SUMIT za tehničke probleme', tekst: 'Zaključan eduID, e-mail ili SUMARUM? SUMIT pomaže.' },
  ]},
];

module.exports = { STUDENT_EMAIL_DOMAIN, FACULTIES, STATS, CALENDAR, PLACES, SYSTEMS, GUIDE };
