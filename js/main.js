// StayBaran v2 – Seitenlogik (Erlebnis-Hero, Einblendungen, Stil & Budget, Bauphasen, Vergleich, Formular)
import { KATALOG } from "./katalog.js";

const ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);
const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* Uhr Bochum */
const uhr = $("#uhr");
const tick = () => uhr.textContent = new Date().toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
tick(); setInterval(tick, 10000);

/* Einblenden beim Scrollen */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .15 });

document.querySelectorAll(".reveal, .lines, .words").forEach((el) => io.observe(el));

/* Kopfzeile wird beim Scrollen fest */
const top = $("#top");
addEventListener("scroll", () => top.classList.toggle("solid", scrollY > innerHeight * .8), { passive: true });

/* 1) Hero-Video: Quelle nach Bildschirmbreite; bei weniger Bewegung oder Datensparmodus nur das Standbild */
const hv = $("#hv"), hvKnopf = $("#hv-knopf");
if (!ruhig && !navigator.connection?.saveData) {
  const gross = innerWidth >= 1200;
  hv.innerHTML = (gross ? '<source src="media/rundgang_1080.mp4" type="video/mp4">' : "") +
    '<source src="media/rundgang_720.webm" type="video/webm"><source src="media/rundgang_720.mp4" type="video/mp4">';
  hv.autoplay = true; hv.load(); hv.play().catch(() => {});
  hvKnopf.hidden = false;
  hvKnopf.onclick = () => { hv.paused ? hv.play() : hv.pause(); };
  hv.onplay = hv.onpause = () => {
    hvKnopf.setAttribute("aria-label", hv.paused ? "Video abspielen" : "Video pausieren");
    hvKnopf.firstChild.textContent = hv.paused ? "▶" : "❚❚";
  };
}
// Kopfzeile über dem Video transparent mit hellem Logo, danach wie bisher hell
const heroH = () => $("#home").offsetHeight - 80;
const kopf = () => top.classList.toggle("auf-video", scrollY < heroH());
addEventListener("scroll", kopf, { passive: true }); kopf();

/* 3) Stil & Budget (Logik wie katalog/einrichten.py) */
export const MENGE = { sofa: 1, esstisch: 1, stuhl: 4, couchtisch: 1, tv_board: 1, stehlampe: 1, bett: 1, nachttisch: 2, kleiderschrank: 1, teppich: 1 };
const NAMEN = { sofa: "Sofa", esstisch: "Esstisch", stuhl: "Stühle", couchtisch: "Couchtisch", tv_board: "TV-Board", stehlampe: "Stehlampe", bett: "Bett", nachttisch: "Nachttische", kleiderschrank: "Kleiderschrank", teppich: "Teppich" };
export function auswahl(stil, budget) {
  const wahl = {};
  for (const k in MENGE) { const o = KATALOG.filter((p) => p.kategorie === k); if (o.length) wahl[k] = o.find((p) => p.stil === stil) || o.reduce((a, b) => a.preis_eur < b.preis_eur ? a : b); }
  const summe = () => Object.entries(wahl).reduce((s, [k, p]) => s + p.preis_eur * MENGE[k], 0);
  // ueber Budget: teuerste Posten gegen die guenstigste Alternative tauschen
  for (const k of Object.keys(wahl).sort((a, b) => wahl[b].preis_eur * MENGE[b] - wahl[a].preis_eur * MENGE[a])) {
    if (summe() <= budget) break;
    wahl[k] = KATALOG.filter((p) => p.kategorie === k).reduce((a, b) => a.preis_eur < b.preis_eur ? a : b);
  }
  return { wahl, summe: summe() };
}
console.assert(auswahl("modern", 1e6).wahl.sofa.stil === "modern", "Stilwahl");
console.assert(auswahl("modern", 1000).summe === Object.keys(MENGE).reduce((s, k) => s + Math.min(...KATALOG.filter(p => p.kategorie === k).map(p => p.preis_eur)) * MENGE[k], 0), "Budget-Tausch");

// Budget auf die Möbel verteilen: Anteile nach den Beispielpreisen des Stils, auf 10 € gerundet, Summe = Budget
export function aufteilen(wahl, budget) {
  const ks = Object.keys(wahl), basis = ks.reduce((s, k) => s + wahl[k].preis_eur * MENGE[k], 0), b = {};
  let rest = budget;
  ks.forEach((k, i) => { b[k] = i === ks.length - 1 ? rest : Math.round(budget * wahl[k].preis_eur * MENGE[k] / basis / 10) * 10; rest -= b[k]; });
  return b;
}
console.assert(Object.values(aufteilen(auswahl("modern", 5000).wahl, 5000)).reduce((a, c) => a + c, 0) === 5000, "Aufteilung");

const STIMMUNG = { skandinavisch: "Skandinavisch – hell, ruhig, aufgeräumt.", modern: "Modern – klar, dunkel, elegant.",
  landhaus: "Landhaus – warm, natürlich, zum Ankommen.", industrial: "Industrial – kernig, ehrlich, mit Charakter." };
const state = { stil: "skandinavisch", budget: 5000, wahl: {}, horcher: [] };
function aktualisieren() {
  const { wahl, summe } = auswahl(state.stil, state.budget);
  state.wahl = wahl;
  state.betrag = aufteilen(wahl, state.budget);
  $("#stil-stimmung").textContent = STIMMUNG[state.stil];
  $("#budget-out").textContent = eur.format(state.budget);
  $("#liste").innerHTML = Object.keys(wahl).map((k) => `<li><span>${MENGE[k] > 1 ? MENGE[k] + "× " : ""}${NAMEN[k]}</span><span>${eur.format(state.betrag[k])}</span></li>`).join("");
  $("#summe").textContent = eur.format(state.budget);
  $("#summe-status").innerHTML = '<span class="ok">Beispiel-Aufteilung</span>';
  state.horcher.forEach((f) => f(state));
}
document.querySelectorAll(".stile button").forEach((b) => b.onclick = () => {
  state.stil = b.dataset.stil;
  document.querySelectorAll(".stile button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  aktualisieren();
});
$("#budget").oninput = (e) => { state.budget = +e.target.value; aktualisieren(); };
$("#uebernehmen").onclick = () => {
  $("#f-stil").value = state.stil[0].toUpperCase() + state.stil.slice(1);
  $("#f-nachricht").value = `Interesse an Einrichtung + Umsetzung, Stil ${state.stil}, Möbel-Budget ca. ${eur.format(state.budget)}.`;
};
aktualisieren();
// 3D erst laden, wenn der Abschnitt in die Nähe kommt (schont schwache Geräte); Seite funktioniert auch ohne
const b3 = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; b3.disconnect();
  import("./wohnung3d.js").then((m) => m.start(state)).catch(() => $("#laden").textContent = "Das 3D-Modell kann in diesem Browser nicht angezeigt werden."); }, { rootMargin: "400px" });
b3.observe($("#buehne"));

/* 5) Baustelle wird zur Wohnung: Scroll-Fortschritt wählt die Bauphase */
const bp = $("#gewerke"), bpBilder = [...document.querySelectorAll("#bp-bild img")], bpListe = [...document.querySelectorAll("#bp-liste li")];
let bpAktiv = -1;
function bauphasen() {
  const r = bp.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight), 0, 1);
  const i = Math.min(bpBilder.length - 1, Math.floor(p * bpBilder.length));
  $("#bp-balken").style.width = ((i + 1) / bpBilder.length * 100) + "%";
  if (i === bpAktiv) return;
  bpAktiv = i;
  bpBilder.forEach((b, k) => b.classList.toggle("on", k === i));
  bpListe.forEach((l, k) => { l.classList.toggle("on", k === i); l.classList.toggle("fertig", k < i); });
  $("#bp-schritt").textContent = `${i + 1} / ${bpBilder.length}`;
}
addEventListener("scroll", () => requestAnimationFrame(bauphasen), { passive: true }); bauphasen();
/* 6) Vorher/Nachher */
const vg = $("#vg"), vv = $("#vg-vorher"), vgr = $("#vg-griff");
const setzeVG = () => { vv.style.clipPath = `inset(0 ${100 - vg.value}% 0 0)`; vgr.style.left = vg.value + "%"; };
vg.oninput = setzeVG; setzeVG();

/* 10) Formular: sendet die Anfrage über FormSubmit direkt an info@staybaran.de */
const fb = $("#f-budget"), fbo = $("#f-budget-out");
const zfb = () => fbo.textContent = (fb.value >= 150000 ? "ab " : "") + eur.format(fb.value);
fb.oninput = zfb; zfb();
$("#formular").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, m = $("#meldung"), knopf = f.querySelector("button[type=submit]"), fehlt = [...f.querySelectorAll("[required]")].filter((x) => x.type === "checkbox" ? !x.checked : !x.value.trim());
  m.classList.add("zeigen");
  if (fehlt.length) { m.textContent = "Bitte Name und E-Mail ausfüllen und der Datenschutzerklärung zustimmen."; fehlt[0].focus(); return; }
  const d = new FormData(f);
  if (String(d.get("_honey") || "")) return;   // Spam-Falle: echte Besucher sehen dieses Feld nicht
  const daten = { _subject: "Anfrage über staybaran.de – " + d.get("projekt"), _template: "table", _captcha: "false" };
  [["Name", "name"], ["E-Mail", "email"], ["Telefon", "telefon"], ["Art des Projekts", "projekt"], ["Wohnfläche (m²)", "flaeche"], ["Ort", "ort"], ["Wunschtermin", "termin"], ["Stil", "stil"], ["Nachricht", "nachricht"]]
    .forEach(([l, k]) => { const v = String(d.get(k) || "").trim(); if (v) daten[l] = v; });
  daten["Budget-Rahmen"] = fbo.textContent;
  daten._replyto = String(d.get("email") || "").trim();
  knopf.disabled = true; m.textContent = "Anfrage wird gesendet …";
  // Zusätzlich direkt ins StayBaran Studio (landet dort als „Neue Anfrage“)
  const studio = fetch("https://jypzfgiiqywfuuvcfbwj.supabase.co/functions/v1/anfrage", { method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true,
    body: JSON.stringify({ name: d.get("name"), email: d.get("email"), telefon: d.get("telefon"), projekt: d.get("projekt"), flaeche: d.get("flaeche"), ort: d.get("ort"), termin: d.get("termin"), stil: d.get("stil"), budget: fbo.textContent, nachricht: d.get("nachricht"), datenschutz: true, _honey: d.get("_honey") || "" }) })
    .then((r) => r.ok).catch(() => false);
  try {
    const mail = await fetch("https://formsubmit.co/ajax/info@staybaran.de", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(daten) })
      .then(async (r) => { const j = await r.json().catch(() => ({})); return r.ok && String(j.success) !== "false"; }).catch(() => false);
    if (!mail && !(await studio)) throw new Error("nicht gesendet");
    m.textContent = "Danke! Ihre Anfrage ist bei uns angekommen. Wir melden uns in der Regel noch am selben Tag. Fotos oder Grundriss gern per WhatsApp an 0151 68100050.";
    f.reset(); zfb();
    document.dispatchEvent(new CustomEvent("anfrage-gesendet"));
  } catch (err) {
    m.textContent = "Das Senden hat leider nicht geklappt. Bitte rufen Sie uns an (0151 68100050), schreiben Sie per WhatsApp oder an info@staybaran.de.";
  } finally { knopf.disabled = false; }
});

/* Zielgruppen "Wofür planen Sie?": Tab wechselt Text, Bild und Anfrage-Vorauswahl */
const ZG = {
  wohnung: { titel: "Ihre Wohnung. Endlich so, wie Sie sie sich vorstellen.", satz: "Wir planen jeden Raum in 3D, stellen die Möbel nach Ihrem Stil und Budget zusammen und renovieren mit eigenen Handwerkern – bis Sie nur noch einziehen.",
    nutzen: ["Sie sehen alles vorher – Farben, Licht, Möbel", "Einkaufsliste mit Links und Gesamtsumme", "Ein Team von Abbruch bis Einrichtung"], button: "Wohnung planen lassen", projekt: "Wohnung",
    bild: { src: "img/raum_wohnzimmer.webp", alt: "Visualisierung eines fertig eingerichteten Wohnzimmers im Abendlicht", tag: "Beispielprojekt 75 m²" } },
  haus: { titel: "Ihr Haus. Vom Keller bis zur Terrasse durchdacht.", satz: "Mehrere Etagen, Garten und Terrasse – wir zeigen Ihnen Renovierung oder Anbau in 3D, bevor der erste Stein bewegt wird, und setzen es mit eigenen Handwerkern um.",
    nutzen: ["Alle Etagen und Außenbereiche in 3D", "Anbau und Umbau vorher sehen", "Renovierung aus einer Hand"], button: "Haus planen lassen", projekt: "Haus", bild: { src: "img/zg_haus.webp", alt: "Beispiel-Visualisierung: modernes Einfamilienhaus mit Terrasse und Garten im Abendlicht", tag: "Beispiel-Visualisierung" } },
  gewerbe: { titel: "Räume, die Kunden und Mitarbeiter überzeugen.", satz: "Büro, Praxis oder Laden: Wir planen Wirkung und Abläufe in 3D, richten ein und bauen um – mit möglichst wenig Ausfallzeit für Ihren Betrieb.",
    nutzen: ["Wirkung auf Kunden vorher prüfen", "Umbau in Abschnitten oder außerhalb der Öffnungszeiten", "Preise nach Angebot"], button: "Gewerberaum anfragen", projekt: "Büro, Praxis & Laden", bild: { src: "img/zg_gewerbe.webp", alt: "Beispiel-Visualisierung: heller Empfang mit Arbeitsplätzen", tag: "Beispiel-Visualisierung" } },
  makler: { titel: "Verkaufen Sie, was noch nicht fertig ist.", satz: "Fotorealistische Bilder, 3D-Rundgänge und virtuelle Einrichtung leerer Räume: Interessenten sehen ihr Zuhause, bevor es gebaut oder renoviert ist. Dazu echtes Home Staging – reale Möbel und Deko für Besichtigung, Verkauf oder Vermietung. Ihre Ansprechpartnerin: unsere Homestagerin.",
    nutzen: ["Virtuelles und echtes Home Staging", "Renovierungs-Vorschau für Bestandsobjekte", "Partnerkonditionen für regelmäßige Zusammenarbeit – Preise nach Angebot"], button: "Partnerschaft anfragen", projekt: "Makler & Bauträger",
    bild: { src: "img/raum_schlafzimmer.webp", alt: "Beispiel: virtuell eingerichtetes Schlafzimmer", tag: "Beispiel: virtuelle Einrichtung" } },
};
const zgTabs = [...document.querySelectorAll(".zg-tabs [role=tab]")];
function zeigeZG(key, fokus) {
  const d = ZG[key]; if (!d) return;
  zgTabs.forEach((t) => { const an = t.dataset.zg === key; t.setAttribute("aria-selected", String(an)); t.tabIndex = an ? 0 : -1; if (an && fokus) t.focus(); });
  $("#zg-panel").setAttribute("aria-labelledby", "tab-" + key);
  $("#zg-titel").textContent = d.titel; $("#zg-satz").textContent = d.satz;
  $("#zg-nutzen").innerHTML = d.nutzen.map((n) => `<li>${n}</li>`).join("");
  $("#zg-button").textContent = d.button;
  $("#zg-bild").innerHTML = d.bild
    ? `<img src="${d.bild.src}" alt="${d.bild.alt}"><span class="zg-tag">${d.bild.tag}</span>`
    : `<div class="zg-platzhalter">Visualisierung folgt</div>`;
  const zi = $("#zg-bild img"); if (zi) zi.onerror = () => { $("#zg-bild").innerHTML = `<div class="zg-platzhalter">Visualisierung folgt</div>`; };
  $("#zg-button").onclick = () => { $("#f-projekt").value = d.projekt; };
  $("#f-projekt").value = d.projekt;   // Anfrageformular passend vorbelegen
}
zgTabs.forEach((t, i) => {
  t.onclick = () => zeigeZG(t.dataset.zg);
  t.onkeydown = (e) => { const r = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (r) { e.preventDefault(); zeigeZG(zgTabs[(i + r + zgTabs.length) % zgTabs.length].dataset.zg, true); } };
});
function zgAusHash() { const m = location.hash.match(/^#zg-(\w+)/); if (m && ZG[m[1]]) { zeigeZG(m[1]); $("#leistungen").scrollIntoView(); } }
addEventListener("hashchange", zgAusHash);
zeigeZG("wohnung"); zgAusHash();document.querySelectorAll("#beratung-button, [data-beratung]").forEach((b) => b.onclick = () => { $("#f-projekt").value = "Beratung mit Homestagerin"; });
