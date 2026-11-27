// Date generale despre firmă. Câmpurile cu null nu apar pe site până nu sunt completate.

export const site = {
  url: "https://ambermob.ro",
  nume: "Amber",
  numeComplet: "Amber Creativity",
  numeLegal: "Amber Creativity SRL",
  oras: "București",
};

// Adresa completă a unei pagini. Pe hosting fiecare pagină e un folder, deci adresele se termină în „/”.
export function adresaPagina(cale) {
  return `${site.url}${cale.endsWith("/") ? cale : `${cale}/`}`;
}

// Date confirmate de Alex. Câmpurile cu null rămân TODO și nu apar pe site până nu sunt completate.
export const contact = {
  telefon: "+40 773 371 044", // vânzări
  whatsapp: "40773371044", // +40 773 371 044, în format internațional, fără + și fără spații (cum cere wa.me)
  email: "vanzari@ambermob.ro",
  adresaShowroom: { strada: "Șos. Colentina 447-449", localitate: "București", codPostal: "022633", reper: "Carrefour Colentina" },
  adresaFabrica: { strada: "Șos. Andronache nr. 183", sector: "Sector 2", localitate: "București", codPostal: null },
  program: null, // TODO: programul showroom-ului, ex. [{ zile: "Luni - Vineri", ore: "09:00 - 18:00" }], exact ca în Google Business
  googleBusiness: null, // TODO
  cui: null, // TODO
  social: {
    tiktok: null, // TODO
    instagram: null, // TODO
    facebook: null, // TODO
  },
};

// Rândul de sub adresa showroom-ului („Reper: Carrefour Colentina”), la fel peste tot.
export function reperText(a) {
  return a?.reper ? `Reper: ${a.reper}` : null;
}

export function adresaText(a) {
  return [a.strada, a.sector, a.localitate].filter(Boolean).join(", ");
}

// Formulări confirmate de Alex. Experiența e a echipei, nu vechimea firmei: fără an de înființare.
export const experienta = "peste 12 ani de experiență în producția de mobilier";

export function linkTelefon(telefon) {
  return `tel:${telefon.replace(/[^\d+]/g, "")}`;
}

// Mesajul precompletat din linkurile WhatsApp.
export const mesajWhatsapp = "Bună ziua, aș dori o ofertă pentru mobilă la comandă.";

export function linkWhatsapp(numar, mesaj = mesajWhatsapp) {
  return `https://wa.me/${numar}?text=${encodeURIComponent(mesaj)}`;
}

export const navigatie = [
  { href: "/proiecte", eticheta: "Proiecte" },
  { href: "/despre", eticheta: "Despre" },
  { href: "/contact", eticheta: "Contact" },
];
