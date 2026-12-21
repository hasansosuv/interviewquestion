/* Linux Academy engine: shared UI helpers, the simulated FIX server, progress tracking,
   sidebar, page layout and routing. Command modules (commands/*.js) call registerCommand(). */
const MODULES = {};
function registerCommand(mod) { MODULES[mod.id] = mod; }

/* ---------------- DOM helper ---------------- */
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  kids.flat(Infinity).forEach(c => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return el;
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------------- tooltip ---------------- */
const tipEl = h("div", { id: "tip" }); document.body.append(tipEl);
function showTip(el, html, side = "below", rich = false) {
  if (!html) return hideTip();
  tipEl.classList.toggle("rich", rich);
  tipEl.innerHTML = html; tipEl.classList.add("show");
  const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect();
  let x, y;
  if (side === "right") {
    x = r.right + 10; y = r.top;
    if (x + t.width > innerWidth - 8) x = r.left - t.width - 10;
    if (x < 8) { x = Math.max(8, r.left); y = r.bottom + 6; }
  } else {
    x = r.left; y = r.bottom + 8;
    if (y + t.height > innerHeight - 8) y = r.top - t.height - 8;
  }
  x = Math.min(Math.max(8, x), innerWidth - t.width - 8);
  y = Math.min(Math.max(8, y), innerHeight - t.height - 8);
  tipEl.style.left = x + "px"; tipEl.style.top = y + "px";
}
function hideTip() { tipEl.classList.remove("show"); }

/* ---------------- concept cards: hover a <span class="kw" data-kw="id"> inside any HTML text ----------------
   Modules call defineTerms({ id: { title, body } }) and write kw("id", "visible text") in their HTML strings. */
const TERMS = {};
function defineTerms(o) { Object.assign(TERMS, o); }
const kw = (id, text) => `<span class="kw" data-kw="${id}" tabindex="0">${text}</span>`;
const kwCard = el => { const t = TERMS[el.dataset.kw]; return t ? `<div class="tip-h">${t.title}</div>${t.body}${t.href && !el.matches("a") ? '<div class="tip-foot">Click to open the full topic →</div>' : ""}` : ""; };
// a term with an href (e.g. a concept's question) opens it on click
document.addEventListener("click", e => { const k = e.target.closest && e.target.closest("span.kw"); const t = k && TERMS[k.dataset.kw]; if (t && t.href) { hideTip(); location.hash = t.href; } });
document.addEventListener("mouseover", e => { const k = e.target.closest && e.target.closest(".kw"); if (k && !k.contains(e.relatedTarget)) showTip(k, kwCard(k), "below", true); });
document.addEventListener("mouseout", e => { const k = e.target.closest && e.target.closest(".kw"); if (k && !k.contains(e.relatedTarget)) hideTip(); });
document.addEventListener("focusin", e => { if (e.target.classList && e.target.classList.contains("kw")) showTip(e.target, kwCard(e.target), "below", true); });
document.addEventListener("focusout", e => { if (e.target.classList && e.target.classList.contains("kw")) hideTip(); });
function tipOn(el, html, side) {
  el.addEventListener("mouseenter", () => showTip(el, typeof html === "function" ? html() : html, side));
  el.addEventListener("mouseleave", hideTip);
  return el;
}

/* ---------------- dropdown: every choice shows its `desc` on hover ---------------- */
function dropdown(items, value, onChange, opts = {}) {
  const wrap = h("div", { class: "dd" + (opts.cls ? " " + opts.cls : "") });
  const btn = h("button", { type: "button", class: "dd-btn" + (opts.mono ? " mono" : "") });
  const menu = h("div", { class: "dd-menu" });
  const current = () => items.find(i => i.value === value);
  const setBtn = () => { btn.textContent = value == null && opts.placeholder ? opts.placeholder : (current() || items[0]).label; };
  setBtn();
  items.forEach(it => {
    const d = h("div", { class: "dd-item" + (it.value === value ? " sel" : "") }, it.label);
    tipOn(d, it.desc, "right");
    d.onclick = e => {
      e.stopPropagation(); value = it.value; setBtn(); hideTip(); wrap.classList.remove("open");
      menu.querySelectorAll(".dd-item").forEach((x, i) => x.classList.toggle("sel", items[i].value === value));
      onChange(it.value);
    };
    menu.append(d);
  });
  btn.onclick = e => {
    e.stopPropagation(); hideTip();
    const open = !wrap.classList.contains("open");
    document.querySelectorAll(".dd.open").forEach(x => x.classList.remove("open"));
    wrap.classList.toggle("open", open);
  };
  tipOn(btn, () => wrap.classList.contains("open") ? "" : (value == null ? opts.btnTip : (current() || {}).desc));
  wrap.append(btn, menu);
  return wrap;
}
document.addEventListener("click", () => document.querySelectorAll(".dd.open").forEach(x => x.classList.remove("open")));

async function copyText(text, btn) {
  try { await navigator.clipboard.writeText(text); }
  catch { const t = h("textarea", {}, text); document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); }
  const old = btn.textContent; btn.textContent = "Copied"; setTimeout(() => btn.textContent = old, 1200);
}

/* ---------------- badges ---------------- */
const LEVEL_CLASS = { Beginner: "lvl-b", Intermediate: "lvl-i", Advanced: "lvl-a" };
const levelBadge = l => h("span", { class: "badge " + (LEVEL_CLASS[l] || "") }, l);
const SAFETY = {
  safe: ["Safe", "Only reads and shows information. Nothing on the server changes."],
  caution: ["Caution", "Changes files, for example compresses them or changes permissions. Check the list of matches first."],
  destructive: ["Destructive", "Deletes data. This cannot be undone. Always run with -print first and check the list."],
};
function safetyBadge(s) { const [t, d] = SAFETY[s]; return tipOn(h("span", { class: "badge safety-" + s }, t), `<b>${t}</b>: ${d}`); }

/* ---------------- simulated FIX server (shared by all commands) ----------------
   Ages are minutes before NOW. Order is depth-first, the order find prints in. */
const NOW = new Date("2026-12-19T10:00:00");
const K = 1024, M = K * K, G = M * K, DAY = 1440;
const FS = [
  ["/",                                              "d", 4096,      2*DAY,   "root",  "755"],
  ["/var",                                           "d", 4096,      30*DAY,  "root",  "755"],
  ["/var/log",                                       "d", 4096,      1,       "root",  "755"],
  ["/var/log/fix",                                   "d", 4096,      2,       "fix",   "755"],
  ["/var/log/fix/session.log",                       "f", 2.4*M,     5,       "fix",   "644"],
  ["/var/log/fix/messages.log",                      "f", 15*M,      2,       "fix",   "644"],
  ["/var/log/fix/event.log",                         "f", 120*K,     30,      "fix",   "644"],
  ["/var/log/fix/current.log",                       "l", 11,        5,       "fix",   "777", "session.log"],
  ["/var/log/fix/session.log.1.gz",                  "f", 380*K,     DAY+60,  "fix",   "644"],
  ["/var/log/fix/session.log.2.gz",                  "f", 410*K,     2*DAY+60,"fix",   "644"],
  ["/var/log/fix/session.log.old",                   "f", 1.3*G,     10*DAY,  "fix",   "644"],
  ["/var/log/fix/heartbeat.tmp",                     "f", 0,         90,      "fix",   "600"],
  ["/var/log/fix/archive",                           "d", 4096,      20*DAY,  "fix",   "755"],
  ["/var/log/ra-hub",                                "d", 4096,      1,       "rahub", "750"],
  ["/var/log/ra-hub/application.log",                "f", 48*M,      1,       "rahub", "640"],
  ["/var/log/ra-hub/application.log.2026-12-18.gz",  "f", 6*M,       DAY+120, "rahub", "640"],
  ["/var/log/ra-hub/gc.log",                         "f", 900*K,     3*DAY,   "rahub", "640"],
  ["/var/log/ra-hub/error.log",                      "f", 0,         45*DAY,  "rahub", "640"],
  ["/opt",                                           "d", 4096,      60*DAY,  "root",  "755"],
  ["/opt/fix",                                       "d", 4096,      60*DAY,  "fix",   "755"],
  ["/opt/fix/bin",                                   "d", 4096,      60*DAY,  "fix",   "755"],
  ["/opt/fix/bin/start-fix.sh",                      "f", 1.2*K,     60*DAY,  "fix",   "755"],
  ["/opt/fix/bin/stop-fix.sh",                       "f", 800,       60*DAY,  "fix",   "755"],
  ["/opt/fix/config",                                "d", 4096,      3*DAY,   "fix",   "750"],
  ["/opt/fix/config/session.cfg",                    "f", 2.1*K,     3*DAY,   "fix",   "640"],
  ["/opt/fix/config/session.cfg.bak",                "f", 2*K,       40*DAY,  "fix",   "640"],
  ["/opt/fix/config/client-ABC.cfg",                 "f", 1.5*K,     10*DAY,  "fix",   "640"],
  ["/opt/fix/config/keystore.jks",                   "f", 4*K,       200*DAY, "fix",   "600"],
  ["/opt/fix/config/truststore.jks",                 "f", 3*K,       200*DAY, "fix",   "600"],
  ["/opt/fix/run",                                   "d", 4096,      5,       "fix",   "755"],
  ["/opt/fix/run/fix.sock",                          "s", 0,         5,       "fix",   "777"],
  ["/opt/fix/store",                                 "d", 4096,      1,       "fix",   "750"],
  ["/opt/fix/store/CLIENT1-BROKER.body",             "f", 25*M,      1,       "fix",   "640"],
  ["/opt/fix/store/CLIENT1-BROKER.header",           "f", 300*K,     1,       "fix",   "640"],
  ["/opt/fix/store/CLIENT1-BROKER.seqnums",          "f", 32,        1,       "fix",   "640"],
  ["/opt/fix/store/CLIENT1-BROKER.session",          "f", 64,        DAY-30,  "fix",   "640"],
  ["/tmp",                                           "d", 4096,      120,     "root",  "1777"],
  ["/tmp/fix-traffic.pcap",                          "f", 85*M,      120,     "root",  "644"],
  ["/tmp/core.1234",                                 "f", 2.1*G,     6*DAY,   "root",  "600"],
].map(([path, type, size, age, owner, perm, target], i) => ({
  path, type, size: Math.round(size), age, owner, group: owner, perm, target, inode: 131072 + i * 17,
}));
const byPath = Object.fromEntries(FS.map(e => [e.path, e]));
const depthOf = p => p === "/" ? 0 : p.split("/").length - 1;
const baseName = p => p === "/" ? "/" : p.slice(p.lastIndexOf("/") + 1);
function parentOf(p) { if (p === "/") return null; const i = p.lastIndexOf("/"); return i === 0 ? "/" : p.slice(0, i); }
const childrenOf = p => FS.filter(e => e.path !== p && parentOf(e.path) === p);
const isUnder = (e, start) => e.path === start || e.path.startsWith(start === "/" ? "/" : start + "/");
FS.forEach(e => { e.isEmpty = e.type === "d" ? childrenOf(e.path).length === 0 : (e.type === "f" && e.size === 0); });

function human(bytes) {
  if (bytes < 1024) return String(bytes);
  const units = ["K", "M", "G", "T"]; let v = bytes, u = -1;
  do { v /= 1024; u++; } while (v >= 1024 && u < units.length - 1);
  if (v < 10) { const r = Math.ceil(v * 10) / 10; return (r >= 10 ? Math.ceil(v) : r.toFixed(1)) + units[u]; }
  return Math.ceil(v) + units[u];
}
function ago(min) {
  if (min < 60) return min + " min ago";
  if (min < DAY) return Math.floor(min / 60) + " h ago";
  const d = Math.floor(min / DAY); return d + (d === 1 ? " day ago" : " days ago");
}
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
function lsDate(min) {
  const d = new Date(NOW.getTime() - min * 60000), day = String(d.getDate()).padStart(2, " ");
  if (min > 182 * DAY) return `${MON[d.getMonth()]} ${day}  ${d.getFullYear()}`;
  return `${MON[d.getMonth()]} ${day} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function permString(e) {
  const t = { f: "-", d: "d", l: "l", s: "s", p: "p" }[e.type] || "-";
  const m = parseInt(e.perm, 8);
  let s = "rwxrwxrwx".split("").map((c, i) => (m & (1 << (8 - i))) ? c : "-").join("");
  if (m & 0o1000) s = s.slice(0, 8) + (s[8] === "x" ? "t" : "T");
  return t + s;
}
const pad = (s, n) => String(s).padStart(n);
const padR = (s, n) => String(s).padEnd(n);

/* ---------------- progress (saved in this browser) ---------------- */
const Progress = {
  key: "linuxAcademy.progress.v1",
  load() { try { return JSON.parse(localStorage.getItem(this.key)) || {}; } catch { return {}; } },
  save(d) { try { localStorage.setItem(this.key, JSON.stringify(d)); } catch { /* storage unavailable */ } },
  get(cmd, kind) { return ((this.load()[cmd] || {})[kind]) || {}; },
  mark(cmd, kind, id) { const d = this.load(); d[cmd] = d[cmd] || {}; d[cmd][kind] = d[cmd][kind] || {}; d[cmd][kind][id] = true; this.save(d); },
  reset(cmd) { const d = this.load(); delete d[cmd]; this.save(d); },
  set(cmd, kind, id, v) { const d = this.load(); d[cmd] = d[cmd] || {}; d[cmd][kind] = d[cmd][kind] || {}; d[cmd][kind][id] = v; this.save(d); },
};

/* ---------------- extension hooks (filled by theory-engine.js) ----------------
   PAGES[first path segment](parts) renders a non-command page, e.g. #/c/<concept>, #/review.
   HOOKS.sidebarTop(track) / sidebarBefore(list, track, q, activeId) / commandHeader(mod) / trackHome(track) return elements. */
const PAGES = {};
const HOOKS = {};
const hook = (name, ...a) => (HOOKS[name] ? HOOKS[name](...a) : null);

/* ---------------- multiple-choice question ---------------- */
function mcqBox(q, onCorrect) {
  const fb = h("div", { class: "mcq-fb" });
  const box = h("div", { class: "mcq" }, h("div", { class: "mcq-q", html: q.q }));
  q.options.forEach((o, i) => {
    const b = h("button", { class: "mcq-opt", html: o });
    b.onclick = () => {
      box.querySelectorAll(".mcq-opt").forEach(x => x.classList.remove("right", "wrong"));
      if (i === q.answer) { b.classList.add("right"); fb.className = "mcq-fb ok"; fb.innerHTML = "<b>Correct.</b> " + q.why; onCorrect && onCorrect(); }
      else { b.classList.add("wrong"); fb.className = "mcq-fb bad"; fb.textContent = "Not quite. Try another answer."; }
    };
    box.append(b);
  });
  box.append(fb);
  return box;
}

/* ---------------- sidebar ---------------- */
let sidebarQuery = "";
/* Tracks (Linux, Docker, Kubernetes): each has its own catalogue (catalog.js: TRACKS).
   A command belongs to the track whose catalogue lists it; #/@<track> opens a track's overview. */
let currentTrack = "linux";
const trackById = id => TRACKS.find(t => t.id === id) || TRACKS[0];
const trackOf = cmdId => (TRACKS.find(t => t.catalog.some(c => c.commands.some(([id]) => id === cmdId))) || TRACKS[0]).id;
function renderSidebar(activeId) {
  const sb = document.getElementById("sidebar"); sb.innerHTML = "";
  const track = trackById(currentTrack);
  const search = h("input", { type: "search", class: "search", placeholder: `Filter ${track.label}…`, value: sidebarQuery });
  const list = h("div");
  const draw = () => {
    const q = sidebarQuery.trim().toLowerCase(); list.innerHTML = "";
    hook("sidebarBefore", list, track, q, activeId);
    track.catalog.forEach(cat => {
      const items = cat.commands.filter(([id, desc, label = id]) => !q || label.toLowerCase().includes(q) || desc.toLowerCase().includes(q) || cat.category.toLowerCase().includes(q));
      if (!items.length) return;
      list.append(h("div", { class: "cat" }, cat.category));
      items.forEach(([id, desc, label = id]) => {
        const mod = MODULES[id];
        if (!mod) { list.append(tipOn(h("div", { class: "cmd-item soon" }, h("span", { class: "cmd-name" }, label), h("span", { class: "cmd-desc" }, desc), h("span", { class: "soon-tag" }, "soon")), `<b>${esc(label)}</b>: ${esc(desc)}. Coming soon.`, "right")); return; }
        const done = Object.keys(Progress.get(id, "lessons")).length;
        list.append(h("a", { class: "cmd-item" + (id === activeId ? " active" : ""), href: `#/${id}/learn` },
          h("span", { class: "cmd-name" }, label), h("span", { class: "cmd-desc" }, desc), mod.lessons.length ? h("span", { class: "pill" }, `${done}/${mod.lessons.length}`) : h("span")));
      });
    });
    if (!list.children.length) list.append(h("div", { class: "empty" }, "Nothing matches."));
  };
  search.oninput = () => { sidebarQuery = search.value; draw(); };
  draw();
  const tabs = h("nav", { class: "tracks" }, TRACKS.map(t => h("a", { href: `#/@${t.id}`, class: t.id === track.id ? "active" : null }, t.label)));
  sb.append(h("a", { class: "brand-title", href: `#/@${track.id}` }, "Tech Academy"), h("div", { class: "brand-sub" }, track.sub), tabs, hook("sidebarTop", track), search, list);
}

/* A track's overview page: its categories, with every command (live ones clickable, the rest "soon"). */
function renderTrackHome(track) {
  const main = document.getElementById("main"); main.innerHTML = "";
  const all = track.catalog.flatMap(c => c.commands), live = all.filter(([id]) => MODULES[id]).length;
  main.append(h("div", { class: "page" },
    h("div", { class: "cmd-header" }, h("h1", {}, track.label, h("span", { class: "badge level" }, live ? `${live} of ${all.length} commands ready` : "Coming soon")),
      h("p", { class: "lead", html: track.intro })),
    hook("trackHome", track),
    h("div", { class: "track-grid" }, track.catalog.map(cat => h("div", { class: "card track-cat" }, h("h2", {}, cat.category),
      h("div", { class: "track-cmds" }, cat.commands.map(([id, desc, label = id]) => MODULES[id]
        ? h("a", { class: "track-cmd", href: `#/${id}/learn` }, h("code", {}, label), h("span", {}, desc))
        : h("div", { class: "track-cmd soon" }, h("code", {}, label), h("span", {}, desc), h("em", {}, "soon")))))))));
  window.scrollTo(0, 0);
}

/* ---------------- page layout + routing:  #/<command>/<area>/<sub> ---------------- */
const AREAS = [
  ["learn", "Learn", "Lessons and explanations"],
  ["lab", "Command Lab", "Build commands interactively"],
  ["practice", "Practice", "Challenges and quiz"],
  ["reference", "Reference", "Quick lookup"],
  ["usecases", "Use cases", "Real-world scenarios"],   // shown for modules that provide it
];
/* Use-case sections: compact data -> HTML. x = { t: title, s: scenario, c: command(s), o: output, p: extra html, why, warn } */
function ucHtml(x) {
  if (x.html) return x.html;
  const T = v => `<pre class="term">${esc(v)}</pre>`;
  const cmds = [].concat(x.c || []);
  return (x.s ? `<div class="uc-scn"><b>Scenario:</b> ${x.s}</div>` : "")
    + (cmds.length ? T(cmds.join("\n")) : "")
    + (x.o ? `<p class="small" style="margin:0">Output:</p>${T(x.o)}` : "")
    + (x.p || "")
    + (x.why ? `<div class="verdict ok"><b>Why useful?</b> ${x.why}</div>` : "")
    + (x.warn ? `<div class="verdict warn"><b>Careful:</b> ${x.warn}</div>` : "");
}
/* The Use cases tab. U = [sections] or { intro, sections, takeaway }. Content files call useCases(id, U). */
function renderUseCases(c, sub, mod, U) {
  if (Array.isArray(U)) U = { sections: U };
  const secs = U.sections, title = s => s.title || s.t;
  c.append(h("div", { class: "card" }, h("h2", {}, `When would you use ${mod.name || mod.id}?`),
    U.intro ? h("div", { class: "lesson-text", html: U.intro }) : null,
    h("div", { class: "uc-toc" }, secs.map((s, i) => h("a", { href: `#/${mod.id}/usecases/${i + 1}` }, h("b", {}, `${i + 1}.`), title(s))))));
  const cards = secs.map((s, i) => h("div", { class: "card", id: `uc-${i + 1}` }, h("h2", {}, `${i + 1}. ${title(s)}`), h("div", { class: "lesson-text", html: ucHtml(s) })));
  c.append(...cards);
  const end = U.takeaway || U.outro;
  if (end) c.append(h("div", { class: "card" }, h("div", { class: "lesson-text", html: U.takeaway ? `<p><b>The practical takeaway:</b> ${U.takeaway}</p>` : end })));
  const n = parseInt(sub, 10);
  if (n >= 1 && n <= cards.length) setTimeout(() => { cards[n - 1].scrollIntoView({ block: "start" }); cards[n - 1].classList.add("uc-target"); setTimeout(() => cards[n - 1].classList.remove("uc-target"), 1500); }, 0);
}
function useCases(id, U) { const mod = MODULES[id]; if (mod) mod.areas.usecases = (c, sub) => renderUseCases(c, sub, mod, U); }
/* Outcome chips link somewhere useful: mod.outcomeLinks[i] ("learn/2", "usecases/3", ...) if given,
   otherwise the lesson whose title and text share the most words with the outcome. */
function outcomeHref(mod, o, i) {
  if (mod.outcomeLinks && mod.outcomeLinks[i]) return `#/${mod.id}/${mod.outcomeLinks[i]}`;
  const words = o.toLowerCase().match(/[a-z0-9-]{3,}/g) || [];
  let best = 0, bestScore = 0;
  (mod.lessons || []).forEach((L, li) => {
    const text = `${L.title || ""} ${L.title || ""} ${typeof L.explain === "string" ? L.explain : ""}`.toLowerCase();
    const sc = words.filter(w => text.includes(w)).length;
    if (sc > bestScore) { best = li; bestScore = sc; }
  });
  return `#/${mod.id}/learn/${best + 1}`;
}
function route() {
  hideTip();
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  if (PAGES[parts[0]]) { document.getElementById("main").innerHTML = ""; PAGES[parts[0]](parts); window.scrollTo(0, 0); return; }   // the page renders the sidebar itself
  if (parts[0].startsWith("@")) { currentTrack = trackById(parts[0].slice(1)).id; renderSidebar(null); return renderTrackHome(trackById(currentTrack)); }
  const mod = MODULES[parts[0]] || Object.values(MODULES)[0];
  if (trackOf(mod.id) !== currentTrack) { currentTrack = trackOf(mod.id); sidebarQuery = ""; }
  const area = AREAS.some(a => a[0] === parts[1]) && mod.areas[parts[1]] ? parts[1] : "learn";
  renderSidebar(mod.id);
  const main = document.getElementById("main"); main.innerHTML = "";
  const body = h("div");
  main.append(h("div", { class: "page" },
    h("div", { class: "cmd-header" },
      h("h1", {}, h("code", {}, mod.name || mod.id), mod.title, levelBadge(mod.level)),
      h("p", { class: "lead" }, mod.summary),
      h("ul", { class: "outcomes" }, mod.outcomes.map((o, i) => h("li", {}, h("a", { href: outcomeHref(mod, o, i), title: "Go to where this is covered" }, o)))),
      hook("commandHeader", mod)),
    h("nav", { class: "areas" }, AREAS.filter(([id]) => mod.areas[id]).map(([id, label, sub]) => h("a", { href: `#/${mod.id}/${id}`, class: id === area ? "active" : null }, h("b", {}, label), h("span", {}, sub)))),
    body));
  mod.areas[area](body, parts[2]);
  window.scrollTo(0, 0);
}
/* Collapsible sections, everywhere: every <details> in #main gets a "Collapse" button at its bottom (so you don't scroll
   back up after reading), and a page with 2+ of them gets an "Expand all / Collapse all" bar before the first one.
   Runs on every render through a MutationObserver, so new pages and topics get it automatically. */
function enhanceCollapsibles(root) {
  const all = [...root.querySelectorAll("details")];
  all.forEach(d => {
    if (d.dataset.enh) return;
    d.dataset.enh = "1";
    const sum = d.querySelector(":scope > summary");
    if (!sum) return;
    d.append(h("button", { type: "button", class: "collapse-end", title: "Collapse this section",
      onclick: () => { d.open = false; if (sum.getBoundingClientRect().top < 0) sum.scrollIntoView({ block: "start" }); } }, "\u25B4 Collapse"));
  });
  if (all.length >= 2 && !root.querySelector(".collapse-bar")) {
    const setAll = v => root.querySelectorAll("details").forEach(x => { x.open = v; });
    all[0].before(h("div", { class: "collapse-bar" },
      h("button", { type: "button", onclick: () => setAll(true) }, "\u25BE Expand all"),
      h("button", { type: "button", onclick: () => setAll(false) }, "\u25B4 Collapse all")));
  }
}
(() => {
  const main = document.getElementById("main");
  if (main) new MutationObserver(() => enhanceCollapsibles(main)).observe(main, { childList: true, subtree: true });
})();
function startAcademy() {
  window.addEventListener("hashchange", route);
  route();
}
