/* Gemeinsamer Kern für Kunden-App und Studio-App:
   Standard-Einstellungen, Hilfsfunktionen, Design anwenden, Datenzugriff (Supabase oder Demo im Browser),
   freie Zeiten berechnen, Monatskalender, Chat für Vorlagen und Entwürfe. */
"use strict";
const TT = (() => {
const DEF = {
  name: "El Patron Ink", tagline: "Tattoo-Termine direkt online anfragen",
  intro: "Such dir aus, worum es geht, wähle einen freien Termin und erzähl mir von deiner Idee. Ich melde mich innerhalb von 48 Stunden bei dir.",
  about: "Jedes Motiv wird individuell für dich gezeichnet. Schick mir deine Idee, ein paar Referenzbilder und die Stelle, den Rest planen wir zusammen.",
  address: "", phone: "", contactEmail: "", instagram: "el_patron_ink",
  logo: "", cover: "",
  bg: "#0e0c0b", surface: "#1a1614", ink: "#f3ece0", acc: "#c9a24a",
  headFont: "UnifrakturMaguntia", bodyFont: "Manrope", radius: 14, logoSize: 88,
  header: "mitte", nav: "unten", cardStyle: "rahmen", density: "normal", typeLayout: "kacheln", galleryCols: 3,
  sections: [{ k: "buchen", on: true }, { k: "galerie", on: true }, { k: "meine", on: true }, { k: "info", on: true }],
  labels: { buchen: "Termin buchen", galerie: "Galerie", meine: "Meine Termine", info: "Studio" },
  types: [
    { id: "beratung", name: "Beratung", dur: 30, desc: "Wir besprechen Motiv, Größe, Stelle und Preis.", dep: "kostenlos" },
    { id: "neu", name: "Neues Tattoo", dur: 180, desc: "Für ein neues Motiv. Große Projekte planen wir in mehreren Sitzungen.", dep: "Anzahlung 50 €" },
    { id: "cover", name: "Cover-up", dur: 240, desc: "Ein altes Tattoo wird überdeckt. Bitte Fotos vom Bestand mitschicken.", dep: "Anzahlung 80 €" },
    { id: "nach", name: "Nachstechen", dur: 60, desc: "Für Tattoos aus unserem Studio, bis 6 Monate nach dem Termin.", dep: "kostenlos" }],
  hours: { 0: { on: false, from: "11:00", to: "19:00" }, 1: { on: false, from: "11:00", to: "19:00" }, 2: { on: true, from: "11:00", to: "19:00" }, 3: { on: true, from: "11:00", to: "19:00" }, 4: { on: true, from: "11:00", to: "20:00" }, 5: { on: true, from: "11:00", to: "20:00" }, 6: { on: true, from: "10:00", to: "16:00" } },
  step: 30, buffer: 15, lead: 24, horizon: 90, blocked: [],
  confirm: "Danke! Deine Anfrage ist angekommen. Ich prüfe den Termin und melde mich per E-Mail. Mit deinem Buchungscode siehst du jederzeit den Stand und kannst mir Vorlagen schicken.",
  privacy: "Ich bin einverstanden, dass meine Angaben und Bilder zur Terminplanung gespeichert werden."
};
const HFONTS = ["Pirata One", "UnifrakturMaguntia", "Bebas Neue", "Playfair Display", "Abril Fatface", "Cinzel", "Rye", "Permanent Marker", "Space Grotesk", "Manrope"];
const BFONTS = ["Manrope", "Inter", "Work Sans", "Lora", "Space Grotesk"];
const PRESETS = {
  "El Patron": { bg: "#0e0c0b", surface: "#1a1614", ink: "#f3ece0", acc: "#c9a24a", headFont: "UnifrakturMaguntia", bodyFont: "Manrope" },
  "Klassisch": { bg: "#151214", surface: "#221d20", ink: "#f2ebe1", acc: "#d8442c", headFont: "Pirata One", bodyFont: "Manrope" },
  "Hell": { bg: "#f6f1ea", surface: "#ffffff", ink: "#1b1715", acc: "#1f5f5b", headFont: "Playfair Display", bodyFont: "Lora" },
  "Neon": { bg: "#0d0d12", surface: "#17171f", ink: "#ecebff", acc: "#38e8c6", headFont: "Bebas Neue", bodyFont: "Space Grotesk" },
  "Rosé": { bg: "#fbeff0", surface: "#ffffff", ink: "#3a1f2a", acc: "#c2416b", headFont: "Abril Fatface", bodyFont: "Work Sans" },
  "Old School": { bg: "#efe4cf", surface: "#f8f0df", ink: "#1d2a3a", acc: "#b8322a", headFont: "Rye", bodyFont: "Manrope" },
  "Gotisch": { bg: "#0b0b0b", surface: "#171717", ink: "#e9e4da", acc: "#9e9a8f", headFont: "UnifrakturMaguntia", bodyFont: "Inter" }
};
const SEC = { buchen: "Termin buchen", galerie: "Galerie", meine: "Meine Termine", info: "Studio" };
const WD = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], WDL = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MO = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"], MOL = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const STL = { neu: "Angefragt", ok: "Bestätigt", storno: "Abgesagt", done: "Erledigt" };

const $ = s => document.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const ymd = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const pd = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
const tm = s => { const [h, m] = String(s || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
const hm = n => pad(Math.floor(n / 60)) + ":" + pad(n % 60);
const durL = m => m < 60 ? m + " Min." : (m % 60 ? (m / 60).toFixed(1).replace(".", ",") : m / 60) + " Std.";
const dateL = s => { const d = pd(s); return WD[d.getDay()] + ", " + d.getDate() + ". " + MO[d.getMonth()]; };
const dateLL = s => { const d = pd(s); return WDL[d.getDay()] + ", " + d.getDate() + ". " + MOL[d.getMonth()] + " " + d.getFullYear(); };
const safeImg = u => typeof u === "string" && (/^data:image\/(png|jpeg|webp|gif);base64,/.test(u) || /^https:\/\//.test(u)) ? u : "";
const hex = v => /^#[0-9a-f]{6}$/i.test(v);
const code6 = () => Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");

function merge(c) {
  const o = Object.assign(structuredClone(DEF), c || {});
  if (!Array.isArray(o.types) || !o.types.length) o.types = structuredClone(DEF.types);
  if (!Array.isArray(o.blocked)) o.blocked = [];
  o.hours = Object.assign(structuredClone(DEF.hours), o.hours || {});
  o.labels = Object.assign(structuredClone(DEF.labels), o.labels || {});
  const ks = (Array.isArray(o.sections) ? o.sections : []).filter(s => s && SEC[s.k]);
  for (const k of Object.keys(SEC)) if (!ks.find(s => s.k === k)) ks.push({ k, on: true });
  o.sections = ks;
  if (!o.sections.some(s => s.on)) o.sections[0].on = true;
  if (!HFONTS.includes(o.headFont)) o.headFont = DEF.headFont;
  if (!BFONTS.includes(o.bodyFont)) o.bodyFont = DEF.bodyFont;
  for (const k of ["bg", "surface", "ink", "acc"]) if (!hex(o[k])) o[k] = DEF[k];
  return o;
}
function lum(h) { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }

function applyTheme(c, opts = {}) {
  const r = document.documentElement.style;
  r.setProperty("--bg", c.bg); r.setProperty("--surface", c.surface); r.setProperty("--ink", c.ink); r.setProperty("--acc", c.acc);
  r.setProperty("--on", lum(c.acc) > .3 ? "#111" : "#fff");
  r.setProperty("--r", (+c.radius || 0) + "px");
  r.setProperty("--hf", "'" + c.headFont + "'"); r.setProperty("--bf", "'" + c.bodyFont + "'");
  r.setProperty("--logo", (+c.logoSize || 72) + "px");
  r.setProperty("--gcols", String(+c.galleryCols || 3));
  const dn = { kompakt: ["12px", "8px"], normal: ["16px", "12px"], luftig: ["22px", "18px"] }[c.density] || ["16px", "12px"];
  r.setProperty("--pad", dn[0]); r.setProperty("--gap", dn[1]);
  const cv = safeImg(c.cover); r.setProperty("--cover", cv ? 'url("' + cv.replace(/"/g, "") + '")' : "");
  document.documentElement.style.colorScheme = lum(c.bg) < .3 ? "dark" : "light";
  const b = document.body;
  b.className = b.className.replace(/\b(h|n|cs|tl)-\S+/g, "").trim();
  b.classList.add("h-" + c.header, "n-" + (opts.nav || c.nav), "cs-" + c.cardStyle, "tl-" + c.typeLayout);
  const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.content = c.bg;
}
function logoHtml(c) {
  const src = safeImg(c.logo);
  return src ? '<img class="logo" alt="Logo" src="' + esc(src) + '">' :
    '<svg class="logo" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb,var(--acc) 55%,#fff)"/><stop offset="1" style="stop-color:var(--acc)"/></linearGradient></defs>' +
    '<circle cx="50" cy="50" r="46" fill="none" stroke="url(#lg)" stroke-width="2.5"/><circle cx="50" cy="50" r="40" fill="none" stroke="url(#lg)" stroke-width="1" stroke-dasharray="2 3"/>' +
    '<path d="M30 30 L36 18 L43 27 L50 14 L57 27 L64 18 L70 30 Z" fill="url(#lg)"/>' +
    '<text x="50" y="72" text-anchor="middle" font-family="UnifrakturMaguntia, Pirata One, serif" font-size="34" fill="url(#lg)">EP</text></svg>';
}

/* ---------- kleine Helfer für die Oberfläche ---------- */
function toast(t) { const e = $("#toast"); if (!e) return; e.textContent = t; e.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("show"), 3400); }
document.addEventListener("click", e => { const i = e.target.closest("img[data-zoom]"); if (i && $("#lb")) { $("#lb img").src = i.src; $("#lb").style.display = "flex"; } });
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#lb")) $("#lb").style.display = "none"; });
addEventListener("DOMContentLoaded", () => { const l = $("#lb"); if (l) l.onclick = () => l.style.display = "none"; });

function shrink(file, max = 1000, mime = "image/jpeg") {
  return new Promise((res, rej) => {
    const fr = new FileReader(); fr.onerror = rej;
    fr.onload = () => {
      const im = new Image(); im.onerror = rej;
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height)), cv = document.createElement("canvas");
        cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
        const g = cv.getContext("2d"); if (mime === "image/jpeg") { g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); }
        g.drawImage(im, 0, 0, cv.width, cv.height);
        let q = .78, u = cv.toDataURL(mime, q);
        while (u.length > 260000 && q > .35) { q -= .1; u = cv.toDataURL("image/jpeg", q); }
        res(u);
      }; im.src = fr.result;
    }; fr.readAsDataURL(file);
  });
}
const dataToBlob = u => fetch(u).then(r => r.blob());

/* ---------- Datenzugriff ---------- */
const C = window.TT_CONFIG || {};
const LIVE = !!(C.supabaseUrl && C.supabaseAnonKey && !/DEIN|xxxx/i.test(C.supabaseUrl) && window.supabase);
let sb = null;
if (LIVE) sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: true, storageKey: "tt-studio-auth" } });
const fail = (error, fallback) => { if (error) { const m = String(error.message || error); throw new Error(/slot_taken/.test(m) ? "slot_taken" : /too_many/.test(m) ? "too_many" : m || fallback); } };

/* Demo: alles im Browser (localStorage), damit beide Apps ohne Server ausprobiert werden können */
const LK = "tt-demo-v2";
function L() { try { const d = JSON.parse(localStorage.getItem(LK) || "null"); if (d) return d; } catch (e) { } return seed(); }
function Ls(d) { try { localStorage.setItem(LK, JSON.stringify(d)); } catch (e) { throw new Error("Demo-Speicher voll. Lösche ein paar Bilder."); } }
function seed() {
  const d = { cfg: {}, bookings: [], msgs: {}, gallery: [] }, c = merge();
  const ds = []; const x = new Date(); x.setHours(0, 0, 0, 0);
  for (let i = 2; i < 30 && ds.length < 6; i++) { const t = new Date(x); t.setDate(x.getDate() + i); if (c.hours[t.getDay()].on) ds.push(ymd(t)); }
  const B = (id, ty, di, time, st, name, email, idea, place, size) => { const t = c.types.find(q => q.id === ty); d.bookings.push({ id, type: ty, type_name: t.name, date: ds[di], time, dur: t.dur, name, email, phone: "", idea, place, size, status: st, created_at: new Date().toISOString(), note: "" }); };
  B("DEMO42", "neu", 1, "12:00", "neu", "Lena Beispiel", "lena@example.com", "Feine Linien, Pfingstrose mit Mond, schwarz-grau", "Unterarm innen", "mittel (5–15 cm)");
  B("DEMO77", "beratung", 0, "11:00", "ok", "Tom Muster", "tom@example.com", "Cover-up für ein altes Tribal am Oberarm", "Oberarm", "groß (über 15 cm)");
  B("DEMO19", "cover", 3, "13:00", "ok", "Sam Probe", "sam@example.com", "Schriftzug am Handgelenk überdecken", "Handgelenk", "klein (bis 5 cm)");
  d.msgs.DEMO42 = [{ sender: "kunde", text: "Hallo! Ich hätte gern etwas in dieser Richtung, eher zart.", img: "", created_at: new Date(Date.now() - 864e5).toISOString() }];
  return d;
}
const API = LIVE ? {
  live: true,
  async getConfig() { const { data, error } = await sb.from("tt_settings").select("config").eq("id", 1).maybeSingle(); fail(error); return merge(data && data.config); },
  async getBusy() { const { data, error } = await sb.rpc("tt_get_busy"); fail(error); return (data || []).map(r => ({ date: r.date, time: r.time, dur: r.dur, status: "neu" })); },
  async createBooking(b) { const { data, error } = await sb.rpc("tt_create_booking", { p: b }); fail(error); return data; },
  async myBooking(code, email) { const { data, error } = await sb.rpc("tt_get_my_booking", { p_code: code, p_email: email }); fail(error); return data || null; },
  async myCancel(code, email) { const { error } = await sb.rpc("tt_cancel_my_booking", { p_code: code, p_email: email }); fail(error); },
  async myMessages(code, email) { const { data, error } = await sb.rpc("tt_get_my_messages", { p_code: code, p_email: email }); fail(error); return data || []; },
  async myAddMessage(code, email, text, img) { const { data, error } = await sb.rpc("tt_add_my_message", { p_code: code, p_email: email, p_text: text, p_img: img || "" }); fail(error); if (!data) throw new Error("Termin nicht gefunden"); },
  async gallery() { const { data, error } = await sb.from("tt_gallery").select("*").order("sort").order("created_at", { ascending: false }); fail(error); return (data || []).map(g => Object.assign(g, { url: sb.storage.from("tt_gallery").getPublicUrl(g.path).data.publicUrl })); },
  /* Studio */
  async session() { const { data } = await sb.auth.getSession(); const s = data.session; if (!s) return null; const { data: a } = await sb.from("tt_admins").select("user_id").eq("user_id", s.user.id); return { email: s.user.email, admin: !!(a && a.length) }; },
  async signIn(email, pw) { const { error } = await sb.auth.signInWithPassword({ email, password: pw }); fail(error); return this.session(); },
  async signOut() { await sb.auth.signOut(); },
  async resetPassword(email) { const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }); fail(error); },
  async setPassword(pw) { const { error } = await sb.auth.updateUser({ password: pw }); fail(error); },
  onRecovery(cb) { sb.auth.onAuthStateChange(ev => { if (ev === "PASSWORD_RECOVERY") cb(); }); },
  async pushSubKunde(code, email, ep, p, au) { const { data, error } = await sb.rpc("tt_push_sub_kunde", { p_code: code, p_email: email, p_endpoint: ep, p_p256dh: p, p_auth: au }); fail(error); return !!data; },
  async pushSubStudio(ep, p, au) { const { data, error } = await sb.rpc("tt_push_sub_studio", { p_endpoint: ep, p_p256dh: p, p_auth: au }); fail(error); return !!data; },
  async pushUnsub(ep, role) { const { error } = await sb.rpc("tt_push_unsub", { p_endpoint: ep, p_role: role }); fail(error); },
  async saveConfig(c) { const { data, error } = await sb.from("tt_settings").update({ config: c, updated_at: new Date().toISOString() }).eq("id", 1).select("id"); fail(error); if (!data || !data.length) throw new Error("Keine Berechtigung"); },
  async bookings() { const f = new Date(); f.setDate(f.getDate() - 120); const { data, error } = await sb.from("tt_bookings").select("*").gte("date", ymd(f)).order("date").order("time"); fail(error); return data || []; },
  async addBooking(b) { const { error } = await sb.from("tt_bookings").insert(b); fail(error); },
  async updateBooking(id, p) { const { data, error } = await sb.from("tt_bookings").update(p).eq("id", id).select("id"); fail(error); if (!data || !data.length) throw new Error("Keine Berechtigung"); },
  async deleteBooking(id) { const { error } = await sb.from("tt_bookings").delete().eq("id", id); fail(error); },
  async messages(id) { const { data, error } = await sb.from("tt_messages").select("*").eq("booking_id", id).order("created_at"); fail(error); return data || []; },
  async addMessage(id, text, img) { const { error } = await sb.from("tt_messages").insert({ booking_id: id, sender: "studio", text, img: img || "" }); fail(error); },
  async galleryAdd(dataUrl, title, tag) { const blob = await dataToBlob(dataUrl); const path = Date.now() + "-" + code6() + ".jpg"; const up = await sb.storage.from("tt_gallery").upload(path, blob, { contentType: "image/jpeg" }); fail(up.error); const { error } = await sb.from("tt_gallery").insert({ path, title, tag }); fail(error); },
  async galleryUpdate(id, p) { const { error } = await sb.from("tt_gallery").update(p).eq("id", id); fail(error); },
  async galleryDelete(g) { await sb.storage.from("tt_gallery").remove([g.path]); const { error } = await sb.from("tt_gallery").delete().eq("id", g.id); fail(error); }
} : {
  live: false,
  async getConfig() { return merge(L().cfg); },
  async getBusy() { return L().bookings.filter(b => b.status === "neu" || b.status === "ok"); },
  async createBooking(b) {
    const d = L(), c = merge(d.cfg), buf = +c.buffer || 0, s = tm(b.time), e = s + b.dur;
    if (d.bookings.some(x => x.date === b.date && (x.status === "neu" || x.status === "ok") && tm(x.time) < e + buf && s < tm(x.time) + x.dur + buf)) throw new Error("slot_taken");
    const id = code6(); d.bookings.push(Object.assign({}, b, { id, email: b.email.toLowerCase(), status: "neu", created_at: new Date().toISOString(), note: "" })); Ls(d); return id;
  },
  async myBooking(code, email) { return L().bookings.find(b => b.id === code.trim().toUpperCase() && b.email === email.trim().toLowerCase()) || null; },
  async myCancel(code, email) { const d = L(), b = d.bookings.find(x => x.id === code && x.email === email.toLowerCase()); if (b) { b.status = "storno"; b.cancelled_by = "kunde"; Ls(d); } },
  async myMessages(code) { return L().msgs[code] || []; },
  async myAddMessage(code, email, text, img) { const d = L(); (d.msgs[code] = d.msgs[code] || []).push({ sender: "kunde", text, img: img || "", created_at: new Date().toISOString() }); Ls(d); },
  async gallery() { return L().gallery.map(g => Object.assign({}, g)).sort((a, b) => (a.sort || 0) - (b.sort || 0) || b.id - a.id); },
  async session() { return sessionStorage.getItem("tt-demo-login") ? { email: "demo", admin: true } : null; },
  async signIn() { sessionStorage.setItem("tt-demo-login", "1"); return { email: "demo", admin: true }; },
  async signOut() { sessionStorage.removeItem("tt-demo-login"); },
  async resetPassword() { },
  async setPassword() { },
  onRecovery() { },
  async pushSubKunde() { return false; }, async pushSubStudio() { return false; }, async pushUnsub() { },
  async saveConfig(c) { const d = L(); d.cfg = c; Ls(d); },
  async bookings() { return L().bookings.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); },
  async addBooking(b) { const d = L(); d.bookings.push(b); Ls(d); },
  async updateBooking(id, p) { const d = L(); Object.assign(d.bookings.find(b => b.id === id), p); Ls(d); },
  async deleteBooking(id) { const d = L(); d.bookings = d.bookings.filter(b => b.id !== id); Ls(d); },
  async messages(id) { return L().msgs[id] || []; },
  async addMessage(id, text, img) { const d = L(); (d.msgs[id] = d.msgs[id] || []).push({ sender: "studio", text, img: img || "", created_at: new Date().toISOString() }); Ls(d); },
  async galleryAdd(url, title, tag) { const d = L(); d.gallery.push({ id: Date.now(), url, title, tag, sort: 0 }); Ls(d); },
  async galleryUpdate(id, p) { const d = L(); Object.assign(d.gallery.find(g => g.id === id), p); Ls(d); },
  async galleryDelete(g) { const d = L(); d.gallery = d.gallery.filter(x => x.id !== g.id); Ls(d); }
};

/* ---------- freie Zeiten ---------- */
function freeSlots(cfg, busy, date, dur) {
  const d = pd(date), h = cfg.hours[d.getDay()];
  if (!h || !h.on || cfg.blocked.includes(date)) return [];
  const a = tm(h.from), b = tm(h.to), st = Math.max(10, +cfg.step || 30), buf = +cfg.buffer || 0, min = Date.now() + (+cfg.lead || 0) * 36e5;
  const bz = busy.filter(x => x.date === date && x.status !== "storno" && x.status !== "done").map(x => [tm(x.time), tm(x.time) + (+x.dur || 60) + buf]);
  const out = [];
  for (let t = a; t + dur <= b; t += st) {
    const s = new Date(d); s.setHours(0, t, 0, 0);
    if (s.getTime() < min) continue;
    if (bz.some(([x, y]) => t < y && t + dur + buf > x)) continue;
    out.push(t);
  }
  return out;
}

/* ---------- Chat: Vorlagen & Entwürfe ---------- */
function chat(el, { who, load, send, studioName }) {
  el.innerHTML = `<h3 style="margin-bottom:8px">Vorlagen &amp; Entwürfe</h3><div class="msgs"><p class="mut small">Lade …</p></div>
  <div class="compose"><span class="btn ghost sm filebtn" title="Bild anhängen">Bild<input type="file" accept="image/*"></span><textarea aria-label="Nachricht" placeholder="${who === "studio" ? "Nachricht an den Kunden, z. B. Entwurf ist fertig" : "Nachricht ans Studio"}"></textarea><button class="btn sm">Senden</button></div>`;
  const ms = el.querySelector(".msgs"), ta = el.querySelector("textarea"), fi = el.querySelector("input[type=file]");
  let last = "";
  const draw = async () => {
    let list; try { list = await load(); } catch (e) { ms.innerHTML = '<p class="mut small">Nachrichten konnten nicht geladen werden.</p>'; return; }
    const sig = list.length + ":" + (list[list.length - 1] || {}).created_at; if (sig === last) return; last = sig;
    ms.innerHTML = list.length ? list.map(m => { const u = safeImg(m.img), d = new Date(m.created_at); return `<div class="msg${m.sender === who ? " me" : ""}"><small>${m.sender === "studio" ? esc(studioName) : "Kunde"} · ${d.getDate()}.${d.getMonth() + 1}. ${pad(d.getHours())}:${pad(d.getMinutes())}</small>${esc(m.text)}${u ? `<img data-zoom src="${esc(u)}" alt="Bild">` : ""}</div>`; }).join("")
      : '<p class="mut small">Noch keine Nachrichten. Hier gehen Vorlagen, Fotos der Körperstelle, Fragen und die Entwürfe des Studios hin und her.</p>';
    ms.scrollTop = ms.scrollHeight;
  };
  const go = async (text, img) => { if (!text && !img) return; try { await send(text, img); ta.value = ""; await draw(); } catch (e) { toast("Senden fehlgeschlagen: " + e.message); } };
  el.querySelector(".btn:not(.filebtn)").onclick = () => go(ta.value.trim());
  ta.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(ta.value.trim()); } };
  fi.onchange = async () => { const f = fi.files[0]; fi.value = ""; if (!f) return; try { const u = await shrink(f); await go(ta.value.trim() || (who === "studio" ? "Entwurf" : "Vorlage"), u); } catch (e) { toast("Bild konnte nicht gelesen werden."); } };
  draw();
  const iv = setInterval(() => { if (!document.body.contains(el)) { clearInterval(iv); return; } if (!document.hidden) draw(); }, 15000);
}

function registerSW(path) { if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register(path).catch(() => { }); }

return { DEF, HFONTS, BFONTS, PRESETS, SEC, WD, WDL, MO, MOL, STL, $, esc, pad, ymd, pd, tm, hm, durL, dateL, dateLL, safeImg, code6, merge, applyTheme, logoHtml, toast, shrink, API, freeSlots, chat, registerSW };
})();
