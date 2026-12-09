// Punomoć · demo: Ana (Njemačka) → njezin AI asistent → matični ured u BiH.
// Preglednik glumi tri strane. Ključevi Ane i asistenta su ovdje samo za demo:
// u stvarnosti je Anin ključ u njezinom mobitelu, a asistentov kod asistenta.
// Općina ne zna nijedan tajni ključ: samo provjerava potpise i pravila (server.js → provjeriZahtjev).

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const DANI = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const datum = (iso) => { const d = new Date(iso); return `${DANI[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
const sat = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

const I = {
  doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
  bank: '<path d="M3 10 12 4l9 6M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
  flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  repeat: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 0 1-4 4H4"/>',
  bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4v4M9 13h.01M15 13h.01"/>',
  finger: '<path d="M12 11v3M8 12a4 4 0 0 1 8 0v2a8 8 0 0 1-1 4M6 9a7 7 0 0 1 12 0M9 20a10 10 0 0 0 1-5v-3"/>',
  check: '<path d="M5 12.5 10 17 19 7"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  send: '<path d="M4 12 20 4l-6 16-3-7z"/>',
  shield: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  mask: '<path d="M3 10c3-2 15-2 18 0-1 5-4 6-6 4-1-1-2-1-3-1s-2 0-3 1c-2 2-5 1-6-4Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
};
const ic = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${I[k]}</svg>`;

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

// ---------- stanje ----------
let INFO, ANA, AG, ovlasti = [], forma = null, chat = [], zadnja = null, busy = false;
const aktivna = () => ovlasti.find((o) => o.status === 'aktivna' && !o.istekla);
const trenutna = () => ovlasti[0];

async function identiteti() {
  ANA = store.get('ana');
  if (!ANA) { const k = await newKey(); const r = await api('v2/kljuc', { jwk: k.pub, ime: 'Ana' }); ANA = { id: r.id, ...k }; store.set('ana', ANA); }
  AG = store.get('agent');
  if (!AG) { const k = await newKey(); const r = await api('v2/kljuc', { jwk: k.pub, ime: 'AI asistent', vrsta: 'agent' }); AG = { id: r.id, fp: r.fp, ...k }; store.set('agent', AG); }
  chat = store.get('chat') || [];
}

// ================= 1. ANA =================
function renderAna() {
  const el = $('#ana-body');
  const a = aktivna();
  if (forma) {
    const f = forma;
    const chips = (key, opts) => `<div class="chips">${opts.map(([v, l]) => `<button class="chip ${f[key] === v ? 'on' : ''}" data-k="${key}" data-v="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
    el.innerHTML = `
      <div style="font-size:20px;margin:4px 2px 2px">Nova ovlast</div>
      <div class="note" style="margin:0 2px 4px">Asistent dobiva samo ovo. Lozinku i osobnu ne dobiva.</div>
      <div><div class="lbl">Kome</div><div class="chips"><span class="chip on">${ic('bot')} Moj AI asistent</span></div></div>
      <div><div class="lbl">Koji dokument smije tražiti</div>${chips('dokument', Object.entries(INFO.dokumenti))}</div>
      <div><div class="lbl">Od koga</div>${chips('ustanova', Object.entries(INFO.ustanove))}</div>
      <div><div class="lbl">Svrha</div><input class="field" id="svrha" value="${esc(f.svrha)}" maxlength="80"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div><div class="lbl">Koliko puta</div>${chips('maxPuta', [[1, 'Jednom'], [3, '3 puta']])}</div>
        <div><div class="lbl">Vrijedi</div>${chips('dana', [[7, '7 dana'], [30, '30 dana']])}</div>
      </div>
      <div style="display:flex;gap:8px;margin-top:4px"><button class="btn out" id="odustani">Odustani</button><button class="btn full" id="potvrdi" ${busy ? 'disabled' : ''}>${ic('finger')} Potvrdi otiskom</button></div>`;
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = b.dataset.k; forma[k] = ['maxPuta', 'dana'].includes(k) ? Number(b.dataset.v) : b.dataset.v; forma.svrha = $('#svrha').value; renderAna(); }));
    $('#odustani').onclick = () => { forma = null; renderAna(); };
    $('#potvrdi').onclick = izdaj;
    return;
  }
  const o = trenutna();
  if (!o) {
    el.innerHTML = `<div class="empty"><div class="big">${ic('shield')}</div><h3>Nema ovlasti</h3><p style="margin:0">Daj asistentu ovlast za jedan dokument, umjesto lozinke ili puta u BiH.</p><button class="btn" id="nova" style="margin-top:8px">${ic('plus')} Nova ovlast</button></div>`;
    $('#nova').onclick = otvoriFormu;
    return;
  }
  const akt = a && a.id === o.id;
  const pct = Math.min(100, (o.iskoristeno / o.maxPuta) * 100);
  el.innerHTML = `
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span style="font-size:13px;color:var(--text2)">Asistent smije</span>${akt ? '<span class="status ok">● Aktivna</span>' : `<span class="status off">${o.status === 'opozvana' ? 'Povučena' : 'Istekla'}</span>`}</div>
      <div class="rows">
        <div class="r">${ic('doc')}<div><small>Tražiti dokument</small><span>${esc(o.dokumentNaziv)}</span></div></div>
        <div class="r">${ic('bank')}<div><small>Samo od</small><span>${esc(o.ustanovaNaziv)}</span></div></div>
        <div class="r">${ic('flag')}<div><small>Svrha</small><span>${esc(o.svrha)}</span></div></div>
        <div class="r">${ic('clock')}<div><small>Vrijedi do</small><span>${datum(o.vrijediDo)}</span></div></div>
        <div class="r">${ic('repeat')}<div style="flex:1"><small>Iskorišteno</small><span>${o.iskoristeno} od ${o.maxPuta}</span><div class="prog"><i style="width:${pct}%"></i></div></div></div>
      </div>
    </div>
    ${akt ? `<button class="btn danger full" id="povuci">${ic('ban')} Povuci ovlast</button>` : `<button class="btn tonal full" id="nova">${ic('plus')} Nova ovlast</button>`}
    <div class="lbl" style="margin-top:6px">Što se događalo</div>
    <div class="list">${o.log.length ? o.log.map(logItem).join('') : '<div class="note">Asistent još ništa nije tražio.</div>'}</div>`;
  if (akt) $('#povuci').onclick = povuci; else $('#nova').onclick = otvoriFormu;
}
const logItem = (l) => `<div class="li"><span class="dot ${l.ok ? 'ok' : 'no'}">${ic(l.ok ? 'check' : 'x', 'i')}</span><div class="tx">${esc(INFO.dokumenti[l.kind] || l.kind)}${l.by_agent ? '' : ' · <b>nepoznat uređaj</b>'}<small class="${l.ok ? '' : 'no'}">${esc(l.reason)}</small></div><time>${sat(l.ts)}</time></div>`;

function otvoriFormu() { forma = { dokument: 'rodni_list', ustanova: 'maticni', svrha: 'Vjenčanje u Njemačkoj', maxPuta: 1, dana: 7 }; renderAna(); show('ana'); }

async function izdaj() {
  busy = true; forma.svrha = ($('#svrha').value || '').trim() || 'Osobne potrebe'; renderAna();
  const p = { gradjanin: ANA.id, gradjaninIme: 'Ana', agent: AG.id, agentKljuc: AG.fp, dokument: forma.dokument, ustanova: forma.ustanova, svrha: forma.svrha, maxPuta: forma.maxPuta, vrijediDo: new Date(Date.now() + forma.dana * 864e5).toISOString(), nonce: crypto.randomUUID() };
  try {
    await api('v2/ovlast', { ovlast: p, potpis: await sign(ANA.priv, canonOvlast(p)) });
    forma = null; zadnja = null;
    chat = [{ tko: 'ai', t: 'Dobio sam tvoju ovlast. Napiši mi što trebaš.' }]; store.set('chat', chat);
    toast('Ovlast je izdana i upisana u javni registar');
  } catch (e) { toast(e.message); }
  busy = false; await refresh();
}
async function povuci() {
  const a = aktivna(); if (!a) return;
  const b = $('#povuci');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.innerHTML = `${ic('ban')} Sigurno? Dodirni opet`; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = `${ic('ban')} Povuci ovlast`; } }, 4000); return; }
  try { await api('v2/povuci', { ovlast: a.id, potpis: await sign(ANA.priv, 'POVUCI:' + a.id) }); toast('Ovlast je povučena. Asistent više ne može ništa.'); }
  catch (e) { toast(e.message); }
  await refresh();
}

// ================= 2. ASISTENT =================
function renderAI() {
  const o = trenutna();
  const el = $('#ai-body');
  const msgs = chat.length ? chat : [{ tko: 'ai', t: 'Bok Ana! Za službene dokumente trebam tvoju ovlast u aplikaciji Punomoć. Lozinku mi nemoj davati.' }];
  el.innerHTML = msgs.map((m) => m.tko === 'req' ? reqCard(m) : `<div class="msg ${m.tko === 'ana' ? 'me' : 'ai'} ${m.ton || ''}">${m.html || esc(m.t)}</div>`).join('');
  el.scrollTop = el.scrollHeight;
  const ima = !!o;
  $('#ai-try').innerHTML = `<div class="lbl">Isprobaj</div>
    <button class="trybtn" data-t="trazi" ${!ima || busy ? 'disabled' : ''}>${ic('send')} Ana: „Trebam ${o ? esc(lower(o.dokumentNaziv)) : 'rodni list'}.”</button>
    <button class="trybtn bad" data-t="drugo" ${!ima || busy ? 'disabled' : ''}>${ic('doc')} Asistent traži i drugi dokument</button>
    <button class="trybtn bad" data-t="lopov" ${!ima || busy ? 'disabled' : ''}>${ic('mask')} Netko ukrade ovlast i pošalje zahtjev</button>`;
  $('#ai-try').querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => scenarij(b.dataset.t)));
}
const lower = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const reqCard = (m) => `<div class="req"><div style="display:flex;align-items:center;gap:8px;font-weight:500">${ic('send')} Zahtjev općini</div>
  <div class="rows"><div class="r">${ic('doc')}<div><small>Dokument</small><span>${esc(m.dokument)}</span></div></div>
  <div class="r">${ic('flag')}<div><small>Svrha</small><span>${esc(m.svrha)}</span></div></div>
  <div class="r">${ic('bot')}<div><small>Potpisao</small><span><span class="fp">${esc(m.kljuc)}</span> ${m.lopov ? '<b style="color:var(--err)">tuđi ključ</b>' : 'asistent'}</span></div></div></div></div>`;

async function scenarij(t) {
  const o = trenutna(); if (!o || busy) return;
  busy = true;
  let dokument = o.dokument, kljuc = AG.priv, fp = AG.fp, lopov = false, endpoint = 'v2/zahtjev';
  if (t === 'trazi') chat.push({ tko: 'ana', t: `Trebam ${lower(o.dokumentNaziv)}. ${o.svrha}.` });
  if (t === 'drugo') { dokument = o.dokument === 'nekretnine' ? 'prebivaliste' : 'nekretnine'; chat.push({ tko: 'ai', t: 'Usput ću zatražiti i ' + lower(INFO.dokumenti[dokument]) + ', moglo bi ti trebati.' }); }
  if (t === 'lopov') { const k = await newKey(); kljuc = k.priv; fp = 'nepoznat'; lopov = true; endpoint = 'v2/zahtjev-napadac'; chat.push({ tko: 'ai', t: 'Upozorenje: netko drugi pokušava iskoristiti tvoju ovlast.' }); }
  if (t !== 'lopov') chat.push({ tko: 'ai', t: 'Šaljem zahtjev matičnom uredu, potpisan mojim ključem.' });
  chat.push({ tko: 'req', dokument: INFO.dokumenti[dokument], svrha: o.svrha, kljuc: fp.slice(0, 10), lopov });
  renderAI();
  const z = { ovlast: o.id, dokument, ustanova: o.ustanova, svrha: o.svrha, nonce: crypto.randomUUID(), ts: Date.now() };
  z.potpis = await sign(kljuc, canonZahtjev(z));
  try {
    const r = await api(endpoint, z);
    zadnja = { ...r, lopov, ts: Date.now() };
    chat.push(r.ok
      ? { tko: 'ai', ton: 'ok', t: `Općina je izdala ${lower(r.dokumentNaziv)}, broj ${r.broj}. Stiže ti na e-mail.` }
      : { tko: 'ai', ton: 'no', t: `Općina je odbila. ${r.razlog}.` });
  } catch (e) { chat.push({ tko: 'ai', ton: 'no', t: e.message }); }
  store.set('chat', chat.slice(-30));
  busy = false;
  await refresh();
  if (matchMedia('(max-width:1060px)').matches) show('opcina');
}

// ================= 3. OPĆINA =================
function renderOpcina() {
  const el = $('#op-body');
  const o = trenutna();
  const z = zadnja;
  let html = '';
  if (z) {
    html += `<div class="verdict ${z.ok ? 'ok' : 'no'}"><h3>${ic(z.ok ? 'check' : 'x')} ${z.ok ? 'Izdano' : 'Odbijeno'}</h3>
      <p>${z.ok ? `${esc(z.dokumentNaziv)} · podnositeljica: ${esc(z.gradjaninIme)}` : esc(z.razlog)}</p>
      <ul class="steps">${z.koraci.map((s, i) => `<li style="animation-delay:${i * 60}ms">${s.ok ? '✓' : '✕'} ${s.ok ? esc(s.naslov) : `<b>${esc(s.naslov)}</b>`}</li>`).join('')}</ul>
      ${z.ok ? `<div class="doc"><span class="wm">DEMO</span><h4>${esc(z.dokumentNaziv)}</h4>Broj ${esc(z.broj)} · za: ${esc(z.gradjaninIme)}<br>Svrha: ${esc(z.svrha)}<br><span class="note">Simulirano. Pravi dokument izdaje sustav općine.</span></div>` : ''}
    </div>`;
  } else {
    html += `<div class="empty"><div class="big" style="background:#c4eed0;color:#0a3818">${ic('bank')}</div><h3>Čeka zahtjeve</h3><p style="margin:0">Prije nego što službenik išta izda, sustav provjeri je li Ana stvarno dala ovlast, i za što.</p></div>`;
  }
  if (o && o.log.length) html += `<div class="lbl" style="margin-top:6px">Svi zahtjevi</div><div class="list">${o.log.map((l) => `<div class="li"><span class="dot ${l.ok ? 'ok' : 'no'}">${ic(l.ok ? 'check' : 'x', 'i')}</span><div class="tx">Ana · ${esc(INFO.dokumenti[l.kind] || l.kind)}<small class="${l.ok ? '' : 'no'}">${esc(l.reason)}</small></div><time>${sat(l.ts)}</time></div>`).join('')}</div>`;
  el.innerHTML = html;
}

// ================= registar =================
async function renderRegistar() {
  const l = await api('lanac');
  $('#integ').innerHTML = l.integritet.ok ? '<span class="status ok" style="margin-left:6px">● cijel, nitko ga nije mijenjao</span>' : '<span class="status" style="background:var(--err-c);color:var(--err)">promijenjen!</span>';
  const ime = { OVLAST_IZDANA: 'Izdana ovlast', OVLAST_POVUCENA: 'Povučena ovlast', PUNOMOC_IZDANA: 'Izdana punomoć', PUNOMOC_OPOZVANA: 'Opozvana punomoć', POCETAK: 'Početak registra' };
  $('#blokovi').innerHTML = l.blokovi.slice(0, 6).map((b) => `<div class="blk"><span class="n">#${b.n}</span><span style="font-weight:500;color:${/POVUC|OPOZ/.test(b.type) ? 'var(--err)' : /IZDAN/.test(b.type) ? 'var(--ok)' : 'var(--text3)'}">${esc(ime[b.type] || b.type)}</span><code>otisak ${esc(b.data.hash || b.hash)}</code></div>`).join('');
}

async function refresh() {
  ({ ovlasti } = await api('v2/stanje', { gradjanin: ANA.id }));
  renderAna(); renderAI(); renderOpcina(); renderRegistar();
}

function show(id) {
  document.querySelectorAll('.stage>section').forEach((s) => s.classList.toggle('on', s.id === id));
  document.querySelectorAll('#seg button').forEach((b) => b.classList.toggle('on', b.dataset.s === id));
}

(async () => {
  INFO = await api('v2/info');
  $('#ai-av').innerHTML = ic('bot');
  $('#op-av').innerHTML = ic('bank');
  await identiteti();
  await refresh();
  document.querySelectorAll('#seg button').forEach((b) => (b.onclick = () => show(b.dataset.s)));
  $('#reset').onclick = () => { try { ['ana', 'agent', 'chat'].forEach((k) => localStorage.removeItem('pm2.' + k)); } catch {} location.reload(); };
  const es = new EventSource('/api/uzivo?korisnik=' + encodeURIComponent(ANA.id));
  es.onmessage = () => refresh();
})().catch((e) => { document.body.insertAdjacentHTML('afterbegin', `<p style="padding:16px;color:#b3261e">Greška: ${esc(e.message)}</p>`); });
