# Govor: Moj SUM + e-Punomoć (5 minuta, 8 slajdova)

Prezentacija: mojsum.affluo.io/pitch/ (strelice ← →, F za cijeli ekran). Demo: mojsum.affluo.io (Ana), referada: /referada.

## 1. Naslov (15 s)
„Mi smo tim Dekod. Napravili smo Moj SUM: aplikaciju koja prati studenta od upisa do diplome. Zna sve o SUM-u i Mostaru, a AI agenti umjesto tebe obave papirologiju. Ali samo uz tvoju e-Punomoć.“

## 2. Problem (45 s)
„Sjetite se prvog tjedna na faksu. Stranice fakulteta, Studomat, eduID, Studentski centar, Grad Mostar, stari PDF-ovi. Odgovore tražiš po WhatsApp grupama.
Za potvrdu o studiranju moraš osobno u referadu, u radno vrijeme.
A ChatGPT? Ne zna gdje je referada FSRE ni koji su rokovi na SUM-u. I ne smije ništa poslati u tvoje ime, jer mu ne smiješ dati lozinku.“

## 3. Za koga (30 s)
„Prvo brucoši, jer imaju najviše pitanja. Zatim svih pet godina: aplikacija zna na kojoj si godini i nudi ono što ti tada treba.
S druge strane su referade, Studentski centar i Grad. Njima molbe stižu uredno i provjereno.
Naš idealni korisnik je brucoš koji nije iz Mostara. Kupac je Sveučilište ili Studentski centar.“

## 4. Rješenje (40 s)
„Tri stvari. Zna, radi, sigurno.
**Zna:** baza iz javnih izvora o SUM-u, fakultetima i Gradu, karta Mostara i Moj put po godinama.
**Radi:** tim agenata. Vito sluša i prosljeđuje pitanje. Rea je za referadu, Dino za smještaj, Mia za kampus, Bruno za Grad i Luka za kartu.
**Sigurno:** agent ne dobije lozinku. Dobije e-Punomoć za jednu stvar, do roka, potpisanu ključem tvog mobitela. Povučeš je jednim dodirom.“

## 5. Demo (1 min 20 s)
1. SUM AI → „Treba mi potvrda o statusu studenta“. Pokaži da je Vito pitanje dao Rei.
2. **Neka agent pošalje** → Složi punomoć → Potvrdi licem → Pusti agenta da odradi → zeleno, molba poslana.
3. **Test: radnja izvan punomoći** → crveno: „Punomoć vrijedi samo za: Potvrda o statusu studenta“.
4. Referada (/referada, Molbe agenata) → „Punomoć vrijedi“, 4 zelene kvačice, Odobri i riješi.
5. **Opozovi** → referada vidi „OPOZVANA“.
6. Ako ostane vremena: Moj put → klik na pitanje, Kampus → Karta → Upute.

## 6. Web3 (30 s)
„Na javni lanac idu samo otisci: da je punomoć izdana, da je povučena, otisak svake molbe i svako plaćanje u menzi koje je agent napravio. Nema imena ni sadržaja.
Bilo tko može provjeriti da molba nije mijenjana i da punomoć nije povučena.
A molba ide i na webhook, preko Makea ili Zapiera, ravno u mail referade. Referada ne mora ništa instalirati.“

## 7. Primjenjivost (30 s)
„Radi s onim što SUM već ima: eduID, mail referade, javne stranice. Što nije potvrđeno, piše „provjeriti“. Počinjemo pilotom na jednom fakultetu, FSRE-u, s referadom i menzom, jedan semestar.“

## 8. Što dalje (15 s)
„Tražimo pilot s FSRE-om, referadom i Studentskim centrom u ljetnom semestru 2027. Moj SUM: pitaš, agent obavi, ti odlučuješ. Hvala.“

## Teška pitanja
- **Po čemu ste drugačiji od ChatGPT-a?** Zna lokalne podatke (SUM, Mostar) i smije djelovati, ali samo uz potpisanu punomoć za jednu stvar.
- **Što ako agent pogriješi?** Može samo ono što piše u punomoći. Sve ostalo se odbije, a punomoć povučeš odmah.
- **Zašto blockchain?** Referada i bilo tko drugi mogu provjeriti da punomoć nije povučena i da dokument nije mijenjan, bez da vjeruju našem serveru. Na lanac ne idu osobni podaci.
- **Je li AI uživo?** Bez API ključa odgovara iz ugrađene baze. S ključem koristi Claude, nad istom bazom.
- **Što je ICP?** Idealni korisnik: brucoš na SUM-u koji nije iz Mostara. Kupac: Sveučilište ili Studentski centar.
- **Što je simulirano?** Slanje u stvarnu referadu: u demu molba stiže na ekran referade (i na webhook ako je postavljen). Lanac je naš javni hash-lanac, a ne Ethereum mainnet.
