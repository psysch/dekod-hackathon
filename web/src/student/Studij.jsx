// Studij: raspored po danima, ispiti (prijava/odjava) i ocjene s ECTS napretkom.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { CalendarCheck, Clock, MapPin } from 'lucide-react';
import { api } from '../lib/api';
import { scheduleExamReminders } from '../lib/native';
import { Button, DAN_KRATKO, Pill, Ring, SectionTitle, Segmented, Skeleton, cx, daysUntil, fmtDate, inDays, useToast } from '../ui';
import { Page, PageHeader } from './StudentApp';

export default function Studij() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('t') || 'raspored';
  return (
    <>
      <PageHeader title="Studij">
        <Segmented className="mt-5" value={tab} onChange={(v) => setSp({ t: v })} options={[{ value: 'raspored', label: 'Raspored' }, { value: 'ispiti', label: 'Ispiti' }, { value: 'ocjene', label: 'Ocjene' }]} />
      </PageHeader>
      <Page>{tab === 'raspored' ? <Raspored /> : tab === 'ispiti' ? <Ispiti /> : <Ocjene />}</Page>
    </>
  );
}

function Raspored() {
  const [s, setS] = useState(null);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const [day, setDay] = useState(Math.min(todayIdx, 4));
  useEffect(() => { api('/schedule').then(setS); }, []);
  if (!s) return <Skeleton className="h-72" />;
  const byDay = (i) => s.filter((x) => x.dan === i + 1);
  return (
    <>
      {/* mobitel: dan po dan */}
      <div className="lg:hidden">
        <div className="grid grid-cols-5 gap-2">
          {DAN_KRATKO.slice(0, 5).map((d, i) => (
            <button key={d} onClick={() => setDay(i)} className={cx('press rounded-2xl py-2.5 text-center', day === i ? 'bg-ink text-paper' : 'bg-card hairline')}>
              <div className="text-[12px] opacity-70">{d}</div>
              <div className="text-[15px] font-semibold tabular">{byDay(i).length}</div>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {byDay(day).length === 0 && <div className="card p-6 text-ink-3">Nema nastave.</div>}
          {byDay(day).map((c) => <ClassCard key={c.id} c={c} />)}
        </div>
      </div>
      {/* računalo: cijeli tjedan */}
      <div className="hidden lg:grid grid-cols-5 gap-4">
        {DAN_KRATKO.slice(0, 5).map((d, i) => (
          <div key={d}>
            <div className={cx('mb-3 text-[13px] font-semibold uppercase tracking-[0.12em]', i === todayIdx ? 'text-sum-red' : 'text-ink-3')}>{d}{i === todayIdx && ' · danas'}</div>
            <div className="flex flex-col gap-3">{byDay(i).map((c) => <ClassCard key={c.id} c={c} compact />)}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function ClassCard({ c, compact }) {
  const tone = { Predavanje: 'bg-navy-700', Vježbe: 'bg-navy-500', Laboratorij: 'bg-sum-red', Seminar: 'bg-warn' }[c.tip] || 'bg-navy-500';
  return (
    <div className="card relative overflow-hidden p-4 pl-5">
      <span className={cx('absolute left-0 top-0 bottom-0 w-1.5', tone)} />
      <div className="flex items-center justify-between text-[13px] text-ink-3 tabular"><span>{c.od}–{c.do}</span>{!compact && <span>{c.tip}</span>}</div>
      <div className={cx('mt-1 font-medium leading-snug', compact ? 'text-[14px]' : 'text-[16px]')}>{c.naziv}</div>
      <div className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-3"><MapPin size={13} /> {c.dvorana}{compact && ` · ${c.tip}`}</div>
    </div>
  );
}

function Ispiti() {
  const [e, setE] = useState(null);
  const toast = useToast();
  const load = () => api('/exams').then((x) => { setE(x); scheduleExamReminders(x).catch(() => {}); });
  useEffect(() => { load(); }, []);
  if (!e) return <Skeleton className="h-72" />;
  async function toggle(x) {
    try { await api('/exams/register', { body: { examId: x.id, odjava: !!x.prijavljen } }); toast({ tone: 'ok', icon: <CalendarCheck size={18} />, title: x.prijavljen ? 'Odjavljen' : 'Prijavljen', text: `${x.naziv} · ${fmtDate(x.datum)}` }); load(); }
    catch (err) { toast({ tone: 'bad', title: err.message }); }
  }
  const kol = e.filter((x) => x.vrsta.startsWith('Kolokvij')), isp = e.filter((x) => !x.vrsta.startsWith('Kolokvij'));
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {[['Kolokviji', kol], ['Zimski ispitni rok · 25.1.–26.2.', isp]].map(([t, list]) => (
        <section key={t}>
          <SectionTitle>{t}</SectionTitle>
          <div className="card divide-y divide-line">
            {list.length === 0 && <div className="px-4 py-5 text-[14px] text-ink-3">Nema zakazanih termina.</div>}
            {list.map((x) => {
              const n = daysUntil(x.datum), closed = daysUntil(x.prijave_do) < 0;
              return (
                <div key={x.id} className="flex items-center gap-4 px-4 py-4">
                  <div className="w-14 shrink-0 text-center">
                    <div className="display text-[28px] leading-none text-navy-700 tabular">{new Date(x.datum).getDate()}</div>
                    <div className="text-[11px] uppercase tracking-wider text-ink-3 mt-1">{fmtDate(x.datum).split(' ')[1].slice(0, 3)}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium leading-snug">{x.naziv}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[13px] text-ink-3"><span className="inline-flex items-center gap-1"><Clock size={12} /> {x.vrijeme}</span><span>{x.dvorana}</span><span>{inDays(n)}</span></div>
                    {!x.prijavljen && !closed && <div className="mt-1 text-[12px] text-warn">Prijave do {fmtDate(x.prijave_do)}</div>}
                  </div>
                  {closed ? (x.prijavljen ? <Pill tone="ok">Prijavljen</Pill> : <Pill>Zatvoreno</Pill>) : <Button size="sm" variant={x.prijavljen ? 'line' : 'primary'} onClick={() => toggle(x)}>{x.prijavljen ? 'Odjavi' : 'Prijavi'}</Button>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

function Ocjene() {
  const [g, setG] = useState(null);
  useEffect(() => { api('/grades').then(setG); }, []);
  if (!g) return <Skeleton className="h-72" />;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <div className="card p-6 flex items-center gap-6">
        <Ring value={g.ects.polozeno} max={60} size={110} stroke={9}>
          <div className="text-center"><div className="text-[26px] font-semibold tabular leading-none">{g.ects.polozeno}</div><div className="text-[11px] text-ink-3 mt-1">od 60 ECTS</div></div>
        </Ring>
        <div>
          <div className="eyebrow">Prosjek</div>
          <div className="display text-[44px] leading-none mt-1">{g.prosjek ?? '—'}</div>
          <div className="mt-2 text-[13px] text-ink-3">{g.prosjek ? 'Iz položenih predmeta' : 'Prvi ispiti su u zimskom roku'}</div>
        </div>
      </div>
      <section>
        <SectionTitle>Predmeti · 1. semestar</SectionTitle>
        <div className="card divide-y divide-line">
          {g.predmeti.map((p, i) => (
            <motion.div key={p.id} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-4 px-4 py-3.5">
              <div className="min-w-0 flex-1"><div className="text-[15px] font-medium">{p.naziv}</div><div className="text-[13px] text-ink-3">{p.nastavnik}</div></div>
              <span className="text-[13px] text-ink-3 tabular">{p.ects} ECTS</span>
              {p.ocjena ? <span className="grid size-9 place-items-center rounded-xl bg-ok-soft text-ok font-semibold">{p.ocjena}</span> : <span className="grid size-9 place-items-center rounded-xl bg-ink/[.05] text-ink-3">—</span>}
            </motion.div>
          ))}
        </div>
        <p className="mt-3 px-1 text-[13px] text-ink-3">Podaci iz Informacijskog sustava (is.sum.ba). U demu su primjer.</p>
      </section>
    </div>
  );
}
