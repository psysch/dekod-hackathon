// Provjera svih ekrana na mobitelu (375) i računalu (1440): preljev preko ruba i greške u konzoli.
// node vsl/audit.mjs  (server na :4510)
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const CHROME = path.join(os.homedir(), 'affluo-launch/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell');
const BASE = 'http://localhost:4510';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'mojsum-audit-'));
const proc = spawn(CHROME, ['--remote-debugging-port=9351', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 60 && !target; i++) { await sleep(200); try { target = (await (await fetch('http://127.0.0.1:9351/json')).json()).find((t) => t.type === 'page'); } catch {} }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]);
  if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/401|ERR_INCOMPLETE|EventSource/.test(d.params.entry.text)) errors.push(d.params.entry.text + ' ' + (d.params.entry.url || '')); };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (e) => (await send('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');

// prijava kao Ana + aktivacija
await send('Page.navigate', { url: BASE }); await sleep(1500);
await js(`localStorage.clear();const j=(p,b)=>fetch('/api'+p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());const a=await j('/auth/start',{email:'ana.kovac@fsre.sum.ba'});const v=await j('/auth/verify',{email:a.email,code:a.demoKod});localStorage.setItem('dekod.token.student',v.token);localStorage.setItem('dekod.installDismissed','true');
const t=(await j('/auth/team',{id:'jure',pin:'1000'}));localStorage.setItem('dekod.token.team',t.token);localStorage.setItem('dekod.teamMember',JSON.stringify(t.member));
const ad=await j('/auth/admin',{pin:'2026'});localStorage.setItem('dekod.token.admin',ad.token);
const vd=await j('/auth/verifier',{deviceId:'menza-rodoc',pin:'1111'});localStorage.setItem('dekod.token.verifier',vd.token);localStorage.setItem('dekod.verifierDevice',JSON.stringify(vd.device));`);

const ROUTES = ['/', '/studij', '/studij?t=ispiti', '/studij?t=ocjene', '/iskaznica', '/kampus', '/vodic', '/ai', '/postavke', '/skener', '/referada', '/hq', '/pitch/', '/privatnost'];
let bad = 0;
for (const [w, h] of [[375, 812], [768, 1024], [1440, 900]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  for (const theme of ['light', 'dark']) {
    await js(`localStorage.setItem('dekod.theme','${theme}')`);
    for (const r of ROUTES) {
      errors.length = 0;
      await send('Page.navigate', { url: BASE + r }); await sleep(1300);
      const res = await js(`const sw=document.documentElement.scrollWidth;const off=[...document.querySelectorAll('body *')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.right>innerWidth+1&&getComputedStyle(e).position!=='fixed'&&!e.closest('.overflow-x-auto,.no-scrollbar,.overflow-hidden,table')}).slice(0,3).map(e=>e.tagName+'.'+String(e.className).slice(0,50));return {sw,iw:innerWidth,off,txt:document.body.innerText.length};`);
      const problem = res.sw > res.iw || res.off.length || errors.length || res.txt < 30;
      if (problem) { bad++; console.log(`✗ ${w}px ${theme} ${r}`, JSON.stringify({ ...res, errors })); }
    }
  }
  console.log(`✓ ${w}px gotovo`);
}
console.log(bad ? `${bad} problema` : 'SVE ČISTO: 14 ekrana × 3 širine × 2 teme');
ws.close(); proc.kill(); await fs.rm(profile, { recursive: true, force: true });
