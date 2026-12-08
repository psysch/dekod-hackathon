// Tema: 'system' | 'light' | 'dark'. Primjenjuje se na <html data-theme>. Isti kod je i u index.html (bez bljeska).
const KEY = 'dekod.theme';
export const getTheme = () => { try { return localStorage.getItem(KEY) || 'system'; } catch { return 'system'; } };
export function applyTheme(t = getTheme()) {
  const root = document.documentElement;
  if (t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#0a0e14' : '#f5f4f0');
}
export function setTheme(t) { try { localStorage.setItem(KEY, t); } catch {} applyTheme(t); }
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => applyTheme());
