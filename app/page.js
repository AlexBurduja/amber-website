import Link from "next/link";
import Image from "@/components/Imagine";
import HeroImagini from "@/components/HeroImagini";
import Buton from "@/components/Buton";
import CardProiect from "@/components/CardProiect";
import RandProiecte from "@/components/RandProiecte";
import PerecheRandare from "@/components/PerecheRandare";
import CumLucram from "@/components/CumLucram";
import Fabrica from "@/components/Fabrica";
import ToataTara from "@/components/ToataTara";
import BandaOferta from "@/components/BandaOferta";
import { categorii } from "@/data/proiecte";
import { imagineDupaNumar, numarProiecte, perechi, proiectDupaSlug } from "@/lib/proiecte";
import styles from "./page.module.css";
import { og } from "@/lib/metadata";
import { sizesAcoperire } from "@/lib/sizes";

export const metadata = {
  title: { absolute: "Mobilă la comandă din fabrica proprie, București | Amber" },
  description:
    "Producător de mobilier la comandă: bucătării, dressinguri, dormitoare și living, făcute în fabrica noastră din București. Proiect 3D și montaj propriu.",
  alternates: { canonical: "/" },
  openGraph: og("/"),
};

// Trei poze reale, din trei camere diferite. Prima e imaginea principală a paginii (LCP).
const slideuriHero = [
  ["bucatarie-verde-salvie-peninsula-lamele", 1],
  ["perete-tv-alb-stejar-lamele", 1],
  ["dormitor-crem-tablie-capitonata", 1],
].map(([slug, nr]) => ({ slug, titlu: proiectDupaSlug(slug).titlu, imagine: imagineDupaNumar(slug, nr) }));

// Doar așezarea în mozaic; poza fiecărei categorii e câmpul `coperta` din data/proiecte.js.
const mozaic = [
  { categorie: "bucatarii", zona: "a" },
  { categorie: "dormitoare", zona: "b" },
  { categorie: "living", zona: "c" },
  { categorie: "hol", zona: "d" },
  { categorie: "baie", zona: "e" },
  { categorie: "dressinguri", zona: "f" },
  { categorie: "comercial", zona: "g" },
];

// Cu object-fit: cover, o poză mai lată decât caseta se afișează mai lată decât ea, deci `sizes`
// trebuie să dea lățimea pozei, nu a casetei. Pe desktop casetele au înălțime fixă: pentru poză
// rămân 680px în cea mare și 189px în cele mici, iar lățimea lor e cel mult 620px, respectiv 320px
// (vezi .mozaic în page.module.css). Sub 1024px casetele sunt mai late decât pozele.
function sizesCoperta(img, mare) {
  const [latimeCaseta, inaltimeCaseta] = mare ? [620, 680] : [320, 189];
  const desktop = Math.ceil(Math.max(latimeCaseta, (inaltimeCaseta * img.latime) / img.inaltime));
  return `(min-width: 1024px) ${desktop}px, ${mare ? "100vw" : "50vw"}`;
}

const proiecteAlese = [
  "bucatarie-verde-inchis-riflaj-insula",
  "casa-magnolia-paulesti",
  "dormitor-mansarda-dulapuri-crem",
  "camera-fetita-roz-pat-casuta",
  "baie-alba-blat-suspendat-oglinda",
  "dressing-birou-masa-machiaj",
];

// Doar perechile cu unghiuri apropiate (comparator: true în date), afișate cu slider.
const perechiAlese = [
  ["bucatarie-bej-mat-lemn-masiv", "Bucătărie bej"],
  ["bucatarie-cappuccino-lucios-alb", "Bucătărie cappuccino"],
  ["living-comoda-tv-alb-negru", "Living alb și negru"],
  ["bucatarie-gri-albastru-lamele-lemn", "Bucătărie gri-albastru"],
];

// Casetele pozelor din .detaliiGrila (page.module.css), pe desktop: [lățime, înălțime] fără textul de
// sub poză. „a” și „c” sunt cele înalte. Sub 1024px: „a” pe toată lățimea, restul câte două, la 4:3.
const caseteDetalii = { a: [305, 490], b: [630, 220], c: [305, 490], d: [305, 180], e: [305, 180] };

function sizesDetaliu(img, zona) {
  const [latime, inaltime] = caseteDetalii[zona];
  return sizesAcoperire(img, [
    ["(min-width: 1024px)", latime, latime / inaltime],
    ["", zona === "a" ? "100vw" : "50vw", 4 / 3],
  ]);
}

const detalii = [
  { zona: "a",slug: "masa-lemn-rasina-albastra", nr: 2, text: "Lemn masiv cu rășină turnată în golurile naturale." },
  { zona: "c", slug: "bucatarie-verde-inchis-riflaj-insula", nr: 4, text: "Front riflat verde, cu buton negru." },
  { zona: "b", slug: "camera-fetita-roz-biblioteca-cu-arcade", nr: 6, text: "Front riflat roz, cu butoni aurii.", pozitie: "50% 20%" },
  { zona: "d", slug: "dormitor-mansarda-impletitura-turcoaz", nr: 4, text: "Mască de calorifer cu panouri din împletitură." },
  { zona: "e", slug: "bucatarie-verde-menta-clasica", nr: 3, text: "Sertar verde mentă cu front cu ramă." },
];

export default function Acasa() {
  const perechiHome = perechiAlese.map(([slug, eticheta]) => {
    const proiect = proiectDupaSlug(slug);
    return { ...perechi(proiect)[0], proiect, eticheta };
  });

  return (
    <>
      <section className={`inchis ${styles.hero}`}>
        <div className={styles.heroText}>
          <h1>Mobilă la comandă, produsă în fabrica noastră</h1>
          <span className={styles.sertar} aria-hidden="true" />
          <p className={styles.heroSub}>
            Producător de mobilier la comandă, cu fabrică proprie în București. Proiectăm, producem
            și montăm cu echipa noastră. Lucrăm în toată țara.
          </p>
          <div className={styles.heroActiuni}>
            <Buton href="/cerere-oferta">Cere ofertă</Buton>
            <Link href="/proiecte" className={`link ${styles.heroLink}`}>
              Vezi proiectele
            </Link>
          </div>
        </div>
        <div className={styles.heroMedia}>
          <HeroImagini slideuri={slideuriHero} />
        </div>
      </section>

      <section className={styles.categorii} aria-labelledby="categorii-titlu">
        <div className="container">
          <h2 id="categorii-titlu">Ce facem</h2>
          <ul className={styles.mozaic}>
            {mozaic.map((m) => {
              const c = categorii.find((x) => x.slug === m.categorie);
              const img = imagineDupaNumar(...c.coperta);
              const n = numarProiecte(m.categorie);
              return (
                <li
                  key={m.categorie}
                  className={`${styles.celula} ${m.zona === "a" ? styles.celulaMare : ""}`}
                  style={{ gridArea: m.zona }}
                >
                  <Link href={c.pagina} className={styles.celulaLink}>
                    <div className={styles.celulaMedia}>
                      <Image
                        src={img.src}
                        alt=""
                        fill
                        sizes={sizesCoperta(img, m.zona === "a")}
                        className={styles.celulaImg}
                        style={{ objectPosition: c.copertaPozitie }}
                      />
                    </div>
                    <span className={styles.celulaText}>
                      <span className={styles.celulaNume}>{c.nume}</span>
                      <span className={styles.celulaNumar}>
                        {n} {n === 1 ? "proiect" : "proiecte"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <Fabrica cuLink />

      <section className={styles.proiecte} aria-labelledby="proiecte-titlu">
        <div className={`container ${styles.proiecteAntet}`}>
          <h2 id="proiecte-titlu">Proiecte realizate</h2>
          <Link href="/proiecte" className="link">
            Vezi proiectele
          </Link>
        </div>
        <RandProiecte eticheta="Proiecte realizate">
          {proiecteAlese.map((slug) => {
            const p = proiectDupaSlug(slug);
            return <CardProiect key={slug} proiect={p} mod="rand" />;
          })}
        </RandProiecte>
      </section>

      <PerecheRandare
        id="acasa"
        titlu="Randare și realizat"
        text="Înainte de producție primești proiectul 3D: randări și schițe pe care le validezi. Aici vezi câteva randări lângă mobila realizată după ele."
        perechi={perechiHome}
      />

      <CumLucram />

      <section className={styles.detalii} aria-labelledby="detalii-titlu">
        <div className="container">
          <h2 id="detalii-titlu">Detaliile se văd de aproape</h2>
          <p className={`text-lung ${styles.detaliiIntro}`}>
            Riflaj, împletitură, lemn masiv, fronturi cu ramă. Câteva detalii din proiectele
            realizate.
          </p>
          <ul className={styles.detaliiGrila}>
            {detalii.map((d) => {
              const img = imagineDupaNumar(d.slug, d.nr);
              const p = proiectDupaSlug(d.slug);
              return (
                <li key={d.slug} style={{ gridArea: d.zona }} className={styles.detaliu}>
                  <Link href={`/proiecte/${d.slug}`} className={styles.detaliuLink}>
                    <div className={styles.detaliuMedia}>
                      <Image
                        src={img.src}
                        alt={img.alt}
                        fill
                        sizes={sizesDetaliu(img, d.zona)}
                        className={styles.detaliuImg}
                        style={{ objectPosition: d.pozitie }}
                      />
                    </div>
                    <p className={styles.detaliuText}>
                      {d.text} <span className={styles.detaliuProiect}>Din proiectul: {p.titlu}</span>
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <ToataTara />

      <BandaOferta />
    </>
  );
}
