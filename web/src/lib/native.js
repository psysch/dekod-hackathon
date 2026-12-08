// Nativne funkcije na iPhoneu i Androidu (Capacitor). Na webu se sve tiho preskače.
import { Capacitor } from '@capacitor/core';

export const isNative = () => Capacitor.isNativePlatform();
export const platform = () => Capacitor.getPlatform(); // 'ios' | 'android' | 'web'

// Kratka vibracija (potvrda, greška)
export async function haptic(kind = 'light') {
  if (!isNative()) { navigator.vibrate?.(kind === 'error' ? [60, 40, 60] : 20); return; }
  const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
  if (kind === 'success') return Haptics.notification({ type: NotificationType.Success });
  if (kind === 'error') return Haptics.notification({ type: NotificationType.Error });
  return Haptics.impact({ style: ImpactStyle.Light });
}

// Face ID / Touch ID / otisak prije nego iskaznica išta podijeli. Na webu vraća true (nema senzora).
export async function confirmBiometric(reason = 'Potvrdi da si to ti') {
  if (!isNative()) return true;
  const { BiometricAuth } = await import('@aparajita/capacitor-biometric-auth');
  const info = await BiometricAuth.checkBiometry();
  if (!info.isAvailable && !info.deviceIsSecure) return true; // uređaj bez zaključavanja: ne blokiramo, ali ključ ostaje na uređaju
  try {
    await BiometricAuth.authenticate({ reason, cancelTitle: 'Odustani', allowDeviceCredential: true, iosFallbackTitle: 'Upiši šifru', androidTitle: 'Moj SUM', androidSubtitle: reason });
    return true;
  } catch { return false; }
}

// Podsjetnici za prijavljene ispite: dan prije u 9 h i 2 sata prije početka
export async function scheduleExamReminders(exams) {
  if (!isNative()) return;
  const { LocalNotifications } = await import('@capacitor/local-notifications');
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted' && (await LocalNotifications.requestPermissions()).display !== 'granted') return;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  const now = Date.now(), list = [];
  for (const e of exams.filter((x) => x.prijavljen)) {
    const start = new Date(`${e.datum}T${e.vrijeme}:00`);
    const dayBefore = new Date(start); dayBefore.setDate(dayBefore.getDate() - 1); dayBefore.setHours(9, 0, 0, 0);
    const twoH = new Date(start.getTime() - 2 * 3600e3);
    if (dayBefore > now) list.push({ id: e.id * 10 + 1, title: `Sutra: ${e.naziv}`, body: `${e.vrsta} u ${e.vrijeme}, ${e.dvorana}. Sretno!`, schedule: { at: dayBefore } });
    if (twoH > now) list.push({ id: e.id * 10 + 2, title: `Za 2 sata: ${e.naziv}`, body: `${e.dvorana} u ${e.vrijeme}`, schedule: { at: twoH } });
  }
  if (list.length) await LocalNotifications.schedule({ notifications: list });
}

// Status traka i splash ekran pri pokretanju
export async function initNative() {
  if (!isNative()) return;
  const [{ StatusBar, Style }, { SplashScreen }] = await Promise.all([import('@capacitor/status-bar'), import('@capacitor/splash-screen')]);
  const dark = document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
  StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {});
  setTimeout(() => SplashScreen.hide().catch(() => {}), 300);
}
