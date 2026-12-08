# Dekod · Pitch skripta (S2 Digitalni studentski novčanik) · cilj 5:00

Deck: `http://localhost:4510/deck` (strelice ili klik, **F** = cijeli ekran)
Demo: `http://localhost:4510` u drugom tabu, prije pitcha klikni **Reset demo**.

| # | Slajd | Što se govori | Vrijeme |
|---|---|---|---|
| 1 | Naslov | "Mi smo Dekod. Napravili smo studentski novčanik: jedna iskaznica za cijeli SUM." | 0:10 |
| 2 | Brucoš | "Zamislite brucoša prvi tjedan. Za menzu jedna kartica, za knjižnicu druga, za kino popust kopija osobne. Dignite ruku: tko je ove godine stajao u redu za potvrdu o statusu?" (pauza, pogledaj ruke) | 0:30 |
| 3 | Problem | "Tri boli. Previše kartica i lozinki. Dijelimo previše: kinu treba samo 'da, student sam', a dobije JMBG. I provjera je spora: papirnatu potvrdu lako je krivotvoriti, a nitko neće zvati referadu za svakog studenta." | 0:35 |
| 4 | Rješenje | Pročitaj rečenicu sa slajda polako. Ništa ne dodaj. | 0:15 |
| 5 | Kako radi | "Tri strane. Sveučilište jednom potpiše iskaznicu. Student je drži na mobitelu. Menza provjeri potpis za pet stotinki i nikoga ne zove." | 0:25 |
| 6 | **DEMO** | Prebaci na demo (vidi dolje). | 1:30 |
| 7 | 2 od 11 | "Menza je vidjela dva podatka od jedanaest. Kino zna da imaš manje od 26. Ne zna kad si rođen." | 0:20 |
| 8 | Zašto Web3 | "Zašto blockchain? Jer u igri je pet strana koje si ne moraju vjerovati. Na lancu je samo ključ sveučilišta i popis opozvanih iskaznica, nijedan osobni podatak." | 0:30 |
| 9 | Sigurnost | (govori osoba za sigurnost) "Pokušali smo ga probiti na četiri načina. Sva četiri su odbijena, i to ste upravo vidjeli uživo." | 0:25 |
| 10 | Standardi | "Ovo nije naš izmišljeni format. Isti model koristi EU digitalni novčanik." | 0:15 |
| 11 | Rast | "Pilot na jednom fakultetu, pa partneri u Mostaru, pa ista iskaznica nosi i ispite za Erasmus." | 0:20 |
| 12 | Tim | Svatko kaže ime i jednu riječ što je radio. | 0:10 |
| 13 | Kraj | "Jedna iskaznica. Nula lozinki. Samo nužno. Tražimo pilot s menzom i knjižnicom." Stani. Šuti. | 0:10 |

## Demo (90 s), redom
1. **Aktiviraj novčanik** na mobitelu: "Nema lozinke. Ključ nastaje na mobitelu i ne izlazi s njega."
2. Lijevo **Izdaj digitalnu iskaznicu**: "Referada jednim klikom. Iskaznica je potpisana."
3. Desno **Studentska menza** → na mobitelu **Skeniraj QR**: "Menza traži dva podatka. Ostalih devet ostaje zaključano." → **Podijeli**.
4. Pokaži zelene kvačice: "Odobreno za 35 milisekundi, bez upita sveučilištu."
5. **Kino** → Skeniraj → Podijeli: "Mlađi od 26: DA. Datum rođenja ne vidi."
6. Lijevo **Opozovi** ("Ana se ispisala") → opet **Menza** → Skeniraj → Podijeli → crveno **Odbijeno**. Pokaži blok OPOZIV na dnu.
7. (ako ima vremena) **Shift+R** = napadač ponovno šalje isti dokaz → Odbijeno.

**Backup:** snimka ekrana cijelog demo-a na laptopu i mobitelu. Ako nešto pukne, pusti snimku i nastavi bez isprike.

## Pitanja žirija (pripremi odgovore)
- **Što ako izgubim mobitel?** Sveučilište opozove staru iskaznicu i izda novu na novi uređaj. Stara odmah ne prolazi.
- **Zašto ne obična baza na SUM-u?** Tada svaki partner mora pitati SUM za svakog studenta, a SUM vidi gdje student jede i ide u kino. Ovako provjera ide bez posrednika i bez praćenja.
- **Koliko košta zapis na lancu?** Na lancu su samo registracija ključa i opozivi, ne svaka provjera. Provjera je besplatno čitanje.
- **GDPR?** Na lanac ne ide nijedan osobni podatak. Student bira što dijeli, a dijeli minimum.
- **Što ako netko ukrade mobitel?** Novčanik se otključava licem ili otiskom (passkey). Bez toga nema potpisa.
- **Može li menza tražiti više nego treba?** U produkciji su profili provjeritelja registrirani (što koja usluga smije tražiti), a student vidi zahtjev prije nego što išta podijeli.
