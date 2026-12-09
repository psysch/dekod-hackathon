// SUM AI: chat kao ChatGPT. Odgovor stiže u dijelovima (stream) sa /api/ai/chat.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUp, RotateCcw, Sparkles, Square, Send, ShieldCheck } from 'lucide-react';
import { API_BASE, api, getToken, store } from '../lib/api';
import { cx } from '../ui';
import { Page, PageHeader, useStudent } from './StudentApp';

const IDEJE = ['Treba mi potvrda o statusu studenta', 'Kako se prijaviti u studentski dom?', 'Gdje je referada FSRE?', 'Imam li pravo na stipendiju Grada Mostara?', 'Kako platim u menzi?', 'Kako zamrznuti godinu?'];

function Chip({ a }) {
  if (!a) return null;
  return <div className="mb-1.5 inline-flex items-center gap-1.5 text-[12px] text-ink-3"><span className="grid size-5 place-items-center rounded-full text-[10px] font-semibold text-white" style={{ background: a.boja }}>{a.ime[0]}</span>{a.id === 'vito' ? 'Vito' : <>Vito → <b className="font-medium text-ink-2">{a.ime}</b> · {a.uloga}</>}</div>;
}

// **podebljano** i novi redovi, bez HTML-a iz modela
function Rich({ text }) {
  return text.split('\n').map((line, i) => (
    <p key={i} className={cx(line.trim() === '' ? 'h-2' : 'leading-relaxed')}>
      {line.split(/(\*\*[^*]+\*\*)/g).map((part, j) => (part.startsWith('**') && part.endsWith('**') ? <b key={j} className="font-semibold">{part.slice(2, -2)}</b> : part))}
    </p>
  ));
}

export default function AI() {
  const { me } = useStudent();
  const nav = useNavigate();
  const [tim, setTim] = useState(null);
  useEffect(() => { api('/public/tim').then(setTim).catch(() => {}); }, []);
  useEffect(() => { const q = store.get('aiPrefill'); if (q) { store.set('aiPrefill', null); setTimeout(() => ask(q), 50); } }, []); // eslint-disable-line
  const godina = tim?.put?.godine?.[Math.min(Math.max((me?.godina || 1) - 1, 0), 4)];
  const ideje = godina ? [...IDEJE.slice(0, 3), ...godina.pitanja.slice(0, 3)] : IDEJE;
  const [msgs, setMsgs] = useState(() => store.get('aiChat') || []);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [online, setOnline] = useState(null);
  const abort = useRef(null);
  const end = useRef(null);
  const ta = useRef(null);

  useEffect(() => { api('/ai/status').then((r) => setOnline(r.ai)).catch(() => {}); }, []);
  useEffect(() => { store.set('aiChat', msgs.slice(-30)); end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs]);

  async function ask(q) {
    const text = (q ?? input).trim();
    if (!text || busy) return;
    setInput(''); if (ta.current) ta.current.style.height = '';
    const history = [...msgs, { role: 'user', content: text }];
    setMsgs([...history, { role: 'assistant', content: '' }]);
    setBusy(true);
    const ctrl = new AbortController(); abort.current = ctrl;
    try {
      const r = await fetch(API_BASE + '/api/ai/chat', { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + getToken('student') }, body: JSON.stringify({ messages: history }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.error || 'Greška'); }
      const reader = r.body.getReader(); const dec = new TextDecoder(); let buf = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split('\n\n'); buf = parts.pop();
        for (const p of parts) {
          const ev = /event: (\w+)/.exec(p)?.[1], data = /data: (.*)/.exec(p)?.[1];
          if (ev === 'agent' && data) { const a = JSON.parse(data); setMsgs((m) => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], agent: a }; return c; }); }
          if (ev === 'delta' && data) { const t = JSON.parse(data).text; setMsgs((m) => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], content: c[c.length - 1].content + t }; return c; }); }
          if (ev === 'error' && data) throw new Error(JSON.parse(data).message);
        }
      }
    } catch (e) {
      if (e.name !== 'AbortError') setMsgs((m) => { const c = [...m]; c[c.length - 1] = { role: 'assistant', content: e.message || 'Nešto je pošlo krivo.', error: true }; return c; });
    } finally { setBusy(false); abort.current = null; }
  }

  const empty = msgs.length === 0;
  return (
    <div className="flex min-h-[calc(100dvh-96px)] lg:min-h-dvh flex-col">
      <PageHeader title={<span className="inline-flex items-center gap-3">SUM <em className="text-navy-700">AI</em></span>}
        right={msgs.length > 0 && <button onClick={() => setMsgs([])} className="press mb-2 flex items-center gap-1.5 rounded-full px-3 h-9 text-[13px] text-ink-3 hover:text-ink hairline bg-card"><RotateCcw size={14} /> Novi razgovor</button>}>
        <p className="mt-2 text-[14px] text-ink-3">Pitaj bilo što o aplikaciji i studiju na SUM-u.</p>
      </PageHeader>

      <Page className="flex-1 w-full max-w-[820px]">
        {empty ? (
          <div className="pt-6 lg:pt-14">
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid size-14 place-items-center rounded-2xl bg-navy-700 text-white"><Sparkles size={26} /></motion.div>
            <div className="mt-5 display text-[30px] leading-tight">Bok{me ? `, ${me.ime}` : ''}. Kako ti mogu pomoći?</div>
            {tim && <div className="mt-4 flex flex-wrap gap-2">{tim.agenti.map((a) => (
              <span key={a.id} title={a.opis} className="inline-flex items-center gap-1.5 rounded-full bg-card hairline pl-1 pr-3 h-8 text-[12.5px]"><span className="grid size-6 place-items-center rounded-full text-[11px] font-semibold text-white" style={{ background: a.boja }}>{a.ime[0]}</span><b className="font-medium">{a.ime}</b><span className="text-ink-3">{a.uloga}</span></span>))}</div>}
            {godina && <p className="mt-4 text-[13.5px] text-ink-3">{godina.godina.toLowerCase()} · {godina.naslov}. Najčešća pitanja na tvojoj godini:</p>}
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ideje.map((q, i) => (
                <motion.button key={q} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }} onClick={() => ask(q)}
                  className="press card px-4 py-3.5 text-left text-[14.5px] hover:border-line-2">{q}</motion.button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5 pb-6">
            {msgs.map((m, i) => m.role === 'user' ? (
              <div key={i} className="self-end max-w-[85%] rounded-[22px] rounded-br-md bg-navy-700 px-4 py-2.5 text-[15px] text-white leading-relaxed">{m.content}</div>
            ) : (
              <div key={i} className="flex gap-3 max-w-full">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700"><Sparkles size={16} /></span>
                <div className={cx('min-w-0 text-[15px] text-ink', m.error && 'text-bad')}>
                  <Chip a={m.agent} />
                  {m.content ? <Rich text={m.content} /> : <span className="inline-flex gap-1 pt-2">{[0, 1, 2].map((d) => <motion.span key={d} className="size-1.5 rounded-full bg-ink-3" animate={{ opacity: [0.2, 1, 0.2] }} transition={{ repeat: Infinity, duration: 1, delay: d * 0.15 }} />)}</span>}
                  {m.agent?.akcija && m.content && !busy && (<>
                    <button onClick={() => { store.set('agentPrefill', m.agent.akcija.tekst); nav('/agent'); }} className="press mt-3 inline-flex items-center gap-2 rounded-full bg-navy-700 px-4 h-10 text-[14px] font-medium text-white"><Send size={15} /> Neka agent pošalje</button>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-ink-3"><ShieldCheck size={13} /> e-Punomoć samo za: {m.agent.akcija.naziv}</div></>)}
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
        )}
      </Page>

      <div className="sticky bottom-[84px] lg:bottom-0 z-30 px-4 lg:px-10 pb-3 lg:pb-8 pt-2 bg-gradient-to-t from-paper via-paper to-transparent">
        <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="max-w-[820px] flex items-end gap-2 rounded-[26px] bg-card p-2 pl-4 shadow-[var(--shadow-float)] hairline">
          <textarea ref={ta} value={input} rows={1} maxLength={2000} placeholder="Pitaj SUM AI…" aria-label="Pitanje za SUM AI"
            onChange={(e) => { setInput(e.target.value); e.target.style.height = ''; e.target.style.height = Math.min(e.target.scrollHeight, 160) + 'px'; }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(); } }}
            className="flex-1 resize-none bg-transparent py-2 text-[16px] outline-none placeholder:text-ink-3 max-h-40" />
          {busy ? (
            <button type="button" onClick={() => abort.current?.abort()} className="press grid size-10 shrink-0 place-items-center rounded-full bg-ink text-paper" aria-label="Zaustavi"><Square size={14} fill="currentColor" /></button>
          ) : (
            <button disabled={!input.trim()} className="press grid size-10 shrink-0 place-items-center rounded-full bg-navy-700 text-white disabled:opacity-30" aria-label="Pošalji"><ArrowUp size={19} /></button>
          )}
        </form>
        <p className="mt-2 text-center text-[11.5px] text-ink-3">SUM AI može pogriješiti. Važne rokove provjeri u referadi.</p>
      </div>
    </div>
  );
}
