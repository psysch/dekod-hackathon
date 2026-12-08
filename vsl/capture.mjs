// Snima zaslone aplikacije Moj SUM za video vodič (mobitel 390×844 @2x).
// node vsl/capture.mjs   (server mora raditi na :4510)  →  vsl/shots/*.png
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const CHROME = path.join(os.homedir(), 'affluo-launch/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const BASE = process.env.BASE || 'http://localhost:4510';
const OUT = process.env.OUT || path.join(path.dirname(new URL(import.meta.url).pathname), 'shots');
const PW = Number(process.env.PW || 390), PH = Number(process.env.PH || 844), DPR = Number(process.env.DPR || 2);
await fs.mkdir(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function browser(port, w, h) {
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'mojsum-cap-'));
  const proc = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${w},${h}`, '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 60 && !target; i++) { await sleep(200); try { target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const js = async (expr) => { const r = await send('Runtime.evaluate', { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
  const shot = async (name) => { await sleep(900); const r = await send('Page.captureScreenshot', { format: 'png' }); await fs.writeFile(path.join(OUT, name + '.png'), Buffer.from(r.result.data, 'base64')); console.log('snimljeno', name); };
  const go = async (url) => { await send('Page.navigate', { url: BASE + url }); await sleep(1800); };
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: DPR, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.enable');
  return { js, shot, go, close: async () => { ws.close(); proc.kill(); await fs.rm(profile, { recursive: true, force: true }); } };
}

const click = (txt, sel = 'button') => `{const b=[...document.querySelectorAll('${sel}')].find(x=>x.textContent.trim().startsWith(${JSON.stringify(txt)}));if(!b)throw new Error('nema: '+${JSON.stringify(txt)});b.click();}`;
const W = (ms = 500) => `await new Promise(r=>setTimeout(r,${ms}));`;

const s = await browser(9341, PW, PH);
await s.go('/');
await s.js(`localStorage.clear();localStorage.setItem('dekod.installDismissed','true');location.reload();`); await sleep(1800);
await s.shot('01-prijava');
await s.js(`${click('Demo račun')}${W()}${click('Nastavi')}${W(1200)}`);
await s.shot('02-kod');
await s.js(`${click('Demo način')}${W(1500)}`);
await s.shot('03-aktiviraj');
await s.js(`${click('Potvrdi licem')}${W(3500)}`);
await s.js(`localStorage.setItem('dekod.installDismissed','true');`);
await s.go('/'); await s.shot('04-danas');
await s.js(`window.scrollTo(0,700);${W()}`); await s.shot('05-danas-menza');
await s.go('/studij'); await s.shot('06-raspored');
await s.go('/studij?t=ispiti'); await s.shot('07-ispiti');
await s.go('/iskaznica'); await s.shot('08-iskaznica');
await s.js(`${click('Menza')}${W(900)}`); await s.shot('09-pristanak');
await s.js(`${click('Podijeli licem')}${W(2600)}`); await s.shot('10-qr');
const code = await s.js(`return [...document.querySelectorAll('.font-mono')].map(x=>x.textContent).find(t=>/^[A-Z0-9]{6}$/.test(t));`);

// blagajna menze (drugi uređaj)
const k = await browser(9342, PW, PH);
await k.go('/skener');
await k.js(`${click('Menza')}${W(300)}${click('Pokreni skener')}${W(2500)}`);
await k.shot('11-skener');
await k.js(`const i=document.querySelector('input[placeholder="KOD"]');const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(i,${JSON.stringify(code)});i.dispatchEvent(new Event('input',{bubbles:true}));${W(300)}${click('Provjeri')}${W(1500)}`);
await k.shot('12-odobreno');
await s.shot('13-student-potvrda');
await k.close();

await s.go('/kampus'); await s.shot('14-menza-jelovnik');
await s.go('/vodic'); await s.shot('15-vodic');
await s.go('/ai');
await s.js(`${click('Kako platim u menzi?')}${W(4000)}`); await s.shot('16-ai');
await s.go('/postavke'); await s.shot('17-postavke');
await s.js(`${click('Tamno')}${W(600)}`); await s.go('/'); await s.shot('18-tamno');
await s.js(`localStorage.setItem('dekod.theme','light');`);
await s.close();
console.log('gotovo');
