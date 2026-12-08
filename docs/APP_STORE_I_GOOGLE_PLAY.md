# Moj SUM u App Storeu i na Google Playu · objašnjenje za tim

Ovo pročitajte kad netko pita "kako ćemo ovo staviti u App Store?".

## 1. Kratki odgovor (reci timu ovako)
> "Aplikacija je već spremna za obje trgovine. Kod za iPhone je u `web/ios`, a za Android u `web/android`. Ima Face ID za iskaznicu, podsjetnike za ispite i ikone. Treba nam još troje: server online, developerski računi (Apple 99 $ godišnje, Google 25 $ jednom) i jedan Mac s Xcodeom za iPhone verziju. Od predaje do trgovine: Android nekoliko dana, iPhone oko tjedan dana."

## 2. Kako je aplikacija složena
```
 ┌───────────────── jedan kod (web/src, React) ─────────────────┐
 │                                                               │
 ▼                     ▼                      ▼                  ▼
 Web (PWA)             iPhone (Capacitor)     Android (Capacitor) Mac/Windows (Electron)
 preglednik + ikona    App Store              Google Play         .dmg / .exe
 na početnom zaslonu   web/ios                web/android         desktop/
            \______________________ svi zovu isti server (API) ______________/
```
- **Capacitor** uzme našu React aplikaciju i zapakira je u pravu iOS i Android aplikaciju. Sučelje je **unutar aplikacije** (ne učitava se stranica s interneta), a server se zove samo za podatke.
- Svaka promjena u `web/src` vrijedi za sve četiri verzije odjednom.

## 3. Što aplikacija ima "nativno" (zašto je Apple neće odbiti)
Apple odbija aplikacije koje su samo web stranica u okviru (pravilo 4.2). Moj SUM ima:
| Funkcija | Što radi | Kod |
|---|---|---|
| **Face ID / Touch ID / otisak** | potvrda prije aktivacije i prije svakog dijeljenja iskaznice | `web/src/lib/native.js` → `confirmBiometric` |
| **Podsjetnici za ispite** | dan prije u 9 h i 2 sata prije prijavljenog ispita, i bez interneta | `scheduleExamReminders` |
| **Haptika** | vibracija kad blagajna odobri ili odbije | `haptic` |
| **Splash ekran i status traka** | izgled kao svaka iOS/Android aplikacija | `initNative` |
| **Iskaznica vezana za uređaj** | ključ nastaje na mobitelu | `web/src/lib/wallet.js` |

Sljedeći korak za još bolju ocjenu: **push obavijesti** (nova obavijest iz referade) i **widget** s današnjim rasporedom.

## 4. Što je već napravljeno
- ✅ iOS projekt `web/ios`: Bundle ID `ba.sum.mojsum`, ikone u svim veličinama, splash, opis za Face ID, privacy manifest (`PrivacyInfo.xcprivacy`), oznaka za izvoz enkripcije.
- ✅ Android projekt `web/android`: paket `ba.sum.mojsum`, ikone (100 veličina), splash, dozvole (obavijesti, biometrija).
- ✅ Server prihvaća pozive samo iz naše aplikacije (CORS lista).
- ✅ Stranica privatnosti: `/privatnost` (obavezna u obje trgovine).
- ✅ Brisanje podataka u aplikaciji: Postavke → Obriši moje podatke (Apple to traži).
- ✅ Snimke zaslona za trgovine: `~/Downloads/Moj-SUM/Trgovine/` (iPhone 1290×2796, Android 1080×1920).
- ✅ Tekst za trgovine: odjeljak 7 ispod.

## 5. Što još treba (i tko)
| Korak | Tko | Cijena | Vrijeme |
|---|---|---|---|
| Server online na pravoj adresi (HTTPS) | Jure | Railway ~5 $/mj | 30 min |
| Google Play Console račun | tim ili sveučilište | 25 $ jednom | 1–2 dana (provjera identiteta) |
| Apple Developer račun | tim ili sveučilište | 99 $ godišnje | 1–2 dana; za organizaciju treba D-U-N-S broj (do 2 tjedna) |
| Mac s **Xcodeom** (iPhone verzija) | tko ima Mac | besplatno | Xcode ~10 GB |
| **Android Studio** (Android verzija) | Maki | besplatno | instalacija ~1 h |

**Bitno: na čije ime?** Ako aplikacija nosi ime "Moj SUM" i SUM-ov znak, Apple i Google traže da je objavi **Sveučilište** (njihov račun) ili da imamo njihovo pismeno dopuštenje. Za hackathon i testiranje koristimo svoj račun i **interno testiranje / TestFlight**. Javna objava ide nakon dogovora sa SUM-om.

## 6. Korak po korak
### Priprema (jednom)
```bash
cd web
MOJSUM_API=https://<adresa-servera> npm run build:native
```
Ovo izgradi aplikaciju s adresom servera i prebaci je u `ios/` i `android/`.

### Android → Google Play (Maki)
1. Instaliraj Android Studio, pa `npx cap open android`.
2. Pokreni na svom mobitelu (USB, "Run") i testiraj.
3. Build → **Generate Signed App Bundle** → napravi ključ (`mojsum-upload.jks`). **Ključ i lozinku čuvaj na sigurnom zauvijek**, bez njih nema novih verzija.
4. Play Console → Create app → **Internal testing** → upload `.aab` → dodaj tim kao testere. Za par sati je na vašim mobitelima.
5. ⚠️ Novi **osobni** račun mora prije javne objave proći **zatvoreno testiranje s najmanje 12 testera kroz 14 dana**. Račun organizacije (sveučilišta) to ne mora.
6. Popuni: Data safety (podaci iz odjeljka 7), oznaka sadržaja, poveznica na privatnost, snimke zaslona.

### iPhone → App Store (onaj s Macom)
1. Instaliraj Xcode iz Mac App Storea, pa `npx cap open ios`.
2. Xcode → projekt App → **Signing & Capabilities** → odaberi tim (Apple Developer račun), Bundle ID `ba.sum.mojsum`.
3. Provjeri da je `PrivacyInfo.xcprivacy` u projektu (ako nije: povuci ga u mapu App u Xcodeu, kvačica "Add to target App").
4. Product → **Archive** → Distribute App → App Store Connect → Upload.
5. App Store Connect → **TestFlight**: interni testeri (do 100) odmah, vanjski nakon kratke provjere (~1 dan).
6. Za javnu objavu: popuni opis, snimke, privatnost, **demo račun za Appleove recenzente** (`ana.kovac@fsre.sum.ba`, kod se vidi na ekranu u demo načinu) → Submit for Review (obično 1–3 dana).

## 7. Tekst za trgovine
- **Naziv:** Moj SUM
- **Podnaslov (iOS, 30 znakova):** Iskaznica, raspored i menza
- **Kratki opis (Android, 80 znakova):** Studentska iskaznica, raspored, ispiti i menza Sveučilišta u Mostaru.
- **Opis:**
  > Moj SUM je aplikacija za studente Sveučilišta u Mostaru. Cijeli studij na jednom mjestu:
  > • Digitalna studentska iskaznica za menzu, knjižnicu i popuste. Dijeliš samo ono što je potrebno, a potvrđuješ licem.
  > • Raspored po danima i sljedeće predavanje s dvoranom.
  > • Prijava ispita jednim dodirom i podsjetnik dan prije.
  > • Ocjene i ECTS napredak.
  > • Jelovnik menze za cijeli tjedan i preostali obroci.
  > • Vodič za brucoše, karta kampusa i obavijesti.
  > • SUM AI pomoćnik za pitanja o studiju i aplikaciji.
  > Bez lozinki: prijava sveučilišnim eduID računom.
- **Ključne riječi (iOS):** sum,mostar,sveučilište,student,iskaznica,menza,raspored,ispiti,eduid,brucoš
- **Kategorija:** Obrazovanje
- **Dob:** 4+ (bez sadržaja za odrasle)
- **Privatnost:** `https://<adresa>/privatnost`
- **Podaci (App Privacy / Data safety):** ime i e-mail, povezani s korisnikom, samo za funkcionalnost aplikacije. Nema praćenja i nema oglasa. Podaci se šalju šifrirano (HTTPS). Korisnik može zatražiti brisanje.

## 8. Česta pitanja tima
- **Moramo li pisati Swift ili Kotlin?** Ne. Sve je u `web/src` (React). Nativni dio rade gotovi Capacitor dodaci.
- **Kad promijenimo dizajn, treba li nova verzija u trgovini?** Da, jer je sučelje zapakirano u aplikaciju. Web verzija se mijenja odmah, a trgovine kad pošaljemo novu verziju.
- **Može li bez Maca?** Android i web mogu. iPhone verzija traži Mac s Xcodeom (ili plaćeni oblak s Macom).
- **Što ako Apple odbije?** Najčešće zbog: nema demo računa, aplikacija bez servera ne radi, ili "samo web stranica". Zato imamo demo račun, server online i nativne funkcije iz odjeljka 3.
