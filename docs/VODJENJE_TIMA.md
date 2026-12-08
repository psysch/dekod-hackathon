# Kako voditi tim Dekod (za Juru)

Ti si **glavni inženjer**: odlučuješ o tehnici, čuvaš `main` granu i sigurnost. Nisi onaj koji sve sam piše. Tvoj posao je da svatko zna što radi danas, da ništa ne pukne pred žirijem i da se odluke ne vrte u krug.

## Tko je što
| Tko | Uloga | Kad nešto zapne, pita |
|---|---|---|
| **Jure** | glavni inženjer, sigurnost, merge u `main`, deploy | — |
| **Ante** | frontend, ekrani studentske aplikacije | Juru za tehniku, Slavicu za izgled |
| **Slavica** | dizajn i pitch (deck, skripta, nastup) | Juru za činjenice o aplikaciji |
| **Maki** | backend: API, testovi, Android | Juru |
| **Boša** | backend: baza, integracije (eduID, ISS), Windows | Juru |

Pravilo: **jedna osoba = jedno područje.** Dvoje ne mijenja istu datoteku istovremeno.

## Ritam
**Svaki dan do hackathona (15 min, isto vrijeme, npr. 20 h, poziv ili WhatsApp):**
1. Svatko u jednoj rečenici: što je gotovo, što radi danas, što ga blokira.
2. Ti pomakneš zadatke u **HQ** (`/hq`) i odblokiraš onoga tko je zapeo.
3. Kraj. Bez rasprava dužih od 2 minute. Rasprava se nastavlja samo između dvoje kojih se tiče.

**Na hackathonu 9.12.:** stand-up u 9:30, 13:45 i 17:00 (raspored u `DAN_HACKATHONA.md`).

## Kako dijeliš posao
- Zadatak mora stati u **pola dana** i imati **jasan kraj** ("ekran Ispiti radi na 375 px i prolazi build", a ne "poboljšaj ispite").
- Svaki zadatak ima **vlasnika i rok** u HQ-u. Zadatak bez vlasnika nitko ne radi.
- Daj ljudima ono u čemu su jaki, a jedan mali zadatak u kojem uče.

## Kako čuvaš kvalitetu (tvoj glavni posao)
1. Nitko ne gura ravno u `main`. Svatko radi na svojoj grani (`maki/testovi`) i otvara PR.
2. Ti pregledaš PR: radi li `npm test` (svih 14 testova) i `cd web && npm run build`, je li ekran dobar na mobitelu, je li išta osobno otišlo u log ili na lanac.
3. Merge radiš ti. Ako je PR velik, traži da ga podijele.
4. Nakon 16 h na dan hackathona: **ništa novo**, samo popravci.

## AI agenti u timu
Svi će koristiti ChatGPT, Claude ili Codex. To je u redu, uz tri pravila:
- Agent prvo pročita `AGENTS.md` (tamo piše tko što smije mijenjati).
- Ono što agent napiše, čovjek pregleda prije PR-a. "AI je napisao" nije izgovor za bug.
- Napredak se javlja u HQ: `node scripts/javi.mjs maki <pin> --agent "Claude: dodao testove za opoziv"`. Tako ti vidiš sve uživo na jednom mjestu.

## Kad nastane problem
| Situacija | Što radiš |
|---|---|
| Netko kasni sa zadatkom | Pitaj što ga blokira. Smanji zadatak ili ga podijeli. Ne preuzimaj sam, osim dan prije pitcha. |
| Dvoje se ne slaže oko rješenja | Saslušaj oboje po 2 minute, odluči, zapiši odluku u HQ. Odluka se ne mijenja bez novog razloga. |
| Netko ne radi ništa | Razgovaraj s njim nasamo, ne pred svima. Daj mu jedan mali zadatak s rokom danas. |
| Demo pukne | Imate snimku. Pitch ide dalje, popravak poslije. |
| Mentor predloži veliku promjenu | Zapiši je kao zadatak. Prije 13 h može, poslije samo ako je mala. |

## Kako držiš energiju
- Javno pohvali kad netko nešto dovrši ("Maki, testovi za opoziv su top").
- Svakome daj dio pitcha za izgovoriti (slajd Tim), da svi osjećaju da je i njihovo.
- Hrana i spavanje su dio plana. Umoran tim radi greške u demu.

## Tvoja lista prije pitcha
- [ ] `main` prolazi testove i build
- [ ] web je online, `/api/health` vraća ok
- [ ] demo baza resetirana ujutro
- [ ] snimka dema na mobitelu i USB-u
- [ ] svatko zna svoju rečenicu u pitchu
- [ ] PIN-ovi promijenjeni s demo vrijednosti
