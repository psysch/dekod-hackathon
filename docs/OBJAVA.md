# Objava · web, Google Play, App Store, računalo

Jedna aplikacija, četiri ulaza. Sve četiri verzije otvaraju **istu web aplikaciju** s našeg servera, pa se svaka promjena odmah vidi svugdje, bez nove verzije u trgovini.

| Gdje | Što je | Stanje | Tko |
|---|---|---|---|
| **Web** | `https://<naša adresa>` (instalira se i kao aplikacija, PWA) | spremno, čeka objavu | Jure |
| **Mac** | `desktop/release/Moj SUM-1.0.0-arm64.dmg` | **izgrađeno** (nepotpisano) | Jure |
| **Windows** | `cd desktop && npm run dist:win` | spremno za izgradnju | Boša |
| **Android / Google Play** | `web/android` (Capacitor projekt) | projekt spreman, treba Android Studio | Maki |
| **iPhone / App Store** | `web/ios` (Capacitor projekt) | projekt spreman, treba Xcode na Macu | Jure / tko ima Xcode |

> **Prvo web.** Mobilne i desktop verzije otvaraju adresu iz `web/capacitor.config.json` (`server.url`) i `desktop/config.json` (`appUrl`). Dok web nije online, tamo piše `mojsum.example.com`. Nakon objave zamijeni obje adrese pravom.

---

## 1. Web (Railway + naša domena)
1. `railway login` (jednom), zatim iz korijena repoa: `railway init` → `railway up`. Railway sam pročita `Dockerfile` i `railway.json`.
2. U Railwayu dodaj **Volume** montiran na `/data` (tamo živi baza).
3. Varijable (Settings → Variables), sve bez navodnika:
   - `DEKOD_ADMIN_PIN` = jak PIN referade
   - `DEKOD_PIN_JURE`, `DEKOD_PIN_ANTE`, `DEKOD_PIN_SLAVICA`, `DEKOD_PIN_MAKI`, `DEKOD_PIN_BOSA` = PIN-ovi za HQ (6+ znamenki, svakome privatno)
   - `DEKOD_PIN_MENZA_RODOC`, `DEKOD_PIN_KNJIZNICA`, `DEKOD_PIN_KINO`, … = PIN-ovi skenera
   - `ANTHROPIC_API_KEY` = ključ za SUM AI (bez njega AI odgovara iz vodiča)
   - `DEKOD_GITHUB_REPO` = `vlasnik/repo` za commitove u HQ
   - `DEKOD_DEMO=1` za hackathon (kod za prijavu na ekranu, demo račun Ana). Bez toga je u produkciji demo **isključen**.
   - ⚠️ Bez `DEKOD_ADMIN_PIN` server u produkciji **neće krenuti** (namjerno, sigurnost).
4. Domena: Railway → Settings → Networking → Custom domain (npr. `mojsum.<domena>`). Kod pružatelja DNS-a dodaj CNAME koji Railway pokaže. HTTPS se uključi sam.
5. Provjera: `https://<adresa>/api/health` mora vratiti `{"ok":true,...}`.

## 2. Računalo
- **Mac:** `cd desktop && npm install && npm run dist:mac` → `release/*.dmg`. Nepotpisano: prvi put desni klik → Otvori. Za distribuciju bez upozorenja treba Apple Developer ID (99 $/god) i notarizacija.
- **Windows:** `npm run dist:win` na Windowsu → `release/*.exe` instalacija u jedan klik.
- Brzi test bez gradnje: `MOJSUM_URL=http://localhost:4510 npx electron .`

## 3. Google Play (Android)
1. Instaliraj **Android Studio** (ima Java i Android SDK).
2. `cd web && npx vite build && npx cap sync android && npx cap open android`
3. Ikone: `npx @capacitor/assets generate --iconBackgroundColor '#004379'` (izvor `web/resources/icon.png` 1024×1024).
4. Android Studio → Build → **Generate Signed App Bundle** (.aab). **Ključ za potpis čuvaj zauvijek**, bez njega nema novih verzija.
5. **Google Play Console** (25 $ jednokratno) → nova aplikacija → upload .aab → podaci (privatnost, sadržaj, snimke zaslona).
6. ⚠️ Novi **osobni** račun mora proći **zatvoreno testiranje s najmanje 12 testera kroz 14 dana** prije javne objave. **Račun organizacije** (npr. sveučilišta) to nema. Za hackathon: interno testiranje (do 100 ljudi, odmah).

## 4. App Store (iPhone)
1. Treba **Mac s Xcodeom** (besplatno iz App Storea, ~10 GB) i **Apple Developer** račun (99 $/god).
2. `cd web && npx vite build && npx cap sync ios && npx cap open ios`
3. Xcode → Signing & Capabilities → tim i Bundle ID `ba.sum.mojsum` → Product → **Archive** → Distribute → App Store Connect.
4. **TestFlight** za testiranje (internih testera odmah, vanjskih nakon kratkog pregleda).
5. ⚠️ Apple odbija aplikacije koje su "samo web stranica u okviru" (pravilo 4.2). Prije predaje dodajte nativne stvari: push obavijesti, Face ID za iskaznicu (Capacitor plugin), widget s rasporedom. To je posao za drugu fazu, ne za hackathon.

## Za hackathon (realno)
- **9.–10.12.:** web na pravoj adresi + instalacija na mobitel kao aplikacija (PWA) + Mac aplikacija. To žiri može instalirati odmah.
- **Nakon hackathona:** Google Play interno testiranje (dani) → App Store TestFlight (tjedan) → javno uz račun sveučilišta.
