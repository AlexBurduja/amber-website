"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Phone, WhatsappLogo } from "@phosphor-icons/react/dist/ssr";
import { linkTelefon, linkWhatsapp } from "@/lib/site";
import styles from "./CtaMobil.module.css";

// Butoanele fixe de pe mobil, în colțul din dreapta jos:
// - „Cere ofertă” și telefonul apar după primul ecran (pragul din layout);
// - WhatsApp stă mereu în colț, la capătul din dreapta, iar celelalte se așază în stânga lui.
// Toate se ascund lângă elementele marcate cu data-ascunde-cta (banda galbenă, subsolul), ca să
// nu acopere butoanele din ele, și pe /cerere-oferta, unde stau peste câmpurile formularului
// (acolo WhatsApp și telefonul sunt linkuri în pagină).
// Fără ascultători de scroll: doar IntersectionObserver.
export default function CtaMobil({ telefon, whatsapp }) {
  const pathname = usePathname();
  const [pestePrag, setPestePrag] = useState(false);
  const [ascunzatoare, setAscunzatoare] = useState(0);

  useEffect(() => {
    const prag = document.getElementById("prag-cta");
    if (!prag) return;
    const obsPrag = new IntersectionObserver(([e]) => setPestePrag(!e.isIntersecting));
    obsPrag.observe(prag);

    const vizibile = new Set();
    const obsAscunde = new IntersectionObserver((intrari) => {
      for (const e of intrari) {
        if (e.isIntersecting) vizibile.add(e.target);
        else vizibile.delete(e.target);
      }
      setAscunzatoare(vizibile.size);
    });
    document.querySelectorAll("[data-ascunde-cta]").forEach((el) => obsAscunde.observe(el));

    return () => {
      obsPrag.disconnect();
      obsAscunde.disconnect();
    };
  }, [pathname]);

  if (pathname?.replace(/\/$/, "") === "/cerere-oferta") return null;
  const liber = ascunzatoare === 0;
  const vizibilOferta = pestePrag && liber;

  return (
    <div id="cta-mobil" className={styles.bara}>
      <div className={styles.grup} data-vizibil={vizibilOferta ? "da" : undefined} inert={!vizibilOferta}>
        {telefon ? (
          <a href={linkTelefon(telefon)} className={styles.telefon} aria-label={`Sună la ${telefon}`}>
            <Phone size={22} aria-hidden="true" />
          </a>
        ) : null}
        <Link href="/cerere-oferta" className={styles.oferta}>
          Cere ofertă
        </Link>
      </div>
      {whatsapp ? (
        <a
          href={linkWhatsapp(whatsapp)}
          className={styles.whatsapp}
          data-vizibil={liber ? "da" : undefined}
          inert={!liber}
          aria-label="Scrie-ne pe WhatsApp"
          rel="noopener"
        >
          <WhatsappLogo size={24} weight="fill" aria-hidden="true" />
        </a>
      ) : null}
    </div>
  );
}
