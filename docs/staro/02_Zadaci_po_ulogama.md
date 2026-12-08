# Dekod · Zadaci po ulogama

Baza je gotova i radi: aplikacija (`app/`), smart contract (`contracts/`), deck (`deck/`), skripta (`01_Pitch_skripta.md`).
Do 9.12. svatko poboljšava SVOJ dio. 9.12. s mentorima dorađujemo, ne krećemo od nule.

## 1. Glavni inženjer (lead)
- [ ] Pokreni app lokalno (`README.md`), prođi cijeli demo 3×.
- [ ] Deploy `contracts/StudentCredentialRegistry.sol` na testnet kroz Remix (Base Sepolia ili Polygon Amoy). Zapiši adresu ugovora.
- [ ] Spoji backend da opoziv piše na pravi testnet (ethers.js), a lokalni lanac ostavi kao rezervu ako internet padne.
- [ ] Code review svega što ostali promijene prije 9.12. navečer.
- [ ] Odluči: deploy aplikacije na internet (Vercel/Render) da žiri skenira s vlastitim mobitelom?

## 2. Frontend i dizajn
- [ ] Pravi QR kod (biblioteka `qrcode`) umjesto vizualnog, i da se novčanik otvori na pravom mobitelu.
- [ ] Logo Dekod (trenutno samo tekst + zelena kockica).
- [ ] Mobilni prikaz novčanika (zasebna stranica `/novcanik` za pravi mobitel).
- [ ] Uskladi deck s logom; ubaci 2–3 screenshota aplikacije u slajdove 5 i 7.

## 3. Backend
- [ ] Prebaci pohranu iz `data/state.json` u SQLite (ostaje bez servera).
- [ ] Profili provjeritelja iz baze + endpoint za dodavanje novog partnera.
- [ ] Rok trajanja zahtjeva (QR) na 2 minute; logiraj svaku provjeru (bez osobnih podataka).
- [ ] Testovi za `/api/verify` (svih 9 provjera).

## 4. Kibernetička sigurnost
- [ ] Threat model na 1 stranici: tko napada, što želi, kako ga zaustavljamo.
- [ ] Uživo pokaži 4 napada (screenshot, replay = Shift+R, promjena podatka, opoziv) i snimi ih kao backup.
- [ ] Popis što ide na lanac / što nikad ne ide (GDPR).
- [ ] Ključ na uređaju: objasni zašto je u demu localStorage, a u produkciji Secure Enclave / passkey (WebAuthn).
- [ ] Odgovori za žiri u `01_Pitch_skripta.md` (proširi).

## 5. Pitch i prezentacija
- [ ] Pročitaj skriptu naglas s timerom, skrati na ispod 5:00.
- [ ] Upiši imena tima na slajd 12, provjeri brojku studenata SUM-a i ubaci je na slajd 3 ili 11.
- [ ] Pitaj 3 studenta: koliko kartica/lozinki imaju i kad su zadnji put tražili potvrdu o statusu. Jedan citat ide na slajd 2.
- [ ] Uvježbaj prijelaz deck → demo → deck (dva taba, bez traženja miša).
- [ ] Generalne probe: 9.12. u 18, 19:30 i 21 h.

## Raspored do hackathona
- **4.–5.12.** svatko pokrene app i pročita svoj dio
- **6.–7.12.** rad na zadacima, lead radi review
- **8.12.** prva proba pitcha cijeli tim
- **9.12.** 8–22 h hackathon (raspored u `00_Tim_Dekod.md`)
- **10.12.** 12 h pitch
