// Verifică pe tot site-ul exportat (out/) dacă pozele încărcate sunt destul de mari pentru caseta
// în care apar. Rulare: npm run build, apoi npm run verifica-imagini.
//
// - Servește out/ local și ia toate paginile din out/sitemap.xml.
// - Fiecare pagină, la 3 ecrane, cu memoria cache goală: deschide listele („Arată mai multe”),
//   a doua poză de pe carduri și vizualizatorul pe tot ecranul, derulează vertical și orizontal.
// - Necesar = lățimea la care se desenează poza × densitatea ecranului. Cu object-fit: cover, poza
//   desenată poate fi mai lată decât caseta. Efectele de mărire (hover, zoom lent) nu se numără.
// - Încărcat = pixelii reali ai fișierului ales de browser (naturalWidth pe un <img> cu srcset
//   întoarce lățimea corectată cu densitatea, deci nu e bun aici).
// - Scrie capturi/raport-imagini.md. Cod de ieșire 1 dacă există probleme care se pot repara din cod.
//
// Pentru câteva pagini (raportul merge în consolă): node scripts/verifica-imagini.mjs /contact/ /despre/
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, join, normalize, sep } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { latimi } from "../lib/imagini.js";

const RADACINA = join(import.meta.dirname, "..");
const OUT = join(RADACINA, "out");
const RAPORT = join(RADACINA, "capturi", "raport-imagini.md");
const PRAG = 0.9;
const IN_PARALEL = 4;
const VARIANTA_MAXIMA = Math.max(...latimi);

const ecrane = [
  { nume: "1440 px, DPR 2", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  { nume: "1440 px, DPR 1", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { nume: "390 px, DPR 3", viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
];

// Componenta după clasele CSS Modules ale elementului și ale părinților lui (ex. „page.miniatura”).
// Prima regulă potrivită câștigă.
const componente = [
  [/^Galerie\./, "Vizualizator pe tot ecranul (components/Galerie.js)"],
  [/^CardProiect\.imgSecundara$/, "Card proiect: a doua poză, la hover (components/CardMedia.js)"],
  [/^CardProiect\.rand$/, "Card proiect în rândul de pe homepage (app/page.js)"],
  [/^CardProiect\./, "Card proiect în grilă (components/CardProiect.js)"],
  [/^HeroImagini\./, "Hero homepage (components/HeroImagini.js)"],
  [/^Comparator\./, "Comparator randare / realizat (components/Comparator.js)"],
  [/^PerecheRandare\./, "Pereche randare / realizat (components/PerecheRandare.js)"],
  [/^PaginaCategorie\.antetMedia$/, "Antet categorie (components/PaginaCategorie.js)"],
  [/^Fabrica\.model$/, "Fabrica: modele de frezare (components/Fabrica.js)"],
  [/^Fabrica\./, "Fabrica: poze din producție (components/Fabrica.js)"],
  [/^page\.principala$/, "Proiect: poza principală (app/proiecte/[slug]/page.js)"],
  [/^page\.miniatura$/, "Galerie proiect (app/proiecte/[slug]/page.js)"],
  [/^page\.celulaMedia$/, "Homepage: mozaicul „Ce facem” (app/page.js)"],
  [/^page\.detaliuMedia$/, "Homepage: detalii (app/page.js)"],
  [/^page\.randMedia$/, "Rând categorie (app/mobila-la-comanda/page.js)"],
  [/^page\.pozaShowroom$/, "Contact: poze showroom (app/contact/page.js)"],
  [/^page\.media$/, "Card ghid (app/ghiduri/page.js)"],
  [/^Subsol\./, "Subsol (components/Subsol.js)"],
  [/^Antet\./, "Antet (components/Antet.js)"],
];

function componenta(clase) {
  const gasita = componente.find(([tipar]) => clase.some((c) => tipar.test(c)));
  if (gasita) return gasita[1];
  return clase[0] ? `Altă componentă (${clase[0]})` : "Altă componentă";
}

// ---------- server ----------

const tipuri = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

async function raspunde(cerere, raspuns) {
  try {
    const cale = decodeURIComponent(new URL(cerere.url, "http://local").pathname);
    let fisier = normalize(join(OUT, cale));
    if (fisier !== OUT && !fisier.startsWith(OUT + sep)) throw new Error("în afara out/");
    if ((await stat(fisier)).isDirectory()) fisier = join(fisier, "index.html");
    const continut = await readFile(fisier);
    raspuns.writeHead(200, { "content-type": tipuri[extname(fisier).toLowerCase()] ?? "application/octet-stream" });
    raspuns.end(continut);
  } catch {
    raspuns.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    raspuns.end("404");
  }
}

// ---------- în pagină ----------

// Deschide tot ce ascunde poze și derulează pagina, ca pozele lazy să se încarce.
async function arataTot(page, mouse) {
  const maiMulte = page.getByRole("button", { name: "Arată mai multe" });
  for (let i = 0; i < 50 && (await maiMulte.count()); i++) await maiMulte.first().click();

  await page.evaluate(async (cuMouse) => {
    const pauza = (ms) => new Promise((r) => setTimeout(r, ms));
    document.documentElement.style.scrollBehavior = "auto";
    // A doua poză a cardurilor se montează la primul hover cu mouse-ul.
    if (cuMouse) {
      for (const el of document.querySelectorAll('[class*="CardProiect-module"][class$="__media"]')) {
        el.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
      }
    }
    for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.7) {
      scrollTo(0, y);
      await pauza(60);
    }
    scrollTo(0, document.documentElement.scrollHeight);
    await pauza(60);
    // Rândurile derulabile orizontal.
    for (const el of document.querySelectorAll("body *")) {
      if (el.scrollWidth <= el.clientWidth + 4 || !/auto|scroll/.test(getComputedStyle(el).overflowX)) continue;
      el.style.scrollSnapType = "none";
      el.style.scrollBehavior = "auto";
      el.scrollIntoView({ block: "center" });
      for (let x = 0; x < el.scrollWidth; x += el.clientWidth * 0.7) {
        el.scrollLeft = x;
        await pauza(80);
      }
      el.scrollLeft = el.scrollWidth;
      await pauza(80);
    }
  }, mouse);
}

async function asteaptaPozele(page, selector) {
  const gata = () =>
    page.waitForFunction(
      (s) => [...document.querySelectorAll(s)].every((i) => !i.getClientRects().length || (i.complete && i.currentSrc)),
      selector,
      { timeout: 10000 },
    );
  try {
    await gata();
  } catch {
    // A doua șansă: fiecare poză rămasă e adusă pe ecran.
    await page.evaluate(async (s) => {
      for (const i of document.querySelectorAll(s)) {
        if (i.complete && i.currentSrc) continue;
        i.scrollIntoView({ block: "center", inline: "center" });
        await new Promise((r) => setTimeout(r, 200));
      }
    }, selector);
    await gata().catch(() => {});
  }
}

function masoara(page, selector) {
  return page.evaluate(async (s) => {
    const rezultate = [];
    for (const img of document.querySelectorAll(s)) {
      // Fără casetă (display: none, [hidden], dialog închis) = nu se vede.
      if (!img.getClientRects().length) continue;
      const clase = [];
      for (let el = img; el && el !== document.body; el = el.parentElement) {
        for (const c of el.classList) {
          const m = c.match(/^(.+?)-module__.+__(.+)$/);
          if (m) clase.push(`${m[1]}.${m[2]}`);
        }
      }
      const stil = getComputedStyle(img);
      const latimeCaseta = img.clientWidth - parseFloat(stil.paddingLeft) - parseFloat(stil.paddingRight);
      const inaltimeCaseta = img.clientHeight - parseFloat(stil.paddingTop) - parseFloat(stil.paddingBottom);
      const adresa = img.currentSrc;
      let real = null;
      if (adresa && img.complete && img.naturalWidth) {
        const proba = new Image();
        proba.src = adresa;
        try {
          await proba.decode();
          real = { latime: proba.naturalWidth, inaltime: proba.naturalHeight };
        } catch {}
      }
      const fundal = stil.backgroundImage;
      rezultate.push({
        src: img.getAttribute("src") ?? "",
        incarcat: adresa ? new URL(adresa).pathname : "",
        sizes: img.parentElement?.querySelector("source")?.sizes || img.sizes || "",
        latimeCaseta,
        inaltimeCaseta,
        potrivire: stil.objectFit,
        completa: img.complete,
        stricata: Boolean(adresa) && img.complete && !img.naturalWidth,
        placeholder: adresa.startsWith("data:") || (!real && fundal.includes("data:")),
        real,
        clase,
      });
    }
    return rezultate;
  }, selector);
}

async function verificaPagina(browser, baza, cale, ecran) {
  const { nume, ...optiuni } = ecran;
  // Context nou la fiecare pagină: fără cache, browserul nu refolosește o variantă mai mare.
  const context = await browser.newContext({ ...optiuni, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    await page.route("**/*", (r) => (r.request().url().startsWith(baza) ? r.continue() : r.abort()));
    const erori = [];
    page.on("response", (r) => {
      if (r.request().resourceType() === "image" && r.status() >= 400) {
        erori.push({ incarcat: new URL(r.url()).pathname, motiv: `răspuns ${r.status()}` });
      }
    });

    const raspuns = await page.goto(baza + cale, { waitUntil: "networkidle" });
    if (!raspuns?.ok()) return { imagini: [], erori: [{ incarcat: cale, motiv: `pagina răspunde ${raspuns?.status()}` }] };
    // Pozele următoare din hero se montează la 1,2 s după încărcare.
    if (await page.locator('[class*="HeroImagini-module"]').count()) await page.waitForTimeout(1600);

    await arataTot(page, !optiuni.hasTouch);
    const inPagina = "img:not(dialog img)";
    await asteaptaPozele(page, inPagina);
    const imagini = await masoara(page, inPagina);

    const deschide = page.locator('button[aria-label^="Mărește imaginea"]');
    if (await deschide.count()) {
      const total = await deschide.count();
      await deschide.first().click();
      for (let i = 0; i < total; i++) {
        await asteaptaPozele(page, "dialog[open] img");
        imagini.push(...(await masoara(page, "dialog[open] img")));
        if (i < total - 1) await page.getByRole("button", { name: "Imaginea următoare" }).click();
      }
    }
    return { imagini, erori };
  } finally {
    await context.close();
  }
}

// ---------- evaluare ----------

const latimiSursa = new Map();

async function latimeSursa(src) {
  if (!latimiSursa.has(src)) {
    const fisier = join(OUT, decodeURIComponent(src.split("?")[0]));
    latimiSursa.set(src, existsSync(fisier) ? (await sharp(fisier).metadata()).width : null);
  }
  return latimiSursa.get(src);
}

// Întoarce problema unei poze afișate sau null.
async function evalueaza(img, dpr) {
  if (img.stricata) return { tip: "eroare", motiv: "imaginea nu se poate afișa" };
  if (img.placeholder) return { tip: "placeholder", motiv: "a rămas doar placeholderul" };
  if (!img.completa || !img.incarcat) return { tip: "neincarcata", motiv: "nu s-a încărcat" };
  if (/\.svg$/i.test(img.incarcat)) return null; // vectorial: clar la orice mărime
  if (!img.real) return { tip: "eroare", motiv: "fișierul ales nu se poate decoda" };

  const { latimeCaseta: l, inaltimeCaseta: h, real, potrivire } = img;
  if (l <= 1 || h <= 1) return null;
  const raport = real.latime / real.inaltime;
  let desenata = l;
  if (potrivire === "cover") desenata = Math.max(l, h * raport);
  if (potrivire === "contain") desenata = Math.min(l, h * raport);
  const necesar = Math.round(desenata * dpr);
  const procent = real.latime / necesar;
  if (procent >= PRAG) return null;

  // Dacă browserul a luat deja tot ce se poate obține din sursă, problema nu ține de cod.
  const sursa = await latimeSursa(img.src);
  const maxim = Math.min(sursa ?? VARIANTA_MAXIMA, VARIANTA_MAXIMA);
  return { tip: real.latime >= maxim - 2 ? "sursa" : "mica", necesar, desenata: Math.round(desenata), procent, sursa };
}

// ---------- raport ----------

const numeTip = {
  mica: "Poză încărcată prea mică (se repară din cod)",
  placeholder: "Doar placeholder",
  neincarcata: "Neîncărcată",
  eroare: "Eroare / 404",
  sursa: "Poza sursă e prea mică pentru casetă",
};

const procentText = (p) => `${Math.floor(p * 100)}%`;
const celula = (t) => String(t).replaceAll("|", "\\|");

function grupeaza(lista, cheie) {
  const grupuri = new Map();
  for (const x of lista) {
    const k = cheie(x);
    if (!grupuri.has(k)) grupuri.set(k, []);
    grupuri.get(k).push(x);
  }
  return grupuri;
}

function celMaiSlab(lista) {
  return lista.reduce((a, b) => ((b.procent ?? 0) < (a.procent ?? 0) ? b : a));
}

function raport({ pagini, afisari, perComponenta, probleme, secunde }) {
  const deReparat = probleme.filter((p) => p.tip !== "sursa");
  const dinSursa = probleme.filter((p) => p.tip === "sursa");
  const r = [
    "# Raport imagini",
    "",
    `Generat de \`npm run verifica-imagini\` la ${new Date().toLocaleString("ro-RO")}, în ${secunde} s.`,
    "",
    "## Pe scurt",
    "",
    `- **Pagini verificate:** ${pagini} (toate din sitemap), la ${ecrane.map((e) => e.nume).join("; ")}.`,
    `- **Afișări de imagini verificate:** ${afisari}.`,
    `- **Probleme de reparat din cod:** ${deReparat.length}.`,
    `- **Afișări limitate de poza sursă:** ${dinSursa.length} (${new Set(dinSursa.map((p) => p.src)).size} poze).`,
    `- **Prag:** problemă dacă poza încărcată are sub ${PRAG * 100}% din lățimea desenată × DPR.`,
    "",
    "| Tip | Afișări |",
    "| --- | ---: |",
    ...Object.entries(numeTip).map(([tip, nume]) => `| ${nume} | ${probleme.filter((p) => p.tip === tip).length} |`),
    "",
    "## Componente verificate",
    "",
    "| Componentă | Afișări | De reparat | Limitate de sursă |",
    "| --- | ---: | ---: | ---: |",
    ...[...perComponenta]
      .sort((a, b) => a[0].localeCompare(b[0], "ro"))
      .map(([nume, n]) => {
        const ale = probleme.filter((p) => p.componenta === nume);
        const sursa = ale.filter((p) => p.tip === "sursa").length;
        return `| ${nume} | ${n} | ${ale.length - sursa} | ${sursa} |`;
      }),
    "",
    "## Probleme de reparat, pe componentă",
    "",
  ];

  if (!deReparat.length) r.push("Niciuna.", "");
  for (const [nume, lista] of [...grupeaza(deReparat, (p) => p.componenta)].sort((a, b) => b[1].length - a[1].length)) {
    r.push(`### ${nume}`, "");
    r.push(`${lista.length} afișări, ${new Set(lista.map((p) => p.src || p.incarcat)).size} poze.`, "");
    for (const [cheie, grup] of grupeaza(lista, (p) => `${p.ecran}: ${numeTip[p.tip] ?? p.tip}`)) {
      const x = celMaiSlab(grup);
      r.push(`- **${cheie}** – ${grup.length} afișări. Exemplu: \`${x.pagina}\``);
      r.push(
        x.tip === "mica"
          ? `  - \`${x.incarcat}\`: încărcat ${x.real.latime}px, necesar ${x.necesar}px (${procentText(x.procent)}); caseta ${Math.round(x.latimeCaseta)}×${Math.round(x.inaltimeCaseta)}, poza desenată la ${x.desenata}px; sizes: \`${x.sizes}\``
          : `  - \`${x.incarcat || x.src}\`: ${x.motiv}`,
      );
    }
    r.push("");
  }

  r.push("## Poze sursă prea mici pentru caseta lor", "");
  if (!dinSursa.length) r.push("Niciuna.", "");
  else r.push(...pozeMici(dinSursa));
  return r.join("\n");
}

// O poză pe rând, cu cazul cel mai slab de pe fiecare ecran. Întâi cele care se văd și la DPR 1.
function pozeMici(dinSursa) {
  const poze = [...grupeaza(dinSursa, (p) => p.src).values()].map((lista) => {
    const peEcran = ecrane.map((e) => {
      const ale = lista.filter((p) => p.ecran === e.nume);
      return ale.length ? celMaiSlab(ale) : null;
    });
    return { lista, peEcran, slab: celMaiSlab(lista) };
  });
  const dpr1 = ecrane.findIndex((e) => e.deviceScaleFactor === 1);
  const grupe = [
    ["Se văd și pe un ecran obișnuit (DPR 1): de înlocuit întâi", poze.filter((p) => p.peEcran[dpr1])],
    ["Doar pe ecrane dense (DPR 2–3)", poze.filter((p) => !p.peEcran[dpr1])],
  ];
  const r = [
    "S-a încărcat cea mai mare variantă posibilă; codul nu mai are ce repara. Pozele nu se măresc artificial.",
    `Variantele se opresc la ${VARIANTA_MAXIMA}px. Pe fiecare ecran: acoperirea din necesar (și necesarul în px) în cazul cel mai slab; „ok” = suficientă.`,
    "",
  ];
  for (const [titlu, grup] of grupe) {
    r.push(`### ${titlu} – ${grup.length} poze`, "");
    if (!grup.length) continue;
    r.push(
      `| Poză | Lățime sursă | ${ecrane.map((e) => e.nume).join(" | ")} | Unde | Exemplu de pagină |`,
      `| --- | ---: | ${ecrane.map(() => "---:").join(" | ")} | --- | --- |`,
    );
    for (const { lista, peEcran, slab } of grup.sort((a, b) => a.slab.procent - b.slab.procent)) {
      const coloane = [
        `\`${slab.src}\``,
        `${slab.sursa}px`,
        ...peEcran.map((p) => (p ? `${procentText(p.procent)} (${p.necesar}px)` : "ok")),
        // Numele componentei, fără fișierul dintre paranteze.
        [...new Set(lista.map((p) => p.componenta.replace(/ \([^()]*\)$/, "")))].join("; "),
        `\`${slab.pagina}\``,
      ];
      r.push(`| ${coloane.map(celula).join(" | ")} |`);
    }
    r.push("");
  }
  return r;
}

// ---------- rulare ----------

if (!existsSync(join(OUT, "sitemap.xml"))) {
  console.error("Lipsește out/sitemap.xml. Rulează întâi `npm run build`.");
  process.exit(1);
}
const toate = [...(await readFile(join(OUT, "sitemap.xml"), "utf8")).matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname,
);
const alese = process.argv.slice(2);
const pagini = alese.length ? alese : toate;
if (!pagini.length) {
  console.error("Nu am găsit pagini în sitemap.");
  process.exit(1);
}

const server = createServer(raspunde);
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const baza = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: "chrome" });

const probleme = [];
const perComponenta = new Map();
let afisari = 0;
let facute = 0;
const start = Date.now();
const sarcini = ecrane.flatMap((ecran) => pagini.map((pagina) => ({ ecran, pagina })));
let urmatoarea = 0;

async function lucreaza() {
  while (urmatoarea < sarcini.length) {
    const { ecran, pagina } = sarcini[urmatoarea++];
    let rezultat;
    try {
      rezultat = await verificaPagina(browser, baza, pagina, ecran);
    } catch (e) {
      rezultat = { imagini: [], erori: [{ incarcat: pagina, motiv: `verificarea a eșuat: ${e.message.split("\n")[0]}` }] };
    }
    const comune = { pagina, ecran: ecran.nume };
    for (const e of rezultat.erori) {
      probleme.push({ ...comune, ...e, src: e.incarcat, tip: "eroare", componenta: "Cereri de imagini și pagini" });
    }
    for (const img of rezultat.imagini) {
      const nume = componenta(img.clase);
      afisari++;
      perComponenta.set(nume, (perComponenta.get(nume) ?? 0) + 1);
      const problema = await evalueaza(img, ecran.deviceScaleFactor);
      if (problema) probleme.push({ ...comune, ...img, ...problema, componenta: nume });
    }
    if (++facute % 50 === 0 || facute === sarcini.length) console.log(`${facute}/${sarcini.length} verificări`);
  }
}

try {
  await Promise.all(Array.from({ length: IN_PARALEL }, lucreaza));
} finally {
  await browser.close();
  server.close();
}

// Aceeași ordine la fiecare rulare, indiferent ce pagină a terminat prima.
probleme.sort((a, b) => a.pagina.localeCompare(b.pagina) || a.ecran.localeCompare(b.ecran));
const text = raport({
  pagini: pagini.length,
  afisari,
  perComponenta,
  probleme,
  secunde: Math.round((Date.now() - start) / 1000),
});
if (alese.length) console.log(text);
else {
  await mkdir(join(RADACINA, "capturi"), { recursive: true });
  await writeFile(RAPORT, text);
  console.log(`Raport: ${RAPORT}`);
}
const deReparat = probleme.filter((p) => p.tip !== "sursa").length;
console.log(`De reparat: ${deReparat}. Limitate de sursă: ${probleme.length - deReparat}.`);
process.exitCode = deReparat ? 1 : 0;
