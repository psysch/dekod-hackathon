// Početna kao chat (ChatGPT / Affluo Flow): jedno polje "Što ti danas treba?", agenti, prijedlozi po godini,
// a ispod samo tri stvari za danas. Pitanje se otvara u SUM AI-ju.
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUp, ArrowRight, CalendarDays, Utensils, GraduationCap, Bot } from 'lucide-react';
import { api, store } from '../lib/api';
import { Wordmark, cx } from '../ui';
import { useStudent } from './StudentApp';

const DANI = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export default function Pocetna() {
  const { me } = useStudent();
  const nav = useNavigate();
  const [text, setText] = useState('');
  const [tim, setTim] = useState(null);
  const [home, setHome] = useState(null);
  const ta = useRef(null);
  useEffect(() => { api('/public/tim').then(setTim).catch(() => {}); api('/home').then(setHome).catch(() => {}); }, []);

  const godina = tim?.put?.godine?.[Math.min(Math.max((me?.godina || 1) - 1, 0), 4)];
  const prijedlozi = ['Treba mi potvrda o statusu studenta', `Gdje je referada ${me?.kratica || 'FSRE'}?`, ...(godina?.pitanja.slice(0, 2) || [])];

  function posalji(q) {
    const t = (q ?? text).trim();
    if (!t) return;
    store.set('aiChat', []);
    store.set('aiPrefill', t);
    nav('/ai');
  }
  function oznaci(a) {
    const t = text.replace(/^@\S+\s*/, '');
    setText(`@${a.ime} ${t}`);
    ta.current?.focus();
  }

  const now = new Date(); const nowMin = now.getHours() * 60 + now.getMinutes();
  const sljedece = home?.danas.find((c) => toMin(c.do) > nowMin);
  const sutra = !sljedece && home?.sutra[0];
  const ispit = home?.sljedeciIspit;
  const dana = ispit ? Math.round((new Date(ispit.datum) - new Date(new Date().toDateString())) / 864e5) : null;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-96px)] w-full max-w-[760px] flex-col px-5 pb-10 pt-10 lg:min-h-dvh lg:pt-[16vh]">
      <div className="-mt-4 mb-8 flex items-center justify-between lg:hidden">
        <Wordmark />
        <div className="flex items-center gap-2">
          <Link to="/agent" className="press grid size-9 place-items-center rounded-full hairline text-ink-2" aria-label="Moj agent"><Bot size={17} /></Link>
          <Link to="/postavke" className="press grid size-9 place-items-center rounded-full bg-navy-700 text-[13px] font-semibold text-white" aria-label="Postavke i profil">{me ? me.ime[0] + me.prezime[0] : ''}</Link>
        </div>
      </div>
      <div className="text-[13px] text-ink-3">{DANI[now.getDay()]}, {now.getDate()}.{now.getMonth() + 1}.{me ? ` · ${me.kratica} · ${me.godina}. godina` : ''}</div>
      <h1 className="display mt-2 text-[36px] leading-[1.08] lg:text-[44px]">Što ti danas treba{me ? `, ${me.ime}` : ''}?</h1>

      <form onSubmit={(e) => { e.preventDefault(); posalji(); }} className="mt-7 rounded-[24px] bg-card p-3 hairline shadow-[var(--shadow-card)] focus-within:border-line-2">
        <textarea ref={ta} value={text} rows={2} maxLength={2000} aria-label="Pitaj SUM AI" placeholder="Pitaj bilo što o studiju i Mostaru, ili zadaj agentu posao…"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); posalji(); } }}
          className="block w-full resize-none bg-transparent px-2 pt-1 text-[16px] leading-relaxed outline-none placeholder:text-ink-3" />
        <div className="mt-2 flex items-center gap-2">
          <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto no-scrollbar">
            {tim?.agenti.filter((a) => a.id !== 'vito').map((a) => (
              <button type="button" key={a.id} onClick={() => oznaci(a)} title={a.opis}
                className={cx('press h-8 shrink-0 rounded-full px-3 text-[13px] text-ink-2 hover:bg-ink/[.04]', text.startsWith(`@${a.ime} `) && 'bg-ink/[.06] text-ink')}>
                @{a.ime} <span className="text-ink-3">· {a.uloga.toLowerCase()}</span>
              </button>
            ))}
          </div>
          <button disabled={!text.trim()} className="press grid size-9 shrink-0 place-items-center rounded-full bg-ink text-paper disabled:opacity-25" aria-label="Pošalji"><ArrowUp size={18} /></button>
        </div>
      </form>

      <div className="mt-4 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {prijedlozi.map((q) => (
          <button key={q} onClick={() => posalji(q)} className="press rounded-xl px-3 py-2.5 text-left text-[14px] text-ink-2 hover:bg-ink/[.04]">{q}</button>
        ))}
      </div>

      <div className="mt-auto pt-12">
        <div className="mb-2 flex items-center justify-between text-[12px] uppercase tracking-[0.14em] text-ink-3">
          <span>Danas</span><Link to="/danas" className="normal-case tracking-normal text-[13px] hover:text-ink">Cijeli dan <ArrowRight size={12} className="inline" /></Link>
        </div>
        <div className="grid grid-cols-1 divide-y divide-line rounded-2xl hairline bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <Link to="/studij" className="press flex items-start gap-3 p-4 hover:bg-ink/[.02]">
            <CalendarDays size={17} className="mt-0.5 shrink-0 text-ink-3" />
            <span className="min-w-0"><span className="block text-[12.5px] text-ink-3">{sutra ? 'Sutra prvo' : 'Sljedeće'}</span>
              <span className="block truncate text-[14.5px] font-medium">{(sljedece || sutra)?.naziv || 'Nema nastave'}</span>
              {(sljedece || sutra) && <span className="block text-[12.5px] text-ink-3">{(sljedece || sutra).od} · {(sljedece || sutra).dvorana}</span>}</span>
          </Link>
          <Link to="/kampus" className="press flex items-start gap-3 p-4 hover:bg-ink/[.02]">
            <Utensils size={17} className="mt-0.5 shrink-0 text-ink-3" />
            <span className="min-w-0"><span className="block text-[12.5px] text-ink-3">Menza</span>
              <span className="block text-[14.5px] font-medium">{me ? `${me.obroka.preostalo} obroka` : '—'}</span>
              <span className="block truncate text-[12.5px] text-ink-3">{home?.jelovnik?.find((j) => j.obrok === 'Ručak')?.jelo || 'jelovnik u Kampusu'}</span></span>
          </Link>
          <Link to="/studij?t=ispiti" className="press flex items-start gap-3 p-4 hover:bg-ink/[.02]">
            <GraduationCap size={17} className="mt-0.5 shrink-0 text-ink-3" />
            <span className="min-w-0"><span className="block text-[12.5px] text-ink-3">{ispit ? (dana <= 0 ? 'Ispit danas' : `Ispit za ${dana} ${dana === 1 ? 'dan' : 'dana'}`) : 'Ispiti'}</span>
              <span className="block truncate text-[14.5px] font-medium">{ispit?.naziv || 'Nema prijavljenih'}</span>
              {ispit && <span className="block text-[12.5px] text-ink-3">{ispit.prijavljen ? 'prijavljen' : 'nije prijavljen'}</span>}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
