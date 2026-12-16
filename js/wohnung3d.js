// Echte 3D-Wohnung (glTF aus Blender), Kamera kreist beim Scrollen, Möbel anklickbar,
// Farben wechseln mit dem gewählten Stil (Idee aus der Soda-Vorlage, Szenen-Aufbau nach Laocoon)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const $ = (id) => document.getElementById(id);
const eur = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
// Blender-Objekt -> Katalog-Kategorie
const KAT = { Sofa: "sofa", Esstisch: "esstisch", Stuhl_1: "stuhl", Stuhl_2: "stuhl", Stuhl_3: "stuhl", Stuhl_4: "stuhl", Couchtisch: "couchtisch",
  TV_Board: "tv_board", Stehlampe: "stehlampe", Bett: "bett", Nachttisch_links: "nachttisch", Nachttisch_rechts: "nachttisch", Kleiderschrank: "kleiderschrank", Teppich: "teppich" };
const ART = { sofa: "Sofa", esstisch: "Esstisch", stuhl: "Stuhl", couchtisch: "Couchtisch", tv_board: "TV-Board", stehlampe: "Stehlampe", bett: "Bett", nachttisch: "Nachttisch", kleiderschrank: "Kleiderschrank", teppich: "Teppich" };
// Stil -> Farbe je Material (Materialnamen aus Blender)
const FARBEN = {
  skandinavisch: { sofa: 0xb7ab9a, sofa_kissen: 0xc8bead, eiche: 0xc49a6c, front_weiss: 0xf1ede6, teppich: 0xe3dccf, bettdecke: 0xa9b8c6, parkett: 0xcda57a },
  landhaus: { sofa: 0xe8dfcc, sofa_kissen: 0x9fb39a, eiche: 0xd9b98c, front_weiss: 0xf3ecdc, teppich: 0xd8cbb0, bettdecke: 0xa8b8a0, parkett: 0xd8b585 },
  industrial: { sofa: 0x8a4f2a, sofa_kissen: 0x9c5c33, eiche: 0x5a4636, front_weiss: 0x3a3c3f, teppich: 0x6f7173, bettdecke: 0x5d6166, parkett: 0x7d7a74 },
  modern: { sofa: 0x5d5f63, sofa_kissen: 0x6d7075, eiche: 0x3b2f27, front_weiss: 0x2f3134, teppich: 0x8a8d91, bettdecke: 0x4a4e57, parkett: 0x8c7258 },
};

export function start(state) {
  const buehne = $("buehne"), laden = $("laden"), karte = $("produkt");
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  buehne.prepend(renderer.domElement);

  const szene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  const steuerung = new OrbitControls(kamera, renderer.domElement);
  Object.assign(steuerung, { enableDamping: true, minDistance: 6, maxDistance: 28, maxPolarAngle: Math.PI * .46, enablePan: false });
  szene.add(new THREE.HemisphereLight(0xfff4e6, 0x2a2520, 1.5));
  const sonne = new THREE.DirectionalLight(0xffe2bf, 2.4);
  sonne.position.set(-8, 14, 10); sonne.castShadow = true; sonne.shadow.mapSize.set(2048, 2048);
  Object.assign(sonne.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
  szene.add(sonne);

  const klickbar = [], materialien = {};
  new GLTFLoader().load("model/wohnung.glb", (gltf) => {
    const m = gltf.scene, box = new THREE.Box3().setFromObject(m), c = box.getCenter(new THREE.Vector3());
    m.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      [].concat(o.material).forEach((mat) => { const n = mat.name.split(".")[0]; (materialien[n] ||= []).push(mat); });
      let p = o; while (p && !KAT[p.name]) p = p.parent;
      if (p) { o.userData.moebel = p; klickbar.push(o); }
    });
    szene.add(m);
    laden.remove();
    faerben(state);
  }, undefined, () => { laden.textContent = "3D-Modell konnte nicht geladen werden."; });

  function faerben(s) {
    const f = FARBEN[s.stil] || FARBEN.skandinavisch;
    for (const n in f) (materialien[n] || []).forEach((mat) => mat.color.setHex(f[n]));   // setHex rechnet sRGB selbst um
  }
  state.horcher.push(faerben);

  const groesse = () => { const w = buehne.clientWidth, h = buehne.clientHeight; renderer.setSize(w, h, false); kamera.aspect = w / h; kamera.updateProjectionMatrix(); };
  new ResizeObserver(groesse).observe(buehne); groesse();

  // Scroll steuert die Kamerafahrt um die Wohnung, bis der Besucher selbst dreht
  let selbst = false;
  steuerung.addEventListener("start", () => { selbst = true; });
  const kreisen = () => {
    if (selbst) return;
    const r = buehne.getBoundingClientRect(), p = Math.min(1, Math.max(0, 1 - (r.top + r.height / 2) / (innerHeight + r.height / 2)));
    const w = -0.9 + p * 1.6, hoch = 13 - p * 4, ab = 19 - p * 5;
    kamera.position.set(Math.sin(w) * ab, hoch, Math.cos(w) * ab);
    steuerung.target.set(0, .6, 0);
  };

  const strahl = new THREE.Raycaster();
  let start = null, markiert = null;
  renderer.domElement.addEventListener("pointerdown", (e) => { start = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    strahl.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), kamera);
    const t = strahl.intersectObjects(klickbar, false)[0];
    t ? zeige(t.object.userData.moebel) : zu();
  });
  function markiere(m) {
    if (markiert) markiert.traverse((o) => o.isMesh && o.userData.orig && (o.material = o.userData.orig));
    markiert = m;
    if (m) m.traverse((o) => { if (o.isMesh) { o.userData.orig = o.material; o.material = [].concat(o.material).map((x) => { const k = x.clone(); k.emissive?.setHex(0x3a2412); return k; }); if (!Array.isArray(o.userData.orig)) o.material = o.material[0]; } });
  }
  function zeige(m) {
    const kat = KAT[m.name], p = state.wahl[kat];
    if (!p) return;
    $("p-art").textContent = ART[kat]; $("p-name").textContent = p.name; $("p-preis").textContent = eur.format(state.betrag ? Math.round(state.betrag[kat] / ({ stuhl: 4, nachttisch: 2 }[kat] || 1)) : p.preis_eur);
    $("p-haendler").textContent = p.haendler === "BEISPIEL" ? "" : "Händler: " + p.haendler;
    const l = $("p-link");
    if (p.link) { l.href = p.link; l.target = "_blank"; l.rel = "sponsored noopener"; l.removeAttribute("aria-disabled"); l.textContent = "Zum Produkt"; }
    else { l.removeAttribute("href"); l.setAttribute("aria-disabled", "true"); l.textContent = "Beispielprodukt"; }
    karte.classList.add("offen"); karte.setAttribute("aria-hidden", "false"); markiere(m); selbst = true;
  }
  function zu() { karte.classList.remove("offen"); karte.setAttribute("aria-hidden", "true"); markiere(null); }
  $("p-zu").onclick = zu;
  // Produktkarte aktualisieren, wenn Stil/Budget wechseln
  state.horcher.push(() => markiert && zeige(markiert));

  let sichtbar = false;
  new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; }).observe(buehne);
  renderer.setAnimationLoop(() => { if (!sichtbar) return; kreisen(); steuerung.update(); renderer.render(szene, kamera); });
}
