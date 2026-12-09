// Kampus: menza (tjedni jelovnik), mjesta, sveučilišni sustavi, popusti, događaji, kalendar, obavijesti.
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CalendarRange, ExternalLink, MapPin, Megaphone, Percent, Sparkles, Utensils } from 'lucide-react';
import { api } from '../lib/api';
import { Pill, SectionTitle, Segmented, Skeleton, cx, daysUntil, fmtDate, fmtShort, inDays, todayYMD } from '../ui';
import { Page, PageHeader } from './StudentApp';
import Karta from './Karta';

export default function Kampus() {
  const [tab, setTab] = useState(() => (location.hash === '#karta' ? 'karta' : 'menza'));
  return (
    <>
      <PageHeader title="Kampus">
        <div className="mt-5 -mx-1 overflow-x-auto no-scrollbar">
          <Segmented value={tab} onChange={setTab} options={[{ value: 'menza', label: 'Menza' }, { value: 'karta', label: 'Karta' }, { value: 'mjesta', label: 'Sustavi' }, { value: 'zivot', label: 'Događaji' }, { value: 'obavijesti', label: 'Obavijesti' }]} />
        </div>
      </PageHeader>
      <Page>{{ menza: <Menza />, karta: <Karta />, mjesta: <Mjesta />, zivot: <Zivot />, obavijesti: <Obavijesti /> }[tab]}</Page>
    </>
  );
}

function Menza() {
  const [m, setM] = useState(null);
  const [day, setDay] = useState(todayYMD());
  useEffect(() => { api('/menu').then(setM); }, []);
  const days = useMemo(() => [...new Set((m || []).map((x) => x.datum))].slice(0, 7), [m]);
  if (!m) return <Skeleton className="h-72" />;
  const list = m.filter((x) => x.datum === day);
  const groups = ['Doručak', 'Ručak', 'Večera'].map((o) => [o, list.filter((x) => x.obrok === o)]);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {days.map((d) => {
            const dt = new Date(d);
            return (
              <button key={d} onClick={() => setDay(d)} className={cx('press shrink-0 w-14 rounded-2xl py-2.5 text-center', d === day ? 'bg-ink text-paper' : 'bg-card hairline')}>
                <div className="text-[11px] opacity-70">{['Ned', 'Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub'][dt.getDay()]}</div>
                <div className="text-[17px] font-semibold tabular">{dt.getDate()}</div>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex flex-col gap-5">
          {groups.map(([o, items]) => items.length > 0 && (
            <section key={o}>
              <SectionTitle>{o}</SectionTitle>
              <div className="card divide-y divide-line">
                {items.map((j) => (
                  <div key={j.jelo} className="flex items-center justify-between gap-4 px-4 py-4">
                    <div className="text-[16px] leading-snug">{j.jelo}</div>
                    <div className="text-right tabular shrink-0"><div className="text-[16px] font-semibold">{j.cijena_subv.toFixed(2)} KM</div><div className="text-[12px] text-ink-3">puna {j.cijena_puna.toFixed(2)}</div></div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
      <aside className="card p-5 h-fit">
        <div className="flex items-center gap-2 text-[15px] font-medium"><Utensils size={17} /> Studentska menza</div>
        <p className="mt-2 text-[14px] text-ink-2 leading-relaxed">Ručak i večera za sve studente SUM-a. Na blagajni pokažeš iskaznicu iz aplikacije — blagajna vidi samo da imaš pravo na subvenciju.</p>
        <p className="mt-3 text-[12.5px] text-ink-3">Jelovnik i cijene u demu su primjer. U produkciji ih unosi Studentski centar.</p>
      </aside>
    </div>
  );
}

function Mjesta() {
  const [c, setC] = useState(null);
  useEffect(() => { api('/campus').then(setC); }, []);
  if (!c) return <Skeleton className="h-72" />;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section>
        <SectionTitle>Mjesta</SectionTitle>
        <div className="card divide-y divide-line">
          {c.mjesta.map((p) => (
            <a key={p.id} href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.naziv + ' ' + p.adresa + ' Mostar')}`} target="_blank" rel="noreferrer" className="press flex items-start gap-3 px-4 py-3.5 hover:bg-ink/[.02]">
              <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700"><MapPin size={17} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2"><span className="text-[15px] font-medium">{p.naziv}</span><Pill className="h-5 text-[11px]">{p.vrsta}</Pill></span>
                <span className="block text-[13px] text-ink-3">{p.adresa}</span>
                {p.opis && <span className="block mt-1 text-[13px] text-ink-2 leading-snug">{p.opis}</span>}
              </span>
              <ArrowUpRight size={16} className="mt-1 text-ink-3" />
            </a>
          ))}
        </div>
      </section>
      <div className="flex flex-col gap-6">
        <section>
          <SectionTitle>Sveučilišni sustavi · jedna eduID prijava</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            {c.sustavi.map((s) => (
              <a key={s.id} href={s.url} target="_blank" rel="noreferrer" className="press card p-4 hover:border-line-2">
                <div className="flex items-center justify-between"><span className="text-[15px] font-semibold">{s.naziv}</span><ExternalLink size={14} className="text-ink-3" /></div>
                <div className="mt-1 text-[12.5px] text-ink-3 leading-snug">{s.opis}</div>
              </a>
            ))}
          </div>
        </section>
        <section>
          <SectionTitle>Akademska godina 2026./27.</SectionTitle>
          <div className="card divide-y divide-line">
            {c.kalendar.map((k) => {
              const now = todayYMD(), active = k.od <= now && k.do >= now;
              return (
                <div key={k.naziv} className="flex items-center gap-3 px-4 py-3">
                  <CalendarRange size={16} className={active ? 'text-sum-red' : 'text-ink-3'} />
                  <span className={cx('flex-1 text-[14.5px]', active && 'font-medium')}>{k.naziv}</span>
                  <span className="text-[13px] text-ink-3 tabular">{fmtShort(k.od)} – {fmtShort(k.do)}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

function Zivot() {
  const [ev, setEv] = useState(null);
  const [pa, setPa] = useState(null);
  useEffect(() => { api('/events').then(setEv); api('/partners').then(setPa); }, []);
  if (!ev || !pa) return <Skeleton className="h-72" />;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section>
        <SectionTitle>Događaji</SectionTitle>
        <div className="flex flex-col gap-3">
          {ev.filter((e) => daysUntil(e.datum) >= 0).map((e) => (
            <div key={e.id} className="card flex gap-4 p-4">
              <div className="w-14 shrink-0 rounded-2xl bg-navy-50 py-2 text-center text-navy-700">
                <div className="display text-[26px] leading-none tabular">{new Date(e.datum).getDate()}</div>
                <div className="text-[11px] uppercase tracking-wider mt-1">{fmtDate(e.datum).split(' ')[1].slice(0, 3)}</div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2"><span className="text-[15px] font-medium">{e.naziv}</span>{e.badge_ts && <Pill tone="ok">Sudjelovao</Pill>}</div>
                <div className="text-[13px] text-ink-3">{e.mjesto} · {inDays(daysUntil(e.datum))}</div>
                <div className="mt-1 text-[14px] text-ink-2 leading-snug">{e.opis}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <SectionTitle>Studentski popusti</SectionTitle>
        <div className="card divide-y divide-line">
          {pa.map((p) => (
            <div key={p.id} className="flex items-center gap-3 px-4 py-3.5">
              <span className="grid size-10 place-items-center rounded-xl bg-warn-soft text-warn"><Percent size={17} /></span>
              <div className="min-w-0 flex-1"><div className="text-[15px] font-medium">{p.naziv}</div><div className="text-[13px] text-ink-3">{p.kategorija} · {p.adresa}</div></div>
              <span className="text-[14px] font-semibold text-right">{p.popust}</span>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-2 px-1 text-[13px] text-ink-3"><Sparkles size={14} className="mt-0.5 shrink-0" /> Partner vidi samo "aktivan student" i "mlađi od 26". Bez kopije osobne.</p>
      </section>
    </div>
  );
}

function Obavijesti() {
  const [n, setN] = useState(null);
  useEffect(() => { api('/notices').then(setN); }, []);
  if (!n) return <Skeleton className="h-72" />;
  return (
    <div className="card divide-y divide-line max-w-[760px]">
      {n.map((x) => (
        <article key={x.id} className="px-5 py-4">
          <div className="flex items-center gap-2 text-[12.5px] text-ink-3"><Megaphone size={13} /> {x.autor} · {fmtDate(x.created)} <Pill className="h-5 text-[11px] ml-1">{x.kategorija}</Pill></div>
          <h3 className="mt-1.5 text-[16px] font-semibold leading-snug">{x.naslov}</h3>
          <p className="mt-1 text-[14.5px] text-ink-2 leading-relaxed">{x.tekst}</p>
        </article>
      ))}
    </div>
  );
}
