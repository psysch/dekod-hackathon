# Upute za AI agente (Claude Code, Codex, ChatGPT, Cursor)

Projekt: **Dekod**, studentska super-aplikacija + provjerljiva iskaznica za Sveučilište u Mostaru (Hackathon by SUMIT, 9.–10.12.2026.).
Prije bilo čega pročitaj `docs/ARHITEKTURA.md`.

## Tim i vlasništvo nad kodom
| Tko | Uloga | Smije mijenjati |
|---|---|---|
| Jure | glavni inženjer, sigurnost, odobrava merge | sve |
| Ante, Slavica | frontend i dizajn (Slavica i pitch) | `web/src/**`, `web/public/**`, `docs/PITCH.md` |
| Maki, Boša | backend | `server/**`, `contracts/**` |

Ne diraj tuđe područje bez dogovora. `server/wallet.js` (kriptografija) mijenja se **samo** uz Jurin pregled.

## Pravila
1. Jezik sučelja i komentara je **hrvatski**.
2. Prije predaje pokreni `npm test`, a za frontend `cd web && npm run build`. Oboje mora proći.
3. Novi API: dodaj rutu u `server/index.js` (`routes`), dopuni `server/test/api.test.mjs` i tablicu u `docs/ARHITEKTURA.md`.
4. Nikad ne stavljaj osobne podatke na lanac (`appendBlock`) ni u tablicu `verifications`.
5. Dizajn: koristi komponente iz `web/src/ui/index.jsx` i tokene iz `web/src/index.css`. Bez novih boja. Svaki ekran mora raditi na 375 px.
6. Ne izmišljaj podatke o SUM-u. Stvarni su u `server/content/sum.js`. Ako nešto nije potvrđeno, napiši "provjeriti".
7. Bez novih ovisnosti (npm paketa) bez Jurinog OK-a.
8. Tajne (`.env`, tokeni, PIN-ovi za produkciju) nikad u git.

## Javi timu što si napravio
Nakon svakog većeg koraka:
```bash
node scripts/javi.mjs <ime> <pin> --agent "Claude: dodao X, testovi prolaze, čeka review"
```
Poruka se odmah pojavi u Dekod HQ (`/hq`) svima u timu.

## Git
Grana po zadatku: `<ime>/<kratki-opis>`. Commit poruke na hrvatskom, u sadašnjem vremenu ("Dodaje testove za opoziv"). PR u `main`, a Jure odobrava.
