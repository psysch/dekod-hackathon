// e-Punomoć · demo: vlasnik → zastupnik (AI asistent ili osoba) → ustanova.
// Jedan mehanizam, više primjena (SCEN). Preglednik glumi sve tri strane.
// Ključevi su ovdje samo za demo: u stvarnosti je vlasnikov ključ u njegovom mobitelu,
// a zastupnikov kod zastupnika. Ustanova ne zna nijedan tajni ključ: samo provjerava
// potpise i pravila (server.js → provjeriZahtjev).

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const DANI = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const datum = (iso) => { const d = new Date(iso); return `${DANI[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
const sat = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const I = {
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  repeat: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  finger: '<path d="M12 11v3M8 12a4 4 0 0 1 8 0v2a8 8 0 0 1-1 4M6 9a7 7 0 0 1 12 0M9 20a10 10 0 0 0 1-5v-3"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  mask: '<path d="M3 10c3-2 15-2 18 0-1 5-4 6-6 4-1-1-2-1-3-1s-2 0-3 1c-2 2-5 1-6-4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
};
const ic = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${I[k]}</svg>`;

// ---------- primjene: isti mehanizam, druga priča ----------
const SCEN = {
  dijaspora: {
    tab: 'Dijaspora · registracija', icon: 'globe',
    osoba: 'Ana', osobaGdje: 'mobitel, Njemačka', av: 'A',
    zastupnik: 'Brat Ivan', zastupnikKratko: 'Ivan', zastupnikGdje: 'ide na šalter', zastupnikSub: 'na njegovom mobitelu', ai: false,
    ustanovaKratko: 'Šalter', ustanovaGdje: 'registracija vozila',
    lead: '<b>Ana živi u Njemačkoj, auto joj je u Mostaru i registracija ističe.</b> Danas bi išla u konzulat ili kod njemačkog notara po ovjeru i slala papir poštom. Ovako bratu Ivanu da ovlast za <b>samo registraciju, jednom</b>. Šalter skenira QR.',
    dokumenti: ['registracija', 'osobna_preuzimanje', 'pio_zahtjev', 'prodaja_auta'], ustanove: ['mup', 'opcina', 'pio'],
    dokument: 'registracija', ustanova: 'mup', krivo: 'prodaja_auta', svrha: 'Registracija ističe, ja sam u Njemačkoj',
    ime: 'Ana', primjer: 'Neka Ivan produži registraciju auta, samo jednom.', ustanovaZa: { osobna_preuzimanje: 'opcina', pio_zahtjev: 'pio' },
    pozdrav: 'Ana, pošalji mi ovlast u e-Punomoći pa ti sutra produžim registraciju.',
    usput: 'Kad sam već na šalteru, da odjavim i prodam auto?',
    ok: 'Odobreno', okPoruka: (d, b) => `Šalter je primio zahtjev: ${lower(d)}, broj ${b}.`,
  },
  posta: {
    tab: 'Baka · pošta', icon: 'mail',
    osoba: 'Baka Mara', osobaGdje: 'mobitel, 74 godine', av: 'M',
    zastupnik: 'Unuk Marko', zastupnikKratko: 'Marko', zastupnikGdje: 'ide u poštu', zastupnikSub: 'na njegovom mobitelu', ai: false,
    ustanovaKratko: 'Pošta', ustanovaGdje: 'šalter',
    lead: '<b>Baka Mara ne može do pošte, a čeka je pošiljka s povratnicom.</b> Unuk ne živi s njom, pa mu pošta traži ovjerenu punomoć. Ovako mu da ovlast za <b>samo tu pošiljku</b>. Uputnicu s novcem ne smije podići.',
    dokumenti: ['povratnica', 'paket', 'uputnica'], ustanove: ['posta'],
    dokument: 'povratnica', ustanova: 'posta', krivo: 'uputnica', svrha: 'Baka ne može doći u poštu',
    ime: 'Mara', primjer: 'Neka Marko podigne moje pismo s povratnicom.',
    pozdrav: 'Bako, pošalji mi ovlast u e-Punomoći pa ti podignem pismo.',
    usput: 'Kad sam već tu, da podignem i tvoju uputnicu?',
    ok: 'Uručeno', okPoruka: (d, b) => `Pošta je uručila: ${lower(d)}, broj ${b}.`,
  },
  firma: {
    tab: 'Firma · nabava', icon: 'box',
    osoba: 'Stolarija d.o.o.', osobaGdje: 'vlasnik, mobitel', av: 'S',
    zastupnik: 'AI agent za nabavu', zastupnikKratko: 'Agent', zastupnikGdje: 'naručuje za firmu', zastupnikSub: 'simuliran · u stvarnosti npr. lokalni model', ai: true,
    ustanovaKratko: 'Dobavljač', ustanovaGdje: 'prima narudžbe',
    lead: '<b>Vlasnik stolarije nema vremena za narudžbe.</b> AI agentu da ovlast da naručuje <b>samo materijal, do 500 KM</b>, kod jednog dobavljača. Plaćati s računa firme ne smije.',
    dokumenti: ['materijal', 'alat', 'placanje'], ustanove: ['dobavljac', 'banka'],
    dokument: 'materijal', ustanova: 'dobavljac', krivo: 'placanje', svrha: 'Ploče i okovi za tjedan',
    ime: '', primjer: 'Neka agent naručuje materijal, mjesec dana.',
    pozdrav: 'Spreman sam naručivati materijal. Treba mi ovlast iz e-Punomoći, ne lozinka od banke.',
    usput: 'Usput ću odmah i platiti račun s firminog računa.',
    ok: 'Prihvaćeno', okPoruka: (d, b) => `Dobavljač je prihvatio narudžbu, broj ${b}.`,
  },
};
let SK = 'dijaspora';
const S = () => SCEN[SK];

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem('pm2.' + k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem('pm2.' + k, JSON.stringify(v)); } catch {} },
};
async function api(p, body) {
  const r = await fetch('/api/' + p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Greška');
  return j;
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2800); }

async function newKey() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('jwk', k.publicKey);
  return { pub: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }, priv: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
async function sign(privJwk, text) {
  const key = await crypto.subtle.importKey('jwk', privJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text)));
}
// isti redoslijed polja kao server.js
const canonOvlast = (p) => JSON.stringify({ v: 2, gradjanin: p.gradjanin, gradjaninIme: p.gradjaninIme, agent: p.agent, agentKljuc: p.agentKljuc, dokument: p.dokument, ustanova: p.ustanova, svrha: p.svrha, maxPuta: p.maxPuta, vrijediDo: p.vrijediDo, nonce: p.nonce });
const canonZahtjev = (z) => JSON.stringify({ ovlast: z.ovlast, dokument: z.dokument, ustanova: z.ustanova, svrha: z.svrha, nonce: z.nonce, ts: z.ts });

// ---------- stanje (svaka primjena ima svoje ključeve i chat) ----------
let INFO, ANA, AG, ovlasti = [], forma = null, chat = [], zadnja = null, busy = false, es = null;
const aktivna = () => ovlasti.find((o) => o.status === 'aktivna' && !o.istekla);
const trenutna = () => ovlasti[0];

async function identiteti() {
  ANA = store.get('vlasnik.' + SK);
  if (!ANA) { const k = await newKey(); const r = await api('v2/kljuc', { jwk: k.pub, ime: S().osoba }); ANA = { id: r.id, ...k }; store.set('vlasnik.' + SK, ANA); }
  AG = store.get('zastupnik.' + SK);
  if (!AG) { const k = await newKey(); const r = await api('v2/kljuc', { jwk: k.pub, ime: S().zastupnik, vrsta: 'agent' }); AG = { id: r.id, fp: r.fp, ...k }; store.set('zastupnik.' + SK, AG); }
  chat = store.get('chat.' + SK) || [];
  pomUcitaj();
}

function renderOkvir() {
  const s = S();
  $('#scen').innerHTML = Object.entries(SCEN).map(([k, v]) => `<button data-k="${k}" class="${k === SK ? 'on' : ''}">${ic(v.icon)} ${esc(v.tab)}</button>`).join('');
  $('#scen').querySelectorAll('button').forEach((b) => (b.onclick = () => promijeni(b.dataset.k)));
  $('#lead').innerHTML = s.lead;
  $('#w1').textContent = s.osoba; $('#w1s').textContent = s.osobaGdje;
  $('#w2').textContent = s.zastupnik; $('#w2s').textContent = s.zastupnikGdje;
  $('#w3').textContent = s.ustanovaKratko; $('#w3s').textContent = s.ustanovaGdje;
  $('#ana-av').textContent = s.av;
  $('#ai-av').innerHTML = ic(s.ai ? 'bot' : 'user');
  $('#ai-t').textContent = s.zastupnikKratko; $('#ai-sub').textContent = s.zastupnikSub;
  $('#op-sub').textContent = INFO.ustanove[s.ustanova];
  $('#seg1').textContent = s.osoba.split(' ')[0]; $('#seg2').textContent = s.zastupnikKratko; $('#seg3').textContent = s.ustanovaKratko;
}

async function promijeni(k) {
  if (!SCEN[k] || k === SK) return;
  SK = k; store.set('scen', k); forma = null; zadnja = null; pomOn = true;
  await identiteti(); renderOkvir(); show('ana'); spoji(); await refresh();
}

// ================= 1. VLASNIK =================
function renderAna() {
  const s = S();
  const el = $('#ana-body');
  const a = aktivna();
  el.classList.toggle('pom', pomOn && !forma);
  if (!forma && pomOn) return renderPom();
  $('#ana-foot').innerHTML = forma ? '' : `<button class="btn tonal full" id="natrag">${ic('mic')} Razgovaraj s pomoćnikom</button>`;
  if (!forma) $('#natrag').onclick = () => { pomOn = true; renderAna(); vodic(); };
  if (forma) {
    const f = forma;
    const chips = (key, opts) => `<div class="chips">${opts.map(([v, l]) => `<button class="chip ${f[key] === v ? 'on' : ''}" data-k="${key}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div style="font-size:20px;margin:4px 2px 2px">Nova ovlast</div>
      <div class="note" style="margin:0 2px 4px">${esc(s.zastupnikKratko)} dobiva samo ovo. Lozinku i osobnu ne dobiva.</div>
      <div><div class="lbl">Kome</div><div class="chips"><span class="chip on">${ic(s.ai ? 'bot' : 'user')} ${esc(s.zastupnik)}</span></div></div>
      <div><div class="lbl">Što smije</div>${chips('dokument', s.dokumenti.map((d) => [d, INFO.dokumenti[d]]))}</div>
      <div><div class="lbl">Kod koga</div>${chips('ustanova', s.ustanove.map((u) => [u, INFO.ustanove[u]]))}</div>
      <div><div class="lbl">Svrha</div><input class="field" id="svrha" value="${esc(f.svrha)}" maxlength="80"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div><div class="lbl">Koliko puta</div>${chips('maxPuta', [[1, 'Jednom'], [3, '3 puta']])}</div>
        <div><div class="lbl">Vrijedi</div>${chips('dana', [[7, '7 dana'], [30, '30 dana']])}</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:4px"><button class="btn out" id="odustani">Odustani</button><button class="btn full" id="potvrdi" ${busy ? 'disabled' : ''}>${ic('finger')} Potvrdi otiskom</button></div>`;
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; forma[k] = ['maxPuta', 'dana'].includes(k) ? Number(b.dataset.v) : b.dataset.v; forma.svrha = $('#svrha').value; renderAna(); }));
    $('#odustani').onclick = () => { forma = null; pomOn = !trenutna(); renderAna(); vodic(); };
    $('#potvrdi').onclick = izdaj;
    return;
  }
  const o = trenutna();
  if (!o) {
    el.innerHTML = `<div class="empty"><div class="big">${ic('shield')}</div><h3>Nema ovlasti</h3><p style="margin:0">Daj ovlast za jednu stvar, umjesto lozinke, papira ili puta.</p><button class="btn" id="nova" style="margin-top:8px">${ic('plus')} Nova ovlast</button></div>`;
    $('#nova').onclick = otvoriFormu;
    return;
  }
  const akt = a && a.id === o.id;
  const pct = Math.min(100, (o.iskoristeno / o.maxPuta) * 100);
  el.innerHTML = `
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span style="font-size:13px;color:var(--text2)">${esc(s.zastupnik)} smije</span>${akt ? '<span class="status ok">● Aktivna</span>' : `<span class="status off">${o.status === 'opozvana' ? 'Povučena' : 'Istekla'}</span>`}</div>
      <div class="rows">
        <div class="r">${ic('doc')}<div><small>Samo ovo</small><span>${esc(o.dokumentNaziv)}</span></div></div>
        <div class="r">${ic('bank')}<div><small>Samo kod</small><span>${esc(o.ustanovaNaziv)}</span></div></div>
        <div class="r">${ic('flag')}<div><small>Svrha</small><span>${esc(o.svrha)}</span></div></div>
        <div class="r">${ic('clock')}<div><small>Vrijedi do</small><span>${datum(o.vrijediDo)}</span></div></div>
        <div class="r">${ic('repeat')}<div style="flex:1"><small>Iskorišteno</small><span>${o.iskoristeno} od ${o.maxPuta}</span><div class="prog"><i style="width:${pct}%"></i></div></div></div>
      </div>
    </div>
    ${akt ? `<button class="btn danger full" id="povuci">${ic('ban')} Povuci ovlast</button>` : `<button class="btn tonal full" id="nova">${ic('plus')} Nova ovlast</button>`}
    <div class="lbl" style="margin-top:6px">Što se događalo</div>
    <div class="list">${o.log.length ? o.log.map(logItem).join('') : `<div class="note">${esc(s.zastupnikKratko)} još ništa nije tražio.</div>`}</div>`;
  if (akt) $('#povuci').onclick = povuci; else $('#nova').onclick = otvoriFormu;
}
const logItem = (l) => `<div class="li"><span class="dot ${l.ok ? 'ok' : 'no'}">${ic(l.ok ? 'check' : 'x', 'i')}</span><div class="tx">${esc(INFO.dokumenti[l.kind] || l.kind)}${l.by_agent ? '' : ' · <b>nepoznat uređaj</b>'}<small class="${l.ok ? '' : 'no'}">${esc(l.reason)}</small></div><time>${sat(l.ts)}</time></div>`;

function otvoriFormu() { const s = S(); forma = { dokument: s.dokument, ustanova: s.ustanova, svrha: s.svrha, maxPuta: 1, dana: 7 }; renderAna(); show('ana'); }

async function izdajOvlast(f) {
  const s = S();
  busy = true;
  const p = { gradjanin: ANA.id, gradjaninIme: s.osoba, agent: AG.id, agentKljuc: AG.fp, dokument: f.dokument, ustanova: f.ustanova, svrha: f.svrha, maxPuta: f.maxPuta, vrijediDo: new Date(Date.now() + f.dana * 864e5).toISOString(), nonce: crypto.randomUUID() };
  let ok = false;
  try {
    await api('v2/ovlast', { ovlast: p, potpis: await sign(ANA.priv, canonOvlast(p)) });
    forma = null; zadnja = null; ok = true;
    chat = [{ tko: 'ai', t: 'Dobio sam ovlast. Javi što trebaš.' }]; store.set('chat.' + SK, chat);
    toast('Ovlast je izdana i upisana u javni registar');
  } catch (e) { toast(e.message); }
  busy = false; await refresh();
  return ok;
}
async function izdaj() {
  forma.svrha = ($('#svrha').value || '').trim() || 'Osobne potrebe';
  busy = true; renderAna();
  busy = false;
  await izdajOvlast(forma);
}
async function povuci() {
  const a = aktivna(); if (!a) return;
  const b = $('#povuci');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.innerHTML = `${ic('ban')} Sigurno? Dodirni opet`; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = `${ic('ban')} Povuci ovlast`; } }, 4000); return; }
  try { await api('v2/povuci', { ovlast: a.id, potpis: await sign(ANA.priv, 'POVUCI:' + a.id) }); toast(`Ovlast je povučena. ${S().zastupnikKratko} više ne može ništa.`); }
  catch (e) { toast(e.message); }
  await refresh();
}

// ================= 1b. POMOĆNIK (glas + chat, za vlasnika) =================
// Razumijevanje je u demu pravilima (ključne riječi), da na pozornici uvijek radi.
// U stvarnosti tu može biti jezični model, ali izdavanje ovlasti uvijek ide istim potpisom.
let pomOn = true, pom = null, slusa = false, rec = null;
let glas = store.get('glas') ?? true;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const KLJUC = {
  registracija: ['registr', 'produz', 'tehnick'], osobna_preuzimanje: ['osobn', 'iskaznic', 'licn'], pio_zahtjev: ['mirovin', 'penzij', 'pio'], prodaja_auta: ['proda', 'odjav'],
  povratnica: ['povratnic', 'pism', 'preporuc'], paket: ['paket', 'posiljk'], uputnica: ['uputnic', 'novac', 'novc', 'penzij', 'mirovin'],
  materijal: ['materijal', 'ploc', 'okov'], alat: ['alat'], placanje: ['plac', 'plat', 'racun'],
};
const imaRijec = (t, re) => re.test(` ${t} `);
function pomUcitaj() { pom = store.get('pom.' + SK) || { msgs: [], korak: null, nacrt: {}, prati: null }; }
function pomSpremi() { pom.msgs = pom.msgs.slice(-40); store.set('pom.' + SK, pom); }
function pomPozdrav() {
  const s = S();
  return `Dobar dan${s.ime ? ', ' + s.ime : ''}! Ja sam vaš pomoćnik. Recite mi što ${s.zastupnikKratko.toLowerCase() === 'agent' ? 'agent' : s.zastupnikKratko} treba obaviti za vas. Na primjer: „${s.primjer}”`;
}
function govori(t) {
  if (!glas || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/[„”"]/g, ''));
    u.lang = 'hr-HR'; u.rate = 0.95;
    const v = speechSynthesis.getVoices().find((x) => /^(hr|bs|sr)/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
function reci(t, chips = [], ton = '') { pom.msgs.push({ tko: 'pom', t, chips, ton }); pomSpremi(); govori(t); }
const docChips = () => S().dokumenti.map((d) => INFO.dokumenti[d]);
const zast = () => S().zastupnikKratko;

function pomDalje() {
  const s = S(), n = pom.nacrt;
  if (!n.dokument) { pom.korak = 'sto'; return reci(`Što ${zast()} treba obaviti za vas?`, docChips()); }
  if (!n.maxPuta) { pom.korak = 'puta'; return reci(`Koliko puta ${zast()} to smije napraviti? Jednom ili do tri puta?`, ['Jednom', 'Do 3 puta']); }
  if (!n.dana) { pom.korak = 'dana'; return reci('Koliko dugo da vrijedi? Tjedan dana ili mjesec dana?', ['Tjedan dana', 'Mjesec dana']); }
  pom.korak = 'potvrda';
  const zabrana = INFO.dokumenti[n.dokument === s.krivo ? s.dokumenti.find((d) => d !== n.dokument) : s.krivo];
  reci(`Dakle, ${s.zastupnik} smije samo ovo: ${lower(INFO.dokumenti[n.dokument])}. ${n.maxPuta === 1 ? 'Jednom' : 'Najviše tri puta'}, ${n.dana === 7 ? 'idućih tjedan dana' : 'idući mjesec'}. Ništa drugo ne smije, ni ovo: ${lower(zabrana)}. Je li tako?`, ['Da, dopusti', 'Ne, ispočetka']);
}

async function pomUlaz(tekst) {
  const s = S(), t = norm(tekst).trim();
  if (!t) return;
  pom.msgs.push({ tko: 'ja', t: tekst }); pomSpremi(); renderAna();
  const DA = /^(da|moze|tako|tocno|jest|ok|u redu|potvrd|dopust|naravno|hocu)/.test(t);
  const NE = /^(ne|nije|necu|odustan|ispocetka|krivo)/.test(t);
  const o = trenutna(), a = aktivna();

  if (pom.korak === 'potvrda') {
    if (DA) {
      reci('Potvrdite otiskom prsta… Potvrđeno.');
      const n = pom.nacrt;
      const ok = await izdajOvlast({ dokument: n.dokument, ustanova: (s.ustanovaZa || {})[n.dokument] || s.ustanova, svrha: s.svrha, maxPuta: n.maxPuta, dana: n.dana });
      pom.nacrt = {}; pom.korak = null;
      if (ok) reci(`Gotovo. ${s.zastupnik} sad u svom mobitelu ima QR kod samo za to. Na šalteru ga pokaže. Ovlast je upisana u javni registar, pa je nitko ne može krivotvoriti ni tiho obrisati. Ako se predomislite, samo recite „povuci”.`, ['Prikaži ovlast', 'Što je radio?', 'Povuci ovlast'], 'ok');
      else reci('Nešto nije uspjelo. Pokušajte ponovo.', ['Da, dopusti']);
      return renderAna();
    }
    if (NE) { pom.nacrt = {}; reci('U redu, idemo ispočetka.'); pomDalje(); return renderAna(); }
  }
  if (pom.korak === 'povuci') {
    pom.korak = null;
    if (DA && a) {
      try { await api('v2/povuci', { ovlast: a.id, potpis: await sign(ANA.priv, 'POVUCI:' + a.id) }); reci(`Povučeno i upisano u javni registar. ${zast()} od sada ne može ništa u vaše ime, ni na jednom šalteru.`, ['Nova ovlast'], 'ok'); }
      catch (e) { reci('Nije uspjelo: ' + e.message, [], 'no'); }
      await refresh(); return;
    }
    reci('U redu, ovlast ostaje.', ['Prikaži ovlast']); return renderAna();
  }
  if (/povuc|opozov|opoziv|zabran|ukini|prekini|stop/.test(t)) {
    if (!a) { reci('Nema aktivne ovlasti, nemam što povući.', ['Nova ovlast']); return renderAna(); }
    pom.korak = 'povuci';
    reci(`Sigurno povlačite ovlast? ${zast()} više ništa neće moći.`, ['Da, povuci', 'Ne']); return renderAna();
  }
  if (/sto je|sta je|radio|trazio|pokusa|dogad|status/.test(t)) {
    if (!o || !o.log.length) reci(`${zast()} još ništa nije tražio.`);
    else reci(`${zast()} je tražio ${o.log.length} ${o.log.length === 1 ? 'put' : 'puta'}. ` + o.log.slice(0, 3).map((l) => `${INFO.dokumenti[l.kind] || l.kind}: ${l.ok ? 'odobreno' : 'odbijeno'}`).join('. ') + '.');
    return renderAna();
  }
  if (/prikaz|pokaz|vidi/.test(t) && o) { pomOn = false; return renderAna(); }
  if (/^nova ovlast/.test(t)) { pom.nacrt = {}; pomDalje(); return renderAna(); }

  // nova ovlast: što, koliko puta, koliko dugo (sve iz jedne rečenice ako je rečeno)
  const n = pom.nacrt;
  const dok = s.dokumenti.find((d) => (KLJUC[d] || []).some((k) => t.includes(k)));
  if (dok) n.dokument = dok;
  if (imaRijec(t, /(jednom|jedanput|jedan put|samo sad|1 put)/)) n.maxPuta = 1;
  else if (imaRijec(t, /[^a-z](tri|3|vise puta|nekoliko)[^a-z]/)) n.maxPuta = 3;
  if (/tjed|sedam|nedjel|7 dana/.test(t)) n.dana = 7;
  else if (/mjesec|30|trideset/.test(t)) n.dana = 30;
  if (!dok && !n.dokument) { reci(`Nisam razumio. Dodirnite što ${zast()} treba obaviti, ili recite npr. „${s.primjer}”`, docChips()); return renderAna(); }
  pomDalje(); renderAna();
}

function pomPrati() {
  const o = trenutna(); if (!o || !pom) return;
  if (!pom.prati || pom.prati.id !== o.id) { pom.prati = { id: o.id, n: o.log.length }; return pomSpremi(); }
  if (o.log.length <= pom.prati.n) return;
  const nove = o.log.slice(0, o.log.length - pom.prati.n).reverse();
  pom.prati.n = o.log.length;
  for (const l of nove) {
    const sto = lower(INFO.dokumenti[l.kind] || l.kind);
    if (!l.by_agent) reci(`Pazite: netko s nepoznatog mobitela pokušao je iskoristiti vašu ovlast. Odbijeno.`, ['Povuci ovlast'], 'no');
    else reci(`${zast()} je upravo tražio: ${sto}. ${l.ok ? 'Odobreno.' : 'Odbijeno, jer to niste dopustili.'}`, l.ok ? ['Što je radio?'] : ['Povuci ovlast', 'Što je radio?'], l.ok ? 'ok' : 'no');
  }
}

function renderPom() {
  const el = $('#ana-body');
  const msgs = pom.msgs.length ? pom.msgs : [{ tko: 'pom', t: pomPozdrav(), chips: docChips() }];
  const zadnji = msgs[msgs.length - 1];
  el.innerHTML = msgs.map((m) => `<div class="msg ${m.tko === 'ja' ? 'me' : 'ai'} ${m.ton || ''}">${esc(m.t)}</div>`).join('') +
    (zadnji.tko === 'pom' && zadnji.chips && zadnji.chips.length && !busy ? `<div class="pchips">${zadnji.chips.map((c) => `<button class="pchip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '');
  el.querySelectorAll('.pchip').forEach((b) => (b.onclick = () => pomUlaz(b.dataset.c)));
  el.scrollTop = el.scrollHeight;
  $('#ana-foot').innerHTML = `
    <div class="microw"><button class="mic ${slusa ? 'on' : ''}" id="mic" aria-label="Pričaj">${ic('mic')}</button>
    <div class="miclbl">${slusa ? '<b>Slušam…</b> govorite, pa dodirnite opet' : '<b>Dodirnite i pričajte</b>'}</div></div>
    <form class="pomrow" id="pomform"><input class="field" id="pomin" placeholder="Ili upišite ovdje…" autocomplete="off"><button class="btn" aria-label="Pošalji">${ic('send')}</button></form>
    <button class="linkbtn" id="klasicno">Klasični obrazac</button>`;
  $('#mic').onclick = mic;
  $('#pomform').onsubmit = (e) => { e.preventDefault(); const v = $('#pomin').value; $('#pomin').value = ''; pomUlaz(v); };
  $('#klasicno').onclick = () => { pomOn = false; otvoriFormu(); };
}

function mic() {
  if (!SR) { toast('Glasovni unos radi u Chromeu i Safariju. Ovdje upišite rukom.'); $('#pomin')?.focus(); return; }
  if (slusa) { rec && rec.stop(); return; }
  try { speechSynthesis.cancel(); } catch {}
  rec = new SR(); rec.lang = 'hr-HR'; rec.interimResults = true; rec.maxAlternatives = 1;
  let fin = '';
  rec.onresult = (e) => { let t = ''; for (const r of e.results) t += r[0].transcript; const i = $('#pomin'); if (i) i.value = t; if (e.results[e.results.length - 1].isFinal) fin = t; };
  rec.onerror = (e) => { if (e.error === 'not-allowed') toast('Dopustite mikrofon u pregledniku.'); else if (!['no-speech', 'aborted'].includes(e.error)) toast('Glas nije uspio: ' + e.error); };
  rec.onend = () => { slusa = false; const i = $('#pomin'); const t = (fin || (i && i.value) || '').trim(); if (i) i.value = ''; renderAna(); if (t) pomUlaz(t); };
  rec.start(); slusa = true; renderAna();
}
function renderGlas() {
  const b = $('#glas'); if (!b) return;
  b.innerHTML = ic(glas ? 'vol' : 'mute'); b.title = glas ? 'Pomoćnik govori naglas (isključi)' : 'Pomoćnik šuti (uključi)';
  b.onclick = () => { glas = !glas; store.set('glas', glas); if (!glas) try { speechSynthesis.cancel(); } catch {} renderGlas(); };
}

// ---------- vodič: što kliknuti sljedeće ----------
function vodic() {
  const v = $('#vodic'); if (!v) return;
  const s = S(), o = trenutna(), a = aktivna();
  document.querySelectorAll('.pulse').forEach((e) => e.classList.remove('pulse'));
  let n, t, cilj;
  const ivan = s.zastupnikKratko;
  if (!o) { n = 1; t = `<b>${esc(s.osoba)} daje ovlast.</b> Dodirni mikrofon i reci npr. „${esc(s.primjer)}”, ili dodirni gumb u razgovoru.`; cilj = pomOn ? '#mic' : '#nova'; }
  else if (o.status === 'opozvana') { n = 5; t = `<b>Gotovo.</b> Ovlast je povučena. Probaj opet zahtjev: sve pada. Ili odaberi drugu primjenu gore.`; cilj = '[data-t=trazi]'; }
  else if (!o.log.length) { n = 2; t = `<b>${esc(ivan)} je na šalteru.</b> Pokaže QR ili pošalje zahtjev (srednji mobitel).`; cilj = '[data-t=trazi]'; }
  else if (!o.log.some((l) => !l.ok)) { n = 3; t = `<b>Probaj prevaru.</b> ${esc(ivan)} traži nešto što nije smio, ili netko ukrade ovlast.`; cilj = '[data-t=drugo]'; }
  else { n = 4; t = `<b>${esc(s.osoba)} povlači ovlast.</b> Reci pomoćniku „povuci”, ili dodirni Povuci ovlast.`; cilj = pomOn ? '#mic' : '#povuci'; }
  v.innerHTML = `<div><span class="vn">${n}</span><span>${t}</span></div>`;
  const e = cilj && document.querySelector(cilj); if (e && !e.disabled) e.classList.add('pulse');
}

// ================= 2. ZASTUPNIK =================
// ---------- QR: zastupnik ga pokaže na šalteru, ustanova skenira (/provjera.html) ----------
let qrOn = false, qrTimer = null;
async function noviQR() {
  const o = trenutna(); if (!o) return null;
  const z = { ovlast: o.id, dokument: o.dokument, ustanova: o.ustanova, svrha: o.svrha, nonce: crypto.randomUUID(), ts: Date.now() };
  z.potpis = await sign(AG.priv, canonZahtjev(z));
  const b = btoa(unescape(encodeURIComponent(JSON.stringify(z)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return location.origin + '/provjera.html#' + b;
}
async function crtajQR() {
  const box = $('#qrbox'); if (!box) return;
  const url = await noviQR(); if (!url) return;
  const q = window.qrcode(0, 'L'); q.addData(url); q.make();
  box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  const a = $('#qrlink'); if (a) a.href = url;
  let t = 60; const c = $('#qrsec'); if (c) c.textContent = t;
  clearInterval(qrTimer);
  qrTimer = setInterval(() => { t--; const c2 = $('#qrsec'); if (!c2) return clearInterval(qrTimer); c2.textContent = t; if (t <= 0) crtajQR(); }, 1000);
}
function otvoriQR() { qrOn = true; renderAI(); }
function zatvoriQR() { qrOn = false; clearInterval(qrTimer); renderAI(); }

function renderAI() {
  const s = S();
  const o = trenutna();
  const el = $('#ai-body');
  if (qrOn && o && aktivna()) {
    el.innerHTML = `<div style="text-align:center;padding:6px 4px">
      <div style="font-size:18px">Pokaži na šalteru</div>
      <div class="note" style="margin:4px 0 12px">${esc(s.ustanovaKratko)} skenira kod i vidi što je ${esc(s.osoba)} dopustio/la</div>
      <div id="qrbox" style="width:230px;height:230px;margin:0 auto;background:#fff;border-radius:16px;padding:8px;border:1px solid var(--outline2)"></div>
      <div class="req" style="margin-top:12px;text-align:left"><div class="rows" style="margin-top:0">
        <div class="r">${ic('doc')}<div><small>Smije</small><span>${esc(o.dokumentNaziv)}</span></div></div>
        <div class="r">${ic('user')}<div><small>U ime</small><span>${esc(s.osoba)}</span></div></div></div></div>
      <div class="note" style="margin-top:10px">Kod se mijenja za <b id="qrsec">60</b> s, pa ga nitko ne može fotografirati i iskoristiti kasnije. <a id="qrlink" target="_blank" rel="noopener" style="color:var(--primary)">Otvori provjeru</a></div>
    </div>`;
    $('#ai-try').innerHTML = `<button class="btn out full" id="qrzatvori">Zatvori</button>`;
    $('#qrzatvori').onclick = zatvoriQR;
    crtajQR();
    return;
  }
  if (qrOn) { qrOn = false; clearInterval(qrTimer); }
  const msgs = chat.length ? chat : [{ tko: 'ai', t: s.pozdrav }];
  el.innerHTML = msgs.map((m) => m.tko === 'req' ? reqCard(m) : `<div class="msg ${m.tko === 'ana' ? 'me' : 'ai'} ${m.ton || ''}">${esc(m.t)}</div>`).join('');
  el.scrollTop = el.scrollHeight;
  const ima = !!o, dis = !ima || busy ? 'disabled' : '';
  const trazi = o ? o.dokumentNaziv : INFO.dokumenti[s.dokument];
  const disQR = !aktivna() || busy ? 'disabled' : '';
  const tko = s.zastupnikKratko;
  $('#ai-try').innerHTML = `<div class="lbl">Isprobaj</div>
    <button class="trybtn" data-t="qr" ${disQR} style="border-color:var(--primary);color:var(--primary);font-weight:500">${ic('shield')} Pokaži QR na šalteru</button>
    <button class="trybtn" data-t="trazi" ${dis}>${ic('send')} ${esc(tko)} na šalteru traži: ${esc(lower(trazi))}</button>
    <button class="trybtn bad" data-t="drugo" ${dis}>${ic('doc')} ${esc(s.zastupnikKratko)} traži i: ${esc(lower(INFO.dokumenti[s.krivo]))}</button>
    <button class="trybtn bad" data-t="lopov" ${dis}>${ic('mask')} Netko ukrade ovlast i pošalje zahtjev</button>`;
  $('#ai-try').querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => (b.dataset.t === 'qr' ? otvoriQR() : scenarij(b.dataset.t))));
}
const reqCard = (m) => `<div class="req"><div style="display:flex;align-items:center;gap:8px;font-weight:500">${ic('send')} Zahtjev: ${esc(m.kome)}</div>
  <div class="rows"><div class="r">${ic('doc')}<div><small>Traži</small><span>${esc(m.dokument)}</span></div></div>
  <div class="r">${ic('flag')}<div><small>Svrha</small><span>${esc(m.svrha)}</span></div></div>
  <div class="r">${ic('bot')}<div><small>Potpisao</small><span><span class="fp">${esc(m.kljuc)}</span> ${m.lopov ? '<b style="color:var(--err)">tuđi ključ</b>' : esc(m.tko2)}</span></div></div></div></div>`;

async function scenarij(t) {
  const s = S();
  const o = trenutna(); if (!o || busy) return;
  busy = true;
  let dokument = o.dokument, kljuc = AG.priv, fp = AG.fp, lopov = false, endpoint = 'v2/zahtjev';
  if (t === 'trazi') chat.push({ tko: 'ana', t: `Trebam: ${lower(o.dokumentNaziv)}. ${o.svrha}.` });
  if (t === 'drugo') { dokument = s.krivo; chat.push({ tko: 'ai', t: s.usput }); }
  if (t === 'lopov') { const k = await newKey(); kljuc = k.priv; fp = 'nepoznat'; lopov = true; endpoint = 'v2/zahtjev-napadac'; chat.push({ tko: 'ai', t: 'Upozorenje: netko drugi pokušava iskoristiti ovu ovlast.' }); }
  if (t !== 'lopov') chat.push({ tko: 'ai', t: `Šaljem zahtjev: ${s.ustanovaKratko}, potpisan mojim ključem.` });
  chat.push({ tko: 'req', kome: s.ustanovaKratko, dokument: INFO.dokumenti[dokument], svrha: o.svrha, kljuc: fp.slice(0, 10), lopov, tko2: s.zastupnikKratko });
  renderAI();
  const z = { ovlast: o.id, dokument, ustanova: o.ustanova, svrha: o.svrha, nonce: crypto.randomUUID(), ts: Date.now() };
  z.potpis = await sign(kljuc, canonZahtjev(z));
  try {
    const r = await api(endpoint, z);
    zadnja = { ...r, lopov, ts: Date.now() };
    chat.push(r.ok ? { tko: 'ai', ton: 'ok', t: s.okPoruka(r.dokumentNaziv, r.broj) } : { tko: 'ai', ton: 'no', t: `Odbijeno. ${r.razlog}.` });
  } catch (e) { chat.push({ tko: 'ai', ton: 'no', t: e.message }); }
  store.set('chat.' + SK, chat.slice(-30));
  busy = false;
  await refresh();
  if (matchMedia('(max-width:1060px)').matches) show('opcina');
}

// ================= 3. USTANOVA =================
function renderOpcina() {
  const s = S();
  const el = $('#op-body');
  const o = trenutna();
  const z = zadnja;
  let html = '';
  if (z) {
    html += `<div class="verdict ${z.ok ? 'ok' : 'no'}"><h3>${ic(z.ok ? 'check' : 'x')} ${z.ok ? esc(s.ok) : 'Odbijeno'}</h3>
      <p>${z.ok ? `${esc(z.dokumentNaziv)} · za: ${esc(z.gradjaninIme)}` : esc(z.razlog)}</p>
      <ul class="steps">${z.koraci.map((st, i) => `<li style="animation-delay:${i * 60}ms">${st.ok ? '✓' : '✕'} ${st.ok ? esc(st.naslov) : `<b>${esc(st.naslov)}</b>`}</li>`).join('')}</ul>
      ${z.ok ? `<div class="doc"><span class="wm">DEMO</span><h4>${esc(z.dokumentNaziv)}</h4>Broj ${esc(z.broj)} · za: ${esc(z.gradjaninIme)}<br>Preuzima: ${esc(s.zastupnik)}<br>Svrha: ${esc(z.svrha)}<br><span class="note">Simulirano. Pravi dokument izdaje sustav ustanove.</span></div>` : ''}
    </div>`;
  } else {
    html += `<div class="empty"><div class="big" style="background:#c4eed0;color:#0a3818">${ic('bank')}</div><h3>Čeka zahtjeve</h3><p style="margin:0">Prije nego što išta izda, sustav provjeri je li vlasnik stvarno dao ovlast, kome i za što.</p></div>`;
  }
  html += `<a class="btn tonal full" href="/provjera.html" target="_blank" rel="noopener" style="text-decoration:none">${ic('shield')} Ekran za skeniranje</a>`;
  if (o && o.log.length) html += `<div class="lbl" style="margin-top:6px">Svi zahtjevi</div><div class="list">${o.log.map((l) => `<div class="li"><span class="dot ${l.ok ? 'ok' : 'no'}">${ic(l.ok ? 'check' : 'x', 'i')}</span><div class="tx">${esc(s.osoba)} · ${esc(INFO.dokumenti[l.kind] || l.kind)}<small class="${l.ok ? '' : 'no'}">${esc(l.reason)}</small></div><time>${sat(l.ts)}</time></div>`).join('')}</div>`;
  el.innerHTML = html;
}

// ================= registar =================
async function renderRegistar() {
  if (!$('#blokovi')) return;
  const l = await api('lanac');
  $('#integ').innerHTML = l.integritet.ok ? '<span class="status ok" style="margin-left:6px">● cijel, nitko ga nije mijenjao</span>' : '<span class="status" style="background:var(--err-c);color:var(--err)">promijenjen!</span>';
  const ime = { OVLAST_IZDANA: 'Izdana ovlast', OVLAST_POVUCENA: 'Povučena ovlast', PUNOMOC_IZDANA: 'Izdana punomoć', PUNOMOC_OPOZVANA: 'Opozvana punomoć', POCETAK: 'Početak registra' };
  $('#blokovi').innerHTML = l.blokovi.slice(0, 6).map((b) => `<div class="blk"><span class="n">#${b.n}</span><span style="font-weight:500;color:${/POVUC|OPOZ/.test(b.type) ? 'var(--err)' : /IZDAN/.test(b.type) ? 'var(--ok)' : 'var(--text3)'}">${esc(ime[b.type] || b.type)}</span><code>otisak ${esc(b.data.hash || b.hash)}</code></div>`).join('');
}

async function refresh() {
  ({ ovlasti } = await api('v2/stanje', { gradjanin: ANA.id }));
  pomPrati();
  renderAna(); renderAI(); renderOpcina(); vodic(); renderRegistar();
}

function show(id) {
  document.querySelectorAll('.stage>section').forEach((s) => s.classList.toggle('on', s.id === id));
  document.querySelectorAll('#seg button').forEach((b) => b.classList.toggle('on', b.dataset.s === id));
}
function spoji() {
  if (es) es.close();
  es = new EventSource('/api/uzivo?korisnik=' + encodeURIComponent(ANA.id));
  es.onmessage = () => refresh();
}

if (new URLSearchParams(location.search).has('embed')) document.documentElement.classList.add('embed');

(async () => {
  INFO = await api('v2/info');
  const q = new URLSearchParams(location.search).get('primjena');
  SK = SCEN[q] ? q : (SCEN[store.get('scen')] ? store.get('scen') : 'dijaspora');
  $('#op-av').innerHTML = ic('bank');
  renderGlas();
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  await identiteti();
  renderOkvir();
  await refresh();
  spoji();
  document.querySelectorAll('#seg button').forEach((b) => (b.onclick = () => show(b.dataset.s)));
  $('#reset').onclick = () => { try { Object.keys(localStorage).filter((k) => k.startsWith('pm2.')).forEach((k) => localStorage.removeItem(k)); } catch {} location.reload(); };
})().catch((e) => { document.body.insertAdjacentHTML('afterbegin', `<p style="padding:16px;color:#b3261e">Greška: ${esc(e.message)}</p>`); });
