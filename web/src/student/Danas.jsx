// Danas: sve što student treba otvoriti ujutro — sljedeće predavanje, menza, ispit, obavijesti.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, BookMarked, Clock, CreditCard, MapPin, Megaphone, Utensils, GraduationCap, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { Pill, Ring, SectionTitle, Skeleton, cx, daysUntil, fmtDate, greeting, inDays, todayLong } from '../ui';
import { Page, PageHeader, useStudent } from './StudentApp';

const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export default function Danas() {
  const { me } = useStudent();
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  useEffect(() => { api('/home').then((x) => { setD(x); setErr(false); }).catch((e) => e.status !== 401 && setErr(true)); }, [me?.obroka?.iskoristeno]);

  const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes();
  const remaining = d?.danas.filter((c) => toMin(c.do) > nowMin) || [];
  const next = remaining[0];
  const nextIsTomorrow = d && !next;
  const nextCard = next || d?.sutra[0];

  return (
    <>
      <PageHeader eyebrow={todayLong()} title={<>{greeting()}{me ? <>, <em className="text-navy-700">{me.ime}</em></> : ''}.</>}>
        {d?.razdoblje && (
          <div className="mt-4 flex flex-wrap gap-2">
            <Pill tone="navy">{d.razdoblje.naziv}</Pill>
            {d.sljedeceRazdoblje && <Pill>{d.sljedeceRazdoblje.naziv} {inDays(daysUntil(d.sljedeceRazdoblje.od))}</Pill>}
          </div>
        )}
      </PageHeader>

      <Page>
        {err && !d ? <div className="card p-6"><div className="text-[16px] font-medium">Ne mogu učitati podatke.</div><p className="mt-1 text-ink-3">Provjeri internet pa osvježi.</p><button onClick={() => location.reload()} className="mt-3 text-navy-700 font-medium">Pokušaj ponovno</button></div> : !d ? <Loading /> : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-6">
            <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
              {/* Sljedeće */}
              {nextCard ? (
                <motion.div layout className="relative overflow-hidden rounded-xl3 bg-navy-800 text-white p-5 lg:p-6">
                  <div className="absolute -right-10 -top-16 size-56 rounded-full bg-navy-600/50 blur-2xl" />
                  <div className="relative">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] uppercase tracking-[0.14em] text-white/60">{nextIsTomorrow ? 'Sutra prvo' : 'Sljedeće'}</span>
                      <Pill className="bg-white/10 text-white">{nextCard.tip}</Pill>
                    </div>
                    <div className="mt-4 display text-[30px] lg:text-[34px] leading-tight">{nextCard.naziv}</div>
                    <div className="mt-1 text-[14px] text-white/65">{nextCard.nastavnik}</div>
                    <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
                      <span className="inline-flex items-center gap-2"><Clock size={16} className="text-white/60" /> {nextCard.od}–{nextCard.do}</span>
                      <span className="inline-flex items-center gap-2"><MapPin size={16} className="text-white/60" /> {nextCard.dvorana}</span>
                      {!nextIsTomorrow && <span className="text-white/80">{startsIn(nextCard, nowMin)}</span>}
                    </div>
                  </div>
                </motion.div>
              ) : (
                <div className="card p-6"><div className="display text-[26px]">{d.danas.length ? 'Za danas je gotovo.' : 'Danas nema nastave.'}</div><p className="mt-1 text-ink-3">{d.danas.length ? 'Sljedeća nastava je u ponedjeljak ili prema rasporedu.' : 'Dobar dan za knjižnicu ili kavu.'}</p></div>
              )}

              {/* Raspored danas */}
              {d.danas.length > 0 && (
                <section>
                  <SectionTitle action={<Link to="/studij" className="text-[13px] text-navy-700 font-medium">Cijeli tjedan</Link>}>Danas</SectionTitle>
                  <div className="card divide-y divide-line">
                    {d.danas.map((c) => {
                      const past = toMin(c.do) <= nowMin, live = toMin(c.od) <= nowMin && !past;
                      return (
                        <div key={c.id} className={cx('flex items-center gap-4 px-4 py-3.5', past && 'opacity-45')}>
                          <div className="w-[52px] tabular text-[14px] font-medium">{c.od}<div className="text-[12px] text-ink-3 font-normal">{c.do}</div></div>
                          <span className={cx('h-9 w-1 rounded-full', live ? 'bg-sum-red' : 'bg-navy-100')} />
                          <div className="min-w-0 flex-1">
                            <div className="text-[15px] font-medium truncate">{c.naziv}</div>
                            <div className="text-[13px] text-ink-3">{c.tip} · {c.dvorana}</div>
                          </div>
                          {live && <Pill tone="bad">Sada</Pill>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Obavijesti */}
              <section>
                <SectionTitle action={<Link to="/kampus" className="text-[13px] text-navy-700 font-medium">Sve</Link>}>Obavijesti</SectionTitle>
                <div className="card divide-y divide-line">
                  {d.obavijesti.map((n) => (
                    <div key={n.id} className="px-4 py-3.5">
                      <div className="flex items-center gap-2 text-[12px] text-ink-3"><Megaphone size={13} /> {n.autor} · {fmtDate(n.created)}</div>
                      <div className="mt-1 text-[15px] font-medium leading-snug">{n.naslov}</div>
                      <div className="mt-0.5 text-[14px] text-ink-2 leading-relaxed line-clamp-2">{n.tekst}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
              {/* Iskaznica brzo */}
              <Link to="/iskaznica" className="press card flex items-center gap-4 p-4">
                <span className="grid size-12 place-items-center rounded-2xl card-sheen relative overflow-hidden text-white"><CreditCard size={20} /></span>
                <div className="flex-1">
                  <div className="text-[15px] font-medium">Pokaži iskaznicu</div>
                  <div className="text-[13px] text-ink-3">{me?.iskaznica && !me.iskaznica.revoked ? 'Menza, knjižnica, popusti' : 'Nije aktivna — aktiviraj'}</div>
                </div>
                <ChevronRight size={18} className="text-ink-3" />
              </Link>

              {/* Ispit */}
              {d.sljedeciIspit && (
                <Link to="/studij?t=ispiti" className="press card p-5 block">
                  <div className="flex items-start justify-between">
                    <div className="eyebrow flex items-center gap-1.5"><GraduationCap size={13} /> {d.sljedeciIspit.vrsta}</div>
                    {d.sljedeciIspit.prijavljen ? <Pill tone="ok">Prijavljen</Pill> : <Pill tone="warn">Nije prijavljen</Pill>}
                  </div>
                  <div className="mt-3 flex items-end gap-4">
                    <div className="display text-[64px] leading-[0.85] text-navy-700 tabular">{daysUntil(d.sljedeciIspit.datum)}</div>
                    <div className="pb-1">
                      <div className="text-[13px] text-ink-3">{daysUntil(d.sljedeciIspit.datum) === 1 ? 'dan do' : 'dana do'}</div>
                      <div className="text-[16px] font-medium leading-tight">{d.sljedeciIspit.naziv}</div>
                    </div>
                  </div>
                  <div className="mt-3 text-[13px] text-ink-3">{fmtDate(d.sljedeciIspit.datum, { day: true })} · {d.sljedeciIspit.vrijeme} · {d.sljedeciIspit.dvorana}</div>
                </Link>
              )}

              {/* Menza */}
              <section className="card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="eyebrow flex items-center gap-1.5"><Utensils size={13} /> Menza danas</div>
                    <div className="mt-1 text-[13px] text-ink-3">Subvencionirana cijena</div>
                  </div>
                  {me?.obroka?.ukupno > 0 && (
                    <Ring value={me.obroka.preostalo} max={me.obroka.ukupno} size={58}>
                      <div className="text-center leading-none"><div className="text-[16px] font-semibold tabular">{me.obroka.preostalo}</div><div className="text-[9px] text-ink-3 mt-0.5">obroka</div></div>
                    </Ring>
                  )}
                </div>
                <div className="mt-3 divide-y divide-line">
                  {d.jelovnik.filter((j) => j.obrok !== 'Doručak').map((j) => (
                    <div key={j.obrok + j.jelo} className="flex items-baseline justify-between gap-3 py-2.5">
                      <div className="min-w-0"><div className="text-[12px] text-ink-3">{j.obrok}</div><div className="text-[15px] leading-snug">{j.jelo}</div></div>
                      <div className="text-right tabular shrink-0"><div className="text-[15px] font-medium">{j.cijena_subv.toFixed(2)} KM</div><div className="text-[12px] text-ink-3 line-through">{j.cijena_puna.toFixed(2)}</div></div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Knjižnica */}
              {d.knjige.length > 0 && (
                <section className="card p-5">
                  <div className="eyebrow flex items-center gap-1.5"><BookMarked size={13} /> Posuđeno</div>
                  {d.knjige.map((k) => {
                    const n = daysUntil(k.rok);
                    return (
                      <div key={k.id} className="mt-3 flex items-center justify-between gap-3">
                        <div className="min-w-0"><div className="text-[15px] leading-snug truncate">{k.naslov}</div><div className="text-[13px] text-ink-3">{k.autor}</div></div>
                        <Pill tone={n <= 3 ? 'warn' : 'neutral'}>Vrati {inDays(n)}</Pill>
                      </div>
                    );
                  })}
                </section>
              )}

              <Link to="/vodic" className="press card flex items-center justify-between p-5">
                <div><div className="eyebrow">Vodič za brucoše</div><div className="mt-1 display text-[22px]">Kako preživjeti prvu godinu</div></div>
                <ArrowUpRight size={20} className="text-ink-3" />
              </Link>
            </div>
          </div>
        )}
      </Page>
    </>
  );
}

function startsIn(c, nowMin) {
  const s = toMin(c.od) - nowMin;
  if (s <= 0) return 'u tijeku';
  if (s < 60) return `počinje za ${s} min`;
  return `počinje za ${Math.floor(s / 60)} h ${s % 60 ? (s % 60) + ' min' : ''}`;
}

function Loading() {
  return <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]"><Skeleton className="h-48 rounded-xl3" /><Skeleton className="h-48 rounded-xl3" /><Skeleton className="h-64 rounded-xl3" /><Skeleton className="h-64 rounded-xl3" /></div>;
}
