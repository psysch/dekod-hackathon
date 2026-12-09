// Moj agent: student izdaje AI agentu ograničenu punomoć (što smije, do kojeg iznosa, do kada),
// gleda što agent radi i opoziva jednim dodirom.
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, Check, Fingerprint, Link2, Ban, Play, ShieldAlert, Sparkles, X, Clock, Wallet, FileText, Plus } from 'lucide-react';
import { api, live, store } from '../lib/api';
import { getCredential, signMandate } from '../lib/wallet';
import { confirmBiometric, haptic } from '../lib/native';
import { Button, Pill, Ring, SectionTitle, Skeleton, cx, useDialog, useToast } from '../ui';
import { Page, PageHeader } from './StudentApp';

const PRIMJER = 'Pošalji referadi molbu za potvrdu o statusu studenta i plaćaj mi ručak u menzi ovaj tjedan.';
const DANI = ['ned', 'pon', 'uto', 'sri', 'čet', 'pet', 'sub'];
const rok = (iso) => { const d = new Date(iso); return `${DANI[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}. u ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const vrijeme = (ts) => { const d = new Date(ts); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };

export default function Agent() {
  const [list, setList] = useState(null);
  const [prefill] = useState(() => { const t = store.get('agentPrefill'); store.set('agentPrefill', null); return t; });
  const [text, setText] = useState(prefill || PRIMJER);
  const [nova, setNova] = useState(!!prefill);
  const [molbe, setMolbe] = useState([]);
  const [prop, setProp] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const [koraci, setKoraci] = useState(null);
  const toast = useToast();
  const dialog = useDialog();

  const load = () => { api('/agent').then(setList).catch(() => setList([])); api('/agent/zahtjevi').then(setMolbe).catch(() => {}); };
  useEffect(() => { load(); return live('student', { agent: () => load() }); }, []);

  const aktivna = list?.find((m) => m.status === 'aktivna' && !m.istekla);
  const zadnja = list?.[0];
  const imaIskaznicu = !!getCredential();

  async function predlozi() {
    setErr(''); setBusy('predlozi');
    try { setProp(await api('/agent/propose', { body: { text } })); }
    catch (e) { setErr(e.message); } finally { setBusy(''); }
  }
  async function izdaj() {
    setErr('');
    if (!(await confirmBiometric('Izdaj punomoć svom agentu'))) { setErr('Potvrda nije uspjela.'); return; }
    setBusy('izdaj');
    try {
      const signature = await signMandate(prop);
      await api('/agent/mandate', { body: { payload: prop, signature } });
      setProp(null); setKoraci(null); setNova(false); haptic('success');
      toast({ tone: 'ok', icon: <Check size={18} />, title: 'Punomoć je izdana', text: 'Potpisana ključem tvog mobitela i zapisana na lancu.' });
      load();
    } catch (e) { setErr(e.message); } finally { setBusy(''); }
  }
  async function pokreni(test) {
    setBusy(test || 'run');
    try {
      const r = await api('/agent/run', { body: { id: aktivna?.id || zadnja.id, test } });
      setKoraci(r.rezultati);
      haptic(r.rezultati.every((x) => x.ok) ? 'success' : 'error');
      load();
    } catch (e) { toast({ tone: 'bad', title: e.message }); } finally { setBusy(''); }
  }
  async function opozovi() {
    const ok = await dialog.confirm({ title: 'Opozvati punomoć?', text: 'Agent odmah prestaje moći bilo što raditi u tvoje ime. Opoziv se zapisuje na javni lanac.', ok: 'Opozovi', danger: true });
    if (!ok) return;
    setBusy('opozovi');
    try { await api('/agent/revoke', { body: { id: aktivna.id } }); haptic('success'); toast({ tone: 'ok', icon: <Ban size={18} />, title: 'Punomoć je opozvana', text: 'Zapis je na lancu. Agent više ništa ne može.' }); load(); }
    catch (e) { toast({ tone: 'bad', title: e.message }); } finally { setBusy(''); }
  }

  return (
    <>
      <PageHeader title={<>Moj <em className="text-navy-700">agent</em></>}>
        <p className="mt-2 max-w-[620px] text-[15px] text-ink-3 leading-relaxed">Agentu ne daješ lozinku. Daješ mu punomoć: što smije, do kojeg iznosa i do kada. Sve što napravi vidiš ovdje, a opozivaš jednim dodirom.</p>
      </PageHeader>

      <Page className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {!list ? <Skeleton className="h-64 rounded-xl3" /> : <>
          {aktivna && <MandateCard m={aktivna} busy={busy} onRun={() => pokreni()} onTest={(t) => pokreni(t)} onRevoke={opozovi} />}
          {aktivna && !nova && <button onClick={() => setNova(true)} className="press -mt-2 inline-flex items-center gap-1.5 self-start text-[14px] text-navy-700"><Plus size={15} /> Nova punomoć (stara se automatski opoziva)</button>}
          {(!aktivna || nova) && (
            <section className="card p-5">
              <div className="flex items-center gap-2 text-[15px] font-medium"><Sparkles size={17} className="text-navy-700" /> Što da agent radi za tebe?</div>
              {!imaIskaznicu && <p className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-[13.5px] text-warn">Prvo aktiviraj iskaznicu na ovom mobitelu (Iskaznica → Aktiviraj). Punomoć se izdaje iz nje.</p>}
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={3} maxLength={500} aria-label="Zadatak za agenta"
                className="mt-3 w-full resize-none rounded-2xl border border-line-2 bg-card px-4 py-3 text-[15.5px] outline-none focus:border-navy-600" />
              <Button className="mt-3" onClick={predlozi} loading={busy === 'predlozi'} disabled={!text.trim() || !imaIskaznicu}><Bot size={17} /> Složi punomoć</Button>
              {err && <p className="mt-3 text-[14px] text-bad">{err}</p>}

              <AnimatePresence>
                {prop && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl border border-navy-100 bg-navy-50 p-4">
                    <div className="text-[12px] uppercase tracking-[0.14em] text-ink-3">Punomoć za {prop.agent}</div>
                    <div className="mt-3 grid gap-2 text-[14.5px]">
                      <Red label="Smije">{prop.actions.map((a) => <Pill key={a.id} tone="navy" className="mr-1.5">{a.label}{a.predmet ? `: ${a.predmet}` : ''}</Pill>)}</Red>
                      <Red label="Limit"><b>{prop.limitKM.toFixed(2)} KM</b></Red>
                      <Red label="Vrijedi do"><b>{rok(prop.expires)}</b></Red>
                      <Red label="Ne smije">sve ostalo · nikad ne vidi tvoju lozinku ni ključ</Red>
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button variant="line" onClick={() => setProp(null)}>Odustani</Button>
                      <Button className="flex-1" onClick={izdaj} loading={busy === 'izdaj'}><Fingerprint size={17} /> Potvrdi licem i izdaj</Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>
          )}</>}

          {koraci && (
            <section>
              <SectionTitle>Zadnja provjera</SectionTitle>
              <div className="flex flex-col gap-3">
                {koraci.map((r, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={cx('rounded-2xl border p-4', r.ok ? 'border-ok/30 bg-ok-soft' : 'border-bad/30 bg-bad-soft')}>
                    <div className={cx('flex items-center gap-2 text-[15px] font-semibold', r.ok ? 'text-ok' : 'text-bad')}>{r.ok ? <Check size={17} /> : <ShieldAlert size={17} />} {r.ok ? 'Odobreno' : 'Odbijeno'} · {r.detail}</div>
                    <ul className="mt-2 grid gap-1">
                      {r.steps.map((s, j) => <li key={j} className="flex items-center gap-2 text-[13px] text-ink-2">{s.ok ? <Check size={13} className="text-ok" /> : <X size={13} className="text-bad" />} {s.title}</li>)}
                    </ul>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="flex flex-col gap-6">
          {zadnja && (
            <section>
              <SectionTitle>Što je agent radio</SectionTitle>
              <div className="card divide-y divide-line">
                {zadnja.log.length === 0 && <div className="px-4 py-5 text-[14px] text-ink-3">Još ništa.</div>}
                {zadnja.log.map((l) => (
                  <div key={l.id} className="flex items-start gap-3 px-4 py-3">
                    <span className={cx('mt-0.5 grid size-6 shrink-0 place-items-center rounded-full', l.ok ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad')}>{l.ok ? <Check size={13} /> : <X size={13} />}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] leading-snug">{l.detail}</div>
                      {!l.ok && <div className="text-[12.5px] text-bad">{l.reason}</div>}
                    </div>
                    <span className="text-[12px] text-ink-3 tabular">{vrijeme(l.ts)}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
          {molbe.length > 0 && (
            <section>
              <SectionTitle>Moje molbe</SectionTitle>
              <div className="card divide-y divide-line">
                {molbe.map((z) => (
                  <details key={z.id} className="group px-4 py-3">
                    <summary className="flex cursor-pointer list-none items-start gap-3">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-700"><FileText size={13} /></span>
                      <div className="min-w-0 flex-1"><div className="text-[14px] leading-snug">{z.vrsta}</div><div className="text-[12.5px] text-ink-3">{z.primatelj} · {vrijeme(z.ts)}</div></div>
                      <Pill tone={z.status === 'riješeno' ? 'ok' : 'navy'}>{z.status}</Pill>
                    </summary>
                    <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-paper p-3 font-sans text-[12.5px] leading-relaxed text-ink-2">{z.tekst}</pre>
                  </details>
                ))}
              </div>
            </section>
          )}
          <section className="card p-5 text-[13.5px] leading-relaxed text-ink-2">
            <div className="flex items-center gap-2 font-medium text-ink"><Link2 size={15} /> Što ide na javni lanac (Web3)</div>
            <p className="mt-2">Samo otisci: izdavanje i opoziv punomoći, svako plaćanje u menzi i otisak svake poslane molbe. Bilo tko može provjeriti da molba nije mijenjana i da punomoć nije opozvana. Nikad ime ni sadržaj.</p>
            {zadnja && <p className="mt-2 font-mono text-[11.5px] text-ink-3 break-all">#{zadnja.hash.slice(0, 32)}…</p>}
          </section>
        </aside>
      </Page>
    </>
  );
}

function Red({ label, children }) {
  return <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="w-24 shrink-0 text-[13px] text-ink-3">{label}</span><span className="min-w-0">{children}</span></div>;
}

function MandateCard({ m, busy, onRun, onTest, onRevoke }) {
  return (
    <section className="relative overflow-hidden rounded-xl3 bg-navy-800 p-5 text-white lg:p-6">
      <div className="absolute -right-12 -top-16 size-56 rounded-full bg-navy-600/50 blur-2xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[12px] uppercase tracking-[0.14em] text-white/60">Aktivna punomoć</div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.01em]">{m.agent}</div>
            <div className="mt-1 flex items-center gap-1.5 text-[13.5px] text-white/70"><Clock size={14} /> vrijedi do {rok(m.expires)}</div>
          </div>
          {m.limitKM > 0 && (
            <Ring value={m.spent} max={m.limitKM} size={76} stroke={7} color="#9fc2e3">
              <div className="text-center leading-none"><div className="text-[15px] font-semibold tabular">{m.spent.toFixed(0)}/{m.limitKM.toFixed(0)}</div><div className="mt-0.5 text-[10px] text-white/60">KM</div></div>
            </Ring>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {m.actions.map((a) => <span key={a.id} className="rounded-full bg-white/12 px-3 py-1 text-[13px]">{a.label}{a.predmet ? `: ${a.predmet}` : ''}</span>)}
        </div>
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button className="bg-white hover:bg-white/90" style={{ color: "#0b2340", background: "#fff" }} onClick={onRun} loading={busy === 'run'}><Play size={16} /> Pusti agenta da odradi</Button>
          <Button className="hover:brightness-110" style={{ background: "#c8202a", color: "#fff" }} onClick={onRevoke} loading={busy === 'opozovi'}><Ban size={16} /> Opozovi</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          <button onClick={() => onTest('preko_limita')} className="inline-flex items-center gap-1.5 text-white/70 hover:text-white"><Wallet size={14} /> Test: agent pokuša platiti 50 KM</button>
          <button onClick={() => onTest('nedopusteno')} className="inline-flex items-center gap-1.5 text-white/70 hover:text-white"><ShieldAlert size={14} /> Test: radnja izvan punomoći</button>
        </div>
      </div>
    </section>
  );
}
