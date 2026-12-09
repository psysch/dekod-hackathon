// Ljuska studentske aplikacije: prijava, navigacija (dolje na mobitelu, lijevo na računalu), uživo obavijesti.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { BookOpen, CalendarDays, Compass, CreditCard, House, LogOut, Megaphone, ShieldAlert, Utensils, CheckCircle2, XCircle, Sparkles, Settings, Bot } from 'lucide-react';
import { api, getToken, live, setToken, store } from '../lib/api';
import { isStandalone } from '../lib/install';
import { Wordmark, cx, useToast } from '../ui';
import Login from './Login';
import Danas from './Danas';
import Studij from './Studij';
import Iskaznica from './Iskaznica';
import Kampus from './Kampus';
import Vodic from './Vodic';
import Postavke from './Postavke';
import AI from './AI';
import Agent from './Agent';
import Put from './Put';
import Pocetna from './Pocetna';

const Ctx = createContext(null);
export const useStudent = () => useContext(Ctx);

const NAV = [
  { to: '/', label: 'Početna', icon: House },
  { to: '/studij', label: 'Studij', icon: CalendarDays },
  { to: '/iskaznica', label: 'Iskaznica', icon: CreditCard, center: true },
  { to: '/kampus', label: 'Kampus', icon: Utensils },
  { to: '/put', label: 'Moj put', icon: Compass },
];

export default function StudentApp() {
  const [me, setMe] = useState(null);
  const [authed, setAuthed] = useState(!!getToken('student'));
  const toast = useToast();
  const loc = useLocation();

  const navigate = useNavigate();
  // Lokalno čišćenje (i kod odjave i kad server kaže da sesija više ne vrijedi)
  const clearLocal = useCallback(() => { setToken('student', null); store.del('aiChat'); store.del('credential'); store.del('deviceKey'); setMe(null); setAuthed(false); navigate('/', { replace: true }); }, [navigate]);
  const refresh = useCallback(() => api('/me').then(setMe).catch(() => {}), []);
  useEffect(() => { if (authed) refresh(); }, [authed, refresh]);
  useEffect(() => {
    const h = (e) => { if (e.detail === 'student') { clearLocal(); toast({ tone: 'bad', title: 'Sesija je istekla', text: 'Prijavi se ponovno.' }); } };
    addEventListener('dekod:unauthorized', h);
    return () => removeEventListener('dekod:unauthorized', h);
  }, [clearLocal, toast]);

  useEffect(() => {
    if (!authed) return;
    return live('student', {
      provjera: (d) => {
        toast({ tone: d.ok ? 'ok' : 'bad', icon: d.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />, title: d.ok ? `Provjereno · ${d.mjesto}` : `Odbijeno · ${d.mjesto}`, text: d.posljedica || undefined });
        window.dispatchEvent(new CustomEvent('dekod:provjera', { detail: d }));
        refresh();
      },
      obavijest: (d) => toast({ icon: <Megaphone size={18} />, title: 'Nova obavijest', text: d.naslov }),
      opozvano: (d) => { toast({ tone: 'bad', icon: <ShieldAlert size={18} />, title: 'Iskaznica je opozvana', text: d.razlog || 'Javi se referadi' }); refresh(); },
    });
  }, [authed, refresh, toast]);

  const logout = () => { api('/auth/logout', { body: {} }).catch(() => {}); clearLocal(); };

  if (!authed) return <Login onDone={() => setAuthed(true)} />;

  return (
    <Ctx.Provider value={{ me, refresh, logout }}>
      <div className="min-h-dvh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
        {/* lijeva navigacija (računalo) */}
        <aside className="hidden lg:flex flex-col gap-1 sticky top-0 h-dvh border-r border-line px-4 py-6">
          <Wordmark className="px-2 mb-8" />
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cx('press flex items-center gap-3 h-11 px-3 rounded-xl text-[15px] font-medium', isActive ? 'bg-card text-ink shadow-[var(--shadow-card)] hairline' : 'text-ink-3 hover:text-ink')}>
              <n.icon size={19} strokeWidth={1.8} /> {n.label}
            </NavLink>
          ))}
          <div className="my-3 h-px bg-line mx-3" />
          {[{ to: '/ai', label: 'SUM AI', icon: Sparkles }, { to: '/agent', label: 'Moj agent', icon: Bot }, { to: '/postavke', label: 'Postavke', icon: Settings }].map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cx('press flex items-center gap-3 h-11 px-3 rounded-xl text-[15px] font-medium', isActive ? 'bg-card text-ink shadow-[var(--shadow-card)] hairline' : 'text-ink-3 hover:text-ink')}>
              <n.icon size={19} strokeWidth={1.8} /> {n.label}
            </NavLink>
          ))}
          <div className="mt-auto">
            {me && (
              <div className="flex items-center gap-3 px-2 py-3">
                <Avatar me={me} />
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-medium truncate">{me.ime} {me.prezime}</div>
                  <div className="text-[12px] text-ink-3 truncate">{me.kratica} · {me.godina}. godina</div>
                </div>
                <button onClick={logout} className="text-ink-3 hover:text-ink" title="Odjava"><LogOut size={17} /></button>
              </div>
            )}
          </div>
        </aside>

        <main className="relative min-w-0 pb-[96px] lg:pb-10">
          <InstallBanner />
          {/* Samo ulazna animacija po ekranu. (AnimatePresence "wait" je čuvao staru kopiju ekrana pa se tabovi
              poput Studij → Ispiti ponekad nisu osvježili.) */}
          <motion.div key={loc.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}>
              <Routes>
                <Route path="/" element={<Pocetna />} />
                <Route path="/danas" element={<Danas />} />
                <Route path="/studij" element={<Studij />} />
                <Route path="/iskaznica" element={<Iskaznica />} />
                <Route path="/kampus" element={<Kampus />} />
                <Route path="/vodic" element={<Vodic />} />
                <Route path="/put" element={<Put />} />
                <Route path="/ai" element={<AI />} />
                <Route path="/agent" element={<Agent />} />
                <Route path="/postavke" element={<Postavke />} />
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
          </motion.div>
        </main>

        {/* donja navigacija (mobitel) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 safe-b px-3 pt-2 bg-paper/80 backdrop-blur-xl border-t border-line">
          <div className="mx-auto grid max-w-[520px] grid-cols-5">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.to === '/'} className="press flex flex-col items-center gap-1 py-1">
                {({ isActive }) => n.center ? (
                  <>
                    <span className={cx('grid h-9 w-12 place-items-center rounded-2xl transition-colors', isActive ? 'bg-navy-700 text-white' : 'bg-navy-50 text-navy-700')}><n.icon size={20} strokeWidth={1.9} /></span>
                    <span className={cx('text-[11px] font-medium', isActive ? 'text-ink' : 'text-ink-3')}>{n.label}</span>
                  </>
                ) : (
                  <>
                    <span className="grid h-9 place-items-center"><n.icon size={22} strokeWidth={isActive ? 2.1 : 1.7} className={isActive ? 'text-ink' : 'text-ink-3'} /></span>
                    <span className={cx('text-[11px] font-medium', isActive ? 'text-ink' : 'text-ink-3')}>{n.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </Ctx.Provider>
  );
}

export function Avatar({ me, size = 36 }) {
  const init = me ? (me.ime[0] + me.prezime[0]).toUpperCase() : '';
  return <span className="grid shrink-0 place-items-center rounded-full bg-navy-700 text-white font-medium" style={{ width: size, height: size, fontSize: size * 0.38 }}>{init}</span>;
}

// Zaglavlje ekrana (mobitel): veliki serifni naslov, kao u Apple aplikacijama
export function PageHeader({ eyebrow, title, right, children }) {
  const { me } = useStudent();
  return (
    <header className="px-5 lg:px-10 pt-[max(env(safe-area-inset-top),20px)] lg:pt-10 pb-4 max-w-[1100px]">
      <div className="flex items-center justify-between lg:hidden mb-5">
        <Wordmark />
        <div className="flex items-center gap-2">
          <Link to="/agent" className="press grid size-9 place-items-center rounded-full bg-navy-50 text-navy-700" aria-label="Moj agent"><Bot size={17} /></Link>
          <Link to="/ai" className="press grid size-9 place-items-center rounded-full bg-navy-50 text-navy-700" aria-label="SUM AI"><Sparkles size={17} /></Link>
          <Link to="/postavke" aria-label="Postavke i profil"><Avatar me={me} size={34} /></Link>
        </div>
      </div>
      {eyebrow && <div className="text-[13px] text-ink-3 mb-1">{eyebrow}</div>}
      <div className="flex items-end justify-between gap-4">
        <h1 className="display text-[38px] lg:text-[46px] leading-[1.02]">{title}</h1>
        {right}
      </div>
      {children}
    </header>
  );
}
export const Page = ({ children, className }) => <div className={cx('px-4 lg:px-10 max-w-[1100px]', className)}>{children}</div>;
export { BookOpen };

function InstallBanner() {
  const [hide, setHide] = useState(() => isStandalone() || store.get('installDismissed'));
  const loc = useLocation();
  if (hide || loc.pathname !== '/') return null;
  return (
    <div className="lg:hidden mx-4 mt-[max(env(safe-area-inset-top),12px)] -mb-2 flex items-center gap-3 rounded-2xl bg-navy-700 px-4 py-3 text-white">
      <span className="text-[13.5px] leading-snug flex-1">Instaliraj Moj SUM na početni zaslon i otvaraj ga kao aplikaciju.</span>
      <Link to="/postavke" className="shrink-0 rounded-xl bg-white/15 px-3 py-1.5 text-[13px] font-medium">Kako?</Link>
      <button onClick={() => { store.set('installDismissed', true); setHide(true); }} className="shrink-0 text-white/70 text-[18px] leading-none" aria-label="Zatvori">×</button>
    </div>
  );
}
