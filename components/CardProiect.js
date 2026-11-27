import Link from "next/link";
import Image from "@/components/Imagine";
import { ViewTransition } from "react";
import CardMedia from "./CardMedia";
import Eticheta3D from "./Eticheta3D";
import { categorie } from "@/lib/proiecte";
import { sizesAcoperire } from "@/lib/sizes";
import styles from "./CardProiect.module.css";

export function numeTranzitie(slug) {
  return `proiect-${slug}`;
}

// Lățimea la care se desenează poza (vezi lib/sizes.js), după CardProiect.module.css și grilele care
// folosesc cardul: în grilă, cel mult 411px (3 coloane), apoi jumătate de ecran, la 4:3. În rândul de
// pe homepage, înălțimea e fixă (420px, 300px pe mobil), iar lățimea casetei vine din prima poză
// (`coperta`); a doua poză, dacă e mai îngustă, se întinde cât caseta.
function sizesCard(img, mod, coperta = img) {
  if (mod === "rand") {
    const raport = Math.max(img.latime / img.inaltime, coperta.latime / coperta.inaltime);
    return `(min-width: 768px) ${Math.ceil(420 * raport)}px, ${Math.ceil(300 * raport)}px`;
  }
  return sizesAcoperire(img, [
    ["(min-width: 1360px)", 411, 4 / 3],
    ["(min-width: 1024px)", "33vw", 4 / 3],
    ["", "50vw", 4 / 3],
  ]);
}

// mod "grila": raport fix 4:3, ca grilele să nu aibă goluri.
// mod "rand": înălțime fixă, lățimea urmează proporția pozei (rândul derulabil de pe homepage).
export default function CardProiect({
  proiect,
  imagine = proiect.imagini[0],
  mod = "grila",
  nivelTitlu = 3,
  arataCategoria = true,
  tranzitie = true,
}) {
  const Titlu = `h${nivelTitlu}`;
  const cat = categorie(proiect.categorie);
  const stilRand = mod === "rand" ? { "--raport": `${imagine.latime / imagine.inaltime}` } : undefined;
  // A doua poză pentru hover: următoarea poză reală după cea afișată (apoi de la început), ca
  // randările să nu apară fără etichetă.
  const pozitie = proiect.imagini.findIndex((i) => i.src === imagine.src);
  const secundara = [...proiect.imagini.slice(pozitie + 1), ...proiect.imagini.slice(0, pozitie)].find(
    (i) => i.tip === "foto_reala",
  );

  const img = (
    <Image
      src={imagine.src}
      alt={imagine.alt}
      fill
      sizes={sizesCard(imagine, mod)}
      className={styles.img}
    />
  );

  return (
    <article className={`${styles.card} ${styles[mod]}`} style={stilRand}>
      <Link href={`/proiecte/${proiect.slug}`} className={styles.link}>
        <CardMedia secundara={secundara} sizes={secundara && sizesCard(secundara, mod, imagine)}>
          {tranzitie ? (
            <ViewTransition name={numeTranzitie(proiect.slug)} share="morf" default="none">
              <div className={styles.cadruImg}>{img}</div>
            </ViewTransition>
          ) : (
            <div className={styles.cadruImg}>{img}</div>
          )}
          {imagine.tip === "randare" ? <Eticheta3D /> : null}
        </CardMedia>
        <div className={styles.text}>
          {arataCategoria && cat ? <p className={`eticheta ${styles.categorie}`}>{cat.nume}</p> : null}
          <Titlu className={styles.titlu}>{proiect.titlu}</Titlu>
        </div>
      </Link>
    </article>
  );
}
