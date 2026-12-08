# Za Makija · što je pregledano i popravljeno (3.12.)

Maki, ovo je popis bugova koje smo našli i popravili. Molim te pogledaj kod na mjestima ispod i javi ako vidiš još nešto.

## Kako je sve provjereno
- `npm test`: **17 testova** backenda (prijava, iskaznica, menza, napadi, opoziv, referada, HQ, AI, sigurnost).
- `node vsl/e2e.mjs`: robot klikne **svaki gumb** kao korisnik (58 koraka): student, skener, referada, HQ, pitch. `MOBILE=0` za širinu računala.
- `node vsl/audit.mjs`: 14 ekrana × 3 širine (mobitel, tablet, računalo) × svijetla i tamna tema, traži preljev i greške u konzoli.
- Server mora raditi (`npm start`) za e2e i audit.

## Popravljeni bugovi
| # | Što je bilo | Gdje | Popravak |
|---|---|---|---|
| 1 | **Gumb Odjava i Obriši podatke nisu radili** u nekim preglednicima i aplikacijama (blokiran `window.confirm`) | `Postavke.jsx`, `Referada.jsx` | vlastiti dijalog `useDialog()` u `ui/index.jsx` |
| 2 | **Tab Ispiti se ponekad nije prikazao** (adresa se promijeni, ekran ostane Raspored) | `StudentApp.jsx` | maknut `AnimatePresence mode="wait"` koji je čuvao staru kopiju ekrana |
| 3 | **Produkcija bi krenula u demo načinu**: svatko se mogao prijaviti kao bilo koji student | `server/index.js` (DEMO, PROD) | u produkciji demo samo uz `DEKOD_DEMO=1`, bez `DEKOD_ADMIN_PIN` server ne krene |
| 4 | `/api/demo/reset` je brisao bazu uz pogođeni PIN, bez prijave | `server/index.js` | samo u demo načinu i samo za prijavljenu referadu |
| 5 | Ograničenje pokušaja se zaobilazilo lažnim `X-Forwarded-For` | `clientIp` | vjeruje se samo zadnjoj adresi koju doda proxy |
| 6 | Novi kod za prijavu je poništavao broj pogrešnih pokušaja | `/auth/start` | brojač ostaje; najviše 5 kodova po e-mailu u 10 min (u demo načinu šire) |
| 7 | Ograničenje 40 prijava / 10 min po IP-u bi zaključalo **cijeli kampus** (isti WiFi) | HTTP handler | opće ograničenje široko, PIN-ovi usko po uređaju |
| 8 | Datumi po UTC-u, a ne po vremenu u Mostaru (iza ponoći krivi dan, raspored, menza) | `today()`, `dowLocal()`, `nowLocal()`, `Kampus.jsx` | sve po `Europe/Sarajevo` |
| 9 | Student se mogao prijaviti na ispit drugog fakulteta i odjaviti nakon roka | `/exams/register` | samo svoji ispiti; odjava do roka prijave |
| 10 | Iskaznica nije provjerena da pripada studentu koji je pokazuje | `/api/verify` | dodan korak "Iskaznica ne pripada ovom studentu" |
| 11 | Potvrda o sudjelovanju išla je na **sljedeći** događaj, a ne današnji | `/api/verify` (dogadjaj) | samo događaj s današnjim datumom |
| 12 | Skener je isti QR čitao dvaput i javljao lažno "Odbijeno" | `Skener.jsx` | isti QR se ignorira 10 s |
| 13 | Stara iskaznica na starom mobitelu izgledala je ispravno nakon aktivacije na novom | `Iskaznica.jsx` | uspoređuje se s iskaznicom koju server zna; nudi ponovnu aktivaciju |
| 14 | Istekla sesija: ekran se vrtio zauvijek, a AI razgovor prethodnog studenta ostao je vidljiv | `lib/api.js`, `StudentApp.jsx`, `Danas.jsx` | globalni događaj `dekod:unauthorized` → odjava i čišćenje |
| 15 | Stop u SUM AI-ju nije zaustavljao AI na serveru (trošili su se tokeni) | `server/ai.js` | `res.on('close')` → `stream.abort()` |
| 16 | AI je padao ako razgovor počne odgovorom ili se uloge ponove | `server/ai.js` | razgovor se čisti prije slanja |
| 17 | Vodič checkbox se mogao razići sa serverom | `Vodic.jsx`, `/guide/toggle` | šalje se željeno stanje; kod greške se vraća |
| 18 | Gumb s `loading` je ostajao klikabilan (dupli kod za prijavu) | `ui/index.jsx` Button | `disabled` nakon `{...p}` |
| 19 | Neuspjelo brisanje podataka je izgledalo kao uspjeh | `Postavke.jsx` | poruka o grešci, ništa se ne briše lokalno |
| 20 | Odjava referade i skenera nije gasila sesiju na serveru | `Referada.jsx`, `Skener.jsx` | poziv `/auth/logout` |
| 21 | Nakon odjave i ponovne prijave ostajao si na Postavkama | `StudentApp.jsx` | nakon odjave ideš na početnu |
| 22 | Mac aplikacija je pokazivala "Nema veze" dok web nije online | `desktop/main.js` | traži objavljenu adresu, pa lokalni server |
| 23 | Ograničenja duljine unosa i validacija statusa u HQ-u | `/hq/task` | uvedeno |

## Što još treba pogledati (Maki i Boša)
- Testovi za `/api/verify` s profilom "dogadjaj" (danas ima / nema događaja).
- Marko (EF) nema predmete u demo bazi, pa su mu Ocjene prazne. Treba dodati EF predmete u `seed.js`.
- Postgres umjesto SQLite-a za produkciju (`db.js`).
- Prava eduID (OIDC) prijava umjesto koda.
