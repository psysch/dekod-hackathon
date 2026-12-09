// e-Punomoć · aplikacija kakvu građanin ima u mobitelu.
// Isti potpisi i ista provjera kao demo s tri mobitela (server.js → /api/v2/*).
// Demo: svi računi (Ana, Ivan, Marko) žive u ovom pregledniku; u Profilu se prebacuje "mobitel".

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const DANI = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const datum = (iso) => { const d = new Date(iso); return `${DANI[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`; };
const sat = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem('pa.' + k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem('pa.' + k, JSON.stringify(v)); } catch {} },
};
if (new URLSearchParams(location.search).has('embed')) document.documentElement.classList.add('embed');

const I = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
  car: '<path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM7 19v1M17 19v1M5 11h14"/>',
  id: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="12" r="2.5"/><path d="M14 10h4M14 14h4"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  repeat: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
  finger: '<path d="M12 11v3M8 12a4 4 0 0 1 8 0v2a8 8 0 0 1-1 4M6 9a7 7 0 0 1 12 0M9 20a10 10 0 0 0 1-5v-3"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  vol: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  mute: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l5 6M22 9l-5 6"/>',
  chain: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
};
const ic = (k) => `<svg class="i" viewBox="0 0 24 24">${I[k]}</svg>`;

// ---------- ljudi i katalog ----------
const LJUDI = {
  ana: { ime: 'Ana Marić', kratko: 'Ana', av: 'A', cls: 'a1', vrsta: 'user', opis: 'živi u Njemačkoj' },
  ivan: { ime: 'Ivan Marić', kratko: 'Ivan', av: 'I', cls: 'a2', vrsta: 'agent', odnos: 'brat', opis: 'brat, Mostar' },
  marko: { ime: 'Marko Marić', kratko: 'Marko', av: 'M', cls: 'a3', vrsta: 'agent', odnos: 'sin', opis: 'sin, Mostar' },
  salter: { ime: 'Šalter · službenica', kratko: 'Šalter', av: 'Š', cls: 'a4', vrsta: 'salter', opis: 'skenira QR i provjerava ovlast' },
  asistent: { ime: 'AI asistent', kratko: 'Asistent', av: 'AI', cls: 'a5', vrsta: 'agent', odnos: 'AI asistent', opis: 'šalje zahtjeve elektronski, ne ide na šalter', ai: true },
};
const KAT = [
  { naslov: 'Matični ured', ico: 'doc', ustanova: 'maticni', stavke: ['izvod_mk', 'drzavljanstvo'] },
  { naslov: 'Auto', ico: 'car', ustanova: 'mup', stavke: ['registracija'] },
  { naslov: 'Policija', ico: 'shield', ustanova: 'mup_kazn', stavke: ['nekaznjavanje'] },
  { naslov: 'Mirovina', ico: 'bank', ustanova: 'pio', stavke: ['pio_zahtjev'] },
  { naslov: 'Pošta', ico: 'mail', ustanova: 'posta', stavke: ['povratnica', 'paket', 'uputnica'] },
];
// što AI asistent može: samo ono što se traži elektronski (ne ide fizički na šalter)
const ELEKTRONSKI = ['izvod_mk', 'drzavljanstvo', 'nekaznjavanje'];
const NAPOMENA = {
  izvod_mk: 'Obitelj može i bez punomoći. Treba za asistenta i osobe izvan obitelji.',
  drzavljanstvo: 'Isto pravilo kao izvod (Zakon o matičnim knjigama FBiH).',
  nekaznjavanje: 'Provjeriti u MUP-u HNŽ smije li punomoćnik.',
};
const smije = (kome, dok) => !LJUDI[kome]?.ai || ELEKTRONSKI.includes(dok);
const USTANOVA_ZA = Object.fromEntries(KAT.flatMap((k) => k.stavke.map((s) => [s, k.ustanova])));
const IKONA_ZA = Object.fromEntries(KAT.flatMap((k) => k.stavke.map((s) => [s, k.ico])));
const SVRHA_ZA = { izvod_mk: 'Treba mi rodni list za Njemačku', drzavljanstvo: 'Treba mi za papire u Njemačkoj', nekaznjavanje: 'Treba mi za posao u Njemačkoj', registracija: 'Registracija ističe, ja sam u Njemačkoj', osobna_preuzimanje: 'Osobna je gotova, ja sam u inozemstvu', pio_zahtjev: 'Predaja zahtjeva umjesto mene', povratnica: 'Ne mogu doći u poštu', paket: 'Ne mogu doći u poštu', uputnica: 'Ne mogu doći u poštu' };

// ---------- kripto ----------
async function noviKljuc() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('jwk', k.publicKey);
  return { pub: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }, priv: await crypto.subtle.exportKey('jwk', k.privateKey) };
}
async function potpisi(privJwk, text) {
  const key = await crypto.subtle.importKey('jwk', privJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text)));
}
const canonOvlast = (p) => JSON.stringify({ v: 2, gradjanin: p.gradjanin, gradjaninIme: p.gradjaninIme, agent: p.agent, agentKljuc: p.agentKljuc, dokument: p.dokument, ustanova: p.ustanova, svrha: p.svrha, maxPuta: p.maxPuta, vrijediDo: p.vrijediDo, nonce: p.nonce });
const canonZahtjev = (z) => JSON.stringify({ ovlast: z.ovlast, dokument: z.dokument, ustanova: z.ustanova, svrha: z.svrha, nonce: z.nonce, ts: z.ts });
async function api(p, body) {
  const r = await fetch('/api/' + p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Greška');
  return j;
}

// ---------- stanje ----------
let CISTI = (o) => o;
let INFO, R = store.get('racuni') || {}, JA = store.get('ja') || 'ana';
let E = { ime: 'pocetna' }, W = null, dane = [], primljene = [], es = null;
let pom = store.get('pom') || { msgs: [], korak: null, nacrt: {} };
let glas = store.get('glas') ?? true;
let vidjeno = store.get('vidjeno') || {};
const ja = () => LJUDI[JA];
const jeVlasnik = () => JA === 'ana';
const jeSalter = () => JA === 'salter';
const aktivna = (o) => o.status === 'aktivna' && !o.istekla && o.iskoristeno < o.maxPuta;
const statusOv = (o) => o.status === 'opozvana' ? ['off', 'Povučena'] : o.istekla ? ['off', 'Istekla'] : o.iskoristeno >= o.maxPuta ? ['off', 'Iskorištena'] : ['ok', '● Aktivna'];
const osobaZaAgenta = (agentId) => Object.keys(LJUDI).find((k) => R[k] && R[k].id === agentId);

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 3000); }
function govori(t) {
  if (!glas || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t.replace(/[„”"]/g, '')); u.lang = 'hr-HR'; u.rate = 0.97;
    const v = speechSynthesis.getVoices().find((x) => /^(hr|bs|sr)/i.test(x.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}

async function racuni() {
  for (const k of Object.keys(LJUDI)) {
    if (R[k] || LJUDI[k].vrsta === 'salter') continue;
    const kl = await noviKljuc();
    const r = await api('v2/kljuc', { jwk: kl.pub, ime: LJUDI[k].ime, vrsta: LJUDI[k].vrsta });
    R[k] = { id: r.id, fp: r.fp, ...kl };
  }
  store.set('racuni', R);
}

async function osvjezi() {
  if (!R.ana) return;
  const prije = dane;
  dane = (await api('v2/stanje', { gradjanin: R.ana.id })).ovlasti.map(CISTI);
  primljene = jeVlasnik() || jeSalter() ? [] : (await api('v2/primljene', { agent: R[JA].id })).ovlasti.map(CISTI);
  obavijesti(prije);
  render();
}
// nove radnje na ovlastima → obavijest vlasniku ili zastupniku
function obavijesti(prije) {
  const V = (vidjeno[JA] ||= {});
  for (const o of dane) {
    const v = V[o.id];
    if (!v) { V[o.id] = { n: o.log.length, s: o.status }; continue; }
    if (jeVlasnik() && o.log.length > v.n) {
      const nove = o.log.slice(0, o.log.length - v.n).reverse();
      const tko = LJUDI[osobaZaAgenta(o.agent)]?.kratko || 'Zastupnik';
      for (const l of nove) {
        const t = !l.by_agent ? 'Pazite: netko s nepoznatog mobitela pokušao je iskoristiti vašu ovlast. Odbijeno.'
          : `${tko} je ${LJUDI[osobaZaAgenta(o.agent)]?.ai ? 'elektronski zatražio' : 'na šalteru tražio'}: ${lower(INFO.dokumenti[l.kind] || l.kind)}. ${l.ok ? 'Odobreno.' : 'Odbijeno, jer to niste dopustili.'}`;
        toast(t); govori(t);
        pom.msgs.push({ tko: 'pom', t, ton: l.ok && l.by_agent ? 'ok' : 'no', chips: l.ok ? [] : ['Povuci ovlast'] });
      }
    }
    if (!jeVlasnik() && o.agent === R[JA]?.id && v.s !== o.status && o.status === 'opozvana') { const t = `${o.gradjaninIme} je povukla ovlast: ${lower(o.dokumentNaziv)}.`; toast(t); govori(t); }
    V[o.id] = { n: o.log.length, s: o.status };
  }
  store.set('vidjeno', vidjeno); store.set('pom', { ...pom, msgs: pom.msgs.slice(-40) });
}
function spoji() {
  if (es) es.close();
  if (!R.ana) return;
  es = new EventSource('/api/uzivo?korisnik=' + encodeURIComponent(R.ana.id));
  es.onmessage = () => osvjezi();
}

// ---------- navigacija ----------
function idi(ime, extra = {}) { if (ime === 'registar') LANAC = null; E = { ime, ...extra }; render(); const s = $('#screen'); if (s) s.scrollTop = 0; }
function renderNav() {
  const tabs = jeSalter() ? [['pocetna', 'qr', 'Skener'], ['profil', 'user', 'Profil']]
    : jeVlasnik() ? [['pocetna', 'home', 'Početna'], ['ovlasti', 'shield', 'Ovlasti'], ['osobe', 'user', 'Osobe'], ['pomocnik', 'mic', 'Pomoćnik'], ['profil', 'id', 'Profil']]
    : [['pocetna', 'home', 'Početna'], ['ovlasti', 'shield', 'Primljene'], ['osobe', 'user', 'Osobe'], ['profil', 'id', 'Profil']];
  const nav = $('#nav');
  const skrij = !store.get('prijavljen') || ['nova', 'qr', 'detalj', 'gotovo', 'registar', 'povezi', 'mojkod'].includes(E.ime);
  nav.style.display = skrij ? 'none' : '';
  nav.style.gridTemplateColumns = `repeat(${tabs.length},1fr)`;
  nav.innerHTML = tabs.map(([k, i, t]) => `<button data-k="${k}" class="${E.ime === k ? 'on' : ''}"><span class="ico">${ic(i)}</span>${t}</button>`).join('');
  nav.querySelectorAll('button').forEach((b) => (b.onclick = () => idi(b.dataset.k)));
}
function renderUloge() {
  const u = document.getElementById('uloge'); if (!u) return;
  const opis = { ana: 'daje ovlasti', ivan: 'brat · pokazuje QR', marko: 'sin · podiže pošiljke', salter: 'skenira QR', asistent: 'AI · šalje zahtjeve' };
  u.innerHTML = Object.entries(LJUDI).map(([k, p]) => `<button data-uloga="${k}" style="display:flex;gap:10px;align-items:center;text-align:left;padding:8px 10px;border-radius:14px;border:1px solid ${JA === k ? '#0b57d0' : '#dadce0'};background:${JA === k ? '#d3e3fd' : '#fff'};cursor:pointer;font:inherit;color:#1f1f1f"><span class="av ${p.cls}" style="width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:500;flex:none">${p.av}</span><span style="display:grid"><b style="font-weight:500;font-size:14px">${esc(p.kratko)}</b><small style="color:#5f6368;font-size:12px">${opis[k] || ''}</small></span></button>`).join('');
  u.querySelectorAll('[data-uloga]').forEach((b) => (b.onclick = async () => { if (!store.get('prijavljen')) return toast('Prvo se prijavite.'); JA = b.dataset.uloga; store.set('ja', JA); toast(`Sad je ovo mobitel: ${ja().ime}`); E = { ime: 'pocetna' }; await osvjezi(); }));
}
function render() {
  renderUloge();
  const el = $('#screen');
  if (!store.get('prijavljen')) { el.innerHTML = uvod(); vezi(); renderNav(); return; }
  const f = { pocetna, ovlasti, pomocnik, profil, nova, detalj, gotovo, qr, registar, osobe, povezi, mojkod }[E.ime] || pocetna;
  el.innerHTML = f();
  vezi();
  renderNav();
  if (E.ime === 'qr') crtajQR();
  if (E.ime === 'mojkod') crtajKod();
  if (E.ime === 'pomocnik') { const c = $('#chat'); if (c) c.scrollTop = c.scrollHeight; }
}
// gumbi s data-go / data-act
function vezi() {
  document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => idi(b.dataset.go, b.dataset.id ? { id: b.dataset.id } : {})));
  document.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => AKCIJE[b.dataset.act](b)));
  const f = $('#pomform'); if (f) f.onsubmit = (e) => { e.preventDefault(); const v = $('#pomin').value; $('#pomin').value = ''; pomUlaz(v); };
}

// ---------- ekrani ----------
function uvod() {
  return `<div class="intro"><div>
    <img class="logo" src="/logo.svg" alt="">
    <h1><span class="gt-txt">e-</span>Punomoć</h1>
    <p>Daj nekome ovlast za <b style="font-weight:500;color:var(--t)">jednu stvar</b> na šalteru. Bez papira, ovjere i puta.</p>
    <ul>
      <li><span>${ic('mic')}</span>Kažeš pomoćniku što treba, i gotovo.</li>
      <li><span>${ic('qr')}</span>Zastupnik pokaže QR, šalter skenira.</li>
      <li><span>${ic('ban')}</span>Povlačiš jednim dodirom ili glasom.</li>
    </ul></div>
    <div style="display:grid;gap:10px"><button class="btn full" data-act="prijava">${ic('id')} Prijava s e-osobnom</button>
    <p class="note" style="text-align:center;margin:0">Identitet potvrđuje država (e-IDDEEA). U demu je prijava simulirana.</p></div></div>`;
}

function pocetnaSalter() {
  return `<div class="appbar"><h2 style="padding-left:12px">Šalter</h2></div>
  <div class="pad" style="padding-top:0;gap:10px">
    <p class="note" style="margin:0">Zastupnik pokaže QR s mobitela. Skenirajte ga i odmah vidite smije li, za što i u čije ime. Uz to provjerite njegovu osobnu, kao i danas.</p>
    <div style="border:1px solid var(--line);border-radius:20px;overflow:hidden;height:560px;background:#f8fafd"><iframe src="/provjera.html" allow="camera" title="Skener" style="width:100%;height:100%;border:0"></iframe></div>
  </div>`;
}
function pocetna() {
  if (jeSalter()) return pocetnaSalter();
  if (!jeVlasnik()) return pocetnaZastupnik();
  const akt = dane.filter(aktivna);
  const dogadaji = [];
  for (const o of dane) {
    const tko = LJUDI[osobaZaAgenta(o.agent)]?.kratko || o.agentIme;
    const el = LJUDI[osobaZaAgenta(o.agent)]?.ai;
    for (const l of o.log) dogadaji.push({ ts: l.ts, ok: l.ok, t: `${tko}: ${INFO.dokumenti[l.kind] || l.kind}`, s: l.ok ? (el ? 'Odobreno, poslano elektronski' : 'Odobreno na šalteru') : l.reason, no: !l.ok });
    dogadaji.push({ ts: o.created, ok: null, t: `Dana ovlast: ${tko}`, s: o.dokumentNaziv });
    if (o.revoked_at) dogadaji.push({ ts: o.revoked_at, ok: false, t: `Povučeno: ${tko}`, s: o.dokumentNaziv });
  }
  dogadaji.sort((a, b) => b.ts - a.ts);
  return `<div class="hello"><small>${pozdrav()}</small><h1>${esc(ja().kratko)}</h1></div>
  <div class="pad">
    <button class="voice" data-go="pomocnik"><span class="m">${ic('mic')}</span><span><b>Recite što trebate</b><span>„Neka asistent izvadi moj rodni list”</span></span></button>
    <div class="quick">
      <button class="qa" data-act="nova"><span class="b">${ic('plus')}</span>Daj ovlast<small>Za jednu stvar</small></button>
      <button class="qa" data-go="ovlasti"><span class="b">${ic('shield')}</span>Moje ovlasti<small>${akt.length ? akt.length + ' aktivn' + (akt.length === 1 ? 'a' : 'e') : 'Nema aktivnih'}</small></button>
    </div>
    ${akt.length ? `<div class="lbl">Aktivne ovlasti</div>${akt.map(ovKartica).join('')}` : ''}
    <div class="lbl">Obavijesti</div>
    <div class="card white" style="padding:6px 14px">${dogadaji.length ? dogadaji.slice(0, 6).map(ev).join('') : '<div class="empty">Još ništa. Kad netko iskoristi ovlast, javit ćemo vam.</div>'}</div>
  </div>`;
}
const ev = (d) => `<div class="ev"><span class="dot ${d.ok === null ? 'in' : d.ok ? 'ok' : 'no'}">${ic(d.ok === null ? 'shield' : d.ok ? 'check' : 'x')}</span><div class="tx">${esc(d.t)}<small class="${d.no ? 'no' : ''}">${esc(d.s)}</small></div><time>${sat(d.ts)}</time></div>`;
function pozdrav() { const h = new Date().getHours(); return h < 12 ? 'Dobro jutro' : h < 18 ? 'Dobar dan' : 'Dobra večer'; }
function ovKartica(o) {
  const k = osobaZaAgenta(o.agent), p = LJUDI[k] || { av: '?', cls: 'a4', kratko: o.agentIme };
  const [c, t] = statusOv(o);
  return `<button class="ov" data-go="detalj" data-id="${o.id}"><span class="av ${p.cls}">${p.av}</span><span class="tx"><b>${esc(p.kratko)} · ${esc(o.dokumentNaziv)}</b><small>do ${datum(o.vrijediDo)} · ${o.iskoristeno} od ${o.maxPuta}</small></span><span class="pill ${c}">${t}</span></button>`;
}

function pocetnaZastupnik() {
  if (ja().ai) return pocetnaAsistent();
  const akt = primljene.filter(aktivna);
  return `<div class="hello"><small>${pozdrav()}</small><h1>${esc(ja().kratko)}</h1></div>
  <div class="pad">
    ${akt.length ? akt.map((o) => `<div class="card"><div style="display:flex;gap:12px;align-items:center"><span class="av a1 ov" style="width:46px;height:46px;border:0;padding:0;display:grid;place-items:center;border-radius:50%;background:#fbd8ce;color:#7a2a12">${esc(o.gradjaninIme[0])}</span><div style="flex:1"><b style="font-weight:500">${esc(o.gradjaninIme)}</b><div class="note">vam dopušta</div></div><span class="pill ok">● Aktivna</span></div>
      <div style="font-size:20px;margin:14px 2px 4px">${esc(o.dokumentNaziv)}</div>
      <div class="note" style="margin:0 2px 14px">${esc(o.ustanovaNaziv)} · do ${datum(o.vrijediDo)} · ${o.iskoristeno} od ${o.maxPuta}</div>
      <button class="btn full" data-go="qr" data-id="${o.id}">${ic('qr')} Pokaži QR na šalteru</button></div>`).join('')
    : `<div class="card center" style="padding:30px 20px"><div class="big-ok" style="margin:0 auto;background:var(--sch);color:var(--t3)">${ic('shield')}</div><h2 style="font-size:22px">Nemate aktivnih ovlasti</h2><p class="note">Kad vam netko da ovlast, pojavit će se ovdje s QR kodom za šalter.</p></div>`}
    <p class="note" style="text-align:center">Lozinke, osobnu i PIN nikad ne dobivate. Samo ovo što piše gore.</p>
  </div>`;
}

function pocetnaAsistent() {
  const akt = primljene.filter((o) => o.status !== 'opozvana' && !o.istekla);
  const zadnji = E.rez;
  return `<div class="hello"><small>AI asistent</small><h1 class="gt-txt">Spreman</h1></div>
  <div class="pad">
    <div class="card white"><div style="display:flex;gap:12px;align-items:flex-start"><span class="av a5" style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;flex:none">AI</span><div class="note" style="margin:0;font-size:15px;color:var(--t)">Ne znam Anine lozinke ni PIN. Imam samo ovlasti koje mi je dala, i svaki zahtjev potpisujem svojim ključem.</div></div></div>
    ${akt.length ? akt.map((o) => `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="note">${esc(o.gradjaninIme)} mi dopušta</span><span class="pill ${statusOv(o)[0]}">${statusOv(o)[1]}</span></div>
      <div style="font-size:20px;margin:4px 2px">${esc(o.dokumentNaziv)}</div>
      <div class="note" style="margin:0 2px 14px">${esc(o.ustanovaNaziv)} · do ${datum(o.vrijediDo)} · ${o.iskoristeno} od ${o.maxPuta}</div>
      <button class="btn full" data-act="posalji" data-id="${o.id}" data-dok="${o.dokument}">${ic('send')} Pošalji zahtjev elektronski</button>
      <button class="btn redout full" style="margin-top:8px" data-act="posalji" data-id="${o.id}" data-dok="${o.dokument === 'nekaznjavanje' ? 'izvod_mk' : 'nekaznjavanje'}">Pokušaj i: ${esc(lower(INFO.dokumenti[o.dokument === 'nekaznjavanje' ? 'izvod_mk' : 'nekaznjavanje']))}</button></div>`).join('')
    : `<div class="empty">Nemam nijednu ovlast. Ana mi je može dati u svojoj aplikaciji.</div>`}
    ${zadnji ? `<div class="lbl">Odgovor ustanove</div><div class="card white" style="padding:14px 16px"><div class="banner ${zadnji.ok ? 'ok' : 'no'}" style="margin:0 0 10px">${ic(zadnji.ok ? 'check' : 'x')} ${zadnji.ok ? 'Izdano: ' + esc(zadnji.dokumentNaziv) + (zadnji.broj ? ', broj ' + esc(zadnji.broj) : '') : 'Odbijeno: ' + esc(zadnji.razlog)}</div>${(zadnji.koraci || []).map((k) => `<div class="note" style="margin:3px 0;color:${k.ok ? 'var(--ok,#146c2e)' : 'var(--no,#b3261e)'}">${k.ok ? '✓' : '✗'} ${esc(k.naslov)}</div>`).join('')}</div>` : ''}
  </div>`;
}

function ovlasti() {
  const lista = jeVlasnik() ? dane : primljene;
  return `<div class="appbar"><h2 style="padding-left:12px">${jeVlasnik() ? 'Moje ovlasti' : 'Primljene ovlasti'}</h2>${jeVlasnik() ? `<button class="iconbtn" data-act="nova">${ic('plus')}</button>` : ''}</div>
  <div class="pad">${lista.length ? lista.map((o) => jeVlasnik() ? ovKartica(o) : `<button class="ov" ${aktivna(o) ? `data-go="qr" data-id="${o.id}"` : ''}><span class="av a1">${esc(o.gradjaninIme[0])}</span><span class="tx"><b>${esc(o.dokumentNaziv)}</b><small>od ${esc(o.gradjaninIme)} · do ${datum(o.vrijediDo)}</small></span><span class="pill ${statusOv(o)[0]}">${statusOv(o)[1]}</span></button>`).join('')
    : `<div class="empty">Još nema ovlasti.</div>${jeVlasnik() ? `<button class="btn full" data-act="nova">${ic('plus')} Daj prvu ovlast</button>` : ''}`}</div>`;
}

function detalj() {
  const o = dane.find((x) => x.id === E.id); if (!o) return ovlasti();
  const p = LJUDI[osobaZaAgenta(o.agent)] || { kratko: o.agentIme, av: '?', cls: 'a4' };
  const [c, t] = statusOv(o);
  return `<div class="appbar"><button class="iconbtn" data-go="ovlasti">${ic('back')}</button><h2>Ovlast</h2></div>
  <div class="pad">
    <div style="display:flex;align-items:center;gap:14px"><span class="ov" style="border:0;padding:0;width:auto"><span class="av ${p.cls}">${p.av}</span></span><div style="flex:1"><div style="font-size:20px">${esc(p.ime || p.kratko)}</div><div class="note">${esc(p.odnos || '')}</div></div><span class="pill ${c}">${t}</span></div>
    <div class="card"><div class="rows">
      <div class="r">${ic('doc')}<div><small>Smije samo ovo</small><span>${esc(o.dokumentNaziv)}</span></div></div>
      <div class="r">${ic('bank')}<div><small>Samo kod</small><span>${esc(o.ustanovaNaziv)}</span></div></div>
      <div class="r">${ic('flag')}<div><small>Svrha</small><span>${esc(o.svrha)}</span></div></div>
      <div class="r">${ic('clock')}<div><small>Vrijedi do</small><span>${datum(o.vrijediDo)}</span></div></div>
      <div class="r">${ic('repeat')}<div style="flex:1"><small>Iskorišteno</small><span>${o.iskoristeno} od ${o.maxPuta}</span><div class="prog"><i style="width:${Math.min(100, o.iskoristeno / o.maxPuta * 100)}%"></i></div></div></div>
      <div class="r">${ic('ban')}<div><small>Ne smije</small><span class="no">Ništa drugo: novac, prodaju, druge papire</span></div></div>
    </div></div>
    ${o.status !== 'opozvana' ? `<button class="btn redout full" data-act="povuciPitaj" data-id="${o.id}">${ic('ban')} Povuci ovlast</button>` : ''}
    <div class="lbl">Što se događalo</div>
    <div class="card white" style="padding:6px 14px">${o.log.length ? o.log.map((l) => ev({ ts: l.ts, ok: l.ok, t: INFO.dokumenti[l.kind] || l.kind, s: l.by_agent ? (l.ok ? 'Odobreno na šalteru' : l.reason) : 'Nepoznat mobitel · ' + l.reason, no: !l.ok })).join('') : '<div class="empty">Još nije korištena.</div>'}</div>
    <div class="lbl">Javni registar</div>
    <button class="reg" style="text-align:left;border:0;width:100%;cursor:pointer" data-go="registar">${ic('chain')} otisak ${esc(o.hash)} ›</button>
    <p class="note" style="margin:0 4px">Ovaj otisak je upisan u javni registar. Svaka ustanova može provjeriti je li ovlast važeća ili povučena. Ime i dokument nisu u registru.</p>
  </div>`;
}

// ---------- nova ovlast (čarobnjak) ----------
function nova() {
  const w = W, k = w.korak;
  const crte = `<div class="steps">${[1, 2, 3, 4].map((i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>`;
  let tijelo = '', dalje = '';
  if (k === 1) {
    tijelo = `<div class="q">Kome dajete ovlast?</div>${['ivan', 'marko', 'asistent'].map((x) => `<button class="opt ${w.kome === x ? 'on' : ''}" data-act="w" data-k="kome" data-v="${x}"><span class="av ${LJUDI[x].cls}" style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:500">${LJUDI[x].av}</span><span>${esc(LJUDI[x].ime)}<small>${esc(LJUDI[x].opis)}</small></span></button>`).join('')}
    <button class="opt" disabled style="opacity:.5"><span class="b">${ic('plus')}</span><span>Dodaj osobu<small>Iz imenika, preko e-osobne</small></span></button>`;
    dalje = w.kome;
  } else if (k === 2) {
    tijelo = `<div class="q">Što ${esc(LJUDI[w.kome].kratko)} smije obaviti?</div><p class="note" style="margin:-6px 4px 0">Samo jednu stvar. Sve drugo ostaje zabranjeno.</p>
    ${LJUDI[w.kome].ai ? `<div class="banner" style="background:var(--sch)">${ic('mic')} Asistent ne ide na šalter. Smije samo zahtjeve koje ustanova prima elektronski.</div>` : ''}
    ${KAT.map((g) => { const st = g.stavke.filter((s) => smije(w.kome, s)); return st.length ? `<div class="grp">${ic(g.ico)} ${g.naslov}</div>${st.map((s) => `<button class="opt ${w.dokument === s ? 'on' : ''}" data-act="w" data-k="dokument" data-v="${s}"><span class="b">${ic(g.ico)}</span><span>${esc(INFO.dokumenti[s])}<small>${esc(NAPOMENA[s] || INFO.ustanove[g.ustanova])}</small></span></button>`).join('')}` : ''; }).join('')}
    <div class="grp">${ic('lock')} Ne može preko aplikacije</div>
    <div class="opt" style="opacity:.6"><span class="b">${ic('id')}</span><span>Osobna, putovnica, vozačka<small>Slika i otisci uzimaju se uživo na šalteru</small></span></div>
    <div class="opt" style="opacity:.6"><span class="b">${ic('lock')}</span><span>Nekretnine, nasljedstvo, brak, prodaja auta<small>Za to zakon traži notara</small></span></div>`;
    dalje = w.dokument;
  } else if (k === 3) {
    tijelo = `<div class="q">Koliko puta i do kada?</div>
    <div class="lbl">Koliko puta</div><div class="chips">${[[1, 'Jednom'], [3, 'Do 3 puta']].map(([v, l]) => `<button class="chip ${w.maxPuta === v ? 'on' : ''}" data-act="w" data-k="maxPuta" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="lbl">Vrijedi</div><div class="chips">${[[7, 'Tjedan dana'], [30, 'Mjesec dana']].map(([v, l]) => `<button class="chip ${w.dana === v ? 'on' : ''}" data-act="w" data-k="dana" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="lbl">Svrha (vidi je šalter)</div><input class="field" id="svrha" value="${esc(w.svrha)}" maxlength="80">`;
    dalje = true;
  } else {
    const p = LJUDI[w.kome];
    tijelo = `<div class="q">Provjerite i potvrdite</div>
    <div class="card"><div class="rows">
      <div class="r">${ic('user')}<div><small>Kome</small><span>${esc(p.ime)} (${esc(p.odnos)})</span></div></div>
      <div class="r">${ic('doc')}<div><small>Smije samo ovo</small><span>${esc(INFO.dokumenti[w.dokument])}</span></div></div>
      <div class="r">${ic('bank')}<div><small>Samo kod</small><span>${esc(INFO.ustanove[USTANOVA_ZA[w.dokument]])}</span></div></div>
      <div class="r">${ic('repeat')}<div><small>Koliko puta</small><span>${w.maxPuta === 1 ? 'Jednom' : 'Do 3 puta'}</span></div></div>
      <div class="r">${ic('clock')}<div><small>Vrijedi do</small><span>${datum(Date.now() + w.dana * 864e5)}</span></div></div>
      <div class="r">${ic('flag')}<div><small>Svrha</small><span>${esc(w.svrha)}</span></div></div>
    </div></div>
    <p class="note" style="margin:0 4px">${esc(p.kratko)} ne dobiva vašu lozinku, osobnu ni PIN. Ovlast možete povući kad god hoćete.</p>`;
  }
  const zadnji = k === 4;
  return `<div class="appbar"><button class="iconbtn" data-act="${k === 1 ? 'odustani' : 'natrag'}">${ic(k === 1 ? 'close' : 'back')}</button><h2>Nova ovlast</h2></div>${crte}
    <div class="pad" style="padding-top:16px">${tijelo}</div><div style="flex:1"></div>
    <div class="foot" style="position:sticky;bottom:0">${zadnji ? `<button class="btn full" data-act="potvrdi">${ic('finger')} Potvrdi otiskom</button>` : `<button class="btn full" data-act="dalje" ${dalje ? '' : 'disabled'}>Dalje</button>`}</div>`;
}

function gotovo() {
  const o = dane.find((x) => x.id === E.id); const p = o && LJUDI[osobaZaAgenta(o.agent)];
  return `<div class="pad center" style="flex:1;justify-content:center">
    <div class="big-ok">${ic('check')}</div>
    <h2>Ovlast je poslana</h2>
    <p class="note" style="font-size:16px;margin:0">${o ? `${esc(p?.kratko || '')} ${p?.ai ? 'sad smije elektronski zatražiti samo' : 'sad u svom mobitelu ima QR kod samo za'}: <b style="font-weight:500;color:var(--t)">${esc(lower(o.dokumentNaziv))}</b>.` : ''}</p>
    ${o ? `<button class="reg" style="text-align:left;border:0;width:100%;cursor:pointer" data-go="registar">${ic('chain')} Upisano u javni registar (Web3) · otisak ${esc(o.hash.slice(0, 24))}… ›</button>` : ''}
    <div style="flex:1"></div>
    <button class="btn full" data-go="pocetna">Gotovo</button>
    ${o ? `<button class="btn out full" data-go="detalj" data-id="${o.id}">Pogledaj ovlast</button>` : ''}
  </div>`;
}

// ---------- QR za zastupnika ----------
let qrTimer = null;
function qr() {
  const o = primljene.find((x) => x.id === E.id);
  if (!o) return pocetnaZastupnik();
  const ok = aktivna(o);
  return `<div class="appbar"><button class="iconbtn" data-go="pocetna">${ic('close')}</button><h2>Pokaži na šalteru</h2></div>
  <div class="pad" style="padding-top:0">
    ${ok ? '' : `<div class="banner no">${ic('ban')} Ova ovlast više ne vrijedi (${esc(statusOv(o)[1].replace('● ', '').toLowerCase())}).</div>`}
    <div class="center"><div style="font-size:15px;color:var(--t3)">${esc(o.gradjaninIme)} dopušta</div><div style="font-size:22px;margin-top:2px">${esc(o.dokumentNaziv)}</div></div>
    <div class="qrwrap" id="qrbox" style="${ok ? '' : 'opacity:.25'}"></div>
    <div class="timer">${ic('clock')} Novi kod za <b id="qrsec">60</b> s</div>
    <div class="card" style="padding:14px 16px"><div class="rows">
      <div class="r">${ic('bank')}<div><small>Samo kod</small><span>${esc(o.ustanovaNaziv)}</span></div></div>
      <div class="r">${ic('user')}<div><small>Preuzima</small><span>${esc(ja().ime)}</span></div></div></div></div>
    <p class="note center" style="margin:0">Kod se mijenja svake minute i potpisan je ključem iz ovog mobitela, pa fotografija ne vrijedi.</p>
    <a class="btn out full" id="qrlink" target="_blank" rel="noopener" style="text-decoration:none">Otvori ekran šaltera (demo)</a>
  </div>`;
}
async function crtajQR() {
  const o = primljene.find((x) => x.id === E.id); const box = $('#qrbox'); if (!o || !box) return;
  const z = { ovlast: o.id, dokument: o.dokument, ustanova: o.ustanova, svrha: o.svrha, nonce: crypto.randomUUID(), ts: Date.now() };
  z.potpis = await potpisi(R[JA].priv, canonZahtjev(z));
  const url = location.origin + '/provjera.html#' + btoa(unescape(encodeURIComponent(JSON.stringify(z)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const q = window.qrcode(0, 'L'); q.addData(url); q.make();
  box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
  const a = $('#qrlink'); if (a) a.href = url;
  let t = 60; clearInterval(qrTimer);
  qrTimer = setInterval(() => { const c = $('#qrsec'); if (!c || E.ime !== 'qr') return clearInterval(qrTimer); t--; c.textContent = t; if (t <= 0) crtajQR(); }, 1000);
}

// ---------- javni registar (Web3) ----------
let LANAC = null;
async function ucitajLanac() { try { LANAC = await api('lanac'); } catch { LANAC = { blokovi: [], integritet: { ok: false } }; } if (E.ime === 'registar') render(); }
function registar() {
  if (!LANAC) { ucitajLanac(); return `<div class="appbar"><button class="iconbtn" data-go="profil">${ic('back')}</button><h2>Javni registar</h2></div><div class="empty">Učitavam…</div>`; }
  const moje = new Set(dane.map((o) => o.hash));
  const integ = LANAC.integritet && (LANAC.integritet.ok ?? LANAC.integritet === true);
  const TIP = { OVLAST_IZDANA: ['in', 'shield', 'Izdana ovlast'], OVLAST_POVUCENA: ['no', 'ban', 'Povučena ovlast'] };
  return `<div class="appbar"><button class="iconbtn" data-go="profil">${ic('back')}</button><h2>Javni registar · Web3</h2></div>
  <div class="pad">
    <div class="banner ${integ ? 'ok' : 'no'}">${ic(integ ? 'check' : 'x')} ${integ ? 'Lanac je cijel: nijedan blok nije mijenjan ni brisan.' : 'Lanac nije cijel!'}</div>
    <p class="note" style="margin:0 4px">Svaki blok sadrži otisak prethodnog. Ako netko promijeni ili obriše stari blok, svi otisci iza njega prestanu se slagati i to svatko vidi. Nema imena ni dokumenta, samo otisci.</p>
    <div class="card white" style="padding:6px 14px">${LANAC.blokovi.slice(0, 12).map((b) => { const t = TIP[b.type] || ['in', 'chain', b.type]; const mj = b.data && moje.has(b.data.hash);
      return `<div class="ev"><span class="dot ${t[0]}">${ic(t[1])}</span><div class="tx">Blok #${b.n} · ${t[2]}${mj ? ' <b style="font-weight:500;color:var(--p)">· vaša</b>' : ''}<small style="font-family:var(--mono);font-size:11.5px">otisak ${esc(b.hash.slice(0, 16))}… ← prethodni ${esc(String(b.prev).slice(0, 10))}…</small></div><time>${sat(b.ts)}</time></div>`; }).join('') || '<div class="empty">Još nema blokova.</div>'}</div>
    <button class="btn out full" data-act="lanac">Provjeri lanac ponovo</button>
  </div>`;
}

// ---------- profil ----------
// ---------- povezivanje osoba ----------
function kontrolni(k) { let h = 0; for (const c of String(R[k]?.id || k)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return String(h % 10000).padStart(4, '0').split('').join(' '); }
function osobe() {
  const moje = jeVlasnik() ? ['ivan', 'marko', 'asistent'] : ['ana'];
  return `<div class="appbar"><h2 style="padding-left:12px">Moje osobe</h2></div>
  <div class="pad" style="padding-top:0">
    <p class="note" style="margin:0">${jeVlasnik() ? 'Osobe kojima možete dati ovlast. Povezivanje samo po sebi ne daje nikakvo pravo.' : 'Osobe koje vam mogu dati ovlast.'}</p>
    ${moje.map((k) => { const p = LJUDI[k]; return `<div class="opt" style="cursor:default"><span class="av ${p.cls}" style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:500">${p.av}</span><span>${esc(p.ime)}<small>${p.ai ? 'AI asistent · povezan ključem, bez lozinke' : esc(p.odnos || p.opis) + ' · povezani skeniranjem koda'} · ${ic('lock')} ${esc((R[k]?.fp || R[k]?.id || '').slice(0, 8))}</small></span></div>`; }).join('')}
    ${jeVlasnik() ? `<button class="btn full" data-go="povezi">${ic('plus')} Dodaj osobu</button>` : `<button class="btn full" data-go="mojkod">${ic('qr')} Moj kod za povezivanje</button>`}
    <div class="card" style="padding:16px 18px"><div style="font-weight:500;margin-bottom:8px">Kako se povezujete</div>
      <ol style="margin:0;padding-left:20px;display:grid;gap:8px;font-size:15px;color:var(--t2)">
        <li>Ivan u svojoj aplikaciji otvori <b style="font-weight:500;color:var(--t)">Profil → Moj kod</b>.</li>
        <li>Ana ga skenira uživo, ili joj Ivan pošalje link na WhatsApp ili SMS.</li>
        <li>Oba mobitela pokažu isti kontrolni broj. Ako je isti, potvrde.</li>
        <li>Od tada Ana Ivanu daje ovlast u tri dodira.</li></ol></div>
    <div class="card" style="padding:16px 18px"><div style="font-weight:500;margin-bottom:8px">A baka?</div>
      <div style="font-size:15px;color:var(--t2);display:grid;gap:8px">
        <div><b style="font-weight:500;color:var(--t)">Ima pametni mobitel:</b> Marko joj jednom instalira aplikaciju i ona se prijavi e-osobnom. Onda skenira Markov kod i kaže glasom: „Neka Marko podigne moje pismo.”</div>
        <div><b style="font-weight:500;color:var(--t)">Nema pametni mobitel:</b> jednom dođe na šalter općine. Službenik provjeri osobnu i u njeno ime izda ovlast Marku. Marko dalje sve vidi u svojoj aplikaciji.</div></div></div>
  </div>`;
}
function povezi() {
  return `<div class="appbar"><button class="iconbtn" data-go="osobe">${ic('back')}</button><h2>Dodaj osobu</h2></div>
  <div class="pad" style="padding-top:0">
    <button class="opt" data-act="skeniraj"><span class="b">${ic('qr')}</span><span>Skeniraj njen kod<small>Kad ste zajedno: ona otvori Profil → Moj kod</small></span></button>
    <button class="opt" data-act="pozivnica"><span class="b">${ic('send')}</span><span>Pošalji pozivnicu<small>WhatsApp, Viber ili SMS, kad ste daleko</small></span></button>
    <button class="opt" data-act="dodajai"><span class="b">${ic('chain')}</span><span>Poveži AI asistenta<small>Asistent dobije svoj ključ, nikad vašu lozinku</small></span></button>
    <p class="note" style="margin:0">Druga osoba mora imati e-Punomoć i biti prijavljena e-osobnom. Tako znate da je to stvarno ona.</p>
  </div>`;
}
function mojkod() {
  return `<div class="appbar"><button class="iconbtn" data-go="osobe">${ic('back')}</button><h2>Moj kod</h2></div>
  <div class="pad" style="padding-top:0">
    <div class="center"><div style="font-size:22px">${esc(ja().ime)}</div><div class="note">Pokažite ovo osobi koja vam želi dati ovlast</div></div>
    <div class="qrwrap" id="kodbox"></div>
    <div class="center"><div class="note">Kontrolni broj</div><div style="font-family:var(--mono);font-size:30px;letter-spacing:.08em">${kontrolni(JA)}</div></div>
    <p class="note center" style="margin:0">Kod sadrži samo vaš javni ključ, ne osobne podatke. Isti broj mora pisati i na drugom mobitelu.</p>
    <button class="btn out full" data-act="pozivnica">${ic('send')} Pošalji kao link</button>
  </div>`;
}
function crtajKod() {
  const box = $('#kodbox'); if (!box || !window.qrcode) return;
  const q = window.qrcode(0, 'L'); q.addData(location.origin + '/aplikacija.html#povezi=' + encodeURIComponent(R[JA]?.id || JA)); q.make();
  box.innerHTML = q.createSvgTag({ cellSize: 4, margin: 1, scalable: true });
}
function profil() {
  return `<div class="appbar"><h2 style="padding-left:12px">Profil</h2></div>
  <div class="pad">
    <div style="display:flex;gap:14px;align-items:center"><span class="ov" style="border:0;padding:0;width:auto"><span class="av ${ja().cls}" style="width:60px;height:60px;font-size:22px">${ja().av}</span></span><div><div style="font-size:22px">${esc(ja().ime)}</div><div class="note">Prijava preko e-osobne · ${esc(ja().opis)}</div></div></div>
    <div class="card"><div class="rows">
      <div class="r">${ic('id')}<div><small>Identitet</small><span>Potvrđen (e-IDDEEA, demo)</span></div></div>
      <div class="r">${ic('lock')}<div><small>Ključ ovog mobitela</small><span style="font-family:var(--mono);font-size:14px">${esc((R[JA]?.fp || R[JA]?.id || '').slice(0, 16))}</span></div></div>
    </div></div>
    ${jeSalter() ? '' : `<button class="opt" data-go="osobe"><span class="b">${ic('user')}</span><span>${jeVlasnik() ? 'Moje osobe' : 'Moj kod i osobe'}<small>${jeVlasnik() ? 'Ivan, Marko, AI asistent · dodaj novu osobu' : 'Kako vas netko poveže sa sobom'}</small></span></button>`}
    <button class="opt" data-act="glas"><span class="b">${ic(glas ? 'vol' : 'mute')}</span><span>Pomoćnik govori naglas<small>${glas ? 'Uključeno' : 'Isključeno'}</small></span></button>
    <div class="grp">${ic('swap')} Demo: čiji je ovo mobitel?</div>
    ${Object.entries(LJUDI).map(([k, p]) => `<button class="opt ${JA === k ? 'on' : ''}" data-act="racun" data-k="${k}"><span class="av ${p.cls}" style="width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:500">${p.av}</span><span>${esc(p.ime)}<small>${k === 'ana' ? 'daje ovlasti' : k === 'salter' ? 'skenira QR na šalteru' : p.ai ? 'AI: prima ovlasti, šalje zahtjeve elektronski' : 'prima ovlasti, pokazuje QR'}</small></span></button>`).join('')}
    <button class="opt" data-go="registar"><span class="b">${ic('chain')}</span><span>Javni registar (Web3)<small>Otisci svih ovlasti, nitko ih ne može tiho obrisati</small></span></button>
    <a class="opt" href="/provjera.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><span class="b">${ic('qr')}</span><span>Ekran za šalter<small>Skenira QR kamerom</small></span></a>
    <button class="btn out full" data-act="ocisti">Očisti demo</button>
  </div>`;
}

// ---------- pomoćnik ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let slusa = false, rec = null;
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
const KLJUC = {
  izvod_mk: ['izvod', 'rodni list', 'maticn', 'rodn'], drzavljanstvo: ['drzavljan'], nekaznjavanje: ['nekaznj', 'nekazn', 'kaznen'],
  registracija: ['registr', 'produz', 'tehnick'], pio_zahtjev: ['mirovin', 'penzij', 'pio'],
  povratnica: ['povratnic', 'pism', 'preporuc'], paket: ['paket', 'posiljk'], uputnica: ['uputnic', 'novac', 'novc'],
};
function pomocnik() {
  const msgs = pom.msgs.length ? pom.msgs : [{ tko: 'pom', t: `${pozdrav()}, ${ja().kratko}! Ja sam vaš pomoćnik. Recite mi što treba obaviti i tko će to obaviti. Na primjer: „Neka Ivan produži registraciju auta, samo jednom.”`, chips: ['Neka asistent izvadi moj rodni list', 'Neka Ivan produži registraciju auta', 'Neka Marko podigne moje pismo', 'Što se događalo?'] }];
  const z = msgs[msgs.length - 1];
  return `<div class="appbar"><h2 style="padding-left:12px">Pomoćnik</h2><button class="iconbtn" data-act="glas">${ic(glas ? 'vol' : 'mute')}</button></div>
  <div class="chat" id="chat">${msgs.map((m) => `<div class="msg ${m.tko === 'ja' ? 'me' : 'ai'} ${m.ton || ''}">${esc(m.t)}</div>`).join('')}
    ${z.tko === 'pom' && z.chips?.length ? `<div class="cchips">${z.chips.map((c) => `<button class="cchip" data-act="chip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}</div>
  <div class="cbar"><div class="microw"><button class="mic ${slusa ? 'on' : ''}" data-act="mic">${ic('mic')}</button><div class="miclbl">${slusa ? '<b>Slušam…</b>Govorite, pa dodirnite opet' : '<b>Dodirnite i pričajte</b>Ili upišite ispod'}</div></div>
    <form class="inrow" id="pomform"><input class="field" id="pomin" placeholder="Upišite ovdje…" autocomplete="off"><button class="btn">${ic('send')}</button></form></div>`;
}
function reci(t, chips = [], ton = '') { pom.msgs.push({ tko: 'pom', t, chips, ton }); pom.msgs = pom.msgs.slice(-40); store.set('pom', pom); govori(t); }
function pomDalje() {
  const n = pom.nacrt;
  if (!n.kome) { pom.korak = 'kome'; return reci('Tko će to obaviti za vas?', ['Brat Ivan', 'Sin Marko', 'AI asistent']); }
  if (n.dokument && !smije(n.kome, n.dokument)) { const d = n.dokument; n.dokument = null; return reci(`Asistent ne može ići na šalter, pa ne može: ${lower(INFO.dokumenti[d])}. Za to odaberite Ivana ili Marka. Asistent može izvod iz matične knjige, uvjerenje o državljanstvu i uvjerenje o nekažnjavanju.`, ['Neka Ivan to obavi', 'Izvod iz matične knjige rođenih']); }
  const ime = LJUDI[n.kome].kratko;
  if (!n.dokument) { pom.korak = 'sto'; return reci(`Što ${ime} treba obaviti?`, KAT.flatMap((g) => g.stavke).filter((s) => smije(n.kome, s)).map((s) => INFO.dokumenti[s])); }
  if (!n.maxPuta) { pom.korak = 'puta'; return reci(`Koliko puta ${ime} to smije? Jednom ili do tri puta?`, ['Jednom', 'Do 3 puta']); }
  if (!n.dana) { pom.korak = 'dana'; return reci('Koliko dugo da vrijedi? Tjedan dana ili mjesec dana?', ['Tjedan dana', 'Mjesec dana']); }
  pom.korak = 'potvrda';
  reci(`Dakle, ${LJUDI[n.kome].ime} smije samo ovo: ${lower(INFO.dokumenti[n.dokument])}. ${n.maxPuta === 1 ? 'Jednom' : 'Najviše tri puta'}, ${n.dana === 7 ? 'idućih tjedan dana' : 'idući mjesec'}. Ništa drugo ne smije. Je li tako?`, ['Da, dopusti', 'Ne, ispočetka']);
}
async function pomUlaz(tekst) {
  const t = norm(tekst).trim(); if (!t) return;
  pom.msgs.push({ tko: 'ja', t: tekst }); render();
  const DA = /^(da|moze|tako|tocno|jest|ok|u redu|potvrd|dopust|naravno)/.test(t);
  const NE = /^(ne|nije|necu|odustan|ispocetka|krivo)/.test(t);
  const akt = dane.filter(aktivna);
  if (pom.korak === 'potvrda') {
    if (DA) {
      const n = pom.nacrt; pom.nacrt = {}; pom.korak = null;
      const o = await izdajSOtiskom({ kome: n.kome, dokument: n.dokument, maxPuta: n.maxPuta, dana: n.dana, svrha: SVRHA_ZA[n.dokument] || 'Osobne potrebe' });
      if (o) reci(`Gotovo. ${LJUDI[n.kome].ai ? 'Asistent sad smije poslati samo taj jedan zahtjev, elektronski i potpisan svojim ključem.' : LJUDI[n.kome].kratko + ' sad u svom mobitelu ima QR kod samo za to.'} Ovlast je upisana u javni registar, pa je nitko ne može krivotvoriti ni tiho obrisati. Ako se predomislite, recite „povuci”.`, ['Što se događalo?', 'Povuci ovlast'], 'ok');
      return render();
    }
    if (NE) { pom.nacrt = {}; reci('U redu, idemo ispočetka.'); pomDalje(); return render(); }
  }
  if (pom.korak === 'povuci') {
    const id = pom.povuci; pom.korak = null;
    if (DA && id) { await povuci(id); reci('Povučeno i upisano u javni registar. Od sada to više nitko ne može iskoristiti, ni na jednom šalteru.', [], 'ok'); return render(); }
    reci('U redu, ovlast ostaje.'); return render();
  }
  if (/povuc|opozov|opoziv|zabran|ukini|prekini|stop/.test(t)) {
    let kand = akt;
    if (/ivan|brat/.test(t)) kand = akt.filter((o) => o.agent === R.ivan.id);
    if (/asistent|\bai\b|agent/.test(t)) kand = akt.filter((o) => o.agent === R.asistent.id);
    if (/marko|sin/.test(t)) kand = akt.filter((o) => o.agent === R.marko.id);
    if (!kand.length) { reci('Nema aktivne ovlasti koju bih povukao.'); return render(); }
    if (kand.length > 1) { reci('Koju ovlast povlačite?', kand.map((o) => `Povuci ${LJUDI[osobaZaAgenta(o.agent)].kratko}: ${lower(o.dokumentNaziv)}`)); return render(); }
    const o = kand[0]; pom.korak = 'povuci'; pom.povuci = o.id;
    reci(`Povlačim ovlast: ${LJUDI[osobaZaAgenta(o.agent)].kratko}, ${lower(o.dokumentNaziv)}. Sigurno?`, ['Da, povuci', 'Ne']); return render();
  }
  if (/sto se|sta se|dogad|sto je|sta je|radio|trazio|status/.test(t)) {
    const l = dane.flatMap((o) => o.log.map((x) => ({ ...x, tko: LJUDI[osobaZaAgenta(o.agent)]?.kratko }))).sort((a, b) => b.ts - a.ts);
    reci(!dane.length ? 'Još niste dali nijednu ovlast.' : !l.length ? `Imate ${akt.length} aktivn${akt.length === 1 ? 'u ovlast' : 'e ovlasti'}. Nitko je još nije iskoristio.` : 'Zadnje: ' + l.slice(0, 3).map((x) => `${x.tko} je tražio ${lower(INFO.dokumenti[x.kind] || x.kind)}, ${x.ok ? 'odobreno' : 'odbijeno'}`).join('. ') + '.');
    return render();
  }
  if (/osobn|iskaznic|licn|pasos|putovnic|vozack/.test(t)) { reci('To ne može nitko umjesto vas. Za osobnu, putovnicu i vozačku slika i otisci uzimaju se uživo na šalteru. Mogu pomoći s izvodom, uvjerenjima, registracijom, mirovinom i poštom.'); return render(); }
  if (/proda|nekretnin|stan |kuc|zemlj|nasljed|ostavin|brak/.test(` ${t} `)) { reci('To ne mogu. Za prodaju, nekretnine, nasljedstvo i brak zakon traži notara. Mogu za izvode, uvjerenja, registraciju, mirovinu i poštu.'); return render(); }
  const n = pom.nacrt;
  if (/ivan|brat/.test(t)) n.kome = 'ivan';
  if (/marko|sin\b|sina|sinu/.test(t)) n.kome = 'marko';
  if (/asistent|\bai\b|agent/.test(t)) n.kome = 'asistent';
  const dok = Object.keys(KLJUC).find((d) => KLJUC[d].some((k) => t.includes(k)));
  if (dok) n.dokument = dok;
  if (/jednom|jedanput|jedan put|samo sad/.test(t)) n.maxPuta = 1; else if (/(^|\D)3(\D|$)|\btri\b|vise puta/.test(t)) n.maxPuta = 3;
  if (/tjed|sedam|nedjel/.test(t)) n.dana = 7; else if (/mjesec|trideset/.test(t)) n.dana = 30;
  if (!dok && !n.dokument && !n.kome) { reci('Nisam razumio. Recite tko i što, npr. „Neka Ivan produži registraciju auta”. Ili dodirnite:', KAT.flatMap((g) => g.stavke).map((s) => INFO.dokumenti[s])); return render(); }
  pomDalje(); render();
}
function mic() {
  if (!SR) { toast('Glas radi u Chromeu i Safariju. Ovdje upišite rukom.'); $('#pomin')?.focus(); return; }
  if (slusa) { rec && rec.stop(); return; }
  try { speechSynthesis.cancel(); } catch {}
  rec = new SR(); rec.lang = 'hr-HR'; rec.interimResults = true;
  let fin = '';
  rec.onresult = (e) => { let s = ''; for (const r of e.results) s += r[0].transcript; const i = $('#pomin'); if (i) i.value = s; if (e.results[e.results.length - 1].isFinal) fin = s; };
  rec.onerror = (e) => { if (e.error === 'not-allowed') toast('Dopustite mikrofon u pregledniku.'); else if (!['no-speech', 'aborted'].includes(e.error)) toast('Glas nije uspio: ' + e.error); };
  rec.onend = () => { slusa = false; const i = $('#pomin'); const s = (fin || i?.value || '').trim(); render(); if (s) pomUlaz(s); };
  rec.start(); slusa = true; render();
}

// ---------- radnje ----------
async function otisak() {
  const ov = document.createElement('div'); ov.className = 'overlay';
  ov.innerHTML = `<div class="fp">${ic('finger')}</div><div style="font-size:20px">Prislonite prst</div><div class="note">Potpis nastaje u ovom mobitelu.</div>`;
  $('.device').appendChild(ov);
  await new Promise((r) => setTimeout(r, 1100));
  ov.querySelector('.fp').classList.add('done'); ov.querySelector('.fp').innerHTML = ic('check'); ov.children[1].textContent = 'Potpisano';
  await new Promise((r) => setTimeout(r, 500));
  return () => ov.remove();
}
async function izdajSOtiskom(w) {
  const makni = await otisak();
  try {
    const ag = R[w.kome];
    const p = { gradjanin: R.ana.id, gradjaninIme: LJUDI.ana.ime, agent: ag.id, agentKljuc: ag.fp, dokument: w.dokument, ustanova: USTANOVA_ZA[w.dokument], svrha: w.svrha, maxPuta: w.maxPuta, vrijediDo: new Date(Date.now() + w.dana * 864e5).toISOString(), nonce: crypto.randomUUID() };
    const o = await api('v2/ovlast', { ovlast: p, potpis: await potpisi(R.ana.priv, canonOvlast(p)) });
    (vidjeno.ana ||= {})[o.id] = { n: 0, s: o.status }; store.set('vidjeno', vidjeno);
    await osvjezi();
    return o;
  } catch (e) {
    // baza na serveru je obrisana (npr. novi deploy): napravi ključeve ponovo i pokušaj još jednom
    if (/Nepoznat/.test(e.message) && !w._ponovo) { R = {}; await racuni(); makni(); return izdajSOtiskom({ ...w, _ponovo: true }); }
    toast(e.message); return null;
  } finally { makni(); }
}
async function povuci(id) {
  try { await api('v2/povuci', { ovlast: id, potpis: await potpisi(R.ana.priv, 'POVUCI:' + id) }); toast('Ovlast je povučena i upisana u javni registar.'); }
  catch (e) { toast(e.message); }
  await osvjezi();
}
function sheet(html) {
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet">${html}</div>`;
  bg.onclick = (e) => { if (e.target === bg) bg.remove(); };
  $('.device').appendChild(bg);
  return bg;
}
const AKCIJE = {
  async prijava() {
    const ov = document.createElement('div'); ov.className = 'overlay';
    ov.innerHTML = `<div class="fp">${ic('id')}</div><div style="font-size:20px">Povezivanje s e-osobnom…</div><div class="note">Država potvrđuje tko ste. Mi ne vidimo vašu lozinku.</div>`;
    $('.device').appendChild(ov);
    await racuni(); await new Promise((r) => setTimeout(r, 900));
    ov.remove(); store.set('prijavljen', true); spoji(); await osvjezi(); idi('pocetna');
  },
  nova() { W = { korak: 1, kome: null, dokument: null, maxPuta: 1, dana: 7, svrha: '' }; idi('nova'); },
  w(b) { const k = b.dataset.k; if (k === 'kome' && W.dokument && !smije(b.dataset.v, W.dokument)) W.dokument = null; W[k] = ['maxPuta', 'dana'].includes(k) ? Number(b.dataset.v) : b.dataset.v; if (k === 'dokument') W.svrha = SVRHA_ZA[W.dokument] || ''; if ($('#svrha')) W.svrha = $('#svrha').value; render(); },
  dalje() { if ($('#svrha')) W.svrha = $('#svrha').value.trim() || 'Osobne potrebe'; W.korak++; render(); },
  natrag() { W.korak--; render(); },
  odustani() { W = null; idi('pocetna'); },
  async potvrdi() { const o = await izdajSOtiskom(W); if (o) { W = null; idi('gotovo', { id: o.id }); } },
  povuciPitaj(b) {
    const o = dane.find((x) => x.id === b.dataset.id); const p = LJUDI[osobaZaAgenta(o.agent)];
    const s = sheet(`<h3>Povući ovlast?</h3><p class="note" style="font-size:15px;margin:0">${esc(p.kratko)} više neće moći: ${esc(lower(o.dokumentNaziv))}. Šalter će to vidjeti odmah.</p><button class="btn red full" id="da">${ic('ban')} Da, povuci</button><button class="btn out full" id="ne">Odustani</button>`);
    s.querySelector('#da').onclick = async () => { s.remove(); await povuci(o.id); };
    s.querySelector('#ne').onclick = () => s.remove();
  },
  glas() { glas = !glas; store.set('glas', glas); if (!glas) try { speechSynthesis.cancel(); } catch {} render(); },
  async racun(b) { JA = b.dataset.k; store.set('ja', JA); toast(`Sad je ovo mobitel: ${ja().ime}`); E = { ime: 'pocetna' }; await osvjezi(); },
  skeniraj() {
    const s = sheet(`<div class="center" style="display:grid;gap:10px"><div class="note">Kamera je pronašla kod (demo)</div>
      <span class="av a2" style="width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:24px;margin:0 auto">I</span>
      <div style="font-size:22px">Ivan Marić</div><div class="note">prijavljen e-osobnom · Mostar</div>
      <div class="note" style="margin-top:6px">Kontrolni broj</div><div style="font-family:var(--mono);font-size:30px;letter-spacing:.08em">${kontrolni('ivan')}</div>
      <div class="note">Piše li isti broj na Ivanovom mobitelu?</div>
      <button class="btn full" id="sk-da">Da, poveži</button><button class="btn out full" id="sk-ne">Nije isti</button></div>`);
    s.querySelector('#sk-da').onclick = () => { s.remove(); toast('Ivan je povezan. Sad mu možete dati ovlast.'); idi('osobe'); };
    s.querySelector('#sk-ne').onclick = () => { s.remove(); toast('Nije povezano. Netko možda pokazuje tuđi kod.'); };
  },
  pozivnica() {
    const link = location.origin + '/aplikacija.html#povezi=' + encodeURIComponent(R[JA]?.id || JA);
    const t = `${ja().kratko} te želi povezati u e-Punomoći. Otvori link i prijavi se e-osobnom: ${link}`;
    const s = sheet(`<div style="display:grid;gap:12px"><div style="font-size:20px">Pozivnica</div>
      <div class="card" style="padding:14px 16px;font-size:15px;word-break:break-all">${esc(t)}</div>
      <p class="note" style="margin:0">Kad druga osoba otvori link i prijavi se, oboje vidite isti kontrolni broj (npr. preko poziva) i potvrdite.</p>
      <button class="btn full" id="pz-kopiraj">Kopiraj poruku</button></div>`);
    s.querySelector('#pz-kopiraj').onclick = async () => { try { await navigator.clipboard.writeText(t); } catch {} s.remove(); toast('Poruka kopirana. Zalijepite je u WhatsApp ili SMS.'); };
  },
  dodajai() { toast('AI asistent je već povezan svojim ključem (demo).'); idi('osobe'); },
  ocisti() { Object.keys(localStorage).filter((k) => k.startsWith('pa.')).forEach((k) => localStorage.removeItem(k)); location.reload(); },
  chip(b) { pomUlaz(b.dataset.c); },
  lanac() { LANAC = null; render(); },
  async posalji(b) {
    const o = primljene.find((x) => x.id === b.dataset.id); if (!o) return;
    const dok = b.dataset.dok;
    const z = { ovlast: o.id, dokument: dok, ustanova: USTANOVA_ZA[dok], svrha: o.svrha, nonce: crypto.randomUUID(), ts: Date.now() };
    z.potpis = await potpisi(R[JA].priv, canonZahtjev(z));
    try { E.rez = await api('v2/zahtjev', z); } catch (e) { E.rez = { ok: false, razlog: e.message, koraci: [] }; }
    toast(E.rez.ok ? 'Ustanova je izdala dokument.' : 'Ustanova je odbila zahtjev.');
    await osvjezi();
  },
  mic,
};

// ---------- start ----------
setInterval(() => { const d = new Date(); $('#sat').textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; }, 10000);
(async () => {
  const d = new Date(); $('#sat').textContent = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  INFO = await api('v2/info');
  for (const k in INFO.ustanove) INFO.ustanove[k] = INFO.ustanove[k].replace(/ \(demo\)$/, '');
  const ciste = (o) => { o.ustanovaNaziv = (o.ustanovaNaziv || '').replace(/ \(demo\)$/, ''); return o; };
  CISTI = ciste;
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  if (store.get('prijavljen')) { if (Object.keys(LJUDI).some((k) => !R[k])) await racuni(); spoji(); await osvjezi(); }
  else render();
})().catch((e) => { $('#screen').innerHTML = `<div class="pad"><div class="banner no">Greška: ${esc(e.message)}</div></div>`; });
