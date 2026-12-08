# Moj SUM (tim Dekod) — kako sve radi (od backenda do zadnjeg gumba)

Za: Makija, Bošu i cijeli tim. Pročitaj od vrha do dna jednom, onda koristi kao kartu.

---

## 1. Što gradimo u jednoj rečenici

**Moj SUM je studentska super-aplikacija za Sveučilište u Mostaru** (tim Dekod je napravio): iskaznica, raspored, ispiti, ocjene, menza, knjižnica, popusti, događaji i vodič za brucoše u jednoj aplikaciji. Ispod svega je **provjerljiva digitalna iskaznica**: student dijeli samo podatke koji su stvarno potrebni, a provjera ide bez poziva referadi.

**Važno za pitch:** SUM već ima digitalnu iskaznicu (issi.sum.ba, NFC + QR) i mobilnu aplikaciju. Mi ih ne zamjenjujemo nego nadograđujemo. Postojeći QR pokazuje identitet. Naš dokaz pokazuje samo traženo ("aktivan student: DA"), potpisan je ključem sveučilišta i vezan za studentov mobitel.

---

## 2. Četiri aplikacije, jedan backend

| Adresa | Tko koristi | Što radi |
|---|---|---|
| `/` | student | Danas, Studij (raspored, ispiti, ocjene), Iskaznica, Kampus (menza, mjesta, događaji, obavijesti), Vodič |
| `/skener` | blagajna menze, knjižnica, partner | kamera čita QR ili se upiše kod → zeleno/crveno + što smije vidjeti |
| `/referada` | djelatnici SUM-a | statistike uživo, studenti, opoziv iskaznice, obavijesti, javni lanac |
| `/hq` | mi, tim Dekod | zadaci po osobi, tko je online, aktivnost uživo (+ GitHub) |

Sve četiri su jedna React aplikacija (`web/`) i pričaju s jednim Node serverom (`server/`).

```
 mobitel studenta            blagajna menze              referada
 ┌──────────────┐            ┌──────────────┐           ┌──────────────┐
 │  web  (/)    │            │ web (/skener)│           │web(/referada)│
 │ ključ uređaja│            └──────┬───────┘           └──────┬───────┘
 └──────┬───────┘                   │  POST /api/verify        │
        │ /api/wallet/*             │                          │ /api/admin/*
        ▼                           ▼                          ▼
 ┌─────────────────────────────────────────────────────────────────────┐
 │  server/index.js   (rute, prijava, uživo SSE)                        │
 │  server/wallet.js  (izdavanje, provjera, opoziv, lanac)              │
 │  server/db.js      (SQLite baza, shema)                              │
 │  server/content/sum.js (pravi podaci o SUM-u: sastavnice, kalendar)  │
 └─────────────────────────────────────────────────────────────────────┘
                     │ u produkciji
                     ▼
     eduID (prijava) · ISS/Studomat (ocjene, ispiti) · SUMARUM · issi.sum.ba
     + javni lanac (contracts/StudentCredentialRegistry.sol na testnetu)
```

---

## 3. Pokretanje

Treba samo **Node.js 22+**.

```bash
cd web && npm install && cd ..
npm run dev      # API na :4510 + web na :5173 (otvori http://localhost:5173)
npm test         # 14 testova backenda: prijava, menza, napadi, opoziv, HQ, AI, zaglavlja
npm start        # produkcija: izgradi web i sve servira s :4510
```

Demo podaci:

| Što | Podatak |
|---|---|
| Student | `ana.kovac@fsre.sum.ba` (kod se prikaže na ekranu) |
| Skener, PIN-ovi | menza 1111, knjižnica 2222, kino 3333, ulaz 18+ 4444, događaj 5555 |
| Referada, PIN | 2026 |
| HQ, PIN-ovi | Jure 1000, Ante 1001, Slavica 1002, Maki 1003, Boša 1004 |

Baza se sama napravi u `server/data/dekod.db`. Obriši tu mapu za čisti početak.

---

## 4. Backend, datoteku po datoteku

### `server/db.js` — baza
SQLite je ugrađen u Node 22 (`node:sqlite`), pa ga ne treba instalirati. Sve tablice su na vrhu datoteke u `SCHEMA`. Najvažnije:

- `students`, `faculties`: tko je student i gdje studira.
- `devices`: javni ključ studentovog mobitela. Privatni ključ **nikad** ne dolazi na server.
- `credentials`: izdane iskaznice (samo hash i status, ne sadržaj).
- `presentations`: jednokratni zahtjevi "pokaži za menzu". Vrijede 2 minute i koriste se jednom.
- `verifications`: zapis svake provjere, **bez osobnih podataka** (samo uređaj, svrha, prošlo/palo).
- `ledger`: javni lanac (vidi 5.4).
- `schedule`, `exams`, `grades`, `menu`, `loans`, `events`, `partners`, `notices`: moduli aplikacije.
- `team`, `tasks`, `activity`: Dekod HQ.

Za produkciju: ista shema ide na PostgreSQL. Mijenja se samo driver u `db.js` (zadatak za Bošu).

### `server/seed.js` — demo podaci
Ana Kovač (FSRE, Računarstvo, 1. godina) + 120 generiranih studenata, raspored, kolokviji u prosincu, ispiti u stvarnom zimskom roku (25.1.–26.2.2027.), jelovnik, knjige, događaji, partneri, uređaji za skener i tim. Kad SUM da pristup ISS-u, ovo zamjenjuje sinkronizacija.

### `server/content/sum.js` — pravi podaci o SUM-u
13 sastavnica s adresama, akademski kalendar 2026./27., sustavi (eduID, ISS, Studomat, SUMARUM, issi), mjesta na kampusu i tekst Vodiča za brucoše. Izvori su Vodič za buduće studente 2026./27. i Priručnik SUMIT-a. Sve nepotvrđeno označeno je s "provjeriti".

### `server/wallet.js` — kriptografija (srce projekta)
Pročitaj ga cijelog, ima ~150 linija. Sadrži četiri stvari:

1. **`PROFILES`**: tko smije tražiti što. Menza traži `status_aktivan` i `pravo_subvencija`, i to je sve. Provjeritelj ne može tražiti više od svog profila.
2. **`issueFor()`**: sveučilište izdaje iskaznicu (detalji u 5.1).
3. **`verifyPresentation()`**: 9 provjera (detalji u 5.3).
4. **`appendBlock()` / `verifyChain()`**: javni lanac.

### `server/index.js` — API
Bez frameworka (nema Expressa), da se vidi točno što se događa. Sve rute su u objektu `routes`, ključ je `'METODA /putanja'`.

| Skupina | Rute |
|---|---|
| Javno | `GET /api/public/info`, `GET /api/public/ledger` |
| Prijava | `POST /api/auth/start` (pošalji kod), `/auth/verify` (provjeri kod → token), `/auth/verifier`, `/auth/admin`, `/auth/team` |
| Student | `GET /api/home`, `/schedule`, `/exams`, `POST /exams/register`, `GET /grades`, `/menu`, `/notices`, `/library`, `/events`, `/partners`, `/campus`, `/guide`, `POST /guide/toggle` |
| Novčanik | `POST /api/wallet/activate`, `/wallet/present/start`, `/wallet/present/submit` |
| Skener | `POST /api/verify` (QR ili kod) |
| Referada | `GET /api/admin/stats`, `/admin/students`, `POST /admin/revoke`, `/admin/notice`, `GET /admin/ledger` |
| HQ | `GET /api/hq`, `POST /hq/task`, `/hq/note` |
| Uživo | `GET /api/stream?token=…` (Server-Sent Events) |

**Prijava i sesije.** Svaka uloga (student, verifier, admin, team) dobije token. Token ide u zaglavlje `Authorization: Bearer …`. Funkcija `auth(req, uloga)` provjerava i token i ulogu, pa student ne može otvoriti referadu.

**Uživo.** Kad blagajna provjeri Anu, server pošalje događaj `provjera` samo Aninom mobitelu (`emit(toStudent(id), …)`) i referadi. Zato Ana odmah vidi "Obrok evidentiran".

**Sigurnosna zaglavlja.** `nosniff`, `no-referrer`, zabrana iframea, kamera samo za našu stranicu. Tijelo zahtjeva je ograničeno na 1 MB.

---

## 5. Iskaznica korak po korak

### 5.1 Izdavanje (`POST /api/wallet/activate`)
1. Mobitel napravi par ključeva **ECDSA P-256** (`web/src/lib/wallet.js` → `activateWallet`). Privatni ostaje na mobitelu, javni ide serveru.
2. Server uzme studentove podatke i napravi 11 tvrdnji: ime, prezime, JMBAG, fakultet, studij, godina, datum rođenja, aktivan, subvencija, stariji od 18, mlađi od 26.
3. **Svaka tvrdnja dobije nasumičnu "sol"**, a u iskaznicu ide samo `sha256(sol|naziv|vrijednost)`. To je SD-JWT princip: iz hasha se ne može pogoditi vrijednost.
4. Iskaznica = `{ izdavatelj, rok, javni ključ mobitela (cnf), popis hasheva }`. Sveučilište je potpiše ključem **Ed25519**.
5. Mobitel dobije iskaznicu i sve soli (samo on ih ima). Stara iskaznica na drugom uređaju se automatski opoziva.

### 5.2 Pokazivanje (student → blagajna)
1. Student odabere "Menza". Mobitel zatraži jednokratni `nonce` (`/wallet/present/start`).
2. Mobitel otkrije **samo** dvije tražene tvrdnje (s njihovim solima) i potpiše `nonce | hash iskaznice | hashevi otkrivenog` svojim privatnim ključem. To je "Face ID" korak.
3. Rezultat ide na server (`/present/submit`), a student dobije QR (`DEKOD1:token`) i 6-znamenkasti kod. Oboje vrijedi 2 minute.

### 5.3 Provjera (`POST /api/verify`): 9 koraka
1. Je li izdavatelj registriran na javnom lancu?
2. Je li potpis sveučilišta ispravan (iskaznica nije mijenjana)?
3. Je li iskaznica u roku?
4. Je li opozvana (lanac)?
5. Odgovaraju li otkriveni podaci hashevima u potpisanoj iskaznici?
6. Je li otkriveno **točno** ono što profil traži, ni više ni manje?
7. Je li potpis mobitela ispravan (pokazuje vlasnik, a ne screenshot)?
8. Je li kod jednokratan (nije već korišten)?
9. Je li uvjet usluge ispunjen (npr. ima pravo na subvenciju)?

Uz to: kod za menzu ne prolazi u kinu, a menza provjerava preostale obroke u mjesecu.

### 5.4 Javni lanac
Svaki blok ima `hash(prethodni blok + sadržaj)`. Ako netko promijeni stari blok, svi hashevi poslije njega pucaju (`verifyChain()` to javlja u referadi). Na lancu su samo tri vrste zapisa:
- `REGISTRACIJA_IZDAVATELJA`: javni ključ sveučilišta.
- `IZDAVANJE`: samo ukupan broj izdanih, bez imena.
- `OPOZIV`: hash opozvane iskaznice, bez razloga i bez imena.

`contracts/StudentCredentialRegistry.sol` je ista logika kao pametni ugovor za testnet (Base Sepolia ili Polygon Amoy, deploy kroz Remix). U demu je lanac lokalni, da demo radi i bez interneta.

---

## 6. Frontend

`web/` je React 18 + Vite + Tailwind 4 + Motion (animacije) + Lucide (ikone).

```
web/src/
  main.jsx            rute: /skener, /referada, /hq, sve ostalo = student
  index.css           DIZAJN SUSTAV: boje (SUM navy #004379, crveni kvadrat), fontovi, tamni način
  ui/index.jsx        gradivni dijelovi: Button, Sheet, Ring, Segmented, Pill, Toast, datumi
  lib/api.js          jedini put do backenda + uživo (SSE)
  lib/wallet.js       ključ uređaja, aktivacija, pokazivanje (kriptografija na mobitelu)
  student/            StudentApp (ljuska + navigacija), Login, Danas, Studij, Iskaznica, Kampus, Vodic
  skener/Skener.jsx   kamera (jsQR) + ručni kod + zeleno/crveno
  referada/           nadzorna ploča SUM-a
  hq/HQ.jsx           timska ploča
```

**Dizajn pravila** (Ante i Slavica):
- Fontovi: Geist za tekst, Newsreader (serif) za velike naslove (SUM koristi serifne naslove).
- Boje: navy `#004379` je glavna. Crvena `#E4232B` samo kao znak i za "sada / hitno".
- Puno prostora, jedna boja naglaska po ekranu, bez sjena osim na plutajućim stvarima.
- Svaki ekran radi na 375 px (mobitel) i na računalu. Mijenjaj komponente u `ui/`, ne po ekranima.

**Instalacija na mobitel (PWA):** `public/manifest.webmanifest` + `public/sw.js` + ikone. Na Androidu "Instaliraj aplikaciju", na iPhoneu Dijeli → Dodaj na početni zaslon. Treba HTTPS, pa radi tek kad aplikaciju objavimo online. Lokalno radi u pregledniku.

---

## 7. Sigurnost (Jure)

| Prijetnja | Obrana | Gdje u kodu |
|---|---|---|
| Screenshot tuđe iskaznice | potpis ključem mobitela nad jednokratnim kodom | `wallet.js` korak 7 |
| Ponovno slanje istog dokaza | `used` + rok od 2 min | `index.js` `/api/verify` |
| Promjena podatka | hash ne odgovara potpisu sveučilišta | korak 5 |
| Ispisan student / izgubljen mobitel | opoziv na lancu | `/admin/revoke` |
| Provjeritelj traži previše | profil, točno podudaranje | korak 6 |
| Kod iz menze u kinu | provjera svrhe | `/api/verify` |
| Pogađanje koda za prijavu | 5 pokušaja, rok 10 min | `/auth/verify` |
| Curenje podataka iz zapisa | `verifications` bez osobnih podataka | shema |

Pošteno o demu (reći ako žiri pita):
- Ključ mobitela je u `localStorage`. U produkciji ide u **passkey / Secure Enclave** (WebAuthn).
- Prijava je kodom na ekranu. U produkciji je **eduID (OIDC)**.
- Server je posrednik za QR. Provjera se može raditi i **offline na skeneru**, jer treba samo javni ključ sveučilišta i popis opoziva.

---

## 8. Što je pravo, a što demo

| Pravo i radi | Demo / simulirano |
|---|---|
| kriptografija (Ed25519, ECDSA P-256, SHA-256, SD-JWT princip) | prijava (kod umjesto eduID-a) |
| QR, skener, jednokratnost, opoziv, lanac s provjerom integriteta | podaci o studentima, rasporedu, menzi (seed) |
| uživo obavijesti (SSE), PWA instalacija | lanac je lokalni (ugovor je spreman za testnet) |
| SUM sastavnice, kalendar, sustavi (iz službenih vodiča) | broj studenata 7.311 (Wikipedia, provjeriti) |

---

## 9. Integracija sa SUM-om (put do produkcije)

1. **eduID (OIDC)** umjesto koda. `/auth/start` postaje preusmjeravanje na eduid.sum.ba.
2. **ISS / Studomat API**: raspored, ispiti, ocjene. Adapter u `server/integracije/` (zadatak za Bošu).
3. **issi.sum.ba**: naša iskaznica postaje digitalna verzija postojeće.
4. **SUMARUM**: obavijesti predmeta i rokovi predaje.
5. **Menza (Studentski centar)**: jelovnik i kvota obroka iz njihovog sustava.
6. **Testnet → EBSI**: europska blockchain infrastruktura za diplome. Isti model, samo drugi registar.

---

## 10. Kako radimo kao tim

- **HQ (`/hq`)** je izvor istine za zadatke. Kad počneš raditi nešto: pomakni zadatak u "Radi se". Kad završiš: "Na pregledu", a Jure ga pregleda.
- **AI agenti** (Claude, Codex, ChatGPT) prvo čitaju `AGENTS.md`. Kad agent nešto napravi, javi u HQ: `node scripts/javi.mjs maki 1003 --agent "Claude: …"`.
- **Git:** svatko radi na svojoj grani (`maki/testovi-verify`), PR u `main`, Jure odobrava. Commitovi i PR-ovi se sami pojavljuju u HQ kad se postavi `DEKOD_GITHUB_REPO`.
- **Nikad** ne commitaj `.env`, ključeve ni `server/data/`.
