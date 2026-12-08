// Instalacija kao aplikacija (PWA): Android/Chrome/Edge daju pravi gumb, iPhone traži "Dijeli → Dodaj na početni zaslon".
let deferred = null;
const subs = new Set();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; subs.forEach((f) => f()); });
addEventListener('appinstalled', () => { deferred = null; subs.forEach((f) => f()); });
export const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canPrompt = () => !!deferred;
export const onInstallChange = (f) => { subs.add(f); return () => subs.delete(f); };
export async function promptInstall() {
  if (!deferred) return false;
  deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null; subs.forEach((f) => f());
  return outcome === 'accepted';
}
