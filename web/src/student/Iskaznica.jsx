// Iskaznica: kartica kao u Apple Walletu + "Pokaži za…" → pristanak → QR koji vrijedi 2 minute.
import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import { BadgeCheck, BookOpen, Check, EyeOff, Fingerprint, Lock, PartyPopper, ShieldCheck, ShieldAlert, Ticket, Utensils, Award, Link2, Smartphone } from 'lucide-react';
import { api } from '../lib/api';
import { confirmBiometric, haptic } from '../lib/native';
import { activateWallet, getCredential, present, CLAIM_LABELS, fmtClaim } from '../lib/wallet';
import { Button, Mark, Pill, SectionTitle, Sheet, Spinner, cx, fmtDate, useToast } from '../ui';
import { Page, PageHeader, useStudent } from './StudentApp';

const PURPOSES = [
  { id: 'menza', label: 'Menza', icon: Utensils, sub: 'Subvencionirani obrok' },
  { id: 'knjiznica', label: 'Knjižnica', icon: BookOpen, sub: 'Posudba i čitaonica' },
  { id: 'popust', label: 'Popust', icon: Ticket, sub: 'Kino, prijevoz, partneri' },
  { id: 'dogadjaj', label: 'Događaj', icon: Award, sub: 'Potvrda o sudjelovanju' },
  { id: 'ulaz18', label: '18+', icon: PartyPopper, sub: 'Samo punoljetnost' },
];
const NEEDS = { menza: ['status_aktivan', 'pravo_subvencija'], knjiznica: ['ime', 'prezime', 'jmbag', 'status_aktivan'], popust: ['status_aktivan', 'mladji_od_26'], dogadjaj: ['status_aktivan', 'fakultet'], ulaz18: ['stariji_od_18'] };

export default function Iskaznica() {
  const { me, refresh } = useStudent();
  const [cred, setCred] = useState(getCredential());
  const [purpose, setPurpose] = useState(null);
  const [events, setEvents] = useState([]);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  useEffect(() => { api('/events').then(setEvents); }, []);

  const claims = useMemo(() => Object.fromEntries((cred?.disclosures || []).map((d) => [d.name, d.value])), [cred]);
  // iskaznica na ovom uređaju vrijedi samo ako je to ona koju server zna kao zadnju i nije opozvana
  const revoked = !!(cred && me && (!me.iskaznica || me.iskaznica.cred_hash !== cred.credHash || me.iskaznica.revoked));
  const badges = events.filter((e) => e.badge_ts);

  async function reactivate() {
    setBusy(true);
    try { setCred(await activateWallet()); await refresh(); toast({ tone: 'ok', title: 'Iskaznica je aktivna na ovom uređaju' }); }
    catch (e) { toast({ tone: 'bad', title: 'Aktivacija nije uspjela', text: e.message }); }
    finally { setBusy(false); }
  }

  return (
    <>
      <PageHeader title="Iskaznica" />
      <Page className="grid grid-cols-1 gap-6 lg:grid-cols-[440px_minmax(0,1fr)] lg:items-start">
        <div className="lg:sticky lg:top-8">
          {cred ? <IdCard claims={claims} revoked={revoked} me={me} /> : <EmptyCard onActivate={reactivate} busy={busy} />}
          {revoked && (
            <div className="mt-4 rounded-2xl bg-bad-soft p-4 text-bad">
              <div className="flex items-center gap-2 font-medium"><ShieldAlert size={17} /> Iskaznica je opozvana</div>
              <p className="mt-1 text-[14px] opacity-80">{me.iskaznica?.cred_hash === cred.credHash && me.iskaznica?.revoked_reason ? me.iskaznica.revoked_reason + '. ' : 'Iskaznica je aktivirana na drugom uređaju ili je opozvana. '}Aktiviraj je ponovno na ovom mobitelu.</p>
              <Button variant="danger" size="sm" className="mt-3 bg-bad text-white" onClick={reactivate} loading={busy}>Aktiviraj na ovom uređaju</Button>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {cred && !revoked && (
            <section>
              <SectionTitle>Pokaži za</SectionTitle>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PURPOSES.map((p) => (
                  <button key={p.id} onClick={() => setPurpose(p)} className="press card p-4 text-left hover:border-line-2">
                    <span className="grid size-10 place-items-center rounded-xl bg-navy-50 text-navy-700"><p.icon size={19} /></span>
                    <div className="mt-3 text-[15px] font-medium">{p.label}</div>
                    <div className="text-[12.5px] text-ink-3 leading-snug">{p.sub}</div>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <SectionTitle>Što je na iskaznici</SectionTitle>
            <div className="card divide-y divide-line">
              {Object.entries(CLAIM_LABELS).map(([k, l]) => (
                <div key={k} className="flex items-center justify-between px-4 py-3 text-[14.5px]">
                  <span className="text-ink-2">{l}</span>
                  <span className="flex items-center gap-2 font-medium">{k in claims ? fmtClaim(claims[k]) : '—'} <Lock size={13} className="text-ink-3" /></span>
                </div>
              ))}
            </div>
            <p className="mt-2 px-1 text-[13px] text-ink-3">Svaki podatak je zaključan zasebno. Otključavaš samo ono što netko stvarno treba.</p>
          </section>

          {badges.length > 0 && (
            <section>
              <SectionTitle>Potvrde o sudjelovanju</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {badges.map((b) => (
                  <div key={b.id} className="card p-4 flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ok-soft text-ok"><BadgeCheck size={20} /></span>
                    <div className="min-w-0"><div className="text-[15px] font-medium leading-snug">{b.naziv}</div><div className="text-[12.5px] text-ink-3">{fmtDate(b.datum)} · {b.organizator}</div><div className="mt-1 font-mono text-[11px] text-ink-3 truncate">#{b.badge_hash?.slice(0, 16)}</div></div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {cred && (
            <section>
              <SectionTitle>Sigurnost</SectionTitle>
              <div className="card divide-y divide-line text-[14px]">
                <div className="flex items-center gap-3 px-4 py-3"><Smartphone size={17} className="text-ink-3" /><span className="flex-1">Vezana za ovaj uređaj</span><Pill tone="ok">Ključ na uređaju</Pill></div>
                <div className="flex items-center gap-3 px-4 py-3"><ShieldCheck size={17} className="text-ink-3" /><span className="flex-1">Izdavatelj</span><span className="text-ink-2">{cred.issuer?.naziv}</span></div>
                <div className="flex items-center gap-3 px-4 py-3"><Link2 size={17} className="text-ink-3" /><span className="flex-1">Otisak iskaznice</span><span className="font-mono text-[12px] text-ink-3">{cred.credHash.slice(0, 14)}…</span></div>
              </div>
            </section>
          )}
        </div>
      </Page>

      <PresentSheet purpose={purpose} claims={claims} onClose={() => setPurpose(null)} />
    </>
  );
}

function IdCard({ claims, revoked, me }) {
  return (
    <motion.div initial={{ rotateX: 12, y: 20, opacity: 0 }} animate={{ rotateX: 0, y: 0, opacity: 1 }} transition={{ type: 'spring', damping: 20 }}
      className={cx('card-sheen relative aspect-[1.586] w-full overflow-hidden rounded-[22px] p-5 text-white shadow-[var(--shadow-float)]', revoked && 'grayscale opacity-70')} style={{ transformPerspective: 900 }}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <img src="/sum-znak.svg" alt="" className="size-8 rounded-md" />
          <div className="leading-tight"><div className="text-[11px] uppercase tracking-[0.16em] text-white/70">Sveučilište u Mostaru</div><div className="text-[13px] font-medium">Studentska iskaznica</div></div>
        </div>
        <span className="size-5 bg-sum-red" />
      </div>
      <div className="absolute bottom-5 left-5 right-5">
        <div className="display text-[28px] leading-none">{claims.ime} {claims.prezime}</div>
        <div className="mt-2 flex items-end justify-between gap-3">
          <div className="text-[12.5px] text-white/75 leading-snug">{me?.kratica} · {claims.studij} · {claims.godina_studija}. godina<br /><span className="font-mono tracking-wider">{claims.jmbag}</span></div>
          <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-medium', revoked ? 'bg-bad text-white' : 'bg-white/15')}>{revoked ? 'Opozvana' : <><Check size={12} /> Potpisano</>}</span>
        </div>
      </div>
    </motion.div>
  );
}

function EmptyCard({ onActivate, busy }) {
  return (
    <div className="aspect-[1.586] w-full rounded-[22px] border-2 border-dashed border-line-2 grid place-items-center text-center p-6">
      <div>
        <Mark size={36} className="mx-auto" />
        <div className="mt-3 text-[16px] font-medium">Iskaznica nije na ovom uređaju</div>
        <Button className="mt-4" onClick={onActivate} loading={busy}><Fingerprint size={17} /> Aktiviraj</Button>
      </div>
    </div>
  );
}

function PresentSheet({ purpose, claims, onClose }) {
  const [stage, setStage] = useState('consent');
  const [res, setRes] = useState(null);
  const [qr, setQr] = useState('');
  const [left, setLeft] = useState(120);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => { if (purpose) { setStage('consent'); setRes(null); setResult(null); setErr(''); } }, [purpose]);
  useEffect(() => {
    if (stage !== 'qr' || !res) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.round((res.expires - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [stage, res]);
  useEffect(() => {
    const h = (e) => { if (stage === 'qr') { setResult(e.detail); setStage('result'); haptic(e.detail.ok ? 'success' : 'error'); } };
    addEventListener('dekod:provjera', h);
    return () => removeEventListener('dekod:provjera', h);
  }, [stage]);

  if (!purpose) return <Sheet open={false} />;
  const need = NEEDS[purpose.id];
  const hidden = Object.keys(CLAIM_LABELS).filter((k) => !need.includes(k));

  async function share() {
    setErr('');
    if (!(await confirmBiometric(`Podijeli podatke: ${purpose.label}`))) { setErr('Potvrda nije uspjela.'); return; }
    setStage('auth');
    try {
      const [r] = await Promise.all([present(purpose.id), new Promise((x) => setTimeout(x, 900))]);
      setRes(r);
      setQr(await QRCode.toDataURL(r.qr, { margin: 1, width: 560, color: { dark: '#00162a', light: '#ffffff' }, errorCorrectionLevel: 'M' }));
      setStage('qr');
    } catch (x) { setErr(x.message); setStage('consent'); }
  }

  return (
    <Sheet open={!!purpose} onClose={onClose} title={stage === 'qr' ? purpose.label : stage === 'result' ? '' : `${purpose.label} traži`}>
      <div className="px-5 pb-6">
        <AnimatePresence mode="wait">
          {stage === 'consent' && (
            <motion.div key="c" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="rounded-2xl bg-ok-soft/60 p-1">
                {need.map((k) => (
                  <div key={k} className="flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px]">
                    <span className="flex items-center gap-2"><Check size={16} className="text-ok" /> {CLAIM_LABELS[k]}</span>
                    <span className="font-medium">{k in claims ? fmtClaim(claims[k]) : '—'}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-2 text-[13px] text-ink-3"><EyeOff size={14} /> Ostaje skriveno ({hidden.length})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {hidden.map((k) => <span key={k} className="rounded-full bg-ink/[.05] px-2.5 py-1 text-[12.5px] text-ink-3 line-through decoration-ink-3/40">{CLAIM_LABELS[k]}</span>)}
              </div>
              {err && <p className="mt-3 text-[14px] text-bad">{err}</p>}
              <Button size="lg" className="mt-6 w-full" onClick={share}><Fingerprint size={19} /> Podijeli licem</Button>
            </motion.div>
          )}
          {stage === 'auth' && (
            <motion.div key="a" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-10 grid place-items-center text-center">
              <motion.div animate={{ scale: [1, 1.08, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="grid size-20 place-items-center rounded-[26px] border-[3px] border-navy-700 text-navy-700"><Fingerprint size={36} /></motion.div>
              <div className="mt-4 text-[15px] text-ink-2">Potpisujem ključem uređaja…</div>
            </motion.div>
          )}
          {stage === 'qr' && res && (
            <motion.div key="q" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
              <div className="relative mx-auto w-full max-w-[300px] rounded-[22px] bg-white p-3 shadow-[var(--shadow-float)] ring-1 ring-line">
                <img src={qr} alt="QR kod za provjeru" className={cx('w-full', left === 0 && 'opacity-15 blur-[2px]')} />
                {left === 0 && <div className="absolute inset-0 grid place-items-center"><Button onClick={share}>Novi kod</Button></div>}
              </div>
              <div className="mt-4 font-mono text-[22px] tracking-[0.3em] font-medium">{res.code}</div>
              <div className="mt-1 text-[13px] text-ink-3">Pokaži blagajni · vrijedi još <span className="tabular text-ink">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span></div>
              <div className="mt-4 h-1 rounded-full bg-line overflow-hidden"><div className="h-full bg-navy-700 transition-[width] duration-300" style={{ width: `${(left / 120) * 100}%` }} /></div>
              <div className="mt-4 flex items-center justify-center gap-2 text-[13px] text-ink-3"><Spinner className="size-3" /> Čekam provjeru…</div>
            </motion.div>
          )}
          {stage === 'result' && result && (
            <motion.div key="r" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="py-6 text-center">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12 }}
                className={cx('mx-auto grid size-24 place-items-center rounded-full text-white', result.ok ? 'bg-ok' : 'bg-bad')}>
                {result.ok ? <Check size={46} strokeWidth={2.4} /> : <ShieldAlert size={42} />}
              </motion.div>
              <div className="mt-5 display text-[30px]">{result.ok ? 'Provjereno' : 'Odbijeno'}</div>
              <div className="mt-1 text-[15px] text-ink-3">{result.mjesto}</div>
              {result.posljedica && <div className="mt-4 inline-block rounded-full bg-ok-soft px-4 py-2 text-[14px] text-ok font-medium">{result.posljedica}</div>}
              <Button variant="soft" className="mt-7 w-full" onClick={onClose}>Gotovo</Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Sheet>
  );
}
