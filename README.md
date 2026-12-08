# Moj SUM · tim Dekod

**Cijeli studij. U džepu.** Studentska super-aplikacija i provjerljiva digitalna iskaznica za Sveučilište u Mostaru.
Hackathon by SUMIT 2026, izazov **S2 · Digitalni studentski novčanik**. Tim: Jure, Ante, Slavica, Maki, Boša.

## Pokretanje (Node.js 22+)
```bash
npm run setup
npm run dev        # http://localhost:5173  (API na :4510)
npm test           # 14 testova backenda
npm start          # produkcija: sve na http://localhost:4510
```

| Adresa | Što | Demo prijava |
|---|---|---|
| `/` | studentska aplikacija | `ana.kovac@fsre.sum.ba` (kod se vidi na ekranu) |
| `/skener` | blagajna menze, knjižnica, partneri | PIN-ovi upisani automatski |
| `/referada` | SUM admin | PIN 2026 |
| `/hq` | timska ploča uživo | Jure 1000 · Ante 1001 · Slavica 1002 · Maki 1003 · Boša 1004 |
| `/pitch/` | prezentacija | — |

## Dokumenti
- [docs/TIM_START.md](docs/TIM_START.md): **tim počinje ovdje** (preuzmi, pokreni, kako radimo)
- [docs/ARHITEKTURA.md](docs/ARHITEKTURA.md): kako sve radi, od baze do gumba (**počni ovdje**)
- [docs/ZA_MAKIJA_PREGLED.md](docs/ZA_MAKIJA_PREGLED.md): 23 popravljena buga i kako se testira
- [docs/APP_STORE_I_GOOGLE_PLAY.md](docs/APP_STORE_I_GOOGLE_PLAY.md): objašnjenje za tim (iPhone i Android)
- [docs/DAN_HACKATHONA.md](docs/DAN_HACKATHONA.md): raspored 9.12. od 8 do 22 h
- [docs/PITCH.md](docs/PITCH.md): skripta, demo u 100 sekundi, teška pitanja
- [docs/OBJAVA.md](docs/OBJAVA.md): web, Google Play, App Store, Mac/Windows
- [docs/VODJENJE_TIMA.md](docs/VODJENJE_TIMA.md): kako voditi tim (za Juru)
- [AGENTS.md](AGENTS.md): pravila za AI agente i tko što smije mijenjati

## Struktura
```
server/       Node API bez frameworka · SQLite · kriptografija iskaznice · testovi
web/          React + Vite + Tailwind · student, skener, referada, HQ · PWA
contracts/    Solidity registar izdavatelja i opoziva (testnet)
docs/         arhitektura, dan hackathona, pitch
desktop/      Electron aplikacija za Mac i Windows
web/android, web/ios   Capacitor projekti za Google Play i App Store
vsl/          snimanje zaslona za video vodič
scripts/      dev.mjs (pokreće sve), javi.mjs (javi u HQ)
```
