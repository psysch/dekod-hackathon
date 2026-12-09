// Prijava: eduID e-mail ili JMBAG → jednokratni kod → aktivacija iskaznice na ovom uređaju.
// U produkciji prvi korak je preusmjeravanje na eduid.sum.ba (OIDC), a kod ne postoji.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Fingerprint, KeyRound, ShieldCheck, ScanLine, Building2, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, setToken } from '../lib/api';
import { activateWallet } from '../lib/wallet';
import { confirmBiometric, haptic } from '../lib/native';
import { Button, Mark, cx } from '../ui';

export default function Login({ onDone }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function start(e) {
    e?.preventDefault(); setErr(''); setBusy(true);
    try { const r = await api('/auth/start', { body: { email } }); setSent(r); setStep('code'); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  async function verify(c) {
    setErr(''); setBusy(true);
    try { const r = await api('/auth/verify', { body: { email: sent.email, code: c } }); setToken('student', r.token); setStep('wallet'); }
    catch (x) { setErr(x.message); setCode(''); } finally { setBusy(false); }
  }
  async function activate() {
    setErr('');
    if (!(await confirmBiometric('Aktiviraj studentsku iskaznicu'))) { setErr('Potvrda nije uspjela. Pokušaj ponovno.'); return; }
    setStep('activating');
    try { await Promise.all([activateWallet(), new Promise((r) => setTimeout(r, 1600))]); setStep('done'); haptic('success'); setTimeout(onDone, 1100); }
    catch (x) { setErr(x.message); setStep('wallet'); }
  }

  return (
    <div className="min-h-dvh grid lg:grid-cols-[1.05fr_1fr]">
      {/* lijevo: priča */}
      <section className="relative overflow-hidden bg-navy-900 text-white px-6 lg:px-14 pt-[max(env(safe-area-inset-top),28px)] pb-10 lg:py-14 flex flex-col">
        <div className="absolute -right-24 -top-24 size-[420px] rounded-full bg-navy-600/40 blur-3xl" />
        <div className="absolute right-10 top-24 size-20 bg-sum-red hidden lg:block" />
        <div className="relative flex items-center gap-2.5">
          <Mark size={30} />
          <span className="text-[17px] font-semibold tracking-[-0.02em]">Moj SUM</span>
          <span className="ml-2 text-[13px] text-white/50">Sveučilište u Mostaru</span>
        </div>
        <div className="relative mt-10 lg:mt-auto">
          <h1 className="display text-[44px] lg:text-[68px] leading-[0.98]">Cijeli studij.<br /><em className="text-[#9fc2e3]">U džepu.</em></h1>
          <p className="mt-5 max-w-[460px] text-[16px] lg:text-[18px] leading-relaxed text-white/70">
            Pitaj bilo što o studiju i Mostaru, a AI agent obavi papirologiju uz tvoju e-Punomoć. Iskaznica, raspored, ispiti i menza na jednom mjestu.
          </p>
          <div className="mt-8 hidden lg:grid grid-cols-3 gap-3 max-w-[560px]">
            {[[ShieldCheck, 'Dijeliš samo nužno', 'Menza vidi 2 od 11 podataka'], [Fingerprint, 'Bez lozinke', 'Otključavaš licem ili otiskom'], [KeyRound, 'Provjerljivo', 'Potpis sveučilišta, opoziv na lancu']].map(([I, t, s]) => (
              <div key={t} className="rounded-2xl bg-white/[.06] p-4 ring-1 ring-white/10">
                <I size={18} className="text-[#9fc2e3]" />
                <div className="mt-3 text-[14px] font-medium">{t}</div>
                <div className="mt-1 text-[12.5px] text-white/55 leading-snug">{s}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* desno: prijava */}
      <section className="flex flex-col px-6 lg:px-16 py-10 lg:py-14">
        <div className="w-full max-w-[400px] mx-auto my-auto">
          <AnimatePresence mode="wait">
            {step === 'email' && (
              <motion.form key="e" onSubmit={start} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <h2 className="text-[26px] font-semibold tracking-[-0.02em]">Prijava</h2>
                <p className="mt-1.5 text-[15px] text-ink-3">Sveučilišni e-mail (eduID) ili JMBAG.</p>
                <label className="mt-7 block">
                  <span className="sr-only">E-mail ili JMBAG</span>
                  <input autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ime.prezime@fsre.sum.ba" autoComplete="username" inputMode="email"
                    className="w-full h-14 rounded-2xl border border-line-2 bg-card px-4 text-[16px] outline-none focus:border-navy-600 focus:ring-4 focus:ring-navy-100 transition" />
                </label>
                {err && <p className="mt-3 text-[14px] text-bad">{err}</p>}
                <Button size="lg" className="mt-4 w-full" loading={busy} disabled={!email}>Nastavi <ArrowRight size={18} /></Button>
                <button type="button" onClick={() => setEmail('ana.kovac@fsre.sum.ba')} className="mt-4 w-full rounded-2xl border border-dashed border-line-2 px-4 py-3 text-left text-[13px] text-ink-3 hover:text-ink">
                  Demo račun: <span className="font-mono text-ink-2">ana.kovac@fsre.sum.ba</span> · brucošica, FSRE
                </button>
              </motion.form>
            )}

            {step === 'code' && (
              <motion.div key="c" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <h2 className="text-[26px] font-semibold tracking-[-0.02em]">Upiši kod</h2>
                <p className="mt-1.5 text-[15px] text-ink-3">Poslali smo 6 znamenki na <span className="text-ink">{sent.email}</span>.</p>
                <CodeInput value={code} onChange={(v) => { setCode(v); if (v.length === 6) verify(v); }} disabled={busy} />
                {sent.demoKod && (
                  <button onClick={() => { setCode(sent.demoKod); verify(sent.demoKod); }} className="mt-4 w-full rounded-2xl bg-warn-soft px-4 py-3 text-left text-[13px] text-warn">
                    Demo način · kod je <span className="font-mono font-semibold tracking-widest">{sent.demoKod}</span> (dodirni za unos)
                  </button>
                )}
                {err && <p className="mt-3 text-[14px] text-bad">{err}</p>}
                <button onClick={() => { setStep('email'); setCode(''); }} className="mt-6 text-[14px] text-ink-3 hover:text-ink">← Drugi e-mail</button>
              </motion.div>
            )}

            {(step === 'wallet' || step === 'activating' || step === 'done') && (
              <motion.div key="w" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                <div className="mx-auto grid size-28 place-items-center">
                  <motion.div className={cx('grid size-24 place-items-center rounded-[30px] border-[3px]', step === 'done' ? 'border-ok text-ok' : 'border-navy-700 text-navy-700')}
                    animate={step === 'activating' ? { scale: [1, 1.06, 1], boxShadow: ['0 0 0 0 rgba(0,67,121,.0)', '0 0 0 14px rgba(0,67,121,.08)', '0 0 0 0 rgba(0,67,121,0)'] } : {}}
                    transition={{ repeat: Infinity, duration: 1.2 }}>
                    {step === 'done' ? <ShieldCheck size={44} strokeWidth={1.6} /> : <ScanLine size={44} strokeWidth={1.6} />}
                  </motion.div>
                </div>
                <h2 className="mt-6 text-[26px] font-semibold tracking-[-0.02em]">{step === 'done' ? 'Iskaznica je tvoja.' : 'Aktiviraj iskaznicu'}</h2>
                <p className="mt-2 text-[15px] text-ink-3 leading-relaxed">
                  {step === 'done' ? 'Potpisalo ju je Sveučilište u Mostaru.' : step === 'activating' ? 'Stvaram tajni ključ na ovom uređaju…' : 'Na ovom mobitelu nastaje tajni ključ koji ga nikad ne napušta. Iskaznica se veže za njega, pa je screenshot bezvrijedan.'}
                </p>
                {step === 'wallet' && <Button size="lg" className="mt-7 w-full" onClick={activate}><Fingerprint size={19} /> Potvrdi licem ili otiskom</Button>}
                {err && <p className="mt-3 text-[14px] text-bad">{err}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="mt-10 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] text-ink-3">
          <Link to="/skener" className="inline-flex items-center gap-1.5 hover:text-ink"><ScanLine size={14} /> Skener (menza, knjižnica)</Link>
          <Link to="/referada" className="inline-flex items-center gap-1.5 hover:text-ink"><Building2 size={14} /> Referada</Link>
          <Link to="/hq" className="inline-flex items-center gap-1.5 hover:text-ink"><Users size={14} /> Tim Dekod HQ</Link>
          <Link to="/privatnost" className="hover:text-ink">Privatnost</Link>
        </div>
      </section>
    </div>
  );
}

function CodeInput({ value, onChange, disabled }) {
  const ref = useRef();
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className="relative mt-7" onClick={() => ref.current?.focus()}>
      <input ref={ref} value={value} disabled={disabled} inputMode="numeric" autoComplete="one-time-code" maxLength={6}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} className="absolute inset-0 opacity-0" aria-label="Kod" />
      <div className="grid grid-cols-6 gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={cx('grid h-14 place-items-center rounded-2xl border bg-card text-[22px] font-medium tabular transition', i === value.length ? 'border-navy-600 ring-4 ring-navy-100' : 'border-line-2')}>
            {value[i] || ''}
          </div>
        ))}
      </div>
    </div>
  );
}
