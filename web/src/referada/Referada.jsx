// Referada / SUM admin: pregled uživo, studenti (opoziv iskaznice), obavijesti, javni lanac.
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Blocks, CheckCircle2, CreditCard, LayoutGrid, LogOut, Megaphone, Search, ShieldCheck, Users, Utensils, XCircle, Inbox, Check, X } from 'lucide-react';
import { api, getToken, live, setToken } from '../lib/api';
import { Button, Pill, SectionTitle, Wordmark, cx, useDialog, useToast } from '../ui';

export default function Referada() {
  const [authed, setAuthed] = useState(!!getToken('admin'));
  if (!authed) return <AdminLogin onDone={() => setAuthed(true)} />;
  return <Dashboard onLogout={() => { api('/auth/logout', { body: {}, role: 'admin' }).catch(() => {}); setToken('admin', null); setAuthed(false); }} />;
}

function AdminLogin({ onDone }) {
  const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
  const [pin, setPin] = useState(LOCAL ? '2026' : '');
  const [err, setErr] = useState('');
  return (
    <div className="min-h-dvh grid place-items-center px-6">
      <form className="card w-full max-w-[380px] p-7" onSubmit={async (e) => { e.preventDefault(); try { const r = await api('/auth/admin', { body: { pin } }); setToken('admin', r.token); onDone(); } catch (x) { setErr(x.message); } }}>
        <Wordmark />
        <h1 className="mt-6 display text-[34px] leading-none">Referada</h1>
        <p className="mt-2 text-[14px] text-ink-3">Upravljanje aplikacijom Moj SUM: iskaznice i obavijesti. U produkciji: eduID prijava djelatnika.</p>
        <input value={pin} onChange={(e) => setPin(e.target.value)} type="password" inputMode="numeric" className="mt-6 w-full h-12 rounded-2xl border border-line-2 bg-card px-4 outline-none focus:border-navy-600" placeholder="PIN" />
        {LOCAL && <p className="mt-2 text-[12.5px] text-ink-3">Demo PIN: 2026</p>}
        {err && <p className="mt-2 text-[14px] text-bad">{err}</p>}
        <Button size="lg" className="mt-5 w-full">Uđi</Button>
      </form>
    </div>
  );
}

const TABS = [{ id: 'molbe', label: 'Molbe agenata', icon: Inbox },{ id: 'pregled', label: 'Pregled', icon: LayoutGrid }, { id: 'studenti', label: 'Studenti', icon: Users }, { id: 'obavijesti', label: 'Obavijesti', icon: Megaphone }, { id: 'lanac', label: 'Javni lanac', icon: Blocks }];

function Dashboard({ onLogout }) {
  const [tab, setTab] = useState('pregled');
  const [stats, setStats] = useState(null);
  const [pulse, setPulse] = useState(0);
  const load = () => api('/admin/stats', { role: 'admin' }).then(setStats).catch((e) => e.status === 401 && onLogout());
  useEffect(() => { load(); return live('admin', { provjera: () => { load(); setPulse((p) => p + 1); }, izdano: load }); }, []);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b lg:border-b-0 lg:border-r border-line px-4 py-4 lg:py-6 lg:h-dvh lg:sticky lg:top-0 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar">
        <div className="hidden lg:block px-2 mb-2"><Wordmark /></div>
        <div className="hidden lg:block px-2 mb-6 text-[13px] text-ink-3">Referada · Sveučilište u Mostaru</div>
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cx('press shrink-0 flex items-center gap-3 h-10 px-3 rounded-xl text-[14.5px] font-medium', tab === t.id ? 'bg-card hairline text-ink' : 'text-ink-3 hover:text-ink')}><t.icon size={17} /> {t.label}</button>
        ))}
        <button onClick={onLogout} className="lg:mt-auto shrink-0 flex items-center gap-3 h-10 px-3 text-[14px] text-ink-3 hover:text-ink"><LogOut size={16} /> Odjava</button>
      </aside>
      <main className="px-5 lg:px-10 py-6 lg:py-10 max-w-[1200px]">
        {tab === 'pregled' && <Pregled s={stats} pulse={pulse} />}
        {tab === 'studenti' && <Studenti onChange={load} />}
        {tab === 'obavijesti' && <Obavijesti />}
        {tab === 'lanac' && <Lanac />}
        {tab === 'molbe' && <Molbe />}
      </main>
    </div>
  );
}

function Stat({ label, value, sub, icon: I, tone }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between text-ink-3"><span className="text-[13px]">{label}</span>{I && <I size={16} className={tone} />}</div>
      <div className="mt-3 text-[34px] font-semibold tracking-[-0.03em] tabular leading-none">{value ?? '—'}</div>
      {sub && <div className="mt-2 text-[12.5px] text-ink-3">{sub}</div>}
    </div>
  );
}

function Pregled({ s, pulse }) {
  if (!s) return null;
  const max = Math.max(...s.poFakultetu.map((f) => f.c), 1);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="display text-[40px] leading-none">Pregled</h1><p className="mt-2 text-[14px] text-ink-3">Uživo. Bez osobnih podataka u zapisima provjera.</p></div>
        <motion.span key={pulse} initial={{ scale: 1.2 }} animate={{ scale: 1 }} className="inline-flex items-center gap-2 text-[13px] text-ok"><span className="size-2 rounded-full bg-ok animate-pulse" /> Uživo</motion.span>
      </div>
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Studenata na SUM-u" value={s.sum.studenata.toLocaleString('hr-HR')} sub={s.sum.studenataIzvor} icon={Users} />
        <Stat label="Aktivne iskaznice" value={s.aktiviranih} sub={`${s.uSustavu} studenata u demo bazi`} icon={CreditCard} tone="text-navy-700" />
        <Stat label="Provjere danas" value={s.provjeraDanas} sub={`${s.odbijenoDanas} odbijeno`} icon={Activity} tone="text-ok" />
        <Stat label="Obroka danas" value={s.obrokaDanas} sub="kroz menzu" icon={Utensils} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section>
          <SectionTitle>Zadnje provjere</SectionTitle>
          <div className="card divide-y divide-line">
            {s.zadnje.length === 0 && <div className="px-4 py-6 text-ink-3 text-[14px]">Još nema provjera.</div>}
            {s.zadnje.map((v) => (
              <motion.div key={v.id} initial={{ backgroundColor: 'rgba(0,67,121,.08)' }} animate={{ backgroundColor: 'rgba(0,0,0,0)' }} transition={{ duration: 1.5 }} className="flex items-center gap-3 px-4 py-3">
                {v.ok ? <CheckCircle2 size={17} className="text-ok" /> : <XCircle size={17} className="text-bad" />}
                <span className="flex-1 text-[14px]">{v.device_id} <span className="text-ink-3">· {v.profil}</span></span>
                {!v.ok && <span className="text-[12.5px] text-bad">{v.razlog}</span>}
                <span className="text-[12.5px] text-ink-3 tabular">{v.ts.slice(11, 16)}</span>
              </motion.div>
            ))}
          </div>
        </section>
        <section>
          <SectionTitle>Studenti po sastavnici (demo)</SectionTitle>
          <div className="card p-5 flex flex-col gap-2.5">
            {s.poFakultetu.map((f) => (
              <div key={f.kratica} className="flex items-center gap-3 text-[13px]">
                <span className="w-12 text-ink-3">{f.kratica}</span>
                <div className="flex-1 h-2 rounded-full bg-ink/[.05] overflow-hidden"><motion.div className="h-full rounded-full bg-navy-700" initial={{ width: 0 }} animate={{ width: `${(f.c / max) * 100}%` }} /></div>
                <span className="w-6 text-right tabular">{f.c}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 card flex items-center gap-3 p-4">
            <ShieldCheck size={18} className={s.lanac.ok ? 'text-ok' : 'text-bad'} />
            <span className="text-[14px] flex-1">Integritet javnog lanca</span>
            <Pill tone={s.lanac.ok ? 'ok' : 'bad'}>{s.lanac.ok ? 'Neprekinut' : `Prekid na #${s.lanac.brokenAt}`}</Pill>
          </div>
        </section>
      </div>
    </>
  );
}

function Studenti({ onChange }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState([]);
  const toast = useToast();
  const dialog = useDialog();
  const load = () => api('/admin/students?q=' + encodeURIComponent(q), { role: 'admin' }).then(setList);
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q]);
  async function revoke(s) {
    const razlog = await dialog.prompt({ title: `Opozvati iskaznicu: ${s.ime} ${s.prezime}?`, text: 'Iskaznica odmah prestaje vrijediti svugdje. Zapis ide na javni lanac (bez imena).', defaultValue: 'Izgubljen mobitel', ok: 'Opozovi', danger: true });
    if (!razlog) return;
    try { await api('/admin/revoke', { body: { studentId: s.id, razlog }, role: 'admin' }); toast({ tone: 'ok', title: 'Iskaznica opozvana', text: 'Zapis je na javnom lancu.' }); load(); onChange(); }
    catch (e) { toast({ tone: 'bad', title: e.message }); }
  }
  return (
    <>
      <h1 className="display text-[40px] leading-none">Studenti</h1>
      <div className="mt-6 relative max-w-[420px]">
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-3" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ime, prezime ili JMBAG" className="w-full h-12 rounded-2xl border border-line-2 bg-card pl-11 pr-4 outline-none focus:border-navy-600" />
      </div>
      <div className="mt-5 card overflow-x-auto">
        <table className="w-full text-[14px]">
          <thead><tr className="text-left text-[12px] uppercase tracking-wider text-ink-3 border-b border-line">{['Student', 'JMBAG', 'Sastavnica', 'God.', 'Iskaznica', ''].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line">
            {list.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3"><div className="font-medium">{s.ime} {s.prezime}</div><div className="text-[12.5px] text-ink-3">{s.email}</div></td>
                <td className="px-4 py-3 font-mono text-[13px]">{s.jmbag}</td>
                <td className="px-4 py-3">{s.kratica}</td>
                <td className="px-4 py-3 tabular">{s.godina}.</td>
                <td className="px-4 py-3">{s.aktivna ? <Pill tone="ok">Aktivna</Pill> : <Pill>Nije aktivirana</Pill>}</td>
                <td className="px-4 py-3 text-right">{s.aktivna && <Button size="sm" variant="danger" onClick={() => revoke(s)}>Opozovi</Button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Obavijesti() {
  const [f, setF] = useState({ naslov: '', tekst: '', kategorija: 'Referada' });
  const toast = useToast();
  async function send(e) {
    e.preventDefault();
    try { await api('/admin/notice', { body: f, role: 'admin' }); toast({ tone: 'ok', title: 'Objavljeno', text: 'Studenti su je dobili odmah u aplikaciji.' }); setF({ ...f, naslov: '', tekst: '' }); }
    catch (x) { toast({ tone: 'bad', title: x.message }); }
  }
  return (
    <>
      <h1 className="display text-[40px] leading-none">Nova obavijest</h1>
      <form onSubmit={send} className="mt-6 card p-5 max-w-[640px] flex flex-col gap-3">
        <select value={f.kategorija} onChange={(e) => setF({ ...f, kategorija: e.target.value })} className="h-11 rounded-xl border border-line-2 bg-card px-3 w-fit">{['Referada', 'Nastava', 'Menza', 'Događaj', 'Erasmus'].map((k) => <option key={k}>{k}</option>)}</select>
        <input value={f.naslov} onChange={(e) => setF({ ...f, naslov: e.target.value })} placeholder="Naslov" className="h-12 rounded-xl border border-line-2 bg-card px-4 text-[16px] font-medium outline-none focus:border-navy-600" />
        <textarea value={f.tekst} onChange={(e) => setF({ ...f, tekst: e.target.value })} placeholder="Tekst obavijesti" rows={5} className="rounded-xl border border-line-2 bg-card px-4 py-3 outline-none focus:border-navy-600 resize-none" />
        <Button className="self-start" disabled={!f.naslov || !f.tekst}><Megaphone size={16} /> Objavi svim studentima</Button>
      </form>
    </>
  );
}

function Lanac() {
  const [l, setL] = useState(null);
  useEffect(() => { api('/admin/ledger', { role: 'admin' }).then(setL); }, []);
  if (!l) return null;
  const tone = { REGISTRACIJA_IZDAVATELJA: 'navy', IZDAVANJE: 'ok', OPOZIV: 'bad', IZDAVANJE_PUNOMOCI: 'warn', OPOZIV_PUNOMOCI: 'bad' };
  return (
    <>
      <h1 className="display text-[40px] leading-none">Javni lanac</h1>
      <p className="mt-2 max-w-[640px] text-[14.5px] text-ink-3 leading-relaxed">Ovo vidi svatko: ključ sveučilišta i hashevi opozvanih iskaznica. Nijedan osobni podatak. Svaki blok sadrži hash prethodnog, pa se ništa ne može tiho promijeniti.</p>
      <div className="mt-6 flex flex-col gap-2">
        {l.blocks.map((b) => (
          <div key={b.n} className="card grid grid-cols-[60px_1fr] sm:grid-cols-[60px_200px_1fr] items-center gap-3 px-4 py-3">
            <span className="font-mono text-[13px] text-ink-3">#{b.n}</span>
            <Pill tone={tone[b.type]}>{b.type.replaceAll('_', ' ').toLowerCase().replace('punomoci', 'punomoći')}</Pill>
            <span className="col-span-2 sm:col-span-1 font-mono text-[12px] text-ink-3 truncate">{b.type === 'OPOZIV' ? b.data.credHash : b.type === 'IZDAVANJE' ? `ukupno izdano: ${b.data.ukupnoIzdano}` : b.data.hash ? `otisak punomoći ${b.data.hash}` : b.data.did} · {b.hash.slice(0, 16)}…</span>
          </div>
        ))}
      </div>
    </>
  );
}

// Molbe koje su AI agenti poslali u ime studenata. Za svaku referada vidi provjeru e-Punomoći uživo.
function Molbe() {
  const [list, setList] = useState(null);
  const toast = useToast();
  const load = () => api('/admin/zahtjevi', { role: 'admin' }).then(setList).catch(() => setList([]));
  useEffect(() => { load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, []);
  async function rijesi(z) {
    await api('/admin/zahtjevi/rijesi', { body: { id: z.id }, role: 'admin' });
    toast({ tone: 'ok', title: 'Riješeno', text: 'Student je dobio obavijest u aplikaciji.' }); load();
  }
  return (
    <>
      <h1 className="display text-[34px]">Molbe agenata</h1>
      <p className="mt-1 text-[14.5px] text-ink-3">Agent šalje molbu u ime studenta samo uz e-Punomoć. Prije obrade sustav provjerava potpis, javni lanac, opoziv i opseg.</p>
      <div className="mt-6 flex flex-col gap-4">
        {list?.length === 0 && <div className="card p-6 text-ink-3">Još nema molbi. U aplikaciji: SUM AI → "Treba mi potvrda o statusu studenta" → Neka agent pošalje.</div>}
        {list?.map((z) => (
          <motion.div key={z.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[17px] font-semibold">{z.vrsta}</div>
                <div className="text-[13.5px] text-ink-3">{z.ime} {z.prezime} · za: {z.primatelj} · {new Date(z.ts).toLocaleString('hr-HR')}</div>
              </div>
              <div className={cx('rounded-full px-3 py-1 text-[13px] font-semibold', z.vrijedi ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad')}>{z.vrijedi ? 'Punomoć vrijedi' : 'Punomoć NE vrijedi'}</div>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_300px]">
              <pre className="whitespace-pre-wrap rounded-xl bg-paper p-3 font-sans text-[13px] leading-relaxed text-ink-2">{z.tekst}</pre>
              <div>
                <ul className="grid gap-1.5">{z.provjera.map((p, i) => <li key={i} className="flex items-center gap-2 text-[13.5px]">{p.ok ? <Check size={15} className="text-ok" /> : <X size={15} className="text-bad" />} {p.title}</li>)}</ul>
                <div className="mt-3 font-mono text-[11px] text-ink-3 break-all">punomoć #{(z.mandate_hash || '').slice(0, 24)}…</div>
                {z.status !== 'riješeno' ? <Button className="mt-4 w-full" disabled={!z.vrijedi} onClick={() => rijesi(z)}><Check size={16} /> Odobri i riješi</Button>
                  : <div className="mt-4 text-[14px] font-medium text-ok">Riješeno</div>}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </>
  );
}
