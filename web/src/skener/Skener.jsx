// Skener: aplikacija za blagajnu menze, pult knjižnice i partnere. Kamera čita QR iz studentove aplikacije,
// a može se upisati i 6-znamenkasti kod. Provjeritelj vidi samo ono što njegov profil smije tražiti.
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import jsQR from 'jsqr';
import { Camera, CameraOff, Check, Keyboard, LogOut, ShieldAlert, X } from 'lucide-react';
import { api, getToken, setToken, store } from '../lib/api';
import { Button, Mark, cx } from '../ui';

export default function Skener() {
  const [device, setDevice] = useState(store.get('verifierDevice'));
  if (!getToken('verifier') || !device) return <DeviceLogin onDone={setDevice} />;
  return <Scanner device={device} onLogout={() => { api('/auth/logout', { body: {}, role: 'verifier' }).catch(() => {}); setToken('verifier', null); store.del('verifierDevice'); setDevice(null); }} />;
}

function DeviceLogin({ onDone }) {
  const [list, setList] = useState([]);
  const [sel, setSel] = useState(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { api('/auth/verifier-devices').then(setList); }, []);
  const DEMO = { 'menza-rodoc': '1111', knjiznica: '2222', kino: '3333', brucosijada: '4444', dogadjaj: '5555' };
  async function go(e) {
    e.preventDefault(); setErr('');
    try { const r = await api('/auth/verifier', { body: { deviceId: sel, pin } }); setToken('verifier', r.token); store.set('verifierDevice', r.device); onDone(r.device); }
    catch (x) { setErr(x.message); }
  }
  return (
    <div className="min-h-dvh bg-navy-950 text-white grid place-items-center px-6 py-10">
      <form onSubmit={go} className="w-full max-w-[420px]">
        <div className="flex items-center gap-2.5"><Mark size={30} /><span className="font-semibold tracking-[-0.02em] text-[17px]">Moj SUM</span><span className="text-white/50 text-[14px]">· skener</span></div>
        <h1 className="mt-8 display text-[40px] leading-none">Koji je ovo uređaj?</h1>
        <div className="mt-6 flex flex-col gap-2">
          {list.map((d) => (
            <button type="button" key={d.id} onClick={() => { setSel(d.id); setPin(DEMO[d.id] || ''); }}
              className={cx('press rounded-2xl px-4 py-3.5 text-left ring-1 transition', sel === d.id ? 'bg-white text-navy-950 ring-white' : 'bg-white/[.05] ring-white/10 hover:bg-white/10')}>
              <div className="text-[15px] font-medium">{d.naziv}</div><div className={cx('text-[13px]', sel === d.id ? 'text-navy-700' : 'text-white/50')}>{d.lokacija}</div>
            </button>
          ))}
        </div>
        {sel && (
          <>
            <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" placeholder="PIN uređaja" className="mt-4 w-full h-13 rounded-2xl bg-white/10 px-4 py-3.5 text-[16px] outline-none ring-1 ring-white/15 focus:ring-white/40" />
            <p className="mt-2 text-[12.5px] text-white/45">Demo PIN je upisan automatski.</p>
          </>
        )}
        {err && <p className="mt-3 text-[14px] text-red-300">{err}</p>}
        <Button size="lg" className="mt-5 w-full bg-white text-navy-950 hover:bg-white/90" disabled={!sel || !pin}>Pokreni skener</Button>
      </form>
    </div>
  );
}

function Scanner({ device, onLogout }) {
  const video = useRef(), canvas = useRef(), busy = useRef(false);
  const [cam, setCam] = useState('off');
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [count, setCount] = useState({ ok: 0, bad: 0 });

  const last = useRef({ key: '', at: 0 });
  async function check(payload) {
    if (busy.current) return;
    // isti QR koji student još drži ispred kamere: ne provjeravaj ponovno 10 s
    const key = payload.qr || payload.code;
    if (payload.qr && last.current.key === key && Date.now() - last.current.at < 10000) return;
    last.current = { key, at: Date.now() };
    busy.current = true;
    try {
      const r = await api('/verify', { body: payload, role: 'verifier' });
      setResult(r); setCount((c) => ({ ok: c.ok + (r.ok ? 1 : 0), bad: c.bad + (r.ok ? 0 : 1) }));
      navigator.vibrate?.(r.ok ? 60 : [80, 60, 80]);
    } catch (e) {
      if (e.status === 401) onLogout();
      setResult({ ok: false, steps: [{ ok: false, title: e.message }], revealed: [] });
    }
  }
  // Odmah spreman za sljedećeg studenta. Ponovno čitanje istog QR-a sprječava provjera "last" (10 s).
  const dismiss = () => { setResult(null); setCode(''); busy.current = false; };
  useEffect(() => { if (!result) return; const t = setTimeout(dismiss, result.ok ? 5000 : 8000); return () => clearTimeout(t); }, [result]);

  useEffect(() => {
    let stream, raf;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.current.srcObject = stream; await video.current.play(); setCam('on');
        const tick = () => {
          const v = video.current, c = canvas.current;
          if (v && c && v.readyState === 4 && !busy.current) {
            c.width = v.videoWidth; c.height = v.videoHeight;
            const ctx = c.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, c.width, c.height);
            const q = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            if (q?.data?.startsWith('DEKOD1:')) check({ qr: q.data });
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch { setCam('denied'); setManual(true); }
    })();
    return () => { cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  return (
    <div className="min-h-dvh bg-navy-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-5 safe-t pb-3">
        <div className="flex items-center gap-3">
          <Mark size={28} />
          <div className="leading-tight"><div className="text-[15px] font-medium">{device.naziv}</div><div className="text-[12.5px] text-white/50">Traži: {device.claims?.length} podatka · {device.svrha}</div></div>
        </div>
        <div className="flex items-center gap-4 text-[13px]">
          <span className="tabular text-emerald-300">✓ {count.ok}</span><span className="tabular text-red-300">✕ {count.bad}</span>
          <button onClick={onLogout} className="text-white/50 hover:text-white" aria-label="Odjava uređaja"><LogOut size={18} /></button>
        </div>
      </header>

      <div className="relative flex-1 grid place-items-center px-5">
        <div className="relative w-full max-w-[440px] aspect-square overflow-hidden rounded-[32px] bg-black ring-1 ring-white/10">
          <video ref={video} playsInline muted className={cx('absolute inset-0 size-full object-cover', cam !== 'on' && 'opacity-0')} />
          <canvas ref={canvas} className="hidden" />
          {cam === 'on' ? (
            <>
              <div className="absolute inset-10 rounded-3xl border-2 border-white/70" />
              <div className="scanline absolute left-10 right-10 top-10 h-0.5 bg-gradient-to-r from-transparent via-white to-transparent" style={{ '--h': 'calc(100% - 80px)' }} />
            </>
          ) : (
            <div className="absolute inset-0 grid place-items-center text-center px-8 text-white/60">
              <div>{cam === 'denied' ? <CameraOff size={34} className="mx-auto" /> : <Camera size={34} className="mx-auto" />}<p className="mt-3 text-[14px]">{cam === 'denied' ? 'Kamera nije dostupna. Upiši kod sa studentovog ekrana.' : 'Pokrećem kameru…'}</p></div>
            </div>
          )}
        </div>
      </div>

      <div className="px-5 pb-8 safe-b">
        <div className="mx-auto max-w-[440px]">
          {manual ? (
            <form onSubmit={(e) => { e.preventDefault(); code.length === 6 && check({ code }); }} className="flex gap-2">
              <input autoFocus value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="KOD"
                className="min-w-0 flex-1 h-14 rounded-2xl bg-white/10 px-5 font-mono text-[22px] tracking-[0.3em] outline-none ring-1 ring-white/15 focus:ring-white/40 placeholder:text-white/25" />
              <Button size="lg" className="bg-white text-navy-950 hover:bg-white/90" disabled={code.length !== 6}>Provjeri</Button>
            </form>
          ) : (
            <button onClick={() => setManual(true)} className="mx-auto flex items-center gap-2 text-[14px] text-white/60 hover:text-white"><Keyboard size={16} /> Upiši kod ručno</button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {result && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={dismiss}
            className={cx('fixed inset-0 z-50 flex flex-col overflow-y-auto px-6 safe-t pb-10', result.ok ? 'bg-[#0b3d2b]' : 'bg-[#3d0b10]')}>
            <div className="mx-auto w-full max-w-[460px] pt-10">
              <motion.div initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 11 }} className={cx('grid size-24 place-items-center rounded-full', result.ok ? 'bg-emerald-400 text-[#0b3d2b]' : 'bg-red-400 text-[#3d0b10]')}>
                {result.ok ? <Check size={50} strokeWidth={2.6} /> : <X size={50} strokeWidth={2.6} />}
              </motion.div>
              <div className="mt-6 display text-[54px] leading-none">{result.ok ? 'Odobreno' : 'Odbijeno'}</div>
              {result.posljedica && <div className="mt-3 text-[18px] text-emerald-200">{result.posljedica}</div>}
              {!result.ok && <div className="mt-3 text-[18px] text-red-200">{result.steps.find((s) => !s.ok)?.title}</div>}
              {result.revealed?.length > 0 && (
                <div className="mt-8 grid grid-cols-2 gap-2 [&>*]:min-w-0 [&>*]:break-words">
                  {result.revealed.map((r) => <div key={r.name} className="rounded-2xl bg-white/10 px-4 py-3"><div className="text-[12px] text-white/60">{r.label}</div><div className="text-[18px] font-medium">{r.value === true ? 'DA' : r.value === false ? 'NE' : r.value}</div></div>)}
                </div>
              )}
              {result.hidden > 0 && <div className="mt-3 text-[14px] text-white/60">Skriveno od vas: {result.hidden} podataka. Za {result.ms} ms, bez upita sveučilištu.</div>}
              <ul className="mt-8 flex flex-col gap-2">
                {result.steps.map((s, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }} className="flex items-start gap-3 text-[14px]">
                    <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', s.ok ? 'bg-emerald-400/90 text-[#0b3d2b]' : 'bg-red-400 text-[#3d0b10]')}>{s.ok ? <Check size={12} strokeWidth={3} /> : <ShieldAlert size={12} />}</span>
                    <span><span className="font-medium">{s.title}</span>{s.detail && <span className="block text-white/55 text-[12.5px]">{s.detail}</span>}</span>
                  </motion.li>
                ))}
              </ul>
              <div className="mt-10 text-center text-[13px] text-white/45">Dodirni za sljedećeg studenta</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
