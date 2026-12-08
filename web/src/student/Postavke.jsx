// Postavke: izgled (svijetlo/tamno/sustav), obavijesti, instalacija aplikacije, sigurnost, odjava.
import { useEffect, useState } from 'react';
import { Bell, Download, LogOut, Monitor, Moon, Share, ShieldCheck, Smartphone, Sun, Info, ChevronRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getTheme, setTheme } from '../lib/theme';
import { api } from '../lib/api';
import { canPrompt, isIOS, isStandalone, onInstallChange, promptInstall } from '../lib/install';
import { getCredential } from '../lib/wallet';
import { Button, Pill, SectionTitle, Sheet, cx, useDialog, useToast } from '../ui';
import { Avatar, Page, PageHeader, useStudent } from './StudentApp';

export default function Postavke() {
  const { me, logout } = useStudent();
  const [theme, setT] = useState(getTheme());
  const [, force] = useState(0);
  const [iosHelp, setIosHelp] = useState(false);
  const [notif, setNotif] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
  const toast = useToast();
  const dialog = useDialog();
  useEffect(() => onInstallChange(() => force((x) => x + 1)), []);
  const cred = getCredential();

  const pick = (t) => { setT(t); setTheme(t); };
  async function deleteData() {
    if (!(await dialog.confirm({ title: 'Obrisati podatke iz aplikacije?', text: 'Iskaznica se opoziva, a ključevi uređaja, napredak u vodiču i prijave se brišu. Podaci o studiju ostaju u sveučilišnim sustavima.', ok: 'Obriši', danger: true }))) return;
    try { await api('/me/delete', { body: { potvrda: 'OBRISI' } }); }
    catch (e) { if (e.status !== 401) { toast({ tone: 'bad', title: 'Brisanje nije uspjelo', text: 'Provjeri internet i pokušaj ponovno.' }); return; } }
    localStorage.clear();
    location.href = '/';
  }
  async function install() {
    if (canPrompt()) { if (await promptInstall()) toast({ tone: 'ok', title: 'Moj SUM je instaliran', text: 'Otvori ga s početnog zaslona.' }); }
    else setIosHelp(true);
  }
  async function askNotif() {
    if (typeof Notification === 'undefined') return;
    const p = await Notification.requestPermission();
    setNotif(p);
    if (p === 'granted') new Notification('Moj SUM', { body: 'Obavijesti su uključene. Javit ćemo ti rokove i provjere.', icon: '/icon-192.png' });
  }

  const THEMES = [{ id: 'system', label: 'Sustav', icon: Monitor }, { id: 'light', label: 'Svijetlo', icon: Sun }, { id: 'dark', label: 'Tamno', icon: Moon }];

  return (
    <>
      <PageHeader title="Postavke" />
      <Page className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-start">
        <div className="flex flex-col gap-6">
          {me && (
            <div className="card flex items-center gap-4 p-5">
              <Avatar me={me} size={56} />
              <div className="min-w-0">
                <div className="text-[18px] font-semibold tracking-[-0.01em]">{me.ime} {me.prezime}</div>
                <div className="text-[13.5px] text-ink-3 truncate">{me.email}</div>
                <div className="text-[13.5px] text-ink-3">{me.kratica} · {me.studij} · {me.godina}. godina</div>
              </div>
            </div>
          )}

          <section>
            <SectionTitle>Izgled</SectionTitle>
            <div className="grid grid-cols-3 gap-3">
              {THEMES.map((t) => (
                <button key={t.id} onClick={() => pick(t.id)} className={cx('press card flex flex-col items-center gap-2 py-5', theme === t.id && 'ring-2 ring-navy-600 border-transparent')}>
                  <t.icon size={22} className={theme === t.id ? 'text-navy-600' : 'text-ink-3'} />
                  <span className="text-[14px] font-medium">{t.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section>
            <SectionTitle>Aplikacija</SectionTitle>
            <div className="card divide-y divide-line">
              <Item icon={Smartphone} title={isStandalone() ? 'Moj SUM je instaliran' : 'Instaliraj Moj SUM'} sub={isStandalone() ? 'Otvoren kao aplikacija' : 'Na mobitel ili računalo, bez App Storea'}
                right={isStandalone() ? <Pill tone="ok">Instalirano</Pill> : <Button size="sm" onClick={install}><Download size={15} /> Instaliraj</Button>} />
              <Item icon={Bell} title="Obavijesti" sub="Rokovi, provjere iskaznice, nove obavijesti"
                right={notif === 'granted' ? <Pill tone="ok">Uključeno</Pill> : notif === 'denied' ? <Pill tone="bad">Blokirano</Pill> : notif === 'unsupported' ? <Pill>Nije podržano</Pill> : <Button size="sm" variant="soft" onClick={askNotif}>Uključi</Button>} />
              <Link to="/ai" className="press block"><Item icon={Sparkles} title="SUM AI pomoćnik" sub="Pitaj bilo što o aplikaciji i studiju" right={<ChevronRight size={18} className="text-ink-3" />} /></Link>
            </div>
          </section>
        </div>

        <div className="flex flex-col gap-6">
          <section>
            <SectionTitle>Sigurnost i privatnost</SectionTitle>
            <div className="card divide-y divide-line">
              <Item icon={ShieldCheck} title="Iskaznica" sub={cred ? 'Vezana za ključ ovog uređaja' : 'Nije aktivirana na ovom uređaju'} right={cred ? <Pill tone="ok">Aktivna</Pill> : <Pill>Nema</Pill>} />
              <Item icon={Info} title="Što dijelim" sub="Svaki put sam biraš. Provjeritelj vidi samo ono što njegova usluga treba." />
            </div>
            <p className="mt-2 px-1 text-[12.5px] text-ink-3 leading-relaxed">Izgubio si mobitel? Javi se referadi: iskaznica se opoziva u sekundi, a na novom mobitelu je ponovno aktiviraš.</p>
          </section>

          <section>
            <SectionTitle>O aplikaciji</SectionTitle>
            <div className="card divide-y divide-line">
              <Item title="Moj SUM · verzija 1.0" sub="Napravio tim Dekod · Hackathon by SUMIT 2026" />
            </div>
          </section>

          <Button variant="danger" size="lg" onClick={async () => (await dialog.confirm({ title: 'Odjaviti se?', text: 'Iskaznica će biti uklonjena s ovog uređaja. Kad se ponovno prijaviš, aktiviraš je jednim dodirom.', ok: 'Odjavi me', danger: true })) && logout()}><LogOut size={18} /> Odjava</Button>
          <div className="flex flex-col items-center gap-2 pb-4 text-[13px]">
            <Link to="/privatnost" className="text-ink-3 hover:text-ink">Pravila privatnosti</Link>
            <button onClick={deleteData} className="text-bad hover:underline">Obriši moje podatke iz aplikacije</button>
          </div>
        </div>
      </Page>

      <Sheet open={iosHelp} onClose={() => setIosHelp(false)} title="Instaliraj Moj SUM">
        <div className="px-5 pb-6 text-[15px] leading-relaxed">
          {isIOS() ? (
            <ol className="flex flex-col gap-4">
              <Step n={1}>U Safariju dodirni <Share size={16} className="inline -mt-1 text-navy-600" /> <b>Dijeli</b> (dolje na sredini).</Step>
              <Step n={2}>Odaberi <b>Dodaj na početni zaslon</b>.</Step>
              <Step n={3}>Dodirni <b>Dodaj</b>. Moj SUM je sada aplikacija s ikonom, preko cijelog ekrana.</Step>
            </ol>
          ) : (
            <ol className="flex flex-col gap-4">
              <Step n={1}>Android (Chrome): izbornik <b>⋮</b> → <b>Instaliraj aplikaciju</b>.</Step>
              <Step n={2}>Računalo (Chrome ili Edge): ikona za instalaciju u adresnoj traci, desno.</Step>
              <Step n={3}>Moj SUM se otvara u svom prozoru, kao svaka aplikacija.</Step>
            </ol>
          )}
        </div>
      </Sheet>
    </>
  );
}

function Item({ icon: I, title, sub, right }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      {I && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700"><I size={18} /></span>}
      <div className="min-w-0 flex-1"><div className="text-[15px] font-medium">{title}</div>{sub && <div className="text-[13px] text-ink-3 leading-snug">{sub}</div>}</div>
      {right}
    </div>
  );
}
const Step = ({ n, children }) => <li className="flex gap-3"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy-700 text-white text-[13px] font-semibold">{n}</span><span>{children}</span></li>;
