// Karta Mostara za studente: fakulteti, referade, menza, dom, šalteri, zdravlje, promet.
// Google Maps ugradnja bez ključa + gumb "Upute" koji otvara navigaciju u Google Mapsu.
import { useEffect, useMemo, useState } from 'react';
import { Navigation, MapPin, ExternalLink, Clock, Phone } from 'lucide-react';
import { api } from '../lib/api';
import { Pill, Skeleton, cx } from '../ui';

const VRSTE = [
  ['sve', 'Sve'], ['fakultet', 'Fakulteti'], ['referada', 'Referade'], ['menza', 'Menza'], ['dom', 'Dom'], ['knjiznica', 'Knjižnica'],
  ['sluzba', 'Službe'], ['grad', 'Grad'], ['zdravlje', 'Zdravlje'], ['promet', 'Promet'], ['banka', 'Banke'], ['posta', 'Pošta'], ['ostalo', 'Ostalo'],
];
// Karta iz OpenStreetMap pločica (bez ključa i bez iframea): 3×3 pločice oko mjesta i pribadača točno na mjestu.
const Z = 16;
const ok = (v) => v && !/^(—|-|nije objavljeno.*)$/i.test(String(v).trim());
function tile(lat, lng) {
  const n = 2 ** Z, x = ((lng + 180) / 360) * n;
  const r = (lat * Math.PI) / 180, y = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n;
  return { tx: Math.floor(x), ty: Math.floor(y), px: (x % 1) * 256, py: (y % 1) * 256 };
}
function MapTiles({ p, h }) {
  if (!p.lat || !p.lng) return <div className="grid place-items-center bg-paper text-[14px] text-ink-3" style={{ height: h }}>Nema koordinata · otvori u Google Mapsu</div>;
  const { tx, ty, px, py } = tile(p.lat, p.lng);
  const cx0 = 256 + px, cy0 = 256 + py; // položaj mjesta unutar 768×768 mreže
  return (
    <div className="relative overflow-hidden bg-[#e8e4da]" style={{ height: h }}>
      <div className="absolute" style={{ width: 768, height: 768, left: `calc(50% - ${cx0}px)`, top: `calc(50% - ${cy0}px)` }}>
        {[-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => (
          <img key={dx + ':' + dy} alt="" draggable={false} src={`https://tile.openstreetmap.org/${Z}/${tx + dx}/${ty + dy}.png`} className="absolute select-none" style={{ width: 256, height: 256, left: (dx + 1) * 256, top: (dy + 1) * 256 }} />
        )))}
      </div>
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full">
        <MapPin size={40} className="drop-shadow-lg" fill="#e4232b" color="#fff" strokeWidth={1.5} />
      </div>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute bottom-1 right-2 rounded bg-white/80 px-1.5 text-[10px] text-[#333]">© OpenStreetMap</a>
    </div>
  );
}
const q = (p) => (p.lat && p.lng ? `${p.lat},${p.lng}` : encodeURIComponent(`${p.naziv}, ${p.adresa || ''}, Mostar`));

export default function Karta() {
  const [data, setData] = useState(null);
  const [vrsta, setVrsta] = useState('sve');
  const [sel, setSel] = useState(null);
  useEffect(() => { api('/public/tim').then((r) => { setData(r.mostar.mjesta || []); setSel((r.mostar.mjesta || [])[0] || null); }).catch(() => setData([])); }, []);
  const ima = useMemo(() => new Set((data || []).map((m) => m.vrsta)), [data]);
  const list = useMemo(() => (data || []).filter((m) => vrsta === 'sve' || m.vrsta === vrsta), [data, vrsta]);
  if (!data) return <Skeleton className="h-96" />;
  if (!data.length) return <p className="text-ink-3">Karta se puni podacima…</p>;
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start">
      <section className="lg:sticky lg:top-6">
        <div className="overflow-hidden rounded-xl3 hairline bg-card">
          {sel && <div className="lg:hidden"><MapTiles p={sel} h={300} /></div>}{sel && <div className="hidden lg:block"><MapTiles p={sel} h={480} /></div>}
          {sel && (
            <div className="p-4">
              <div className="flex items-center gap-2"><span className="text-[17px] font-semibold">{sel.naziv}</span>{sel.provjeriti && <Pill className="h-5 text-[11px]">provjeriti</Pill>}</div>
              <div className="mt-0.5 text-[13.5px] text-ink-3">{sel.adresa}</div>
              {sel.zasto && <div className="mt-2 text-[14px] text-ink-2">{sel.zasto}</div>}
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-3">
                {ok(sel.radnoVrijeme) && <span className="inline-flex items-center gap-1.5"><Clock size={13} /> {sel.radnoVrijeme}</span>}
                {ok(sel.kontakt) && <span className="inline-flex items-center gap-1.5"><Phone size={13} /> {sel.kontakt}</span>}
              </div>
              <div className="mt-3 flex gap-2">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${q(sel)}`} target="_blank" rel="noreferrer" className="press inline-flex h-10 items-center gap-2 rounded-full bg-navy-700 px-4 text-[14px] font-medium text-white"><Navigation size={15} /> Upute</a>
                <a href={`https://www.google.com/maps/search/?api=1&query=${q(sel)}`} target="_blank" rel="noreferrer" className="press inline-flex h-10 items-center gap-2 rounded-full hairline bg-card px-4 text-[14px]"><ExternalLink size={14} /> Google Maps</a>
              </div>
            </div>
          )}
        </div>
      </section>
      <section>
        <div className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto no-scrollbar px-1">
          {VRSTE.filter(([v]) => v === 'sve' || ima.has(v)).map(([v, l]) => (
            <button key={v} onClick={() => setVrsta(v)} className={cx('press h-8 shrink-0 rounded-full px-3 text-[13px]', vrsta === v ? 'bg-ink text-paper' : 'hairline bg-card text-ink-2')}>{l}</button>
          ))}
        </div>
        <div className="card divide-y divide-line">
          {list.map((p) => (
            <button key={p.id} onClick={() => { setSel(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className={cx('press flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-ink/[.02]', sel?.id === p.id && 'bg-navy-50')}>
              <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700"><MapPin size={15} /></span>
              <span className="min-w-0 flex-1"><span className="block text-[14.5px] font-medium leading-snug">{p.naziv}</span><span className="block text-[12.5px] text-ink-3">{p.adresa}</span></span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-ink-3">Podaci iz javnih izvora (sum.ba, mostar.ba, OpenStreetMap). „provjeriti“ znači da još nije potvrđeno.</p>
      </section>
    </div>
  );
}
