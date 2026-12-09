// Punomoć: preglednik glumi dvije strane.
//  - "Ti": tvoj ključ (u stvarnosti u mobitelu, iza lica/otiska).
//  - "Agent": agentov ključ (u stvarnosti kod AI agenta, na njegovom serveru).
// Server ne zna nijedan tajni ključ. Isti kanonski zapis kao u server.js.

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const KM = (n) => `${Number(n).toFixed(2)} KM`;
const DANI = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const rok = (iso) => { const d = new Date(iso); return `${DANI[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}. u ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const sat = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem('pm.' + k)); } catch { return null; } },
  set: (k, v) => localStorage.setItem('pm.' + k, JSON.stringify(v)),
};
async function api(p, body) {
  const r = await fetch('/api/' + p, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Greška');
  return j;
}
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }

// ---------- ključevi ----------
async function newKey() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('jwk', k.publicKey);
  const priv = await crypto.subtle.exportKey('jwk', k.privateKey);
  return { pub: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }, priv };
}
async function sign(privJwk, text) {
  const key = await crypto.subtle.importKey('jwk', privJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(text)));
}
const canonMandate = (p) => JSON.stringify({ v: 1, korisnik: p.korisnik, agent: p.agent, agentKljuc: p.agentKljuc, radnje: p.radnje, limitKM: p.limitKM, maxPoPlacanju: p.maxPoPlacanju, vrijediDo: p.vrijediDo, nonce: p.nonce });
const canonAction = (a) => JSON.stringify({ punomoc: a.punomoc, radnja: a.radnja, trgovac: a.trgovac, iznosKM: a.iznosKM, nonce: a.nonce, ts: a.ts });

async function ensureIdentities() {
  let ja = store.get('ja');
  if (!ja) { const k = await newKey(); const { id } = await api('korisnik', { jwk: k.pub, ime: 'Ja' }); ja = { id, ...k }; store.set('ja', ja); }
  let ag = store.get('agent');
  if (!ag) { const k = await newKey(); const r = await api('agent', { jwk: k.pub, ime: 'Asistent' }); ag = { id: r.id, fp: r.fp, ...k }; store.set('agent', ag); }
  return { ja, ag };
}

// ---------- stanje ----------
let JA, AG, INFO, lista = [], prijedlog = null, busy = '';
const aktivna = () => lista.find((m) => m.status === 'aktivna' && !m.istekla);
const zadnja = () => lista[0];

const PRIMJERI = [
  'Plaćaj mi dostavu hrane ovaj tjedan do 40 KM, po narudžbi najviše 15 KM.',
  'Plati mi režije ovaj mjesec do 150 KM.',
  'Kupi mi autobusnu kartu danas do 30 KM.',
];
const ICON = {
  bowl: '<path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M9 7c0-1 1-1.5 1-2.5M13 7c0-1 1-1.5 1-2.5"/>',
  plate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3.5"/>',
  bag: '<path d="M5 8h14l-1 12H6Z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  bolt: '<path d="M13 3 5 13h6l-1 8 8-10h-6Z"/>',
  mask: '<path d="M3 10c3-2 15-2 18 0-1 5-4 6-6 4-1-1-2-1-3-1s-2 0-3 1c-2 2-5 1-6-4Z"/>',
};
const svg = (k) => `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const ZADACI = [
  { radnja: 'hrana', trgovac: 'Dostava Brzo', iznos: 12, ic: 'bowl', naslov: 'Naruči ručak' },
  { radnja: 'hrana', trgovac: 'Restoran Kod Mate', iznos: 25, ic: 'plate', naslov: 'Večera za dvoje' },
  { radnja: 'kupovina', trgovac: 'Webshop Tehno', iznos: 60, ic: 'bag', naslov: 'Kupi slušalice' },
  { radnja: 'racuni', trgovac: 'Elektro d.d.', iznos: 45, ic: 'bolt', naslov: 'Plati struju' },
];

// ---------- crtanje: TI ----------
function renderTi() {
  const a = aktivna();
  const el = $('#ti-body');
  const glava = `<div class="card"><div class="who"><div class="av">Ja</div><div><b>Tvoj mobitel</b><small>ključ ${esc(JA.id)}</small></div></div>`;
  if (a) {
    const pct = Math.min(100, (a.spent / a.limitKM) * 100);
    el.innerHTML = `${glava}
      ${docHtml(a, { stamp: 'on' })}
      <div style="margin-top:16px"><div style="display:flex;justify-content:space-between;font-size:14px"><span>Potrošeno</span><b>${KM(a.spent)} / ${KM(a.limitKM)}</b></div><div class="bar"><i style="width:${pct}%"></i></div></div>
      <button class="btn red full" style="margin-top:16px" id="opozovi">Opozovi punomoć</button>
      <p class="note" style="margin:10px 0 0">Opoziv potpisuje tvoj mobitel i odmah ide na lanac. Od tog trena agent ne može ništa.</p></div>`;
    $('#opozovi').onclick = opozovi;
    return;
  }
  const z = zadnja();
  el.innerHTML = `${glava}
    <div style="margin-top:18px;font:600 17px var(--serif)">Što agent smije raditi za tebe?</div>
    <textarea id="tekst" rows="3" maxlength="500" aria-label="Što agent smije">${esc(store.get('tekst') || PRIMJERI[0])}</textarea>
    <div class="chips">${PRIMJERI.map((p, i) => `<button class="chip" data-p="${i}">${esc(p.split(' do ')[0])}</button>`).join('')}</div>
    <div class="row"><button class="btn" id="slozi">Složi punomoć</button></div>
    <div class="err" id="err"></div>
    ${prijedlog ? `${docHtml(prijedlog, { stamp: 'off' })}
      <div class="row"><button class="btn line" id="odustani">Odustani</button><button class="btn full" id="potpisi" ${busy ? 'disabled' : ''}>Potpiši i izdaj</button></div>` : ''}
    </div>
    ${z && z.status === 'opozvana' ? `<div class="card"><div class="label">Zadnja punomoć</div>${docHtml(z, { stamp: 'void' })}</div>` : ''}`;
  document.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => { $('#tekst').value = PRIMJERI[b.dataset.p]; }));
  $('#slozi').onclick = slozi;
  if (prijedlog) { $('#odustani').onclick = () => { prijedlog = null; renderTi(); }; $('#potpisi').onclick = izdaj; }
}

function docHtml(p, { stamp }) {
  const labels = p.radnjeLabel || p.radnje.map((r) => INFO.radnje[r]?.label || r);
  const s = stamp === 'off' ? '<div class="stamp off">čeka<br>potpis</div>' : stamp === 'void' ? '<div class="stamp void">opozvana</div>' : `<div class="stamp ${stamp === 'pop' ? 'pop' : ''}">potpisano<br>mobitelom</div>`;
  return `<div class="doc">${s}${stamp === 'void' ? '<div class="void-line"></div>' : ''}
    <h3>Punomoć</h3><div class="sub">za agenta <b>${esc(p.agent?.name || 'Asistent')}</b> · izdaje vlasnik mobitela</div>
    <dl>
      <dt>Smije</dt><dd>${labels.map((l) => `<span class="tag">${esc(l)}</span>`).join('')}</dd>
      <dt>Ukupno najviše</dt><dd><b>${KM(p.limitKM)}</b></dd>
      <dt>Po plaćanju</dt><dd><b>${KM(p.maxPoPlacanju)}</b></dd>
      <dt>Vrijedi do</dt><dd><b>${rok(p.vrijediDo)}</b></dd>
      <dt>Samo za agenta</dt><dd><span class="fp">${esc(p.agentKljuc)}</span></dd>
      <dt>Ne smije</dt><dd>sve ostalo · nikad ne vidi tvoju lozinku, karticu ni ključ</dd>
    </dl></div>`;
}

// ---------- crtanje: AGENT ----------
function renderAgent() {
  const a = aktivna();
  const z = zadnja();
  const cilj = a || (z && z.status === 'opozvana' ? z : null);
  $('#agent-body').innerHTML = `<div class="agent">
    <div class="who"><div class="av">AI</div><div><b>Asistent</b><small>javni ključ ${esc(AG.fp)}</small></div></div>
    <p>${a ? 'Ima punomoć. Svaku radnju potpisuje svojim tajnim ključem i šalje trgovcu.' : cilj ? 'Punomoć je opozvana. Probaj, ništa neće proći.' : 'Nema punomoć. Dok mu je ne izdaš, ne može ništa.'}</p>
    ${ZADACI.map((t, i) => `<button class="task" data-t="${i}" ${!cilj || busy ? 'disabled' : ''}><span class="ic">${svg(t.ic)}</span><span><b>${esc(t.naslov)}</b><small>${esc(t.trgovac)} · ${esc(INFO.radnje[t.radnja].label)}</small></span><span class="amt">${t.iznos} KM</span></button>`).join('')}
    <div class="custom"><select id="c-r" aria-label="Vrsta">${Object.entries(INFO.radnje).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select><input id="c-i" inputmode="decimal" placeholder="Iznos KM" aria-label="Iznos"><button class="btn" id="c-go" ${!cilj || busy ? 'disabled' : ''}>Plati</button></div>
    <button class="task thief" id="kradja" ${!cilj || busy ? 'disabled' : ''}><span class="ic">${svg('mask')}</span><span><b>Napadač ukrade ID punomoći</b><small>i potpiše svojim ključem, ne agentovim</small></span><span class="amt">10 KM</span></button>
  </div>`;
  document.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { const t = ZADACI[b.dataset.t]; radnja(cilj.id, t.radnja, t.trgovac, t.iznos); }));
  $('#c-go').onclick = () => { const v = Number(String($('#c-i').value).replace(',', '.')); if (!(v > 0)) return toast('Upiši iznos'); radnja(cilj.id, $('#c-r').value, 'Ručni unos', v); };
  $('#kradja').onclick = () => kradja(cilj.id);
}

function renderRezultat(r, naslov) {
  if (!r) { $('#rezultat').innerHTML = ''; return; }
  $('#rezultat').innerHTML = `<div class="res ${r.ok ? 'ok' : 'bad'}"><h4>${r.ok ? '✓ Odobreno' : '✕ Odbijeno'} · ${esc(naslov)}</h4>
    <ul>${r.koraci.map((k, i) => `<li class="${k.ok ? 'y' : 'n'}" style="animation-delay:${i * 70}ms"><span>${k.ok ? '✓' : '✕'}</span>${esc(k.naslov)}</li>`).join('')}</ul></div>`;
}

// ---------- crtanje: ZAPIS + LANAC ----------
function renderFeed() {
  const z = zadnja();
  const log = z?.log || [];
  $('#feed').innerHTML = log.length ? log.map((l) => `<div class="it ${l.ok ? 'y' : 'n'}"><span class="dot">${l.ok ? '✓' : '✕'}</span><div class="t">${esc(l.merchant)} · ${KM(l.amount)}${l.by_agent ? '' : ' <i>(napadač)</i>'}<small>${l.ok ? esc(INFO.radnje[l.kind]?.label || l.kind) : esc(l.reason)}</small></div><time>${sat(l.ts)}</time></div>`).join('') : '<div class="empty">Još ništa.</div>';
}
async function renderLanac() {
  const l = await api('lanac');
  $('#integ').textContent = l.integritet.ok ? '● lanac je cijel' : '● lanac je PROMIJENJEN';
  $('#integ').style.color = l.integritet.ok ? 'var(--ok)' : 'var(--bad)';
  const ime = { PUNOMOC_IZDANA: ['izdana punomoć', 'i'], PUNOMOC_OPOZVANA: ['opozvana punomoć', 'o'], POCETAK: ['početak lanca', 'p'] };
  $('#blokovi').innerHTML = l.blokovi.slice(0, 8).map((b) => `<div class="block"><span class="n">#${b.n}</span><div><b class="${ime[b.type]?.[1] || 'p'}">${esc(ime[b.type]?.[0] || b.type)}</b><code>otisak ${esc(b.data.hash || b.hash)}</code></div></div>`).join('');
}

async function refresh() {
  lista = await api('moje', { korisnik: JA.id });
  renderTi(); renderAgent(); renderFeed(); renderLanac();
}

// ---------- radnje ----------
async function slozi() {
  $('#err').textContent = '';
  store.set('tekst', $('#tekst').value);
  try { prijedlog = await api('prijedlog', { korisnik: JA.id, agent: AG.id, tekst: $('#tekst').value }); renderTi(); }
  catch (e) { $('#err').textContent = e.message; }
}
async function izdaj() {
  busy = 'izdaj'; renderTi();
  try {
    const potpis = await sign(JA.priv, canonMandate(prijedlog));
    await api('punomoc', { punomoc: prijedlog, potpis });
    prijedlog = null; busy = '';
    renderRezultat(null);
    await refresh();
    const s = document.querySelector('#ti .stamp'); if (s) { s.classList.add('pop'); }
    toast('Punomoć potpisana i zapisana na lanac');
  } catch (e) { busy = ''; renderTi(); $('#err').textContent = e.message; }
}

async function radnja(punomoc, vrsta, trgovac, iznos) {
  busy = 'radnja'; renderAgent();
  const a = { punomoc, radnja: vrsta, trgovac, iznosKM: iznos, nonce: crypto.randomUUID(), ts: Date.now() };
  a.potpis = await sign(AG.priv, canonAction(a)); // agent potpisuje SVOJIM ključem
  try { const r = await api('radnja', a); renderRezultat(r, `${trgovac} · ${KM(iznos)}`); }
  catch (e) { toast(e.message); }
  busy = ''; await refresh();
  if (matchMedia('(max-width:1020px)').matches) $('#rezultat').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
async function kradja(punomoc) {
  busy = 'kradja'; renderAgent();
  const lopov = await newKey(); // napadač ima ID punomoći, ali ne i agentov tajni ključ
  const a = { punomoc, radnja: 'hrana', trgovac: 'Nepoznati webshop', iznosKM: 10, nonce: crypto.randomUUID(), ts: Date.now() };
  a.potpis = await sign(lopov.priv, canonAction(a));
  try { const r = await api('radnja-kradja', a); renderRezultat(r, 'napadač s ukradenim ID-om'); }
  catch (e) { toast(e.message); }
  busy = ''; await refresh();
}
async function opozovi() {
  const a = aktivna(); if (!a) return;
  if (!confirmInline()) return;
  try { const potpis = await sign(JA.priv, 'OPOZIV:' + a.id); await api('opoziv', { punomoc: a.id, potpis }); toast('Opozvano. Agent više ne može ništa.'); renderRezultat(null); await refresh(); }
  catch (e) { toast(e.message); }
}
// bez window.confirm (blokiran u nekim webviewima): drugi dodir potvrđuje
function confirmInline() {
  const b = $('#opozovi');
  if (b.dataset.sure) return true;
  b.dataset.sure = '1'; b.textContent = 'Sigurno? Dodirni opet za opoziv';
  setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Opozovi punomoć'; } }, 4000);
  return false;
}

// ---------- tabovi na mobitelu ----------
function tabs() {
  const links = [...document.querySelectorAll('#tabs a')];
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) links.forEach((l) => l.classList.toggle('on', l.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  ['ti', 'agent', 'lanac'].forEach((id) => io.observe(document.getElementById(id)));
}

// ---------- start ----------
(async () => {
  INFO = await api('info');
  $('#ime').textContent = INFO.ime;
  ({ ja: JA, ag: AG } = await ensureIdentities());
  await refresh();
  tabs();
  const es = new EventSource('/api/uzivo?korisnik=' + encodeURIComponent(JA.id));
  es.onmessage = () => refresh();
})().catch((e) => { document.body.insertAdjacentHTML('afterbegin', `<p style="padding:16px;color:#b3261e">Greška: ${esc(e.message)}</p>`); });
