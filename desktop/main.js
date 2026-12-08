// Moj SUM za računalo: vlastiti prozor koji otvara službenu web aplikaciju (ista kao na mobitelu).
// Sigurnost: bez Node.js u stranici, izolirani kontekst, sandbox, navigacija samo na našu adresu.
const { app, BrowserWindow, shell, session } = require('electron');
const path = require('path');
// Redom: adresa iz okruženja, objavljena adresa, pa lokalni server (demo na laptopu dok web nije online)
const cfg = require('./config.json');
const CANDIDATES = [process.env.MOJSUM_URL, cfg.appUrl, 'http://localhost:4510'].filter((u) => u && !u.includes('example.com'));
let current = 0;
let ORIGIN = new URL(CANDIDATES[0]).origin;

function createWindow() {
  const win = new BrowserWindow({
    width: 1280, height: 840, minWidth: 380, minHeight: 640,
    title: 'Moj SUM', backgroundColor: '#f5f4f0', show: false,
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true },
  });
  win.once('ready-to-show', () => win.show());
  // vanjske poveznice (eduID, Google Maps…) idu u preglednik
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (url.startsWith('mojsum:')) return; if (new URL(url).origin !== ORIGIN) { e.preventDefault(); if (/^https:/.test(url)) shell.openExternal(url); } });
  win.webContents.on('did-fail-load', (_e, code, _d, url) => {
    if (code === -3 || url.startsWith('file:')) return;
    if (current < CANDIDATES.length - 1) { current++; ORIGIN = new URL(CANDIDATES[current]).origin; return win.loadURL(CANDIDATES[current]); }
    win.loadFile(path.join(__dirname, 'offline.html'));
  });
  ipcRetry(win);
  win.loadURL(CANDIDATES[0]);
}

// "Pokušaj ponovno" na offline stranici: kreni ispočetka s popisom adresa
function ipcRetry(win) {
  win.webContents.on('will-navigate', (e, url) => { if (url === 'mojsum://retry') { e.preventDefault(); current = 0; ORIGIN = new URL(CANDIDATES[0]).origin; win.loadURL(CANDIDATES[0]); } });
}

app.whenReady().then(() => {
  // kamera samo za našu adresu (skener), sve ostale dozvole odbijene
  session.defaultSession.setPermissionRequestHandler((wc, perm, cb) => cb(perm === 'media' && wc.getURL().startsWith(ORIGIN)));
  createWindow();
  app.on('activate', () => BrowserWindow.getAllWindows().length === 0 && createWindow());
});
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
