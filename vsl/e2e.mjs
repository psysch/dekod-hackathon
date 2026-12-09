// E2E: klikne svaki gumb i tok kao pravi korisnik (headless Chrome). node vsl/e2e.mjs  (server na :4510)
// MOBILE=0 za širinu računala.
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const CHROME = path.join(os.homedir(), 'affluo-launch/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const BASE = process.env.BASE || 'http://localhost:4510';
const MOBILE = process.env.MOBILE !== '0';
const [W, H] = MOBILE ? [390, 844] : [1440, 900];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];

async function browser(port) {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'mojsum-e2e-'));
  const proc = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 60 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map(); const errors = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
    if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]);
    if (d.method === 'Page.javascriptDialogOpening') errors.push('NATIVNI DIJALOG: ' + d.params.message); };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (e) => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split('\n')[0] || 'js greška'); return r.result?.result?.value; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: MOBILE });
  if (process.env.REDUCED !== '0') await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  return { js, errors, go: async (u) => { await send('Page.navigate', { url: BASE + u }); await sleep(1400); }, close: async () => { ws.close(); proc.kill(); await fs.rm(profile, { recursive: true, force: true }); } };
}

// helperi koji se ubacuju u stranicu
const H_ = `
const $$=(s)=>[...document.querySelectorAll(s)];
const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'};
const lbl=(e)=>((e.innerText||'').trim()||(e.getAttribute('aria-label')||'').trim()).toLowerCase();
const find=(t,sel='button,a,[role=button]')=>{const L=$$(sel).filter(vis),T=t.toLowerCase();
  return L.find(e=>lbl(e)===T||(e.getAttribute('aria-label')||'').toLowerCase()===T)
    ||L.find(e=>lbl(e).split('\\n').some(x=>x.trim()===T))
    ||L.find(e=>lbl(e).startsWith(T))};
const click=(t,sel)=>{const e=find(t,sel);if(!e)throw new Error('nema gumba: '+t);e.click();return true};
const wait=async(fn,ms=4000)=>{const t0=Date.now();while(Date.now()-t0<ms){try{const v=fn();if(v)return v}catch{}await new Promise(r=>setTimeout(r,100))}throw new Error('nije se dogodilo u '+ms+' ms')};
const has=(txt)=>document.body.innerText.toLowerCase().includes(txt.toLowerCase());
const setVal=(el,v)=>{const p=el.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}))};
`;

async function step(b, name, code) {
  b.errors.length = 0;
  await sleep(600); // pričekaj da završi prijelaz između ekrana
  try { await b.js(H_ + code); await sleep(250); if (b.errors.length) throw new Error(b.errors.join(' | ')); results.push(['✓', name]); }
  catch (e) {
    let where = '';
    try { where = await b.js(`return location.pathname+location.search+' | gumbi: '+[...document.querySelectorAll('button')].map(x=>(x.innerText||x.getAttribute('aria-label')||'').trim().split('\\n')[0]).filter(Boolean).slice(0,12).join(', ')`); } catch {}
    results.push(['✗', name, e.message + (process.env.DEBUG ? ' @ ' + where : '')]);
  }
}

// ───────── STUDENT ─────────
const s = await browser(9361);
await s.go('/'); await s.js('localStorage.clear();location.reload()'); await sleep(1500);
await step(s, 'Prijava: demo e-mail + Nastavi', `click('Demo račun');await new Promise(r=>setTimeout(r,200));click('Nastavi');await wait(()=>has('Upiši kod'));`);
await step(s, 'Prijava: pogrešan kod → greška', `const i=document.querySelector('input[autocomplete=one-time-code]');setVal(i,'000000');await wait(()=>has('Pogrešan kod'));`);
await step(s, 'Prijava: demo kod', `click('Demo način');await wait(()=>has('Aktiviraj iskaznicu'));`);
await step(s, 'Aktivacija iskaznice', `click('Potvrdi licem');await wait(()=>has('Sljedeće')||has('Danas nema'),8000);`);
await step(s, 'Danas: Pokaži iskaznicu', `click('Pokaži iskaznicu');await wait(()=>location.pathname==='/iskaznica');`);
await s.go('/');
await step(s, 'Danas: Cijeli tjedan', `click('Cijeli tjedan');await wait(()=>location.pathname==='/studij');`);
await step(s, 'Studij: Raspored dani', `for(const d of ['Pon','Uto','Sri','Čet','Pet']){const b=$$('button').filter(vis).find(x=>x.innerText.startsWith(d));if(b)b.click();await new Promise(r=>setTimeout(r,80));}`);
await step(s, 'Studij: tab Ispiti', `click('Ispiti');await wait(()=>has('Kolokviji'));`);
await step(s, 'Ispiti: Prijavi', `const n=$$('button').filter(b=>b.innerText.trim()==='Odjavi').length;click('Prijavi');await wait(()=>$$('button').filter(b=>b.innerText.trim()==='Odjavi').length===n+1);`);
await step(s, 'Ispiti: Odjavi', `const n=$$('button').filter(b=>b.innerText.trim()==='Odjavi').length;click('Odjavi');await wait(()=>$$('button').filter(b=>b.innerText.trim()==='Odjavi').length===n-1);`);
await step(s, 'Studij: tab Ocjene', `click('Ocjene');await wait(()=>has('ECTS'));`);
await s.go('/iskaznica');
for (const p of ['Menza', 'Knjižnica', 'Popust', 'Događaj', '18+']) {
  await step(s, `Iskaznica: ${p} → pristanak → zatvori`, `click('${p}');await wait(()=>has('Podijeli licem'));click('Zatvori');await wait(()=>!has('Podijeli licem'));`);
}
await step(s, 'Iskaznica: Menza → QR', `click('Menza');await wait(()=>has('Podijeli licem'));click('Podijeli licem');await wait(()=>document.querySelector('img[alt="QR kod za provjeru"]'),6000);window.__code=$$('.font-mono').map(x=>x.textContent).find(t=>/^[A-Z0-9]{6}$/.test(t));if(!window.__code)throw new Error('nema koda');`);
const code = await s.js('return window.__code');

// ───────── SKENER (blagajna) ─────────
const k = await browser(9362);
await k.go('/skener'); await k.js('localStorage.clear();location.reload()'); await sleep(1500);
await step(k, 'Skener: odabir uređaja + Pokreni', `click('Menza');await new Promise(r=>setTimeout(r,200));click('Pokreni skener');await wait(()=>document.querySelector('input[placeholder=KOD]')||has('Upiši kod ručno'));`);
await step(k, 'Skener: krivi kod → Odbijeno', `if(!document.querySelector('input[placeholder=KOD]'))click('Upiši kod ručno');await new Promise(r=>setTimeout(r,200));setVal(document.querySelector('input[placeholder=KOD]'),'ZZZZZZ');click('Provjeri');await wait(()=>has('Odbijeno'));document.querySelector('.fixed.inset-0').click();await wait(()=>!has('Odbijeno'),9000);`);
await step(k, 'Skener: pravi kod → Odobreno', `setVal(document.querySelector('input[placeholder=KOD]'),${JSON.stringify(code)});click('Provjeri');await wait(()=>has('Odobreno'));`);
await step(s, 'Student: potvrda stigla uživo', `await wait(()=>has('Provjereno'),6000);click('Gotovo');`);
await step(k, 'Skener: isti kod drugi put → Odbijeno', `document.querySelector('.fixed.inset-0').click();await wait(()=>!has('Odobreno'),9000);setVal(document.querySelector('input[placeholder=KOD]'),${JSON.stringify(code)});click('Provjeri');await wait(()=>has('Odbijeno'));document.querySelector('.fixed.inset-0').click();`);
await step(k, 'Skener: odjava uređaja', `click('Odjava uređaja');await wait(()=>has('Koji je ovo uređaj'));`);
await k.close();

await s.go('/kampus');
for (const t of ['Mjesta', 'Događaji', 'Obavijesti', 'Menza']) await step(s, `Kampus: tab ${t}`, `click('${t}');await wait(()=>document.body.innerText.length>=200&&!document.querySelector('.animate-pulse'),6000);`);
await step(s, 'Kampus: dani jelovnika', `const b=$$('button').filter(vis).filter(x=>/^(Pon|Uto|Sri|Čet|Pet|Sub|Ned)\\n?\\d/.test(x.innerText));for(const x of b.slice(0,4)){x.click();await new Promise(r=>setTimeout(r,80));}if(!b.length)throw new Error('nema dana');`);
await s.go('/vodic');
await step(s, 'Vodič: označi stavku', `const before=document.body.innerText.match(/(\\d+)\\/19/)?.[1];$$('button[aria-label^="Označi kao"]')[0].click();await wait(()=>document.body.innerText.match(/(\\d+)\\/19/)?.[1]!==before);`);
await step(s, 'Vodič: otvori stavku', `$$('button').filter(vis).find(b=>b.innerText.trim()==='Preuzmi eduID').click();await wait(()=>has('48 sati'));`);
await step(s, 'Vodič: odznači stavku', `const before=document.body.innerText.match(/(\\d+)\\/19/)?.[1];$$('button[aria-label^="Označi kao"]')[0].click();await wait(()=>document.body.innerText.match(/(\\d+)\\/19/)?.[1]!==before);`);
await s.go('/agent');
await step(s, 'Agent: složi punomoć', `click('Složi punomoć');await wait(()=>has('Potvrdi licem i izdaj'),8000);if(!has('Plaćanje u menzi')||!has('Prijava ispita'))throw new Error('fali radnja');`);
await step(s, 'Agent: izdaj (potpis mobitela)', `click('Potvrdi licem i izdaj');await wait(()=>has('Aktivna punomoć'),8000);`);
await step(s, 'Agent: odradi zadatke → odobreno', `click('Pusti agenta da odradi');await wait(()=>has('Plaćen obrok')&&has('rijavljen'),8000);`);
await step(s, 'Agent: 50 KM preko limita → odbijeno', `click('Test: agent pokuša platiti 50 KM');await wait(()=>has('Odbijeno')&&has('Limit:'),8000);`);
await step(s, 'Agent: opozovi → na lancu', `click('Opozovi');await wait(()=>has('Opozvati punomoć?'));const b=$$('button').filter(vis).filter(x=>x.innerText.trim()==='Opozovi');b[b.length-1].click();await wait(()=>has('Što da agent radi'),8000);`);
await s.go('/ai');
await step(s, 'AI: prijedlog pitanja', `click('Kako prijavim ispit?');await wait(()=>has('Studij'),8000);`);
await step(s, 'AI: tipkanje + Enter', `const t=document.querySelector('textarea');setVal(t,'Što ako izgubim mobitel?');t.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));await wait(()=>has('opozove')||has('referad'),8000);`);
await step(s, 'AI: Novi razgovor', `click('Novi razgovor');await wait(()=>has('Kako ti mogu pomoći'));`);
await step(s, 'Zaglavlje: SUM AI ikona', `${MOBILE ? "click('SUM AI','a');" : "click('SUM AI','a');"}await wait(()=>location.pathname==='/ai');`);
await step(s, 'Zaglavlje/izbornik: Postavke', `${MOBILE ? "click('Postavke i profil','a');" : "click('Postavke','a');"}await wait(()=>location.pathname==='/postavke');`);
await step(s, 'Postavke: Tamno', `click('Tamno');await wait(()=>document.documentElement.dataset.theme==='dark');`);
await step(s, 'Postavke: Svijetlo', `click('Svijetlo');await wait(()=>document.documentElement.dataset.theme==='light');`);
await step(s, 'Postavke: Sustav', `click('Sustav');await wait(()=>!document.documentElement.dataset.theme);`);
await step(s, 'Postavke: Instaliraj (upute)', `click('Instaliraj');await wait(()=>has('Instaliraj Moj SUM')&&(has('Android')||has('Dijeli')));click('Zatvori');`);
await step(s, 'Postavke: Odjava → Odustani', `click('Odjava');await wait(()=>has('Odjaviti se?'));click('Odustani');await wait(()=>!has('Odjaviti se?'));if(!localStorage.getItem('dekod.token.student'))throw new Error('odjavio se iako je odustao');`);
await step(s, 'Postavke: Odjava → Odjavi me', `click('Odjava');await wait(()=>has('Odjaviti se?'));click('Odjavi me');await wait(()=>has('Prijava'));if(localStorage.getItem('dekod.token.student'))throw new Error('token ostao');`);
await step(s, 'Ponovna prijava', `click('Demo račun');await new Promise(r=>setTimeout(r,200));click('Nastavi');await wait(()=>has('Demo način'));click('Demo način');await wait(()=>has('Aktiviraj iskaznicu'));click('Potvrdi licem');await wait(()=>has('Sljedeće')||has('Danas nema'),8000);`);
await s.go('/postavke');
await step(s, 'Postavke: Pravila privatnosti', `click('Pravila privatnosti','a');await wait(()=>has('Pravila privatnosti')&&location.pathname==='/privatnost');`);
await s.go('/postavke');
await step(s, 'Postavke: Obriši podatke', `click('Obriši moje podatke');await wait(()=>has('Obrisati podatke'));click('Obriši');await wait(()=>has('Prijava'),6000);`);
if (!MOBILE) {
  await s.go('/'); await s.js('localStorage.clear()');
}
await s.close();

// ───────── REFERADA ─────────
const r = await browser(9363);
await r.go('/referada'); await r.js('localStorage.clear();location.reload()'); await sleep(1500);
await step(r, 'Referada: prijava PIN', `${process.env.REF_PIN ? `setVal(document.querySelector('input[type=password]'),'${process.env.REF_PIN}');await new Promise(r=>setTimeout(r,150));` : ''}click('Uđi');await wait(()=>has('Pregled'));`);
await step(r, 'Referada: Studenti + pretraga', `click('Studenti');await wait(()=>has('JMBAG'));setVal(document.querySelector('input[placeholder^="Ime"]'),'Ana');await wait(()=>has('Ana Kovač'));`);
await step(r, 'Referada: Obavijesti → Objavi', `click('Obavijesti');await wait(()=>has('Nova obavijest'));setVal(document.querySelector('input[placeholder=Naslov]'),'Test E2E obavijest');setVal(document.querySelector('textarea'),'Tekst');click('Objavi svim studentima');await wait(()=>has('Objavljeno'));`);
await step(r, 'Referada: Javni lanac', `click('Javni lanac');await wait(()=>/#[0-9]+/.test(document.body.innerText));`);
await step(r, 'Referada: Pregled', `click('Pregled');await wait(()=>has('Provjere danas'));`);
await step(r, 'Referada: Odjava', `click('Odjava');await wait(()=>has('Referada')&&document.querySelector('input[type=password]'));`);
await r.close();

// ───────── HQ ─────────
const q = await browser(9364);
await q.go('/hq'); await q.js('localStorage.clear();location.reload()'); await sleep(1500);
await step(q, 'HQ: prijava (Maki)', `click('Maki');await new Promise(r=>setTimeout(r,300));${process.env.MAKI_PIN ? `setVal(document.querySelector('input[aria-label=PIN]'),'${process.env.MAKI_PIN}');await new Promise(r=>setTimeout(r,150));` : ''}click('Uđi');await wait(()=>has('Zadaci'));`);
await step(q, 'HQ: filter po osobi', `click('Boša');await new Promise(r=>setTimeout(r,300));click('Svi');`);
await step(q, 'HQ: novi zadatak', `click('Novi zadatak');await wait(()=>document.querySelector('input[placeholder^="Što treba"]'));setVal(document.querySelector('input[placeholder^="Što treba"]'),'E2E zadatak');click('Spremi');await wait(()=>has('E2E zadatak'));`);
await step(q, 'HQ: pomakni zadatak', `const card=$$('article').find(a=>a.innerText.includes('E2E zadatak'));[...card.querySelectorAll('button')].find(b=>b.title==='Radi se').click();await wait(()=>has('radi na: E2E zadatak'),5000);`);
await step(q, 'HQ: javi timu', `setVal(document.querySelector('textarea'),'E2E bilješka');click('Pošalji');await wait(()=>has('E2E bilješka'));`);
await step(q, 'HQ: odjava', `click('Odjava');await wait(()=>has('Tko si'));`);
await q.close();

// ───────── PITCH ─────────
const p = await browser(9365);
await p.go('/pitch/');
await step(p, 'Pitch: strelice kroz sve slajdove', `for(let i=0;i<20;i++){document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));}await new Promise(r=>setTimeout(r,300));if(!/\\d+ \\/ \\d+/.test(document.getElementById('cnt').textContent))throw new Error('brojač');const [a,b]=document.getElementById('cnt').textContent.split(' / ');if(a!==b)throw new Error('nije stigao do kraja: '+a+'/'+b);`);
await p.close();

const fail = results.filter((x) => x[0] === '✗');
for (const x of results) console.log(x[0], x[1], x[2] ? '— ' + x[2] : '');
console.log(`\n${MOBILE ? 'MOBITEL' : 'RAČUNALO'}: ${results.length - fail.length}/${results.length} prošlo`);
process.exit(fail.length ? 1 : 0);
