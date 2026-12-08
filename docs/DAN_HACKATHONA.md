# Srijeda 9.12. · 8–22 h · SUMIT zgrada, Kampus Rodoč

Pitch je **četvrtak 10.12. od 12 h**. Aplikacija već radi, pa dan ne trošimo na pisanje od nule. Trošimo ga na tri stvari: **mentori potvrde smjer, demo postane neprobojan, pitch se uvježba 4 puta.**

> ⚠️ Prije 9.12. pitaj organizatore (hackathon@sum.ba) smije li se doći s već napisanim kodom. Ako ne smije, ovo što imamo nosimo kao **prototip / proof of concept**, a 9.12. gradimo nove dijelove po uputama mentora. U pitchu se pošteno kaže što je napravljeno kada.

| Vrijeme | Što | Tko |
|---|---|---|
| **08:00–08:30** | Dolazak, laptopi, internet, `npm run dev` na 2 laptopa (glavni + rezervni) | svi |
| **08:30–09:30** | Odabir teme (S2) i razgovor s mentorom: pokažemo demo u 2 min i pitamo "što bi žiri napao?". Zapisati svaku primjedbu u HQ kao zadatak | Jure, Slavica |
| **09:30–10:00** | Plan dana: Jure podijeli zadatke u HQ (`/hq`), svatko ima 2–3 zadatka do 13 h | Jure |
| **10:00–13:00** | **Blok 1 · gradnja.** FE: popravci iz mentorovih primjedbi, logo, mobilni prikaz na pravim mobitelima. BE: eduID plan, testovi, adapter za ISS. Sigurnost: threat model. Pitch: skripta + slajdovi s pravim screenshotovima | po ulogama |
| **13:00–13:45** | Ručak (u menzi, s iskaznicom iz aplikacije za fotku/video) | svi |
| **13:45–14:15** | **Spajanje 1:** sve grane u `main`, `npm test` + build, demo od početka do kraja | Jure |
| **14:15–17:00** | **Blok 2 · polish.** Samo popravci koji se vide u demu. Ništa novo nakon 16 h | po ulogama |
| **17:00–17:30** | **Feature freeze.** Zadnje spajanje, deploy online (da žiri skenira svojim mobitelom), backup snimka ekrana cijelog dema | Jure, Maki |
| **17:30–18:00** | Drugi krug s mentorom: odglumiti pitch, uzeti kritiku | Slavica + svi |
| **18:00–19:00** | **Proba 1** s timerom (5 min) + pitanja žirija (svatko postavi 2 teška) | svi |
| **19:00–19:30** | Večera | svi |
| **19:30–20:30** | Prepravci slajdova i skripte po probi 1. **Proba 2** | Slavica, Jure |
| **20:30–21:30** | **Proba 3** (generalna: deck + demo uživo + Q&A), pa **proba 4** samo prijelazi deck ↔ demo | svi |
| **21:30–22:00** | Spremiti sve: laptop napunjen, rezervni laptop, video dema na mobitelu i USB-u, reset baze za jutro | Jure, Boša |

**Četvrtak 10.12. ujutro:** 9:00 jedna proba, 11:00 dolazak, reset demo baze, oba laptopa upaljena. **12:00 pitch.**

## Pravila dana
- **HQ je jedini popis zadataka.** Zadatak koji nije u HQ ne postoji.
- **Svaki sat** svatko javi jednu rečenicu u HQ (ili njegov AI agent preko `scripts/javi.mjs`).
- **Nakon 16 h ništa novo.** Samo popravci onoga što se vidi u demu.
- **Demo uvijek mora raditi.** `main` se ne dira bez `npm test` i builda.
- **Spavanje:** pitch je sutra u 12. Bolje 7 sati sna nego jedna funkcija više.
