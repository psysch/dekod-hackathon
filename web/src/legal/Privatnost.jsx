// Pravila privatnosti (javna stranica, traže je App Store i Google Play). Adresa: /privatnost
import { Link } from 'react-router-dom';
import { Wordmark } from '../ui';

const S = ({ t, children }) => (
  <section className="mt-10">
    <h2 className="display text-[28px] leading-tight">{t}</h2>
    <div className="mt-3 flex flex-col gap-3 text-[16px] leading-relaxed text-ink-2">{children}</div>
  </section>
);

export default function Privatnost() {
  return (
    <div className="min-h-dvh px-5 py-10 lg:py-16">
      <article className="mx-auto max-w-[720px]">
        <Link to="/"><Wordmark /></Link>
        <h1 className="mt-10 display text-[46px] leading-none">Pravila privatnosti</h1>
        <p className="mt-3 text-[14px] text-ink-3">Moj SUM · verzija 1.0 · prosinac 2026.</p>

        <S t="Ukratko">
          <p>Moj SUM je aplikacija za studente Sveučilišta u Mostaru. Prikazuje tvoje sveučilišne podatke (raspored, ispite, ocjene) i digitalnu studentsku iskaznicu. Ne prodajemo podatke, ne prikazujemo oglase i ne pratimo te izvan aplikacije.</p>
        </S>

        <S t="Koje podatke koristimo">
          <p><b>Podaci o studiju</b> (ime, prezime, JMBAG, e-mail, sastavnica, studij, godina, datum rođenja, status, pravo na subvenciju) dolaze iz sveučilišnih sustava i služe samo za prikaz u aplikaciji i za tvoju iskaznicu.</p>
          <p><b>Ključ uređaja.</b> Pri aktivaciji iskaznice na tvom mobitelu nastaje tajni ključ. Privatni dio nikad ne napušta uređaj. Server zna samo javni dio.</p>
          <p><b>Zapisi provjera</b> (menza, knjižnica, partneri) sadrže samo mjesto, svrhu, vrijeme i ishod. Ne sadrže tvoje ime ni druge osobne podatke.</p>
          <p><b>SUM AI.</b> Pitanja koja postaviš šalju se na obradu pružatelju AI usluge samo da bi se dobio odgovor. Ne spremamo razgovore na serveru. Povijest razgovora ostaje samo na tvom uređaju.</p>
        </S>

        <S t="Što provjeritelj vidi">
          <p>Kad pokažeš iskaznicu, provjeritelj vidi samo podatke koje njegova usluga treba. Menza vidi samo "aktivan student" i "pravo na subvenciju". Partner s popustom vidi samo "aktivan student" i "mlađi od 26". Ti uvijek prije dijeljenja vidiš što će se podijeliti.</p>
        </S>

        <S t="Javni zapis (lanac)">
          <p>Na javnom zapisu nalazi se samo javni ključ sveučilišta i otisci (hashevi) opozvanih iskaznica. Iz otiska se ne može saznati tko je student niti bilo koji osobni podatak.</p>
        </S>

        <S t="Dozvole na mobitelu">
          <p><b>Face ID / otisak prsta:</b> potvrda da iskaznicu pokazuješ ti. Biometrijski podaci ostaju u sustavu tvog mobitela i aplikacija ih nikad ne vidi. <b>Obavijesti:</b> podsjetnici za prijavljene ispite. Obje dozvole možeš isključiti u postavkama mobitela.</p>
        </S>

        <S t="Tvoja prava i brisanje">
          <p>U aplikaciji: <b>Postavke → Obriši moje podatke iz aplikacije</b>. Time se opoziva iskaznica, brišu se ključevi uređaja, napredak u vodiču i sve prijave. Podaci o studiju ostaju u sveučilišnim sustavima, jer ih vodi Sveučilište, a ne aplikacija.</p>
          <p>Za uvid, ispravak ili brisanje podataka o studiju javi se referadi svoje sastavnice. Za sve ostalo: tim Dekod, hackathon@sum.ba.</p>
        </S>

        <S t="Sigurnost">
          <p>Sva komunikacija ide preko HTTPS-a. Iskaznica je digitalno potpisana ključem sveučilišta i vezana za tvoj uređaj. Prijave su ograničene brojem pokušaja, a sesije istječu.</p>
        </S>

        <p className="mt-12 text-[13px] text-ink-3">Voditelj obrade podataka o studiju je Sveučilište u Mostaru. Ova pravila su dio prototipa s Hackathona by SUMIT 2026 i bit će usklađena sa Sveučilištem prije javne objave.</p>
      </article>
    </div>
  );
}
