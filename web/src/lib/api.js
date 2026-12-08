// Jedan klijent za sve pozive prema backendu. Token po ulozi (student, verifier, admin, team) u localStorage.
// Na webu je API na istoj adresi. U iPhone/Android aplikaciji adresa servera dolazi iz VITE_API_BASE pri izgradnji.
export const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const KEY = (role) => `dekod.token.${role}`;

export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('dekod.' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('dekod.' + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem('dekod.' + k); } catch {} },
};

export const getToken = (role) => { try { return localStorage.getItem(KEY(role)); } catch { return null; } };
export const setToken = (role, t) => { try { t ? localStorage.setItem(KEY(role), t) : localStorage.removeItem(KEY(role)); } catch {} };

export async function api(path, { body, role = 'student', method } = {}) {
  const token = getToken(role);
  const r = await fetch(API_BASE + '/api' + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && token && !path.startsWith('/auth/')) { setToken(role, null); dispatchEvent(new CustomEvent('dekod:unauthorized', { detail: role })); }
  if (!r.ok) throw Object.assign(new Error(j.error || 'Greška'), { status: r.status });
  return j;
}

// Uživo događaji sa servera (Server-Sent Events)
export function live(role, handlers) {
  const token = getToken(role);
  if (!token) return () => {};
  const es = new EventSource(`${API_BASE}/api/stream?token=${encodeURIComponent(token)}`);
  for (const [ev, fn] of Object.entries(handlers)) es.addEventListener(ev, (e) => fn(JSON.parse(e.data)));
  return () => es.close();
}
