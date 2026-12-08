// Javi timu u Dekod HQ što radiš — za ljude i za AI agente (Claude Code, Codex, ChatGPT).
// Primjer:  node scripts/javi.mjs maki 1003 "Dodao testove za /api/verify, svi prolaze"
//           node scripts/javi.mjs maki 1003 --agent "Claude: refaktorirao wallet.js, čeka review"
// Adresa servera: DEKOD_URL (zadano http://127.0.0.1:4510)
const [, , id, pin, ...rest] = process.argv;
const agent = rest[0] === '--agent';
const text = (agent ? rest.slice(1) : rest).join(' ');
if (!id || !pin || !text) { console.log('Upotreba: node scripts/javi.mjs <ime> <pin> [--agent] "poruka"'); process.exit(1); }
const B = (process.env.DEKOD_URL || 'http://127.0.0.1:4510') + '/api';
const post = (p, body, token) => fetch(B + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }).then((r) => r.json());
const { token, error } = await post('/auth/team', { id, pin });
if (error) { console.error(error); process.exit(1); }
await post('/hq/note', { text, kind: agent ? 'agent' : 'note' }, token);
console.log('✓ Javljeno u HQ');
