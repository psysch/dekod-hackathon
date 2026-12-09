// Moj put: studentski život od 1. godine do diplome (koncept tima, Ante).
// Prilagođava se godini studenta; svako pitanje otvara SUM AI, a svaka molba može ići preko agenta.
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Check, Sparkles, Map as MapIcon, ListChecks } from 'lucide-react';
import { api, store } from '../lib/api';
import { SectionTitle, Skeleton, cx } from '../ui';
import { Page, PageHeader, useStudent } from './StudentApp';

export default function Put() {
  const { me } = useStudent();
  const nav = useNavigate();
  const [put, setPut] = useState(null);
  const moja = Math.min(Math.max((me?.godina || 1), 1), 6);
  const [g, setG] = useState(moja);
  useEffect(() => { api('/public/tim').then((r) => setPut(r.put)).catch(() => {}); }, []);
  useEffect(() => setG(moja), [moja]);
  const pitaj = (q) => { store.set('aiPrefill', q); nav('/ai'); };
  const god = put?.godine?.[g - 1];

  return (
    <>
      <PageHeader title={<>Moj <em className="text-navy-700">put</em></>}>
        <p className="mt-2 max-w-[640px] text-[15px] text-ink-3 leading-relaxed">Studentski život od upisa do diplome. Aplikacija zna na kojoj si godini i nudi ono što ti sad treba.</p>
      </PageHeader>
      <Page>
        {!put ? <Skeleton className="h-80" /> : <>
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
            {put.godine.map((x, i) => (
              <div key={i} className="flex items-center gap-1">
                <button onClick={() => setG(i + 1)} className={cx('press flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-[14px]', g === i + 1 ? 'bg-navy-700 text-white' : 'hairline bg-card', i + 1 < moja && g !== i + 1 && 'text-ink-3')}>
                  {i + 1 < moja ? <Check size={14} /> : null}{i < 5 ? `${i + 1}. godina` : '6+'}{i + 1 === moja && <span className={cx('rounded-full px-1.5 text-[10.5px]', g === i + 1 ? 'bg-white/20' : 'bg-navy-50 text-navy-700')}>ti</span>}
                </button>
                {i < put.godine.length - 1 && <span className="h-px w-3 shrink-0 bg-line-2" />}
              </div>
            ))}
          </div>

          {god && (
            <motion.div key={g} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
              <div className="min-w-0">
                <div className="display text-[28px] leading-tight">{god.naslov}</div>
                <p className="mt-1 text-[14.5px] text-ink-3">{god.opis}</p>
                {god.cilj && <div className="mt-4 rounded-2xl bg-navy-800 px-4 py-3 text-[14.5px] text-white"><span className="text-white/60">Cilj godine: </span>{god.cilj}</div>}
                <SectionTitle className="mt-7">Što ti treba</SectionTitle>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {god.kategorije.map((k) => (
                    <button key={k.naziv} onClick={() => pitaj(`${k.naziv}: ${k.treba}. Što trebam znati kao student na SUM-u?`)} className="press card flex items-start justify-between gap-3 px-4 py-3 text-left hover:border-line-2">
                      <span><span className="block text-[14.5px] font-medium">{k.naziv}</span><span className="block text-[12.5px] leading-snug text-ink-3">{k.treba}</span></span>
                      <ArrowRight size={15} className="mt-1 shrink-0 text-ink-3" />
                    </button>
                  ))}
                </div>
              </div>
              <aside className="flex flex-col gap-4">
                {god.pitanja.length > 0 && (
                  <section className="card p-4">
                    <div className="flex items-center gap-2 text-[14px] font-medium"><Sparkles size={15} className="text-navy-700" /> Najčešća pitanja</div>
                    <div className="mt-2 flex flex-col">
                      {god.pitanja.map((q) => <button key={q} onClick={() => pitaj(q)} className="press -mx-2 rounded-lg px-2 py-2 text-left text-[14px] text-ink-2 hover:bg-ink/[.03]">{q}</button>)}
                    </div>
                  </section>
                )}
                <Link to="/kampus#karta" className="press card flex items-center gap-3 p-4 hover:border-line-2"><MapIcon size={18} className="text-navy-700" /><span className="flex-1 text-[14px]">Karta Mostara: fakulteti, referade, dom, šalteri</span><ArrowRight size={15} className="text-ink-3" /></Link>
                {g === 1 && <Link to="/vodic" className="press card flex items-center gap-3 p-4 hover:border-line-2"><ListChecks size={18} className="text-navy-700" /><span className="flex-1 text-[14px]">Checklist za brucoše</span><ArrowRight size={15} className="text-ink-3" /></Link>}
              </aside>
            </motion.div>
          )}
        </>}
      </Page>
    </>
  );
}
