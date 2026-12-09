# Punomoć: upute za AI asistenta (Claude, ChatGPT, Codex…)

Ovaj dokument pročitaj prije bilo kakve izmjene u mapi `punomoc/`. Pisan je da AI asistent člana tima Dekod odmah zna što je projekt, kako radi i kako ga mijenjati, a da ništa ne pokvari.

## Što je projekt (za laika)

Digitalna punomoć na mobitelu. Vlasnik (npr. Ana iz Njemačke) u aplikaciji dopusti zastupniku (brat Ivan ili AI agent) **jednu stvar** (npr. produženje registracije auta, jednom). Zastupnik na šalteru pokaže **QR kod**, šalter ga skenira i vidi zeleno ili crveno. Vlasnik ovlast povlači jednim dodirom.

Usporedba za žiri: **kao COVID potvrda**. Osoba pokaže QR, šalter skenira, ne treba spajanje na sustav ustanove. Integracija u njihov program je tek faza 2.

Hackathon by SUMIT 2026 (Mostar), tim Dekod, Web3 tema. Pitch 10.12. u 12 h.

## Uživo

| Što | Adresa |
|---|---|
| Aplikacija (3 mobitela: vlasnik, zastupnik, ustanova) | https://punomoc-production.up.railway.app |
| Ekran za skeniranje (za šalter) | https://punomoc-production.up.railway.app/provjera.html |
| Prezentacija (12 slajdova, strelice) | https://punomoc-production.up.railway.app/prezentacija.html |

## Pokretanje lokalno

Treba Node **22.13+** (koristi ugrađeni `node:sqlite`, bez npm paketa).

```bash
cd punomoc
node --no-warnings server.js     # http://localhost:4520
node --test test.mjs             # testovi, moraju proći prije commita
```

## Datoteke

| Datoteka | Što radi |
|---|---|
| `server.js` | HTTP server bez frameworka + SQLite + javni registar (hash lanac). Sva pravila provjere su u `provjeriZahtjev()`. |
| `public/index.html` + `public/app.js` | Demo s tri mobitela. Primjene su u objektu `SCEN` u `app.js`. `?embed=1` je kompaktna verzija za slajd, `?primjena=posta` otvara određenu primjenu. |
| `public/provjera.html` + `provjera.js` | Ekran za šalter: kamera (jsQR) ili link iz QR-a → `POST /api/v2/zahtjev` → zeleno ili crveno. |
| `public/prezentacija.html` + `prezentacija.js` | Slajdovi. Slajd 5 je živa aplikacija u iframeu. Brojevi slajdova se postavljaju sami. |
| `public/vendor/` | qrcode-generator 1.4.4 (MIT), jsQR 1.4.0 (Apache-2.0). Ne mijenjati. |
| `test.mjs` | Testovi: krivotvoreni potpis, drugi dokument, lopov s tuđim ključem, ponovljeni zahtjev, opoziv, registar bez osobnih podataka. |
| `Dockerfile`, `package.json` | Za Railway. |

## Kako provjera radi (bitno za pitanja žirija)

1. Vlasnik i zastupnik imaju svaki svoj ključ (ECDSA P-256, WebCrypto). U demu su ključevi u pregledniku (localStorage), a u stvarnosti bi bili u mobitelu.
2. Vlasnik potpiše ovlast: komu (otisak zastupnikovog ključa), što, kod koga, svrha, koliko puta, do kada.
3. Server upiše u javni registar **samo hash** (`OVLAST_IZDANA`). Imena, dokumenti i svrha nikad ne idu na lanac.
4. Zastupnik potpiše zahtjev **svojim** ključem. QR sadrži taj potpisani zahtjev, a mijenja se svakih 60 s jer server odbija zahtjeve starije od 2 min i ponovljene (nonce).
5. Ustanova (server) provjeri 10 stvari: ovlast postoji, potpis vlasnika, upis u registar, nije povučena, nije istekla, potpis baš tog zastupnika, svjež i neponovljen, dopušten dokument, dopuštena ustanova, nije potrošena.
6. Opoziv potpisuje samo vlasnik (`POVUCI:<id>`) i upisuje se u registar (`OVLAST_POVUCENA`).

Registar je za sada hash lanac u SQLiteu, a ne pravi blockchain. Za pitch to reci iskreno: u pilotu bi registar opoziva išao na javni testnet.

## Kako dodati novu primjenu

1. `server.js`: dodaj stavke u `DOKUMENTI` i, ako treba, u `USTANOVE`.
2. `public/app.js`: dodaj objekt u `SCEN` (kopiraj postojeći i promijeni tekstove, `dokumenti`, `ustanove`, `dokument`, `krivo`, `svrha`).
3. Pokreni testove i klikni kroz primjenu: Nova ovlast → Potvrdi → Trebam (zeleno) → traži i… (crveno) → Netko ukrade (crveno) → Povuci → Trebam (crveno) → Pokaži QR → /provjera.

## Pravila (ne kršiti)

- **Nikakvi osobni podaci na lancu**, samo hashevi.
- **Nema inline `<script>`**: CSP to blokira. Skripte idu u zasebne `.js` datoteke.
- Ne dodavati npm pakete bez potrebe. Server mora ostati bez ovisnosti.
- Sve što je simulirano (AI asistent, sustav ustanove) mora na ekranu pisati "simulirano" ili "demo".
- Tekst za korisnike je na hrvatskom: jednostavne rečenice, bez žargona ("ovlast", "povuci", "smije"), a ne "mandat" ili "revoke".
- Prije commita: `node --test test.mjs` mora proći.

## Deploy (samo Jure ili uz njegov OK)

Railway projekt `moj-sum`, servis `punomoc`. Iz mape `punomoc/`:

```bash
npx -y @railway/cli up --service punomoc --ci --path-as-root .
```

Baza je u kontejneru (`/data`), pa se nakon novog deploya demo vraća na prazno. Za hackathon je to u redu.

## Što još fali (ideje za tim)

- Pravi testnet za registar opoziva (npr. jedan smart contract s `izdana(hash)` / `povucena(hash)`).
- Prijava vlasnika preko e-identiteta (u BiH e-IDDEEA). Za sada je demo.
- Pravi AI asistent (npr. lokalni model preko Ollame) umjesto simuliranog chata.
- Provjeriti praksu MUP-a HNŽ i pošte s punomoćima (pozivom), i taksu za ovjeru u Gradu Mostaru.

## Činjenice iz istraživanja (9.12.)

- Ne koristiti ljekarnu ni izvode iz matične knjige kao primjer: za lijekove nema izvora da treba punomoć, a izvode član obitelji podiže bez punomoći (Zakon o matičnim knjigama FBiH, čl. 64).
- Upravni postupak FBiH (ZUP čl. 58, 59, 63): punomoć pisana ili usmena, ovjera samo kad organ sumnja, e-potpisan podnesak vrijedi.
- Pošta: ovjerena punomoć, smije je ovjeriti i sama pošta.
- Nekretnine, nasljedstvo, brak: notar, e-potpis to ne zamjenjuje (Zakon o el. potpisu BiH 2006, čl. 5(2)).
- 6 KM godišnje × korisnici ne daje milijun u HNŽ (treba ~93 % odraslih). Model: po punomoći + po provjeri.
