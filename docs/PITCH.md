# Pitch · 5 minuta · Slavica (i Jure za sigurnost)

Deck: `http://localhost:4510/pitch/` (strelice, **F** za cijeli ekran). Demo je u drugom tabu: `/` za studenta, `/skener` na drugom uređaju ili tabu.

| # | Slajd | Što se govori | Vrijeme |
|---|---|---|---|
| 1 | Naslov | "Mi smo tim Dekod. Napravili smo Moj SUM: aplikaciju u kojoj je cijeli studij na SUM-u u džepu." | 0:10 |
| 2 | Brucoš | "Ponedjeljak, 8:47, Rodoč. Brucoš ima pet lozinki, dvije kartice i ne zna gdje mu je predavanje." Pauza. "Tko se prepoznaje?" | 0:25 |
| 3 | Problem | "Sve postoji, ali ništa nije na jednom mjestu. Za jedan ručak pokažeš tko si, a menzi treba samo da si student sa subvencijom." | 0:30 |
| 4 | Rješenje | Pročitaj rečenicu polako. | 0:15 |
| 5 | Moduli | Pokaži rukom 3 kartice: Danas, Iskaznica, Vodič. Ne čitaj svih 8. | 0:20 |
| 6 | **DEMO** | vidi dolje | 1:40 |
| 7 | 2 od 11 | "Menza je vidjela dva podatka od jedanaest. Kino zna da imaš manje od 26, a ne zna kad si rođen." | 0:20 |
| 8 | SUM već ima iskaznicu | "SUM već ima digitalnu iskaznicu, i to je super. Mi je nadograđujemo." Prođi tablicu red po red, kratko. | 0:30 |
| 9 | Zašto Web3 | "Pet strana koje si ne moraju vjerovati. Na lancu nema nijednog osobnog podatka." | 0:20 |
| 10 | Sigurnost | Jure: "Pokušali smo ga probiti na pet načina. Svih pet odbija, a imamo 14 automatskih testova." | 0:25 |
| 11 | Standardi | "Isti model kao EU digitalni novčanik. Studo to radi u Njemačkoj, Amerikanci imaju iskaznicu u Apple Walletu. Mi spajamo oboje." | 0:20 |
| 12 | Put | "Pilot na FSRE-u u ljetnom semestru, pa cijeli SUM, pa EUPeace i Erasmus." | 0:15 |
| 13 | Model | "Pilot je besplatan. Zatim 4 KM po studentu godišnje, oko 29.000 KM za cijeli SUM. Integracija kao jednokratni projekt, može iz EU fondova." | 0:20 |
| 14 | Tim | Svatko jedna riječ. | 0:10 |
| 15 | Kraj | "Moj SUM. Nula lozinki. Samo nužno. Tražimo pilot s FSRE-om, menzom i knjižnicom." Šuti. | 0:10 |

## Demo · 100 sekundi
1. Mobitel (ili tab na mobilnoj širini), `/`: upiši `ana.kovac@fsre.sum.ba`, kod, **Potvrdi licem**. Reci: "Nema lozinke, ključ nastaje na mobitelu."
2. **Danas:** "Sljedeće predavanje, dvorana, sedam dana do kolokvija, menza danas."
3. **Iskaznica → Menza:** "Menza traži dva podatka, ostalih devet je prekriženo." → **Podijeli licem** → QR.
4. Drugi ekran, `/skener` (Menza): skeniraj QR ili upiši kod → **zeleno**. Na mobitelu u istoj sekundi stigne "Obrok evidentiran, preostalo 28".
5. Referada (`/referada`): Studenti → Ana → **Opozovi** ("izgubila mobitel").
6. Ponovno Menza → **crveno, opozvana**. "Zapis je na javnom lancu."

**Prije pitcha:** obriši `server/data/` i ponovno pokreni server (čista baza). Imaj video dema na mobitelu kao rezervu.

## Teška pitanja
- **"SUM već ima iskaznicu?"** Da, i mi je nadograđujemo: dijeli samo nužno, ne prolazi screenshot, partner provjerava sam. Plus sve ostale usluge na jednom mjestu.
- **"Zašto ne obična baza?"** Tada svaki partner mora pitati SUM za svakog studenta, a SUM vidi gdje student jede i ide u kino. Ovako provjera ide bez posrednika i bez praćenja.
- **"Što ako izgubim mobitel?"** Referada opozove u sekundi, nova aktivacija na novom mobitelu preko eduID-a.
- **"Je li ovo spojeno na pravi ISS?"** Ne još. Podaci su demo, a arhitektura ima mjesto za adaptere (eduID, ISS, SUMARUM). To je prvi korak pilota.
- **"GDPR?"** Na lancu nema osobnih podataka, a zapisi provjera nemaju imena. Student bira što dijeli.
- **"Koliko košta lanac?"** Na lanac idu samo registracija ključa i opozivi, ne svaka provjera. Provjera je besplatno čitanje.
