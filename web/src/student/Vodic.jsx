// Vodič za brucoše: checklist kroz prvu godinu na SUM-u.
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronDown, ExternalLink } from 'lucide-react';
import { api } from '../lib/api';
import { Ring, Skeleton, cx } from '../ui';
import { Page, PageHeader } from './StudentApp';

export default function Vodic() {
  const [g, setG] = useState(null);
  const [open, setOpen] = useState(null);
  const load = () => api('/guide').then(setG);
  useEffect(() => { load(); }, []);
  const all = g?.flatMap((s) => s.items) || [];
  const done = all.filter((i) => i.done).length;

  async function toggle(id) {
    const cur = g.flatMap((s) => s.items).find((i) => i.id === id);
    const done = !cur?.done;
    const set = (v) => setG((x) => x.map((s) => ({ ...s, items: s.items.map((i) => (i.id === id ? { ...i, done: v } : i)) })));
    set(done);
    try { await api('/guide/toggle', { body: { id, done } }); } catch { set(!done); }
  }

  return (
    <>
      <PageHeader title={<>Vodič za <em className="text-navy-700">brucoše</em></>} right={g && (
        <Ring value={done} max={all.length} size={64} stroke={6} color="var(--color-ok)">
          <span className="text-[14px] font-semibold tabular">{done}/{all.length}</span>
        </Ring>
      )}>
        <p className="mt-3 max-w-[560px] text-[15px] text-ink-3 leading-relaxed">Sve što bi ti stariji kolega rekao prvi tjedan. Označi što si napravio.</p>
      </PageHeader>
      <Page>
        {!g ? <Skeleton className="h-96" /> : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {g.map((s) => (
              <section key={s.sekcija}>
                <div className="mb-3 flex items-baseline justify-between px-1">
                  <h2 className="display text-[24px]">{s.sekcija}</h2>
                  <span className="text-[13px] text-ink-3 tabular">{s.items.filter((i) => i.done).length}/{s.items.length}</span>
                </div>
                <div className="card divide-y divide-line overflow-hidden">
                  {s.items.map((i) => (
                    <div key={i.id}>
                      <div className="flex items-center gap-3 px-4 py-3.5">
                        <button onClick={() => toggle(i.id)} aria-label={i.done ? 'Označi kao nenapravljeno' : 'Označi kao napravljeno'}
                          className={cx('press grid size-7 shrink-0 place-items-center rounded-full border-2 transition-colors', i.done ? 'bg-ok border-ok text-white' : 'border-line-2')}>
                          {i.done && <Check size={15} strokeWidth={3} />}
                        </button>
                        <button onClick={() => setOpen(open === i.id ? null : i.id)} className="flex flex-1 items-center justify-between gap-3 text-left">
                          <span className={cx('text-[15px] font-medium', i.done && 'text-ink-3 line-through decoration-ink-3/50')}>{i.naslov}</span>
                          <ChevronDown size={17} className={cx('text-ink-3 transition-transform', open === i.id && 'rotate-180')} />
                        </button>
                      </div>
                      <AnimatePresence initial={false}>
                        {open === i.id && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                            <div className="px-4 pb-4 pl-14 text-[14.5px] text-ink-2 leading-relaxed">
                              {i.tekst}
                              {i.link && <a href={i.link} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1 text-navy-700 font-medium">Otvori <ExternalLink size={13} /></a>}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        <div className="h-6" />
      </Page>
    </>
  );
}
