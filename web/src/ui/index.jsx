// UI komponente aplikacije Moj SUM. Svaki ekran gradi se od ovih dijelova — mijenjaj ih ovdje, ne po ekranima.
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

// ───────── znak ─────────
export function Mark({ size = 28, className }) {
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} className={className} aria-hidden>
      <rect width="512" height="512" rx="112" fill="var(--color-navy-700)" />
      <path d="M146 392V170l110 132 110-132v222" fill="none" stroke="#fff" strokeWidth="44" strokeLinejoin="round" strokeLinecap="round" />
      <rect x="352" y="84" width="76" height="76" fill="var(--color-sum-red)" />
    </svg>
  );
}
export function Wordmark({ className, text = 'Moj SUM' }) {
  return (
    <span className={cx('inline-flex items-center gap-2', className)}>
      <Mark size={26} />
      <span className="text-[17px] font-semibold tracking-[-0.02em]">{text}</span>
    </span>
  );
}

// ───────── gumbi ─────────
export function Button({ variant = 'primary', size = 'md', className, children, loading, ...p }) {
  const v = {
    primary: 'bg-navy-700 text-white hover:bg-navy-800 shadow-[0_1px_0_rgba(255,255,255,.15)_inset]',
    ink: 'bg-ink text-paper hover:opacity-90',
    ghost: 'bg-transparent text-ink hover:bg-ink/5',
    soft: 'bg-navy-50 text-navy-700 hover:bg-navy-100',
    line: 'bg-card text-ink border border-line-2 hover:bg-paper',
    danger: 'bg-bad-soft text-bad hover:brightness-95',
  }[variant];
  const s = { sm: 'h-9 px-3.5 text-[13px] rounded-xl', md: 'h-11 px-4 text-[15px] rounded-2xl', lg: 'h-14 px-6 text-[16px] rounded-2xl' }[size];
  return (
    <button className={cx('press inline-flex items-center justify-center gap-2 font-medium disabled:opacity-40 disabled:pointer-events-none', v, s, className)} {...p} disabled={loading || p.disabled}>
      {loading ? <Spinner /> : children}
    </button>
  );
}
export const Spinner = ({ className }) => <span className={cx('inline-block size-4 rounded-full border-2 border-current border-r-transparent animate-spin', className)} />;

// ───────── tekst i oznake ─────────
export const Eyebrow = ({ children, className }) => <div className={cx('eyebrow', className)}>{children}</div>;
export function Pill({ tone = 'neutral', children, className }) {
  const t = { neutral: 'bg-ink/[.05] text-ink-2', navy: 'bg-navy-50 text-navy-700', ok: 'bg-ok-soft text-ok', warn: 'bg-warn-soft text-warn', bad: 'bg-bad-soft text-bad' }[tone];
  return <span className={cx('inline-flex items-center gap-1 rounded-full px-2.5 h-6 text-[12px] font-medium whitespace-nowrap', t, className)}>{children}</span>;
}

// ───────── prsten napretka ─────────
export function Ring({ value, max, size = 56, stroke = 6, color = 'var(--color-navy-700)', children }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, pct = max ? Math.min(1, value / max) : 0;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--color-line)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - pct) }} transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

// ───────── segmentirani izbornik ─────────
export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx('relative inline-flex p-1 rounded-2xl bg-ink/[.05]', className)}>
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={cx('relative z-10 h-9 px-4 text-[14px] font-medium rounded-xl transition-colors', value === o.value ? 'text-ink' : 'text-ink-3')}>
          {value === o.value && <motion.span layoutId={'seg-' + options.map((x) => x.value).join()} className="absolute inset-0 -z-10 rounded-xl bg-card shadow-[0_1px_3px_rgba(0,0,0,.08)]" transition={{ type: 'spring', bounce: 0.15, duration: 0.45 }} />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ───────── donji list (sheet) ─────────
export function Sheet({ open, onClose, children, title, tall }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose?.();
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
          <motion.div className="absolute inset-0 bg-navy-950/45 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className={cx('relative w-full sm:max-w-[440px] bg-card rounded-t-[28px] sm:rounded-[28px] safe-b overflow-hidden', tall ? 'h-[92dvh] sm:h-auto sm:max-h-[86dvh]' : 'max-h-[92dvh]')}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 340 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.6 }} onDragEnd={(_, i) => i.offset.y > 120 && onClose?.()}>
            <div className="flex justify-center pt-2.5 pb-1"><span className="h-1.5 w-10 rounded-full bg-line-2" /></div>
            {title && (
              <div className="flex items-center justify-between px-5 pt-1 pb-3">
                <div className="text-[17px] font-semibold tracking-[-0.01em]">{title}</div>
                <button onClick={onClose} className="press grid size-8 place-items-center rounded-full bg-ink/[.06] text-ink-2" aria-label="Zatvori"><X size={16} /></button>
              </div>
            )}
            <div className="overflow-y-auto max-h-[calc(92dvh-60px)] no-scrollbar">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

// ───────── obavijesti (toast) ─────────
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((t) => {
    const id = Math.random();
    setItems((x) => [...x, { id, tone: 'navy', ...t }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), t.ms || 3600);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed left-0 right-0 top-0 z-[60] flex flex-col items-center gap-2 safe-t px-4 pointer-events-none">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} layout initial={{ y: -30, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -20, opacity: 0 }}
              className="pointer-events-auto flex items-center gap-3 rounded-2xl bg-ink text-paper pl-3 pr-4 py-3 shadow-[var(--shadow-float)] max-w-[420px] w-full">
              {t.icon && <span className={cx('grid size-8 place-items-center rounded-xl', t.tone === 'ok' ? 'bg-ok text-white' : t.tone === 'bad' ? 'bg-bad text-white' : 'bg-navy-600 text-white')}>{t.icon}</span>}
              <div className="min-w-0">
                <div className="text-[14px] font-medium leading-tight">{t.title}</div>
                {t.text && <div className="text-[13px] opacity-70 leading-snug mt-0.5">{t.text}</div>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

// ───────── razno ─────────
export const Skeleton = ({ className }) => <div className={cx('animate-pulse rounded-xl bg-ink/[.06]', className)} />;
export function SectionTitle({ children, action, className }) {
  return (
    <div className={cx('flex items-end justify-between mb-3 px-1', className)}>
      <h2 className="text-[13px] font-semibold uppercase tracking-[0.12em] text-ink-3">{children}</h2>
      {action}
    </div>
  );
}
export function Row({ icon, title, sub, right, onClick, className }) {
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={cx('flex w-full items-center gap-3 px-4 py-3.5 text-left', onClick && 'press hover:bg-ink/[.02]', className)}>
      {icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-medium leading-snug truncate">{title}</span>
        {sub && <span className="block text-[13px] text-ink-3 leading-snug mt-0.5">{sub}</span>}
      </span>
      {right}
    </C>
  );
}
export const Divider = () => <div className="h-px bg-line mx-4" />;

// ───────── datumi (hr) ─────────
const DANI = ['nedjelja', 'ponedjeljak', 'utorak', 'srijeda', 'četvrtak', 'petak', 'subota'];
const MJ = ['siječnja', 'veljače', 'ožujka', 'travnja', 'svibnja', 'lipnja', 'srpnja', 'kolovoza', 'rujna', 'listopada', 'studenoga', 'prosinca'];
export const DAN_KRATKO = ['Pon', 'Uto', 'Sri', 'Čet', 'Pet', 'Sub', 'Ned'];
export const fmtDate = (s, { day = false } = {}) => { const d = new Date(s); return `${day ? DANI[d.getDay()] + ', ' : ''}${d.getDate()}. ${MJ[d.getMonth()]}`; };
export const fmtShort = (s) => { const d = new Date(s); return `${d.getDate()}.${d.getMonth() + 1}.`; };
export const daysUntil = (s) => Math.ceil((new Date(s + 'T00:00:00') - new Date(new Date().toDateString())) / 864e5);
export const inDays = (n) => (n === 0 ? 'danas' : n === 1 ? 'sutra' : n < 0 ? `prije ${-n} d` : `za ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'dan' : 'dana'}`);
export function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Laku noć' : h < 11 ? 'Dobro jutro' : h < 18 ? 'Dobar dan' : 'Dobra večer';
}
export const todayLong = () => { const d = new Date(); return `${DANI[d.getDay()][0].toUpperCase() + DANI[d.getDay()].slice(1)}, ${d.getDate()}. ${MJ[d.getMonth()]}`; };

// ───────── dijalog potvrde / unosa (umjesto window.confirm/prompt, koje neki preglednici i aplikacije blokiraju) ─────────
const DialogCtx = createContext(null);
export const useDialog = () => useContext(DialogCtx);
export function DialogProvider({ children }) {
  const [d, setD] = useState(null);
  const [val, setVal] = useState('');
  const ask = useCallback((opts) => new Promise((resolve) => { setVal(opts.defaultValue || ''); setD({ ...opts, resolve }); }), []);
  const api = { confirm: (o) => ask({ kind: 'confirm', ...o }), prompt: (o) => ask({ kind: 'prompt', ...o }) };
  const close = (result) => { d?.resolve(result); setD(null); };
  return (
    <DialogCtx.Provider value={api}>
      {children}
      <Sheet open={!!d} onClose={() => close(d?.kind === 'prompt' ? null : false)} title={d?.title}>
        {d && (
          <form className="px-5 pb-6" onSubmit={(e) => { e.preventDefault(); close(d.kind === 'prompt' ? val.trim() || null : true); }}>
            {d.text && <p className="text-[15px] leading-relaxed text-ink-2">{d.text}</p>}
            {d.kind === 'prompt' && (
              <input autoFocus value={val} onChange={(e) => setVal(e.target.value)} placeholder={d.placeholder} maxLength={200}
                className="mt-4 w-full h-12 rounded-xl border border-line-2 bg-card px-4 text-[16px] outline-none focus:border-navy-600" />
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <Button type="button" variant="line" size="lg" onClick={() => close(d.kind === 'prompt' ? null : false)}>{d.cancel || 'Odustani'}</Button>
              <Button type="submit" size="lg" variant={d.danger ? 'danger' : 'primary'} className={d.danger ? 'bg-bad text-white hover:brightness-110' : ''} disabled={d.kind === 'prompt' && !val.trim()}>{d.ok || 'U redu'}</Button>
            </div>
          </form>
        )}
      </Sheet>
    </DialogCtx.Provider>
  );
}

// Današnji datum (YYYY-MM-DD) po vremenu u Mostaru, ne po UTC-u
export const todayYMD = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Sarajevo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
