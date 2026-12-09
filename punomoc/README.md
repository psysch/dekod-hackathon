# Punomoć

Ograničena, potpisana i opoziva punomoć za AI agente. Zasebna aplikacija, bez veze s Moj SUM.

**Agentu ne daješ lozinku. Daješ mu punomoć:** što smije, do kojeg iznosa po plaćanju i ukupno, i do kada.

## Tko što drži
- **Ti**: tajni ključ u mobitelu. Njime potpisuješ punomoć i opoziv.
- **Agent**: svoj tajni ključ. Njime potpisuje svaku radnju. Punomoć je vezana za agentov javni ključ, pa ukradeni ID punomoći ne vrijedi ništa.
- **Server / trgovac**: nema nijedan tajni ključ. Samo provjerava potpise i granice.
- **Lanac**: samo otisci izdanih i opozvanih punomoći. Nikad ime, iznos ni sadržaj.

## Provjera svake radnje
punomoć postoji · potpisao vlasnik · zapisana na lancu · nije opozvana · nije istekla · potpisao baš agent iz punomoći · zahtjev svjež i nije ponovljen · radnja dopuštena · iznos po plaćanju · ukupni limit

## Pokretanje
```
node punomoc/server.js          # http://localhost:4520
node --test punomoc/test.mjs    # testovi
```
Ime se mijenja varijablom `PUNOMOC_IME`.
