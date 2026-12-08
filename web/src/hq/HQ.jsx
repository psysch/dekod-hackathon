// Dekod HQ: zadaci tima, tko je online, i aktivnost uživo (zadaci, bilješke, AI agenti, GitHub commitovi i PR-ovi).
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bot, GitCommitHorizontal, GitPullRequest, LogIn, LogOut, MessageSquare, Plus, Send, CircleDot, Github } from 'lucide-react';
import { api, getToken, live, setToken, store } from '../lib/api';
import { Button, Pill, Sheet, Wordmark, cx } from '../ui';

const COLS = [{ id: 'todo', label: 'Za napraviti' }, { id: 'doing', label: 'Radi se' }, { id: 'review', label: 'Na pregledu' }, { id: 'done', label: 'Gotovo' }];
const ago = (ts) => { const s = (Date.now() - ts) / 1000; return s < 60 ? 'sad' : s < 3600 ? `${Math.floor(s / 60)} min` : s < 86400 ? `${Math.floor(s / 3600)} h` : `${Math.floor(s / 86400)} d`; };

export default function HQ() {
  const [me, setMe] = useState(store.get('teamMember'));
  if (!getToken('team') || !me) return <TeamLogin onDone={setMe} />;
  return <Board me={me} onLogout={() => { api('/auth/logout', { body: {}, role: 'team' }).catch(() => {}); setToken('team', null); store.del('teamMember'); setMe(null); }} />;
}

function TeamLogin({ onDone }) {
  const [team, setTeam] = useState([]);
  const [sel, setSel] = useState(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { api('/auth/team-members').then(setTeam); }, []);
  // Demo PIN-ovi se upisuju sami samo lokalno. Na javnoj adresi svatko upisuje svoj PIN.
  const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
  const DEMO = LOCAL ? { jure: '1000', ante: '1001', slavica: '1002', maki: '1003', bosa: '1004' } : {};
  return (
    <div className="min-h-dvh grid place-items-center px-6 py-10">
      <form className="w-full max-w-[460px]" onSubmit={async (e) => { e.preventDefault(); try { const r = await api('/auth/team', { body: { id: sel, pin } }); setToken('team', r.token); store.set('teamMember', r.member); onDone(r.member); } catch (x) { setErr(x.message); } }}>
        <Wordmark text="dekod" />
        <h1 className="mt-8 display text-[44px] leading-none">Tim <em className="text-navy-700">Dekod</em> HQ</h1>
        <p className="mt-3 text-[15px] text-ink-3">Tko si?</p>
        <div className="mt-5 grid grid-cols-1 gap-2">
          {team.map((m) => (
            <button type="button" key={m.id} onClick={() => { setSel(m.id); setPin(DEMO[m.id] || ''); setErr(''); }} className={cx('press flex items-center gap-3 rounded-2xl px-4 py-3 text-left transition', sel === m.id ? 'bg-ink text-paper' : 'card')}>
              <Face m={m} /><div><div className="text-[15px] font-medium">{m.ime}</div><div className={cx('text-[13px]', sel === m.id ? 'opacity-60' : 'text-ink-3')}>{m.uloga}</div></div>
            </button>
          ))}
        </div>
        {sel && (
          <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 12))} type="password" inputMode="numeric" autoComplete="current-password" placeholder="Tvoj PIN" aria-label="PIN"
            className="mt-4 w-full h-12 rounded-2xl border border-line-2 bg-card px-4 text-[16px] tracking-widest outline-none focus:border-navy-600" />
        )}
        {err && <p className="mt-3 text-bad text-[14px]">{err}</p>}
        <Button size="lg" className="mt-5 w-full" disabled={!sel || !pin}>Uđi</Button>
        {LOCAL && <p className="mt-3 text-[12.5px] text-ink-3 text-center">Lokalno: demo PIN-ovi su upisani automatski.</p>}
      </form>
    </div>
  );
}

function Face({ m, size = 36, online }) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center rounded-full text-white font-semibold" style={{ width: size, height: size, background: m?.boja || '#888', fontSize: size * 0.4 }}>
      {m?.ime?.[0]}
      {online !== undefined && <span className={cx('absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-paper', online ? 'bg-ok' : 'bg-line-2')} />}
    </span>
  );
}

function Board({ me, onLogout }) {
  const [d, setD] = useState(null);
  const [who, setWho] = useState('svi');
  const [note, setNote] = useState('');
  const [asAgent, setAsAgent] = useState(false);
  const [edit, setEdit] = useState(null);
  const load = () => api('/hq', { role: 'team' }).then(setD).catch((e) => e.status === 401 && onLogout());
  useEffect(() => { load(); const stop = live('team', { activity: load, tasks: load, presence: load }); const t = setInterval(load, 30e3); return () => { stop(); clearInterval(t); }; }, []);
  const byId = useMemo(() => Object.fromEntries((d?.team || []).map((m) => [m.id, m])), [d]);
  if (!d) return null;

  const tasks = d.tasks.filter((t) => who === 'svi' || t.owner === who || (!t.owner && who === 'nitko'));
  const move = async (t, status) => { await api('/hq/task', { body: { id: t.id, status }, role: 'team' }); load(); };
  const sendNote = async (e) => { e.preventDefault(); if (!note.trim()) return; await api('/hq/note', { body: { text: note, kind: asAgent ? 'agent' : 'note' }, role: 'team' }); setNote(''); load(); };
  const done = d.tasks.filter((t) => t.status === 'done').length;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-paper/85 backdrop-blur-xl border-b border-line">
        <div className="flex items-center gap-4 px-5 lg:px-8 h-16">
          <Wordmark text="dekod" />
          <span className="hidden sm:inline text-[14px] text-ink-3">HQ · Hackathon by SUMIT · 9.–10.12.</span>
          <div className="ml-auto flex items-center -space-x-2">
            {d.team.map((m) => <span key={m.id} title={`${m.ime}${m.online ? ' · online' : ''}`}><Face m={m} size={32} online={!!m.online} /></span>)}
          </div>
          <button onClick={onLogout} className="text-ink-3 hover:text-ink" aria-label="Odjava"><LogOut size={18} /></button>
        </div>
      </header>

      <div className="grid gap-6 px-5 lg:px-8 py-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="display text-[40px] leading-none">Zadaci</h1>
              <p className="mt-2 text-[14px] text-ink-3">{done} od {d.tasks.length} gotovo · do pitcha {Math.max(0, Math.ceil((new Date('2026-12-10T12:00') - new Date()) / 864e5))} dana</p>
            </div>
            <Button size="sm" onClick={() => setEdit({})}><Plus size={15} /> Novi zadatak</Button>
          </div>
          <div className="mt-5 flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {[{ id: 'svi', ime: 'Svi' }, ...d.team, { id: 'nitko', ime: 'Bez vlasnika' }].map((m) => (
              <button key={m.id} onClick={() => setWho(m.id)} className={cx('press shrink-0 flex items-center gap-2 h-9 pl-1.5 pr-3.5 rounded-full text-[13.5px] font-medium', who === m.id ? 'bg-ink text-paper' : 'bg-card hairline text-ink-2')}>
                {m.boja ? <Face m={m} size={24} /> : <span className="w-1" />}{m.ime}
              </button>
            ))}
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            {COLS.map((c) => (
              <section key={c.id} className="rounded-xl3 bg-ink/[.025] p-3">
                <div className="flex items-center justify-between px-1.5 pb-3 text-[13px] font-semibold"><span>{c.label}</span><span className="text-ink-3 tabular">{tasks.filter((t) => t.status === c.id).length}</span></div>
                <div className="flex flex-col gap-2.5">
                  <AnimatePresence>
                    {tasks.filter((t) => t.status === c.id).map((t) => (
                      <motion.article layout key={t.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card p-3.5">
                        <button onClick={() => setEdit(t)} className="block w-full text-left">
                          <div className="flex items-center justify-between gap-2"><Pill className="h-5 text-[11px]">{t.podrucje}</Pill>{t.prioritet === 1 && <span className="size-2 rounded-full bg-sum-red" title="Visok prioritet" />}</div>
                          <div className="mt-2 text-[14.5px] font-medium leading-snug">{t.naslov}</div>
                          {t.opis && <div className="mt-1 text-[12.5px] text-ink-3 leading-snug line-clamp-2">{t.opis}</div>}
                        </button>
                        <div className="mt-3 flex items-center justify-between">
                          <span className="flex items-center gap-2 text-[12px] text-ink-3">{t.owner ? <Face m={byId[t.owner]} size={22} /> : <span className="size-[22px] rounded-full border border-dashed border-line-2" />}{t.rok && t.rok.slice(8, 10) + '.' + t.rok.slice(5, 7) + '.'}</span>
                          <div className="flex gap-1">
                            {COLS.filter((x) => x.id !== c.id).map((x) => <button key={x.id} onClick={() => move(t, x.id)} title={x.label} className="press h-6 rounded-md px-1.5 text-[11px] text-ink-3 hover:bg-ink/5 hover:text-ink">{x.label.split(' ')[0]}</button>)}
                          </div>
                        </div>
                      </motion.article>
                    ))}
                  </AnimatePresence>
                </div>
              </section>
            ))}
          </div>
        </div>

        <aside className="xl:sticky xl:top-[88px] h-fit flex flex-col gap-4">
          <form onSubmit={sendNote} className="card p-3">
            <div className="flex items-center gap-2 px-1 pb-2 text-[13px] text-ink-3"><Face m={me} size={22} /> Javi timu što radiš</div>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="npr. Radim ekran Iskaznica, gotovo do 18 h" className="w-full resize-none rounded-xl bg-ink/[.03] px-3 py-2.5 text-[14px] outline-none" />
            <div className="mt-2 flex items-center justify-between">
              <label className="flex items-center gap-2 text-[12.5px] text-ink-3"><input type="checkbox" checked={asAgent} onChange={(e) => setAsAgent(e.target.checked)} /> Piše moj AI agent</label>
              <Button size="sm" disabled={!note.trim()}><Send size={14} /> Pošalji</Button>
            </div>
          </form>

          <section className="card">
            <div className="flex items-center justify-between px-4 pt-4 pb-2">
              <span className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-3">Uživo</span>
              <span className="flex items-center gap-1.5 text-[12px] text-ink-3"><Github size={13} /> {d.github.repo ? (d.github.error ? 'greška' : 'spojen') : 'nije spojen'}</span>
            </div>
            <ol className="max-h-[60vh] overflow-y-auto no-scrollbar px-2 pb-2">
              {d.activity.map((a) => {
                const m = byId[a.who];
                const I = { commit: GitCommitHorizontal, pr: GitPullRequest, agent: Bot, note: MessageSquare, login: LogIn, task: CircleDot }[a.kind] || CircleDot;
                return (
                  <li key={a.id} className="flex gap-3 rounded-xl px-2 py-2.5 hover:bg-ink/[.02]">
                    {m ? <Face m={m} size={28} /> : <span className="grid size-7 shrink-0 place-items-center rounded-full bg-ink/[.06] text-ink-3"><Github size={14} /></span>}
                    <div className="min-w-0 flex-1 text-[13.5px] leading-snug">
                      <span className="font-medium">{m?.ime || a.who}</span> <span className={cx(a.kind === 'agent' && 'text-navy-700')}>{a.text}</span>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-ink-3"><I size={12} /> {a.kind === 'agent' ? 'AI agent · ' : ''}{ago(a.ts)}</div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
          {!d.github.repo && <p className="px-1 text-[12.5px] text-ink-3 leading-relaxed">Za commitove i PR-ove uživo: pokreni server s <span className="font-mono">DEKOD_GITHUB_REPO=vlasnik/dekod</span>.</p>}
        </aside>
      </div>

      <TaskSheet task={edit} team={d.team} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />
    </div>
  );
}

function TaskSheet({ task, team, onClose, onSaved }) {
  const [f, setF] = useState({});
  useEffect(() => { if (task) setF({ podrucje: 'Frontend', prioritet: 2, ...task }); }, [task]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function save(e) { e.preventDefault(); const { id, naslov, opis, podrucje, owner, prioritet, rok } = f; await api('/hq/task', { body: { id, naslov, opis, podrucje, owner: owner || null, prioritet: Number(prioritet), rok }, role: 'team' }); onSaved(); }
  const inp = 'w-full rounded-xl border border-line-2 bg-card px-3 h-11 outline-none focus:border-navy-600';
  return (
    <Sheet open={!!task} onClose={onClose} title={f.id ? 'Uredi zadatak' : 'Novi zadatak'}>
      <form onSubmit={save} className="px-5 pb-6 flex flex-col gap-3">
        <input value={f.naslov || ''} onChange={set('naslov')} placeholder="Što treba napraviti?" className={inp + ' text-[16px] font-medium'} autoFocus />
        <textarea value={f.opis || ''} onChange={set('opis')} rows={3} placeholder="Detalji, definicija gotovog" className="w-full rounded-xl border border-line-2 bg-card px-3 py-2.5 outline-none focus:border-navy-600 resize-none" />
        <div className="grid grid-cols-2 gap-3">
          <select value={f.owner || ''} onChange={set('owner')} className={inp}><option value="">Bez vlasnika</option>{team.map((m) => <option key={m.id} value={m.id}>{m.ime}</option>)}</select>
          <select value={f.podrucje} onChange={set('podrucje')} className={inp}>{['Frontend', 'Dizajn', 'Backend', 'Sigurnost', 'Web3', 'Pitch', 'Svi'].map((x) => <option key={x}>{x}</option>)}</select>
          <select value={f.prioritet} onChange={set('prioritet')} className={inp}><option value={1}>Visok</option><option value={2}>Srednji</option><option value={3}>Nizak</option></select>
          <input type="date" value={f.rok || ''} onChange={set('rok')} className={inp} />
        </div>
        <Button size="lg" className="mt-2" disabled={!f.naslov}>Spremi</Button>
      </form>
    </Sheet>
  );
}
