// Gradi aplikaciju za iPhone i Android: web dio se zapakira u aplikaciju, a API je na našem serveru.
// Upotreba:  MOJSUM_API=https://mojsum.nasa-domena.ba npm run build:native   (iz mape web/)
import { execSync } from 'node:child_process';
const api = process.env.MOJSUM_API;
if (!api || !/^https:\/\//.test(api)) { console.error('Postavi MOJSUM_API na https adresu servera, npr. MOJSUM_API=https://mojsum.nasa-domena.ba'); process.exit(1); }
const run = (c) => execSync(c, { stdio: 'inherit', env: { ...process.env, VITE_API_BASE: api } });
run('npx vite build');
run('npx cap sync');
console.log(`\n✓ Gotovo. API: ${api}\n  iPhone:  npx cap open ios      (treba Xcode)\n  Android: npx cap open android  (treba Android Studio)`);
