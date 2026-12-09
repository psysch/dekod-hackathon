// Novčanik na uređaju: ključ nastaje na mobitelu, privatni dio nikad ne ide na server.
// Demo: ključ je u localStorage. Produkcija: WebAuthn passkey / Secure Enclave (otključava se licem ili otiskom).
import { api, store } from './api';

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

export const getCredential = () => store.get('credential');
export const hasDeviceKey = () => !!store.get('deviceKey');

export async function activateWallet() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
  const publicJwk = { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y };
  const naziv = /iPhone/.test(navigator.userAgent) ? 'iPhone' : /Android/.test(navigator.userAgent) ? 'Android' : 'Preglednik';
  const cred = await api('/wallet/activate', { body: { publicJwk, naziv } });
  store.set('deviceKey', { publicJwk, privateJwk: priv });
  store.set('credential', cred);
  return cred;
}

// Pokaži iskaznicu za određenu svrhu: otkrij samo tražene podatke i potpiši jednokratni kod
export async function present(profilId) {
  const cred = getCredential();
  const key = store.get('deviceKey');
  if (!cred || !key) throw new Error('Novčanik nije aktiviran');
  const start = await api('/wallet/present/start', { body: { profil: profilId } });
  const share = cred.disclosures.filter((d) => start.profil.claims.includes(d.name));
  const priv = await crypto.subtle.importKey('jwk', key.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const digests = (await Promise.all(share.map((d) => sha256(`${d.salt}|${d.name}|${JSON.stringify(d.value)}`)))).sort().join(',');
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, priv, new TextEncoder().encode(`${start.nonce}|${cred.credHash}|${digests}`));
  const presentation = { credential: cred.credential, disclosures: share.map(({ salt, name, value }) => ({ salt, name, value })), holderSignature: b64u(sig) };
  const sub = await api('/wallet/present/submit', { body: { token: start.token, presentation } });
  return { ...sub, profil: start.profil, shared: share, hiddenCount: cred.disclosures.length - share.length };
}

export const CLAIM_LABELS = {
  ime: 'Ime', prezime: 'Prezime', jmbag: 'JMBAG', fakultet: 'Fakultet', studij: 'Studij', godina_studija: 'Godina studija',
  datum_rodjenja: 'Datum rođenja', status_aktivan: 'Aktivan student', pravo_subvencija: 'Pravo na subvenciju',
  stariji_od_18: 'Stariji od 18', mladji_od_26: 'Mlađi od 26',
};
export const fmtClaim = (v) => (v === true ? 'Da' : v === false ? 'Ne' : String(v));

// Punomoć za AI agenta: potpisuje je ključ ovog mobitela. Isti redoslijed polja kao na serveru (server/agent.js → canon).
export async function signMandate(p) {
  const key = store.get('deviceKey');
  if (!key) throw new Error('Novčanik nije aktiviran na ovom uređaju');
  const canon = JSON.stringify({ v: 1, owner: p.owner, agent: p.agent, actions: p.actions.map((a) => ({ id: a.id, predmet: a.predmet || null })), limitKM: p.limitKM, expires: p.expires, nonce: p.nonce });
  const priv = await crypto.subtle.importKey('jwk', key.privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, priv, new TextEncoder().encode(canon)));
}
