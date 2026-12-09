// SUM AI — pomoćnik u aplikaciji Moj SUM. Odgovara na pitanja o Dekodu i studiju na SUM-u.
// S ključem (ANTHROPIC_API_KEY) koristi Claude i šalje odgovor u dijelovima (stream).
// Bez ključa odgovara iz ugrađene baze pitanja, da demo radi i offline.
const Anthropic = require('@anthropic-ai/sdk');
const SUM = require('./content/sum');
const TIM = require('./tim');
const PUT = require('./content/put.json');
const MOSTAR = TIM.MOSTAR;

const MODEL = process.env.DEKOD_AI_MODEL || 'claude-opus-5-5';
const hasKey = () => !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
let client = null;
const getClient = () => (client ||= new (Anthropic.default || Anthropic)());

// Stalni dio uputa (isti za sve studente → ide u prompt cache)
const KNOWLEDGE = `Ti si SUM AI, pomoćnik u aplikaciji Moj SUM za studente Sveučilišta u Mostaru (SUM).
Odgovaraš na hrvatskom, kratko i jasno (najviše 5 rečenica ili kratki popis koraka). Obraćaš se studentu s "ti".
Ako nešto ne znaš ili nije u podacima ispod, reci to i uputi studenta na referadu svoje sastavnice ili SUMIT (IT podrška). Nikad ne izmišljaj datume, cijene, imena ni pravila.
Ne tražiš i ne primaš lozinke, PIN-ove ni kodove za prijavu.

KAKO SE KORISTI APLIKACIJA MOJ SUM
- Danas: sljedeće predavanje i dvorana, raspored za danas, menza danas s preostalim obrocima, odbrojavanje do sljedećeg ispita, obavijesti, knjige za vratiti.
- Studij: Raspored (po danima), Ispiti (gumb Prijavi/Odjavi, prijave se zatvaraju 5 dana prije ispita), Ocjene (ECTS napredak i prosjek).
- Iskaznica: digitalna studentska iskaznica potpisana od Sveučilišta. "Pokaži za" → odabereš svrhu (Menza, Knjižnica, Popust, Događaj, 18+) → vidiš što se dijeli, a što ostaje skriveno → "Podijeli licem" → pokažeš QR kod ili 6-znamenkasti kod blagajni. Kod vrijedi 2 minute i koristi se jednom.
- Što se dijeli: Menza vidi samo "aktivan student" i "pravo na subvenciju". Knjižnica vidi ime, prezime, JMBAG i status. Popust kod partnera (npr. kino) vidi samo "aktivan student" i "mlađi od 26". Ulaz 18+ vidi samo "stariji od 18". Datum rođenja se nikad ne dijeli.
- Kampus: tjedni jelovnik menze, mjesta s kartom, sveučilišni sustavi (eduID, Informacijski sustav, Studomat, SUMARUM), akademski kalendar, događaji, studentski popusti, sve obavijesti.
- Vodič: checklist za brucoše (prvi tjedan, učenje i ispiti, život na kampusu, pomoć).
- Postavke: izgled (Sustav, Svijetlo, Tamno), instalacija aplikacije, obavijesti, odjava. Do Postavki se dolazi dodirom na svoju sliku (inicijale) gore desno, ili preko izbornika na računalu.
- Instalacija: iPhone (Safari) → Dijeli → Dodaj na početni zaslon. Android (Chrome) → izbornik ⋮ → Instaliraj aplikaciju. Računalo (Chrome/Edge) → ikona za instalaciju u adresnoj traci.
- Izgubljen ili novi mobitel: referada opozove staru iskaznicu, a na novom mobitelu se prijaviš i aktiviraš je ponovno. Stara odmah prestaje vrijediti.
- Sigurnost: iskaznica je vezana za tajni ključ mobitela, pa screenshot ne prolazi. Na javnom zapisu (lancu) nema osobnih podataka.

SVEUČILIŠTE U MOSTARU
- Sastavnice: ${SUM.FACULTIES.map((f) => `${f.naziv} (${f.kratica}, ${f.lokacija})`).join('; ')}.
- Akademska godina 2026./27.: ${SUM.CALENDAR.map((c) => `${c.naziv}: ${c.od} do ${c.do}`).join('; ')}.
- Sustavi: ${SUM.SYSTEMS.map((s) => `${s.naziv} (${s.url}): ${s.opis}`).join('; ')}.
- Mjesta: ${SUM.PLACES.map((p) => `${p.naziv}: ${p.adresa}${p.opis ? ' — ' + p.opis : ''}${p.radnoVrijeme ? ', radno vrijeme ' + p.radnoVrijeme : ''}`).join('; ')}.
- eduID: preuzima se na eduid.sum.ba; u roku od 48 sati promijeni lozinku i učitaj fotografiju. Studentski e-mail je ime.prezime@sastavnica.sum.ba.
- Vodič za brucoše: ${SUM.GUIDE.flatMap((g) => g.items.map((i) => `${i.naslov}: ${i.tekst}`)).join(' ')}

TIM AGENATA (ti si jedan od njih, piše ti se tko u uputi ispod)
${TIM.AGENTI.map((a) => `- ${a.ime} (${a.uloga}): ${a.opis}`).join('\n')}
Kad student traži da se nešto POŠALJE ili OBAVI u njegovo ime (molba, potvrda, mirovanje, prijava u dom, stipendija, žalba), objasni u 2 rečenice što treba i reci da to agent može poslati za njega: dodirne "Neka agent pošalje", potvrdi licem, a agent dobije e-Punomoć samo za tu jednu molbu. Referada na svom ekranu vidi da je punomoć prava i neopozvana. Nikad ne tvrdi da je nešto već poslano.

STUDENTSKI PUT PO GODINAMA (koncept tima)
${PUT.godine.map((g) => `${g.godina} — ${g.naslov}. Cilj: ${g.cilj} Treba: ${g.kategorije.map((k) => k.naziv + ' (' + k.treba + ')').join(', ')}.`).join('\n')}

MJESTA U MOSTARU (javni izvori; "provjeriti" znači da nije potvrđeno)
${(MOSTAR.mjesta || []).map((m) => `- ${m.naziv} [${m.vrsta}]: ${m.adresa || ''}${m.radnoVrijeme ? ', ' + m.radnoVrijeme : ''}${m.kontakt ? ', ' + m.kontakt : ''}${m.provjeriti ? ' (provjeriti)' : ''}`).join('\n')}
Za "gdje je" pitanja daj adresu i reci da je karta u aplikaciji (Kampus → Karta) s gumbom za upute u Google Mapsu.

OBRASCI I POSTUPCI
${(MOSTAR.obrasci || []).map((o) => `- ${o.naziv} (${o.tko}): ${o.kada || ''} Prilozi: ${(o.prilozi || []).join(', ') || '—'}. ${o.cijena ? 'Cijena: ' + o.cijena + '. ' : ''}${o.rok ? 'Rok: ' + o.rok + '. ' : ''}Koraci: ${(o.kako || []).join(' → ')}${o.provjeriti ? ' (provjeriti)' : ''}`).join('\n')}

GRAD MOSTAR ZA STUDENTE
${(MOSTAR.grad || []).map((g) => `- ${g.naziv}: ${g.opis || ''} ${g.url || ''}${g.provjeriti ? ' (provjeriti)' : ''}`).join('\n')}`;

// ---------- offline odgovori (kad nema ključa) ----------
const FAQ = [
  [/menz|ruč|jelovnik|obrok|jest/, 'Za menzu otvori **Iskaznica → Menza → Podijeli licem** i pokaži QR blagajni. Menza vidi samo da si aktivan student s pravom na subvenciju. Jelovnik za cijeli tjedan je u **Kampus → Menza**, a preostale obroke vidiš na ekranu Danas.'],
  [/prijav.*ispit|ispit.*prijav|odjav|kolokvij|rok/, 'Ispite prijavljuješ u **Studij → Ispiti**: dodirni **Prijavi** pored ispita. Prijave se zatvaraju 5 dana prije ispita. Zimski ispitni rok je od 25.1. do 26.2.2027.'],
  [/raspored|predavanj|dvoran|sat/, 'Raspored je u **Studij → Raspored** (na mobitelu dan po dan). Sljedeće predavanje s dvoranom i vremenom je uvijek na vrhu ekrana **Danas**.'],
  [/ocjen|ects|prosjek/, 'Ocjene, prosjek i ECTS napredak su u **Studij → Ocjene**. Podaci dolaze iz Informacijskog sustava (is.sum.ba).'],
  [/instal|aplikacij|početn|ikon|preuzm/, 'iPhone: u Safariju **Dijeli → Dodaj na početni zaslon**. Android: Chrome izbornik **⋮ → Instaliraj aplikaciju**. Računalo: ikona za instalaciju u adresnoj traci Chromea ili Edgea. Isto je i u **Postavke → Instaliraj Dekod**.'],
  [/tam|svijetl|tema|izgled|dark|white/, 'Izgled mijenjaš u **Postavke → Izgled**: Sustav, Svijetlo ili Tamno. Do Postavki dođeš dodirom na svoje inicijale gore desno.'],
  [/izgubi|ukrad|nov.*mobitel|mobitel.*nov/, 'Javi se referadi da opozove iskaznicu. Stara odmah prestaje vrijediti. Na novom mobitelu se prijaviš i dodirneš **Aktiviraj**, i dobiješ novu iskaznicu.'],
  [/kino|popust|partner/, 'Za popust otvori **Iskaznica → Popust**. Partner vidi samo "aktivan student" i "mlađi od 26", a ne tvoj datum rođenja ni ime. Popis partnera je u **Kampus → Događaji**.'],
  [/knji[žz]nic|posud|knjig/, 'Za knjižnicu otvori **Iskaznica → Knjižnica**. Knjižnica vidi ime, prezime, JMBAG i status studenta. Posuđene knjige i rok za vraćanje su na ekranu **Danas**. Sveučilišna knjižnica je u Kampusu Rodoč.'],
  [/eduid|lozink|e-?mail|mail/, 'eduID preuzmi na **eduid.sum.ba** i u roku od 48 sati promijeni lozinku i učitaj fotografiju. Studentski e-mail je ime.prezime@sastavnica.sum.ba. Za zaključan račun javi se SUMIT-u.'],
  [/erasmus|inozemstv|razmjen/, 'Erasmus+ vodi Ured za međunarodnu suradnju pri Rektoratu (Trg hrvatskih velikana 1). Preporučena razina engleskog je B1.'],
  [/siguran|privatn|podac|screenshot/, 'Iskaznica je vezana za tajni ključ tvog mobitela, pa screenshot ne prolazi. Svaki put sam biraš što dijeliš, a QR vrijedi 2 minute i samo jednom.'],
];
// postupci iz javnih izvora (mostar.json) po ključnim riječima
const POSTUPCI = [
  [/potvrd|uvjerenj|status studenta/, 'potvrda-o-statusu'], [/mirovanj|zamrz/, 'mirovanje-studija'], [/ispis/, 'ispis-sa-studija'],
  [/prijelaz|prebac/, 'prijelaz'], [/priznavanj/, 'priznavanje-ispita'], [/vi[šs]u godin|upis.*godin/, 'upis-visa-godina'],
  [/\bdom\b|domu|smje[sš]taj/, 'smjestaj-studentski-dom'], [/stipendij.*(hn[žz]|[žz]upanij)/, 'stipendija-hnz'], [/stipendij/, 'stipendija-grad-mostar'],
  [/zaklad|financijsk.*pomo/, 'zaklada-sum-pomoc'], [/osiguranj|zdravstven/, 'zdravstveno-osiguranje'], [/boravi[sš]t/, 'prijava-boravista'],
  [/osobn|cips/, 'osobna-iskaznica'], [/duplikat|izgubi.*indeks/, 'duplikat-indeksa'], [/iskaznic.*sveu|e-?indeks/, 'sveucilisna-iskaznica'],
];
const ok = (v) => v && !/^(—|-|nije objavljeno.*|prema natje[čc]aju)$/i.test(String(v).trim());
function postupak(t) {
  const hit = POSTUPCI.find(([re]) => re.test(t));
  const o = hit && (MOSTAR.obrasci || []).find((x) => x.id === hit[1]);
  if (!o) return '';
  const koraci = (o.kako || []).slice(0, 4).map((k, i) => `${i + 1}. ${k}`).join('\n');
  return `**${o.naziv}** (${o.tko})\n${koraci}${o.prilozi?.length ? `\nPrilozi: ${o.prilozi.join(', ')}.` : ''}${ok(o.cijena) ? `\nCijena: ${o.cijena}.` : ''}${ok(o.rok) ? `\nRok: ${o.rok}.` : ''}${o.url ? `\nObrazac: ${o.url}` : ''}${o.provjeriti ? '\n(Nije sve potvrđeno, provjeri u referadi.)' : ''}`;
}

function offlineAnswer(q) {
  const t = q.toLowerCase();
  const ob = TIM.obrazac(t);
  const pp = postupak(t);
  if (ob && pp) return `${pp}\n\nMogu je poslati umjesto tebe: dodirni **Neka agent pošalje**, potvrdi licem i agent dobije e-Punomoć samo za tu molbu.`;
  if (pp) return pp;
  if (ob) return `To je **${ob.naziv}** (${ob.tko}). Mogu je napisati i poslati umjesto tebe: dodirni **Neka agent pošalje**, potvrdi licem i agent dobije e-Punomoć samo za tu molbu. Podatke uzima iz tvoje iskaznice, a ${ob.tko === 'referada' ? 'referada' : ob.tko} vidi da je punomoć prava.`;
  const STOP = new Set(['mostar', 'mostaru', 'sveučilišta', 'sveučilišna', 'fakultet', 'studentski', 'studentska', 'grada', 'grad', 'studente', 'studenata', 'studenti', 'ured', 'centar']);
  const score = (m) => {
    const kr = /\(([^)]+)\)/.exec(m.naziv)?.[1]?.toLowerCase();
    if (kr && kr.split(/[ ,]+/).some((k) => k.length > 1 && new RegExp('\\b' + k + '\\b').test(t))) return 3;
    return m.naziv.toLowerCase().replace(/[()]/g, '').split(/\s+/).filter((w) => w.length > 4 && !STOP.has(w) && t.includes(w.slice(0, 6))).length;
  };
  const mj = (MOSTAR.mjesta || []).map((m) => [score(m), m]).sort((a, b) => b[0] - a[0]).find(([sc]) => sc > 0)?.[1];
  if (/gdje|kako do/.test(t) && mj) return `**${mj.naziv}**: ${mj.adresa}${ok(mj.radnoVrijeme) ? ', ' + mj.radnoVrijeme : ''}.${ok(mj.kontakt) ? ' Kontakt: ' + mj.kontakt + '.' : ''} Otvori **Kampus → Karta** za upute u Google Mapsu.`;
  const hit = FAQ.find(([re]) => re.test(t));
  return hit ? hit[1] : 'Mogu ti pomoći s iskaznicom, menzom, rasporedom, ispitima, ocjenama, instalacijom aplikacije i snalaženjem na SUM-u. Pitaj, npr. "Kako prijavim ispit?" ili "Kako platim u menzi?"';
}

// ---------- glavni ulaz ----------
// res je HTTP odgovor; šaljemo text/event-stream s događajima: delta, done, error
async function chat(req, res, { messages, student }) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache', Connection: 'keep-alive', 'X-Content-Type-Options': 'nosniff' });
  let closed = false;
  let stream = null;
  // student je pritisnuo Stop ili zatvorio aplikaciju: prekini i odgovor kod AI-ja (da se ne troše tokeni)
  res.on('close', () => { closed = true; stream?.abort(); });
  const send = (ev, data) => { if (!closed) res.write(`event: ${ev}\ndata: ${JSON.stringify(data)}\n\n`); };
  // razgovor mora počinjati pitanjem i izmjenjivati uloge (inače API vraća grešku)
  const clean = [];
  for (const m of (Array.isArray(messages) ? messages : []).slice(-12)) {
    if ((m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string' || !m.content.trim()) continue;
    const msg = { role: m.role, content: m.content.slice(0, 2000) };
    if (!clean.length && msg.role !== 'user') continue;
    if (clean.length && clean[clean.length - 1].role === msg.role) clean[clean.length - 1].content += '\n\n' + msg.content;
    else clean.push(msg);
  }
  if (!clean.length || clean[clean.length - 1].role !== 'user') { send('error', { message: 'Prazno pitanje' }); return res.end(); }
  const zadnje = clean[clean.length - 1].content;
  const agent = TIM.odaberi(zadnje);
  const ob = TIM.obrazac(zadnje);
  send('agent', { id: agent.id, ime: agent.ime, uloga: agent.uloga, boja: agent.boja, akcija: ob ? { naziv: ob.naziv, tekst: `Pošalji ${ob.tko === 'referada' ? 'referadi' : ob.tko} molbu: ${ob.naziv}` } : null });

  if (!hasKey()) {
    const text = offlineAnswer(clean[clean.length - 1].content);
    for (const word of text.split(/(?<= )/)) { if (closed) return; send('delta', { text: word }); await new Promise((r) => setTimeout(r, 18)); }
    send('done', { mode: 'offline' });
    return res.end();
  }

  const context = student ? `Student s kojim razgovaraš: ${student.ime} ${student.prezime}, ${student.fakultet} (${student.kratica}), ${student.studij}, ${student.godina}. godina. Danas je ${new Intl.DateTimeFormat('hr-HR', { timeZone: 'Europe/Sarajevo', dateStyle: 'full' }).format(new Date())}.` : '';
  try {
    stream = getClient().beta.messages.stream({
      model: MODEL,
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low' },
      system: [
        { type: 'text', text: KNOWLEDGE, cache_control: { type: 'ephemeral' } },
        ...(context ? [{ type: 'text', text: context }] : []),
        { type: 'text', text: `Vito je pitanje proslijedio tebi: ti si ${agent.ime}, agent za: ${agent.uloga}. ${agent.opis} Počni odgovor bez predstavljanja.` },
      ],
      messages: clean,
    });
    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') send('delta', { text: event.delta.text });
    }
    const final = await stream.finalMessage();
    if (final.stop_reason === 'refusal') send('delta', { text: '\n\nNa ovo ne mogu odgovoriti. Za pomoć se javi referadi.' });
    send('done', { mode: 'ai' });
  } catch (e) {
    if (closed) return res.end();
    const A = Anthropic.default || Anthropic;
    const msg = e instanceof A.RateLimitError ? 'SUM AI je trenutno zauzet. Pokušaj za minutu.'
      : e instanceof A.AuthenticationError ? 'SUM AI nije ispravno spojen (ključ). Javi timu.'
      : e instanceof A.APIError ? 'SUM AI trenutno ne radi. Evo odgovora iz vodiča:'
      : 'Veza sa SUM AI-jem je prekinuta.';
    send('delta', { text: msg + (e instanceof A.APIError && !(e instanceof A.AuthenticationError) ? '\n\n' + offlineAnswer(clean[clean.length - 1].content) : '') });
    send('done', { mode: 'error' });
  }
  res.end();
}

module.exports = { chat, hasKey, offlineAnswer };
