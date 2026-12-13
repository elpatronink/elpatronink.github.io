/* Push-Benachrichtigungen (Web Push) für Kunden- und Studio-App.
   iPhone: nur wenn die App auf dem Home-Bildschirm installiert ist (iOS 16.4+). Android/PC: auch im Browser. */
"use strict";
const TTPush = (() => {
const C = window.TT_CONFIG || {};
const VAPID = C.vapidPublicKey || "";
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const hasApi = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const b64 = s => { const p = "=".repeat((4 - s.length % 4) % 4), r = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
const LK = "tt-push-on";
const mark = () => { try { return JSON.parse(localStorage.getItem(LK) || "{}"); } catch (e) { return {}; } };
const setMark = (k, v) => { const m = mark(); if (v) m[k] = 1; else delete m[k]; try { localStorage.setItem(LK, JSON.stringify(m)); } catch (e) { } };

/* Zustand: "aus" | "an" | "gesperrt" | "installieren" (iPhone im Browser) | "nicht" (Gerät kann es nicht) */
function state(key) {
  if (!VAPID || typeof TT === "undefined" || !TT.API.live) return "nicht";
  if (isIOS && !standalone()) return "installieren";
  if (!hasApi()) return "nicht";
  if (Notification.permission === "denied") return "gesperrt";
  return Notification.permission === "granted" && mark()[key] ? "an" : "aus";
}
async function subscription() {
  const reg = await navigator.serviceWorker.ready;
  let s = await reg.pushManager.getSubscription();
  if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
  return s.toJSON();
}
async function enable(key, register) {
  const p = await Notification.requestPermission();
  if (p !== "granted") throw new Error(p === "denied" ? "gesperrt" : "abgebrochen");
  const s = await Promise.race([subscription(), new Promise((_, rej) => setTimeout(() => rej(new Error("zeit")), 20000))]);
  const ok = await register(s.endpoint, s.keys.p256dh, s.keys.auth);
  if (!ok) throw new Error("nicht gefunden");
  setMark(key, true);
}
async function disable(key, role) {
  try { const reg = await navigator.serviceWorker.ready, s = await reg.pushManager.getSubscription(); if (s) await TT.API.pushUnsub(s.endpoint, role); } catch (e) { }
  setMark(key, false);
}
/* fertiger Knopf mit Hinweistexten; key z. B. "kunde:ABC123" oder "studio" */
function button(el, { key, role, register, onInstall }) {
  const draw = () => {
    const st = state(key);
    if (st === "nicht") { el.innerHTML = ""; return; }
    const txt = {
      aus: `<button class="btn sm" data-p="on">🔔 Benachrichtigungen einschalten</button><span class="mut small">${role === "studio" ? "Bei neuen Anfragen und Nachrichten." : "Wenn das Studio bestätigt oder dir schreibt."}</span>`,
      an: `<span class="small">🔔 Benachrichtigungen sind an.</span><button class="btn sm ghost" data-p="off">Ausschalten</button>`,
      gesperrt: `<span class="mut small">🔕 Benachrichtigungen sind in den Handy-Einstellungen blockiert. Erlaube sie dort für diese Seite bzw. App.</span>`,
      installieren: `<span class="mut small">🔔 Benachrichtigungen gibt es auf dem iPhone nur in der installierten App.</span><button class="btn sm ghost" data-p="inst">App installieren</button>`
    }[st];
    el.innerHTML = `<div class="row pushrow">${txt}</div>`;
    const b = el.querySelector("[data-p]"); if (!b) return;
    b.onclick = async () => {
      if (b.dataset.p === "inst") { onInstall && onInstall(); return; }
      b.disabled = true;
      try {
        if (b.dataset.p === "on") { await enable(key, register); TT.toast("Benachrichtigungen sind an."); }
        else { await disable(key, role); TT.toast("Benachrichtigungen aus."); }
      } catch (e) { TT.toast(e.message === "gesperrt" ? "Benachrichtigungen wurden blockiert." : e.message === "abgebrochen" ? "Nicht eingeschaltet." : "Hat nicht geklappt. Bitte später nochmal."); }
      draw();
    };
  };
  draw();
}
return { state, enable, disable, button };
})();
