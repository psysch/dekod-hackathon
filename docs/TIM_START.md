# Tim Dekod · kako početi raditi (5 minuta)

Aplikacija već radi uživo: **https://mojsum.affluo.io** (HQ: `/hq`, prezentacija: `/pitch/`).
Ovdje piše kako je dobiti na svoj laptop i kako radimo zajedno da si ne gazimo kod.

## 1. Jednom instaliraj
- **Node.js 22** (nodejs.org, LTS)
- **Git** (git-scm.com) i račun na github.com
- Editor: VS Code ili Cursor

## 2. Preuzmi i pokreni
```bash
git clone <LINK_REPOA>
cd dekod-hackathon
npm run setup
npm run dev
```
Otvori **http://localhost:5173**. Prijava: `ana.kovac@fsre.sum.ba` (kod se pokaže na ekranu).
Promjene u kodu vide se odmah, bez ponovnog pokretanja.

Lokalni PIN-ovi (samo na tvom laptopu): referada `2026`, HQ Jure `1000`, Ante `1001`, Slavica `1002`, Maki `1003`, Boša `1004`.
PIN za živi HQ svatko dobije privatno od Jure.

## 3. Tko što dira
| Tko | Mape |
|---|---|
| **Ante, Slavica** (frontend, dizajn) | `web/src/`, `web/public/` |
| **Slavica** (pitch) | `web/public/pitch/index.html`, `docs/PITCH.md` |
| **Maki, Boša** (backend) | `server/` |
| **Jure** (glavni inženjer, sigurnost) | sve, merge u `main`, objava |

`server/wallet.js` (kriptografija iskaznice) mijenja se samo uz Juru.

## 4. Kako radimo (svaki zadatak isto)
```bash
git checkout main && git pull          # uzmi najnovije
git checkout -b maki/testovi-dogadjaj  # svoja grana: ime/sto-radis
# ... radiš ...
npm run check                          # testovi + build MORAJU proći
git add -A && git commit -m "Dodaje testove za događaj"
git push -u origin maki/testovi-dogadjaj
```
Zatim na GitHubu otvori **Pull Request**. Jure pregleda i spoji u `main`.

Pravila:
- **Nitko ne gura ravno u `main`.**
- Male promjene, često. Jedan PR = jedna stvar.
- Prije PR-a uvijek `npm run check`.
- Zapelo? Odmah javi u HQ ili Juri, ne čekaj sat vremena.

## 5. HQ (zadaci)
Na **/hq** je ploča sa zadacima. Kad kreneš raditi, pomakni zadatak u "Radi se", a kad otvoriš PR u "Na pregledu".
Tvoj AI agent može javiti napredak: `node scripts/javi.mjs maki <pin> --agent "Claude: dodao X"`.

## 6. AI agenti (ChatGPT, Claude, Cursor)
Agentu prvo daj da pročita `AGENTS.md` i `docs/ARHITEKTURA.md`. Ti odgovaraš za ono što agent napiše: pregledaj prije PR-a.

## 7. Objava uživo (radi samo Jure)
```bash
npx -y @railway/cli up --service moj-sum --ci
```
Nakon objave: `https://mojsum.affluo.io/api/health` mora vratiti `"ok":true`.

## Korisne naredbe
| Naredba | Što radi |
|---|---|
| `npm run dev` | pokreće sve za razvoj (web :5173, API :4510) |
| `npm test` | 17 testova backenda |
| `npm run check` | testovi + build (prije svakog PR-a) |
| `node vsl/e2e.mjs` | robot klikne svaki gumb (server mora raditi: `npm start`) |
| `rm -rf server/data` | obriše lokalnu bazu (čisti početak) |

## Dokumenti
`docs/ARHITEKTURA.md` (kako sve radi) · `docs/DAN_HACKATHONA.md` (raspored 8–22 h) · `docs/PITCH.md` (skripta) · `docs/ZA_MAKIJA_PREGLED.md` (popravljeni bugovi)
