// Ekran za šalter: skenira QR zastupnika (ili ga otvori kamera mobitela kao link)
// i pita server je li ovlast valjana. Ne treba ključeve ni spajanje na sustav ustanove.
const app = document.getElementById('app');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const DANI = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const datum = (iso) => { const d = new Date(iso); return `${DANI[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`; };
let stream = null, loop = null;

function decode(b) {
  b = b.replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  return JSON.parse(decodeURIComponent(escape(atob(b))));
}

async function provjeri(kod) {
  stopCam();
  app.innerHTML = '<div class="res" style="background:var(--s)"><div class="big">Provjeravam…</div></div>';
  let z;
  try { z = decode(kod); } catch { return pokazi({ ok: false, razlog: 'Ovo nije QR kod e-Punomoći', koraci: [] }); }
  try {
    const r = await fetch('/api/v2/zahtjev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(z) });
    const j = await r.json();
    if (!r.ok) return pokazi({ ok: false, razlog: j.error || 'Greška', koraci: [] });
    pokazi(j);
  } catch { pokazi({ ok: false, razlog: 'Nema veze sa serverom', koraci: [] }); }
}

function pokazi(r) {
  history.replaceState(null, '', location.pathname);
  app.innerHTML = `
    <div class="res ${r.ok ? 'ok' : 'no'}">
      <div class="big"><span>${r.ok ? '✓' : '✕'}</span>${r.ok ? 'Smije' : 'Ne smije'}</div>
      <p>${r.ok ? `<b>${esc(r.zastupnikIme)}</b> smije preuzeti u ime: <b>${esc(r.gradjaninIme)}</b>` : esc(r.razlog)}</p>
      ${r.ok ? `<div class="card">
        <div class="row"><span>Smije</span><span>${esc(r.dokumentNaziv)}</span></div>
        <div class="row"><span>Kod</span><span>${esc(r.ustanovaNaziv)}</span></div>
        <div class="row"><span>Svrha</span><span>${esc(r.svrha)}</span></div>
        <div class="row"><span>Vrijedi do</span><span>${datum(r.vrijediDo)}</span></div>
        <div class="row"><span>Iskorišteno</span><span>${r.iskoristeno} od ${r.maxPuta}</span></div>
        <div class="row"><span>Broj</span><span>${esc(r.broj)}</span></div>
      </div>` : ''}
      ${r.koraci && r.koraci.length ? `<ul>${r.koraci.map((k) => `<li>${k.ok ? '✓' : '✕'} ${k.ok ? esc(k.naslov) : `<b>${esc(k.naslov)}</b>`}</li>`).join('')}</ul>` : ''}
    </div>
    <div class="stack"><button class="btn" id="opet">Skeniraj sljedeći</button></div>`;
  document.getElementById('opet').onclick = start;
}

function stopCam() {
  cancelAnimationFrame(loop);
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
}

async function start() {
  app.innerHTML = `<div class="cam"><video id="v" playsinline muted></video><div class="frame"></div><div class="msg" id="m">Usmjeri kameru na QR kod</div></div>
    <div class="stack"><button class="btn out" id="stop">Zaustavi kameru</button></div>`;
  document.getElementById('stop').onclick = () => { stopCam(); pocetna(); };
  const v = document.getElementById('v');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  } catch {
    app.innerHTML = `<div class="res no"><div class="big"><span>!</span>Nema kamere</div><p>Dopusti kameru u pregledniku, ili skeniraj QR običnom kamerom mobitela: otvorit će ovu stranicu sama.</p></div><div class="stack"><button class="btn" id="opet">Pokušaj opet</button></div>`;
    document.getElementById('opet').onclick = start;
    return;
  }
  v.srcObject = stream; await v.play();
  const c = document.createElement('canvas'), ctx = c.getContext('2d', { willReadFrequently: true });
  const tick = () => {
    if (!stream) return;
    if (v.readyState >= 2) {
      const w = 480, h = Math.round((v.videoHeight / v.videoWidth) * w) || 480;
      c.width = w; c.height = h; ctx.drawImage(v, 0, 0, w, h);
      const q = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
      if (q && q.data) {
        const i = q.data.indexOf('#');
        if (q.data.includes('/provjera') && i > 0) return provjeri(q.data.slice(i + 1));
        document.getElementById('m').textContent = 'To nije QR kod e-Punomoći';
      }
    }
    loop = requestAnimationFrame(tick);
  };
  tick();
}

function pocetna() {
  app.innerHTML = `<div class="res" style="background:var(--s)"><div class="big" style="font-size:24px">Spremno za skeniranje</div>
    <p style="color:var(--t2)">Osoba na šalteru pokaže QR kod iz aplikacije e-Punomoć. Vidjet ćete zeleno ili crveno, i točno što smije.</p></div>
    <div class="stack"><button class="btn" id="kreni">Skeniraj QR kod</button></div>`;
  document.getElementById('kreni').onclick = start;
}

if (location.hash.length > 10) provjeri(location.hash.slice(1)); else pocetna();
