// `sizes` pentru pozele cu object-fit: cover. O poză mai lată decât caseta se desenează mai lată
// decât ea, iar browserul alege varianta după `sizes`: acolo trebuie lățimea pozei desenate.
//
// trepte: [[media, lățimea casetei, raportul casetei]], de la ecranul mare spre cel mic. Lățimea e
// un număr (px) sau un text în vw ("50vw"); media e "" la ultima treaptă. Raportul e lățime/înălțime.
// După schimbări de layout: npm run verifica-imagini.
export function sizesAcoperire(img, trepte) {
  return trepte
    .map(([media, latime, raport]) => {
      const factor = Math.max(1, img.latime / img.inaltime / raport);
      const valoare =
        typeof latime === "number"
          ? `${Math.ceil(latime * factor)}px`
          : `${Math.ceil(parseFloat(latime) * factor)}vw`;
      return media ? `${media} ${valoare}` : valoare;
    })
    .join(", ");
}
