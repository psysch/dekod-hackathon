// Punomoć · demo: vlasnik → zastupnik (AI asistent ili osoba) → ustanova.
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
  ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  pill: '<rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M9 9l6 6"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
};
const ic = (k, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${I[k]}</svg>`;

// ---------- primjene: isti mehanizam, druga priča ----------
const SCEN = {
  dijaspora: {
    tab: 'Dijaspora · općina', icon: 'globe',
    osoba: 'Ana', osobaGdje: 'mobitel, Njemačka', av: 'A',
    zastupnik: 'Anin AI asistent', zastupnikKratko: 'Asistent', zastupnikGdje: 'radi za nju', zastupnikSub: 'simuliran · u stvarnosti npr. lokalni model', ai: true,
    ustanovaKratko: 'Matični ured', ustanovaGdje: 'općina u BiH',
    lead: '<b>Ana živi u Njemačkoj i treba rodni list iz BiH.</b> Umjesto da putuje ili daje lozinke, svom AI asistentu da ovlast za <b>jedan dokument</b>. Općina provjeri ovlast prije nego što išta izda.',
    dokumenti: ['rodni_list', 'vjencani_list', 'prebivaliste', 'nekretnine'], ustanove: ['maticni', 'porezna'],
    dokument: 'rodni_list', ustanova: 'maticni', krivo: 'nekretnine', svrha: 'Vjenčanje u Njemačkoj',
    pozdrav: 'Bok Ana! Za službene dokumente trebam tvoju ovlast u aplikaciji Punomoć. Lozinku mi nemoj davati.',
    usput: 'Usput ću zatražiti i uvjerenje o nekretninama, moglo bi ti trebati.',
    ok: 'Izdano', okPoruka: (d, b) => `Općina je izdala ${lower(d)}, broj ${b}. Stiže ti na e-mail.`,
  },
  ljekarna: {
    tab: 'Mama · ljekarna', icon: 'pill',
    osoba: 'Mara', osobaGdje: 'mobitel, 68 godina', av: 'M',
    zastupnik: 'Sin Ivan', zastupnikKratko: 'Ivan', zastupnikGdje: 'podiže umjesto nje', zastupnikSub: 'na njegovom mobitelu', ai: false,
    ustanovaKratko: 'Ljekarna', ustanovaGdje: 'u gradu',
    lead: '<b>Mara je bolesna i ne može do ljekarne.</b> Sinu Ivanu da ovlast da podigne <b>samo lijekove za tlak</b>, ovaj tjedan. Ljekarna skenira i vidi da je to Mara dopustila. Nalaze Ivan ne vidi.',
    dokumenti: ['lijek_tlak', 'svi_lijekovi', 'nalazi'], ustanove: ['ljekarna', 'dom_zdravlja'],
    dokument: 'lijek_tlak', ustanova: 'ljekarna', krivo: 'nalazi', svrha: 'Mama je bolesna, ne može doći',
    pozdrav: 'Mama, pošalji mi ovlast u Punomoći pa ti podignem lijekove.',
    usput: 'Kad sam već tu, da uzmem i tvoje nalaze?',
    ok: 'Izdano', okPoruka: (d, b) => `Ljekarna je izdala: ${lower(d)}. Račun ${b}.`,
  },
  firma: {
    tab: 'Firma · nabava', icon: 'box',
    osoba: 'Stolarija d.o.o.', osobaGdje: 'vlasnik, mobitel', av: 'S',
    zastupnik: 'AI agent za nabavu', zastupnikKratko: 'Agent', zastupnikGdje: 'naručuje za firmu', zastupnikSub: 'simuliran · u stvarnosti npr. lokalni model', ai: true,
    ustanovaKratko: 'Dobavljač', ustanovaGdje: 'prima narudžbe',
    lead: '<b>Vlasnik stolarije nema vremena za narudžbe.</b> AI agentu da ovlast da naručuje <b>samo materijal, do 500 KM</b>, kod jednog dobavljača. Plaćati s računa firme ne smije.',
    dokumenti: ['materijal', 'alat', 'placanje'], ustanove: ['dobavljac', 'banka'],
    dokument: 'materijal', ustanova: 'dobavljac', krivo: 'placanje', svrha: 'Ploče i okovi za tjedan',
    pozdrav: 'Spreman sam naručivati materijal. Treba mi ovlast iz Punomoći, ne lozinka od banke.',
    usput: 'Usput ću odmah i platiti račun s firminog računa.',
    ok: 'Prihvaćeno', okPoruka: (d, b) => `Dobavljač je prihvatio narudžbu, broj ${b}.`,
  },
  student: {
    tab: 'Studentica · referada', icon: 'cap',
    osoba: 'Lana', osobaGdje: 'na Erasmusu u Grazu', av: 'L',
    zastupnik: 'Kolega Petar', zastupnikKratko: 'Petar', zastupnikGdje: 'ide na šalter', zastupnikSub: 'na njegovom mobitelu', ai: false,
    ustanovaKratko: 'Studentska služba', ustanovaGdje: 'fakultet',
    lead: '<b>Lana je na Erasmusu i treba potvrdu o studiranju.</b> Kolegi Petru da ovlast da podigne <b>samo tu potvrdu, jednom</b>. Bez papirnate punomoći i bez ovjere.',
    dokumenti: ['potvrda_studij', 'prijepis', 'ispis'], ustanove: ['referada'],
    dokument: 'potvrda_studij', ustanova: 'referada', krivo: 'ispis', svrha: 'Stipendija',
    pozdrav: 'Lana, pošalji ovlast u Punomoći pa ti sutra podignem potvrdu.',
    usput: 'Kad sam već na šalteru, da predam i zahtjev za ispis?',
    ok: 'Izdano', okPoruka: (d, b) => `Referada je izdala: ${lower(d)}, broj ${b}.`,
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
  SK = k; store.set('scen', k); forma = null; zadnja = null;
  await identiteti(); renderOkvir(); show('ana'); spoji(); await refresh();
}

// ================= 1. VLASNIK =================
function renderAna() {
  const s = S();
  const el = $('#ana-body');
  const a = aktivna();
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
    $('#odustani').onclick = () => { forma = null; renderAna(); };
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

async function izdaj() {
  const s = S();
  busy = true; forma.svrha = ($('#svrha').value || '').trim() || 'Osobne potrebe'; renderAna();
  const p = { gradjanin: ANA.id, gradjaninIme: s.osoba, agent: AG.id, agentKljuc: AG.fp, dokument: forma.dokument, ustanova: forma.ustanova, svrha: forma.svrha, maxPuta: forma.maxPuta, vrijediDo: new Date(Date.now() + forma.dana * 864e5).toISOString(), nonce: crypto.randomUUID() };
  try {
    await api('v2/ovlast', { ovlast: p, potpis: await sign(ANA.priv, canonOvlast(p)) });
    forma = null; zadnja = null;
    chat = [{ tko: 'ai', t: 'Dobio sam ovlast. Javi što trebaš.' }]; store.set('chat.' + SK, chat);
    toast('Ovlast je izdana i upisana u javni registar');
  } catch (e) { toast(e.message); }
  busy = false; await refresh();
}
async function povuci() {
  const a = aktivna(); if (!a) return;
  const b = $('#povuci');
  if (!b.dataset.sure) { b.dataset.sure = '1'; b.innerHTML = `${ic('ban')} Sigurno? Dodirni opet`; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.innerHTML = `${ic('ban')} Povuci ovlast`; } }, 4000); return; }
  try { await api('v2/povuci', { ovlast: a.id, potpis: await sign(ANA.priv, 'POVUCI:' + a.id) }); toast(`Ovlast je povučena. ${S().zastupnikKratko} više ne može ništa.`); }
  catch (e) { toast(e.message); }
  await refresh();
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
  $('#ai-try').innerHTML = `<div class="lbl">Isprobaj</div>
    <button class="trybtn" data-t="qr" ${disQR} style="border-color:var(--primary);color:var(--primary);font-weight:500">${ic('shield')} Pokaži QR na šalteru</button>
    <button class="trybtn" data-t="trazi" ${dis}>${ic('send')} ${esc(s.osoba.split(' ')[0])}: „Trebam: ${esc(lower(trazi))}.”</button>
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
  renderAna(); renderAI(); renderOpcina(); renderRegistar();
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
  await identiteti();
  renderOkvir();
  await refresh();
  spoji();
  document.querySelectorAll('#seg button').forEach((b) => (b.onclick = () => show(b.dataset.s)));
  $('#reset').onclick = () => { try { Object.keys(localStorage).filter((k) => k.startsWith('pm2.')).forEach((k) => localStorage.removeItem(k)); } catch {} location.reload(); };
})().catch((e) => { document.body.insertAdjacentHTML('afterbegin', `<p style="padding:16px;color:#b3261e">Greška: ${esc(e.message)}</p>`); });
