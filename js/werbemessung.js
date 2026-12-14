/* Werbemessung für Google Ads: lädt den Google-Tag ERST nach Zustimmung im Cookie-Hinweis.
   Zählt: Klick auf Telefonnummer, Klick auf WhatsApp, abgeschicktes Anfrageformular.
   ID und Labels nach Anlage der Conversion-Aktionen in Google Ads eintragen. */
(function () {
  var ADS = { id: "AW-18598054634", labels: { anruf: "HKZiCKzhlcwdEOqVn6RF", whatsapp: "BxHECKnhlcwdEOqVn6RF", formular: "fnfmCKbhlcwdEOqVn6RF" } };
  if (ADS.id.indexOf("X") > -1) return;   // noch keine Google-Ads-ID eingetragen: nichts anzeigen, nichts laden
  var KEY = "sb_cookie";
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("consent", "default", { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" });
  var geladen = false;
  function laden() {
    if (geladen || ADS.id.indexOf("X") > -1) return;
    geladen = true;
    gtag("consent", "update", { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" });
    var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ADS.id; document.head.appendChild(s);
    gtag("js", new Date()); gtag("config", ADS.id);
  }
  function zaehle(art) { if (geladen) gtag("event", "conversion", { send_to: ADS.id + "/" + ADS.labels[art] }); }

  var box = document.createElement("div");
  box.className = "cookie-hinweis"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Cookie-Einstellungen");
  box.innerHTML = '<strong>Cookies für Werbemessung</strong><p>Wir möchten messen, ob unsere Google-Anzeigen zu Anfragen führen. Dafür setzt Google Cookies – nur mit Ihrer Zustimmung. <a href="datenschutz.html#werbung">Mehr erfahren</a></p>' +
    '<div class="cookie-knoepfe"><button type="button" class="pill accent" data-c="ja">Einverstanden</button><button type="button" class="pill" data-c="nein">Nur notwendige</button></div>';
  document.body.appendChild(box);
  box.addEventListener("click", function (e) {
    var w = e.target.getAttribute("data-c"); if (!w) return;
    try { localStorage.setItem(KEY, w); } catch (x) {}
    box.hidden = true; if (w === "ja") laden();
  });
  var wahl = null; try { wahl = localStorage.getItem(KEY); } catch (x) {}
  if (wahl === "ja") laden(); else if (!wahl) box.hidden = false;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href], [data-cookie-einstellungen]");
    if (!a) return;
    if (a.hasAttribute("data-cookie-einstellungen")) { e.preventDefault(); box.hidden = false; return; }
    var h = a.getAttribute("href") || "";
    if (h.indexOf("tel:") === 0) zaehle("anruf");
    else if (h.indexOf("wa.me") > -1) zaehle("whatsapp");
  });
  document.addEventListener("anfrage-gesendet", function () { zaehle("formular"); });
})();
