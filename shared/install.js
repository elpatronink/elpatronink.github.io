/* App aufs Handy holen: erkennt iPhone/Android/PC und In-App-Browser (Instagram, Facebook),
   zeigt eine Schritt-für-Schritt-Anleitung und nutzt auf Android den echten Installieren-Dialog. */
"use strict";
const TTInstall = (() => {
const ua = navigator.userAgent || "";
const isIOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
const isAndroid = /Android/.test(ua);
const inApp = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Snapchat|Line\/|WhatsApp/i.test(ua);
const iosOther = isIOS && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
const samsung = /SamsungBrowser/.test(ua);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
let deferred = null, opts = { appName: "App", icon: "", url: location.href.split("#")[0] };
const listeners = [];
addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; listeners.forEach(f => f()); });
addEventListener("appinstalled", () => { deferred = null; try { localStorage.setItem("tt-installed", "1"); } catch (e) { } close(); listeners.forEach(f => f()); });

const I = {
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>',
  dots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>',
  vdots: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M11 18.5h2"/></svg>',
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  compass: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg>'
};
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ico = k => `<span class="ico">${I[k]}</span>`;

function guide(tab) {
  const n = esc(opts.appName);
  if (tab === "iphone") {
    if (inApp && isIOS) return `<ol class="steps">
      <li><div><b class="t">Erst in Safari öffnen</b><p>Du bist gerade im Browser von Instagram (oder einer anderen App). Dort geht das Installieren nicht. Tippe oben rechts auf ${ico("dots")} und dann auf <b>„In externem Browser öffnen“</b> bzw. <b>„In Safari öffnen“</b>.</p></div></li>
      <li><div><b class="t">Dann diese Anleitung nochmal öffnen</b><p>In Safari auf <b>„App aufs Handy“</b> tippen, dann geht’s weiter.</p></div></li></ol>`;
    return `<ol class="steps">
      ${iosOther ? `<li><div><b class="t">Am besten in Safari öffnen</b><p>In Chrome geht es meist auch (Teilen-Symbol ${ico("share")} oben in der Adressleiste). Klappt es nicht: Link kopieren und in Safari öffnen.</p></div></li>` : ""}
      <li><div><b class="t">Auf „Teilen“ tippen</b><p>Unten in Safari auf ${ico("share")} tippen. Bei neueren iPhones (iOS 26) zuerst auf ${ico("dots")} neben der Adresse und dann auf <b>Teilen</b>.</p></div></li>
      <li><div><b class="t">„Zum Home-Bildschirm“ wählen</b><p>In der Liste etwas nach unten wischen.</p><div class="mock">${I.plus}<span>Zum Home-Bildschirm</span></div></div></li>
      <li><div><b class="t">„Hinzufügen“ tippen</b><p>„Als Web-App öffnen“ eingeschaltet lassen. Oben rechts auf <b>Hinzufügen</b>. Fertig: ${n} liegt jetzt als App auf deinem Home-Bildschirm.</p></div></li></ol>`;
  }
  if (tab === "android") {
    if (inApp && isAndroid) return `<ol class="steps">
      <li><div><b class="t">Erst in Chrome öffnen</b><p>Du bist gerade im Browser von Instagram (oder einer anderen App). Tippe oben rechts auf ${ico("vdots")} und dann auf <b>„In Chrome öffnen“</b> bzw. <b>„Im Browser öffnen“</b>.</p></div></li>
      <li><div><b class="t">Dann auf „App aufs Handy“ tippen</b><p>In Chrome erscheint der Knopf „Jetzt installieren“.</p></div></li></ol>`;
    const btn = deferred ? `<button class="btn big" data-ia-go>${I.dl} Jetzt installieren</button><p class="mut small" style="text-align:center;margin:0 0 6px">Ein Tipp, dann „Installieren“ bestätigen. Fertig.</p><p class="mut small" style="margin:14px 0 4px">Oder von Hand:</p>` : "";
    return btn + `<ol class="steps">
      <li><div><b class="t">Menü öffnen</b><p>In Chrome oben rechts auf ${ico("vdots")} tippen${samsung ? `. Im Samsung-Browser unten rechts auf das Menü ☰` : ""}.</p></div></li>
      <li><div><b class="t">„App installieren“ wählen</b><p>Heißt manchmal auch <b>„Zum Startbildschirm hinzufügen“</b>${samsung ? ` bzw. <b>„Seite hinzufügen zu > Startbildschirm“</b>` : ""}.</p><div class="mock">${I.dl}<span>App installieren</span></div></div></li>
      <li><div><b class="t">„Installieren“ bestätigen</b><p>Fertig: ${n} liegt jetzt als App bei deinen Apps und auf dem Startbildschirm.</p></div></li></ol>`;
  }
  return `<p class="lead">Scanne den Code mit der Kamera deines Handys. Dann auf dem Handy auf <b>„App aufs Handy“</b> tippen.</p>
    <div class="qr"><div data-qr></div><div><b>Oder Link aufs Handy schicken</b><p class="mut small" style="margin:4px 0 8px">z. B. per WhatsApp an dich selbst:</p><code>${esc(opts.url)}</code><p style="margin:10px 0 0"><button class="btn ghost sm" data-ia-copy>Link kopieren</button></p></div></div>
    ${deferred ? `<p class="mut small" style="margin:16px 0 6px">Du kannst die App auch hier am Computer installieren:</p><button class="btn" data-ia-go>${I.dl} Am Computer installieren</button>` : ""}`;
}

let bg = null, tab = isIOS ? "iphone" : isAndroid ? "android" : "pc";
function draw() {
  if (!bg) return;
  bg.querySelector(".sheet").innerHTML = `<div class="grab"></div>
    <div class="row" style="align-items:flex-start"><div class="sp"><h2>${esc(opts.appName)} als App</h2><p class="lead">Ein Symbol auf dem Handy, ein Tipp und du bist drin. Kostenlos, ohne App Store, braucht kaum Speicher.</p></div>
    <button class="btn ghost sm" data-ia-close aria-label="Schließen">✕</button></div>
    <div class="seg" role="tablist">${[["iphone", "iPhone"], ["android", "Android"], ["pc", "Computer"]].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? "on" : ""}" data-ia-tab="${k}">${l}</button>`).join("")}</div>
    <div>${guide(tab)}</div>`;
  const q = bg.querySelector("[data-qr]");
  if (q && window.qrcode) { const c = qrcode(0, "M"); c.addData(opts.url.replace(/#.*$/, "")); c.make(); q.innerHTML = c.createImgTag(4, 0); const im = q.querySelector("img"); if (im) im.alt = "QR-Code zur App"; }
  bg.querySelectorAll("[data-ia-tab]").forEach(b => b.onclick = () => { tab = b.dataset.iaTab; draw(); });
  bg.querySelectorAll("[data-ia-close]").forEach(b => b.onclick = close);
  bg.querySelectorAll("[data-ia-go]").forEach(b => b.onclick = prompt);
  bg.querySelectorAll("[data-ia-copy]").forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(opts.url); b.textContent = "Kopiert ✓"; } catch (e) { b.textContent = "Bitte von Hand kopieren"; } });
  const old = document.querySelector(".pointer"); if (old) old.remove();
  if (tab === "iphone" && isIOS && !inApp && !iosOther) { const p = document.createElement("div"); p.className = "pointer"; p.innerHTML = `<span>Hier unten: Teilen</span>${I.arrow}`; p.setAttribute("aria-hidden", "true"); document.body.append(p); setTimeout(() => p.remove(), 6000); }
}
async function prompt() { if (!deferred) return; deferred.prompt(); try { await deferred.userChoice; } catch (e) { } deferred = null; draw(); listeners.forEach(f => f()); }
function open(t) {
  if (t) tab = t;
  if (!bg) { bg = document.createElement("div"); bg.className = "sheet-bg"; bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="App installieren"></div>'; bg.addEventListener("click", e => { if (e.target === bg) close(); }); document.body.append(bg); }
  bg.hidden = false; draw(); document.documentElement.style.overflow = "hidden";
}
function close() { if (bg) bg.hidden = true; document.documentElement.style.overflow = ""; const p = document.querySelector(".pointer"); if (p) p.remove(); }
addEventListener("keydown", e => { if (e.key === "Escape") close(); });

return {
  isIOS, isAndroid, inApp, standalone, I,
  canPrompt: () => !!deferred,
  onChange: f => listeners.push(f),
  setup(o) { Object.assign(opts, o || {}); if (/[?&]app\b/.test(location.search) && !standalone()) setTimeout(() => open(), 400); },
  config(o) { Object.assign(opts, o || {}); },
  open, close, prompt,
  /* Hinweis-Karte: nicht als App geöffnet und nicht weggeklickt */
  shouldNudge() { if (standalone()) return false; try { return !localStorage.getItem("tt-ia-hide") && !localStorage.getItem("tt-installed"); } catch (e) { return true; } },
  hideNudge() { try { localStorage.setItem("tt-ia-hide", "1"); } catch (e) { } }
};
})();
