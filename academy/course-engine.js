/* Course engine: structured, interactive learning modules (first user: the FIX Protocol track).
   Content files only hold data and call:
     tagDict(id, { <tag>: { name, section, short, def, why, req, reqNote, example, values, lesson, related } })
     courseModule({ id, track, code, title, spec, dict, summary, objectives, messages, anatomy, map, upcoming, lessons, practice })
   A lesson is { id, title, summary, prereq: [lesson n], related: [html refs], later: [html refs], blocks: [...], check: [...] }.
   Blocks: p, h, note, more, message, anatomy, field, flow, msgtypes (clickable MsgType explorer: { t: "msgtypes", items: [{ v, name, purpose, def, situation, tags, msgs, note }] }).  Check / exercise types: mcq, match, sections, pick, mistakes, classify, identify.
   Text inside content may use [[tag:35]], [[tag:35|label]], [[mt:A]], [[mt:A|label]] (a MsgType; <code>35=A</code> is linked automatically), [[lesson:3]], [[lesson:3|label]], [[locked:Topic]] and the
   theory links [[grep]] / [[systemd]] (theory-engine.js expandLinks).
   Routes:  #/m/<module>   #/m/<module>/<n>   #/m/<module>/practice   (#/m/<module>/tags/<tag>: opens the explaining lesson + FIX lookup)
   FIX lookup (top bar, or press /): search every tag by number or name, and every MsgType (35) value. */
const COURSE_MODULES = {}, TAG_DICTS = {};
const MT_INFO = {};   // "<dict>:<MsgType>" → { item, mod, L }: the msgtypes-explorer entry that explains a message type
/* tags: { <num>: {...} }. modId = the module that introduces (and explains) these tags; t.lesson is a lesson of that module. */
function tagDict(id, tags, modId) { Object.values(tags).forEach(t => { t.mod = t.mod || modId; }); TAG_DICTS[id] = Object.assign(TAG_DICTS[id] || {}, tags); }
/* Add to a tag introduced earlier, e.g. new MsgType values: tagExtend("fix42", 35, { values: { 7: "Advertisement" } }) */
function tagExtend(id, num, props) { const t = TAG_DICTS[id][num]; Object.entries(props).forEach(([k, v]) => { t[k] = v && typeof v === "object" && !Array.isArray(v) ? Object.assign({}, t[k], v) : v; }); }
const modOrder = mod => Object.values(COURSE_MODULES).filter(m => m.track === mod.track).indexOf(mod);
/* Tags a module's learner has met: those introduced by this module or an earlier one in the same track. */
const tagsUpTo = mod => Object.entries(dictOf(mod)).filter(([, t]) => { const home = COURSE_MODULES[t.mod]; return !home || home === mod || (home.track === mod.track && modOrder(home) <= modOrder(mod)); });
const dictOf = mod => TAG_DICTS[mod.dict] || {};
const lessonHref = (mod, n) => `#/m/${mod.id}/${n}`;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const modulesOf = trackId => Object.values(COURSE_MODULES).filter(m => m.track === trackId);
/* Courses group modules: courseGroup({ id, track, title, spec, summary, modules: [module ids] }) or { ..., soon: true } for a planned course. */
const COURSE_GROUPS = {};
function courseGroup(def) { COURSE_GROUPS[def.id] = def; }
const groupsOf = trackId => Object.values(COURSE_GROUPS).filter(c => c.track === trackId);
const groupMods = c => (c.modules || []).map(id => COURSE_MODULES[id]).filter(Boolean);
const groupOfMod = mod => Object.values(COURSE_GROUPS).find(c => (c.modules || []).includes(mod.id));
const courseHref = c => `#/course/${c.id}`;
const coreMods = c => groupMods(c).filter(m => !m.optional);

function courseModule(def) {
  COURSE_MODULES[def.id] = def;
  Object.entries(def.terms || {}).forEach(([k, v]) => { TERMS[`fxterm:${k}`] = v; });   // [[term:k|text]]: hover-only popups
  def.lessons.forEach((L, i) => {
    L.n = i + 1;
    TERMS[`les:${def.id}:${L.n}`] = { title: `Lesson ${L.n}: ${L.title}`, body: `<p>${L.summary}</p>`, href: lessonHref(def, L.n) };
  });
  def.lessons.forEach(L => L.blocks.forEach(b => { if (b.t === "msgtypes" || b.t === "mtaccordion") b.items.forEach(item => { MT_INFO[`${def.dict}:${item.v}`] = { item, mod: def, L }; }); }));
  Object.entries((dictOf(def)[35] || {}).values || {}).forEach(([v, name]) => {
    const info = MT_INFO[`${def.dict}:${v}`];
    TERMS[`mt:${def.dict}:${v}`] = { title: `35=${v} · ${name}`, body: `<p>${info ? info.item.purpose + "." : "Message type."}</p><p class="xs">Click for details and an example.</p>` };
  });
  Object.entries(dictOf(def)).forEach(([num, t]) => {
    TERMS[`tag:${def.dict}:${num}`] = { title: `${num} · ${t.name}`, body: `<p>${t.short}</p><p class="xs">${t.section} · ${t.req}</p><p class="xs">Click for the full definition.</p>` };
  });
}

/* ---------- text: course links, then theory links ---------- */
const mtName = (mod, v) => ((dictOf(mod)[35] || {}).values || {})[v];
const mtRef = (mod, v, inner) => `<span class="kw fx-mtref" tabindex="0" data-kw="mt:${mod.dict}:${esc(v)}" data-mod="${mod.id}" data-mt="${esc(v)}">${inner}</span>`;
function fxText(mod, html, base = mod) {   // base: the module relative [[lesson:N]] links belong to (a tag's home module in tag cards)
  const dict = dictOf(mod);
  html = String(html == null ? "" : html)
    .replace(/\[\[term:([a-z0-9-]+)\|([^\]]+)\]\]/g, (m, k, t) => TERMS[`fxterm:${k}`] ? `<span class="kw fx-term" tabindex="0" data-kw="fxterm:${k}">${t}</span>` : t)
    .replace(/\[\[mt:([0-9A-Za-z]{1,2})(?:\|([^\]]+))?\]\]/g, (m, v, label) => mtName(mod, v) ? mtRef(mod, v, `<code class="mt">35=${v}</code>${label ? " " + label : ""}`) : (label || v))
    .replace(/<code>35=([0-9A-Za-z]{1,2})<\/code>/g, (m, v) => mtName(mod, v) ? mtRef(mod, v, m) : m)
    .replace(/\[\[tag:(\d+)(?:\|([^\]]+))?\]\]/g, (m, n, label) => dict[n]
      ? `<span class="kw fx-tagref" tabindex="0" data-kw="tag:${mod.dict}:${n}" data-mod="${mod.id}" data-tag="${n}">${label || `${esc(dict[n].name)} (${n})`}</span>` : (label || n))
    .replace(/\[\[lesson:(?:([a-z0-9-]+)\/)?(\d+)(?:\|([^\]]+))?\]\]/g, (m, other, n, label) => {
      const M = other ? COURSE_MODULES[other] : base, L = M && M.lessons[n - 1];
      return L ? `<a class="kw clink" data-kw="les:${M.id}:${n}" href="${lessonHref(M, n)}">${label || `${M === mod ? "" : M.code + ", "}Lesson ${n}: ${esc(L.title)}`}</a>` : (label || m);
    })
    .replace(/\[\[locked:([^\]]+)\]\]/g, (m, t) => `<span class="fx-locked" title="Covered in a later module">${t}</span>`);
  return typeof expandLinks === "function" ? expandLinks(html) : html;
}
const fxHtml = (mod, tag, cls, html) => h(tag, { class: cls, html: fxText(mod, html) });

/* ---------- progress ---------- */
const lessonDone = (mod, L) => !!Progress.get(mod.id, "lessons")[L.id];
const modDone = mod => mod.lessons.filter(L => lessonDone(mod, L)).length;
function lessonStatus(mod, L) {
  if (lessonDone(mod, L)) return "done";
  const c = Progress.get(mod.id, "checks");
  return Object.keys(c).some(k => k.startsWith(L.id + ":")) ? "part" : "none";
}

const reqClass = r => /^Required/.test(r) ? "req" : /Conditional/.test(r) ? "cond" : "opt";
function tagCard(mod, num, value) {
  const t = dictOf(mod)[num];
  if (!t) return h("p", { class: "muted" }, `Tag ${num} is not part of this module.`);
  const home = COURSE_MODULES[t.mod] || mod, L = t.lesson && home.lessons[t.lesson - 1];
  const sec = (label, html) => html ? h("div", { class: "fx-sec-row" }, h("h4", {}, label), h("div", { class: "fx-sec-txt", html: fxText(mod, html, home) })) : null;
  const meaning = value != null && t.values && t.values[value];
  return h("div", { class: "fx-tagcard" },
    h("div", { class: "fx-tag-top" }, h("span", { class: "fx-tagnum" }, num),
      h("div", {}, h("div", { class: "fx-tagname" }, t.name), h("div", { class: "xs muted" }, `${t.section} · ${mod.spec}`))),
    h("div", { class: "fx-req " + reqClass(t.req) }, h("b", {}, t.req), t.reqNote ? h("span", { html: fxText(mod, " · " + t.reqNote, home) }) : null),
    value != null ? h("div", { class: "fx-kv" }, h("span", { class: "xs muted" }, "In this message"), h("code", {}, `${num}=${value}`), meaning ? h("span", {}, `→ ${meaning}`) : null) : null,
    sec("Definition", t.def), sec("Why it exists", t.why), sec("Example", t.example),
    t.values ? sec("Values you will see", Object.entries(t.values).map(([k, v]) => `<code>${num}=${esc(k)}</code> ${esc(v)}`).join("<br>")) : null,
    sec("Related", (t.related || []).map(n => `[[tag:${n}]]`).join(" · ")),
    h("div", { class: "fx-sec-row" }, h("h4", {}, "Explained in"), L ? h("a", { class: "clink", href: lessonHref(home, L.n) }, `${home === mod ? "" : home.code + ", "}Lesson ${L.n}: ${L.title} →`) : h("span", { class: "fx-locked" }, t.later || "A later module")));
}
/* ---------- tag details: open in FIX lookup (no side panel) ---------- */
function openTag(modId, num, value) {
  const mod = COURSE_MODULES[modId]; if (!mod) return;
  if (LOOKUP) { LOOKUP.showTag(num, value); return; }
  openLookup(mod.track, { tag: num, value });
}
document.addEventListener("click", e => {
  const r = e.target.closest && e.target.closest(".fx-tagref[data-tag]");
  if (r) { e.preventDefault(); openTag(r.dataset.mod, r.dataset.tag); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("fx-tagref")) openTag(e.target.dataset.mod, e.target.dataset.tag);
});

/* ---------- FIX message rendering ---------- */
/* SOH (0x01) is drawn as ^A, its terminal representation. It is a label, not a control. */
const fxDelim = "caret";
const sectionOf = (mod, tag) => (dictOf(mod)[tag] || {}).section || "Body";
const delimEl = () => h("span", { class: "fx-delim " + fxDelim, title: "SOH (ASCII 0x01), shown as ^A" }, "^A");
/* One field as a button: hover = short tooltip, click = handler (default: open the tag in FIX lookup). */
function fieldBtn(mod, tag, value, onClick, extraCls) {
  const t = dictOf(mod)[tag];
  const b = h("button", { type: "button", class: "fx-field " + (extraCls || ""), "data-sec": sectionOf(mod, tag).toLowerCase() },
    h("b", {}, String(tag)), "=", value === "" ? h("i", { class: "fx-empty" }, "(empty)") : value);
  tipOn(b, t ? `<b>${tag} · ${esc(t.name)}</b><br>${esc(t.short)}` : `<b>Tag ${tag}</b>`, "below");
  b.onclick = () => (onClick ? onClick(b) : openTag(mod.id, tag, value));
  return b;
}
/* The message explorer: Header | Body | Trailer groups, every field clickable. opts: { focus: "Header" | "Body" | "Trailer" } */
let fxLessonTitle = "";
function msgView(mod, msgId, opts = {}) {
  const m = mod.messages[msgId];
  const v35 = (m.fields.find(([t]) => t === 35) || [])[1];
  const bare = opts.bare || (v35 && fxLessonTitle.includes(`(35=${v35})`));
  const label = opts.label || (opts.noLabel ? "" : !bare ? m.label : m.label.includes(" · ") ? m.label.split(" · ").slice(1).join(" · ") : "");
  const el = h("div", { class: "fx-msg" + (opts.focus ? " focus-" + opts.focus.toLowerCase() : "") + (opts.side ? " side-" + opts.side : "") });
  const fv = t => (m.fields.find(([n]) => n === t) || [])[1];
  const dir = opts.side ? h("span", { class: "fx-dir", title: "Sender (49) → target (56)" }, fv(49), " → ", fv(56)) : null;
  const groups = ["Header", "Body", "Trailer"].map(S => {
      const fs = m.fields.filter(([t]) => sectionOf(mod, t) === S);
      return h("div", { class: "fx-group " + S.toLowerCase() }, h("div", { class: "fx-group-lbl" }, S),
        h("div", { class: "fx-stream" }, fs.map(([t, v]) => [fieldBtn(mod, t, v), delimEl()])));
    });
  el.replaceChildren(...[label || dir ? h("div", { class: "fx-msg-bar" }, h("span", { class: "fx-msg-label" }, label), dir ? h("span", { class: "spacer" }) : null, dir) : null,
      h("div", { class: "fx-groups" }, groups),
      m.note ? fxHtml(mod, "div", "fx-msg-note", m.note) : null].filter(Boolean));
  return el;
}
/* A plain stream of fields (exercises): fields = [[tag, value], ...]; onField(i, button) */
function fieldStream(mod, fields, onField) {
  return h("div", { class: "fx-stream plain" }, fields.map(([t, v], i) => [fieldBtn(mod, t, v, b => onField(i, b)), delimEl()]));
}

/* ---------- MsgType explorer: a table of message types with a selected row and its details ---------- */
/* A small popover for one field: tag, name, value meaning, short definition. Closes on outside click or Escape. */
function fieldPop(anchor, mod, tag, value) {
  document.querySelectorAll(".fx-pop").forEach(x => x.remove());
  const t = dictOf(mod)[tag] || {}, meaning = t.values && t.values[value];
  const pop = h("div", { class: "fx-pop", role: "dialog" },
    h("div", { class: "fx-pop-top" }, h("code", {}, `${tag}=${value}`), h("b", {}, t.name || `Tag ${tag}`)),
    meaning ? h("div", { class: "fx-pop-val" }, "Value ", h("code", {}, value), ` = ${meaning}`) : null,
    t.short ? h("div", { class: "fx-pop-def", html: fxText(mod, t.def || t.short) }) : null,
    h("div", { class: "fx-pop-meta" }, `${t.section || "Body"} · ${t.req || ""}${t.reqNote ? " " + t.reqNote : ""}`),
    h("button", { type: "button", class: "fx-pop-more", onclick: () => { pop.remove(); openTag(mod.id, tag, value); } }, "Full definition →"));
  document.body.append(pop);
  const r = anchor.getBoundingClientRect(), w = pop.offsetWidth;
  pop.style.left = `${Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - w - 8))}px`;
  pop.style.top = `${window.scrollY + r.bottom + 6}px`;
  const close = e => { if (e.type === "keydown" ? e.key === "Escape" : !pop.contains(e.target) && e.target !== anchor) { pop.remove(); off(); } };
  const off = () => { document.removeEventListener("mousedown", close, true); document.removeEventListener("keydown", close, true); window.removeEventListener("hashchange", off); pop.remove(); };
  setTimeout(() => { document.addEventListener("mousedown", close, true); document.addEventListener("keydown", close, true); window.addEventListener("hashchange", off); });
}
/* A message fragment: only the message-specific fields, between placeholders for the standard header and trailer the engine adds. */
function fragView(mod, fields) {
  const parts = [];
  fields.forEach(([t, v], i) => { if (i) parts.push(h("span", { class: "fx-frag-d", title: "SOH (0x01), written as | in documentation" }, "|")); parts.push(fieldBtn(mod, t, v, b => fieldPop(b, mod, t, v))); });
  return h("div", { class: "fx-frag" }, h("span", { class: "fx-frag-env", title: "Standard header added by the FIX engine (8, 9, 49, 56, 34, 52…)" }, "header …"), parts,
    h("span", { class: "fx-frag-env", title: "Standard trailer added by the FIX engine (10)" }, "… trailer"));
}
/* Full detail of an administrative message (accordion row and FIX lookup card). */
function adminDetail(mod, it) {
  const dict = dictOf(mod), sec = (label, ...kids) => h("div", { class: "fx-ad-sec" }, h("h4", {}, label), ...kids);
  return h("div", { class: "fx-ad" },
    h("div", { class: "fx-ad-col" },
      sec("Definition", fxHtml(mod, "div", "lesson-text", it.def + (it.more ? " " + it.more : ""))),
      it.situation ? sec("Practical situation", fxHtml(mod, "div", "lesson-text", it.situation)) : null,
      sec(it.tags.length > 1 ? "Important tags" : "Important tag", h("table", { class: "fx-ad-tags" }, h("tr", {}, ["Tag", "Field", "Purpose"].map(x => h("th", {}, x))),
        it.tags.map(([n, purpose]) => h("tr", {}, h("td", { html: fxText(mod, `[[tag:${n}|${n}]]`) }), h("td", {}, (dict[n] || {}).name || ""), h("td", {}, purpose)))))),
    h("div", { class: "fx-ad-col" },
      sec(it.examples.length > 1 ? "Examples" : "Example", ...it.examples.map(x => h("div", { class: "fx-ad-ex" },
        x.label ? h("div", { class: "fx-ad-exlbl" }, x.label) : null, fragView(mod, x.fields), x.text ? fxHtml(mod, "div", "fx-ad-extxt", x.text) : null))),
      it.note ? fxHtml(mod, "div", "fx-ad-note", it.note) : null));
}
/* Accordion of message types: compact rows, one expanded at a time, full detail under the row. */
function mtAccordion(mod, b) {
  let openV = null;
  const rows = {}, details = {};
  const toggle = (v, scroll) => {
    openV = openV === v && !scroll ? null : v;
    Object.entries(rows).forEach(([k, r]) => { const on = k === openV; r.classList.toggle("on", on); r.setAttribute("aria-expanded", String(on)); details[k].hidden = !on; });
    if (scroll && openV) rows[openV].scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const body = [];
  b.items.forEach(it => {
    rows[it.v] = h("tr", { class: "fx-acc-row", tabindex: "0", "aria-expanded": "false", onclick: () => toggle(it.v),
      onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(it.v); } } },
      h("td", {}, h("code", {}, it.v)), h("td", {}, h("b", {}, it.name)), h("td", {}, it.purpose), b.direction ? h("td", { class: "fx-acc-dir" }, it.dir) : null, h("td", { class: "fx-acc-chev", "aria-hidden": "true" }, "›"));
    details[it.v] = h("tr", { class: "fx-acc-detail", hidden: true }, h("td", { colspan: b.direction ? "5" : "4" }, adminDetail(mod, it)));
    body.push(rows[it.v], details[it.v]);
  });
  const wrap = h("div", { class: "fx-mt fx-acc", "data-mts": b.items.map(i => i.v).join(" ") },
    h("table", { class: "fx-acc-table" }, h("tr", {}, ["MsgType (35)", "Message", "Purpose", b.direction ? "Direction" : null, ""].filter(x => x !== null).map(x => h("th", {}, x))), body),
    b.foot ? fxHtml(mod, "div", "fx-acc-foot", b.foot) : null);
  wrap.fxSelect = (v, scroll) => toggle(v, true);
  return wrap;
}
function mtDetail(mod, it) {
  if (it.examples) return adminDetail(mod, it);
  const row = (label, ...kids) => h("div", { class: "fx-sec-row" }, h("h4", {}, label), ...kids);
  return h("div", { class: "fx-mt-body" },
    row("Definition", fxHtml(mod, "div", "fx-sec-txt", it.def)),
    it.situation ? row("Typical situation", fxHtml(mod, "div", "fx-sec-txt", it.situation)) : null,
    it.tags && it.tags.length ? row("Important tags", h("div", { class: "chips", html: fxText(mod, it.tags.map(n => `[[tag:${n}|${n} ${esc((dictOf(mod)[n] || {}).name || "")}]]`).join(" ")) })) : null,
    (it.msgs || []).length ? row(it.msgs.length > 1 ? "Examples" : "Example", ...it.msgs.map(id => msgView(mod, id, { bare: true }))) : null,
    it.note ? fxHtml(mod, "div", "fx-note tip fx-mt-note", it.note) : null);
}
function msgTypeExplorer(mod, b) {
  const rows = {}, detail = h("div", { class: "fx-mt-detail", "aria-live": "polite" });
  const select = (v, scroll) => {
    const it = b.items.find(x => x.v === v); if (!it) return;
    Object.entries(rows).forEach(([k, r]) => { r.classList.toggle("on", k === v); r.setAttribute("aria-selected", String(k === v)); });
    detail.replaceChildren(h("div", { class: "fx-tag-top" }, h("span", { class: "fx-tagnum" }, v),
      h("div", {}, h("div", { class: "fx-tagname" }, it.name), h("div", { class: "xs muted" }, "sent as ", h("code", {}, `35=${v}`)))), mtDetail(mod, it));
    if (scroll) wrap.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  const table = h("table", { class: "fx-mt-table", role: "listbox", "aria-label": "Message types" },
    h("tr", {}, ["MsgType (35)", "Message", "Purpose"].map(x => h("th", {}, x))),
    b.items.map(it => (rows[it.v] = h("tr", { class: "fx-mt-row", tabindex: "0", role: "option", onclick: () => select(it.v),
      onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(it.v); } } },
      h("td", {}, h("code", {}, it.v)), h("td", {}, h("b", {}, it.name)), h("td", {}, it.purpose)))));
  const wrap = h("div", { class: "fx-mt", "data-mts": b.items.map(i => i.v).join(" ") },
    h("div", { class: "xs muted fx-mt-hint" }, "Click a message (or any 35=… in the text) to see its definition, important tags and complete examples. Click any field in an example to see what it means."),
    table, detail);
  wrap.fxSelect = select; select(b.items[0].v);
  return wrap;
}
function openMsgType(modId, v) {
  const mod = COURSE_MODULES[modId]; if (!mod) return;
  if (LOOKUP) { LOOKUP.showMsgType(v); return; }
  const ex = [...document.querySelectorAll("#main .fx-mt")].find(x => x.dataset.mts.split(" ").includes(v));
  if (ex) { ex.fxSelect(v, true); return; }
  openLookup(mod.track, { mt: v });
}
document.addEventListener("click", e => {
  const r = e.target.closest && e.target.closest(".fx-mtref[data-mt]");
  if (r) { e.preventDefault(); e.stopPropagation(); openMsgType(r.dataset.mod, r.dataset.mt); }
}, true);
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.classList && e.target.classList.contains("fx-mtref")) openMsgType(e.target.dataset.mod, e.target.dataset.mt);
});

/* ---------- blocks ---------- */
const NOTE_LABEL = { mapping: "FIX mapping", spec: "FIX 4.2 specification", simplified: "Simplified", warn: "Careful", server: "On the server", tip: "Tip" };
const MORE_LABEL = { example: "Example", note: "Technical note", mistakes: "Common mistakes", related: "Related", detail: "More detail" };
const BLOCKS = {
  p: (mod, b) => fxHtml(mod, "div", "lesson-text fx-p", b.html),
  h: (mod, b) => h("h3", { class: "fx-h", id: b.id || null }, b.text),
  /* Section diagram: [[name, hint, id of the heading to scroll to], ...] */
  structure: (mod, b) => h("div", { class: "fx-struct" }, b.items.map(([name, hint, id], i) => [i ? h("span", { class: "fx-struct-arrow" }, "→") : null,
    h("button", { type: "button", class: "fx-struct-box " + name.toLowerCase(), title: `Go to ${name}`,
      onclick: () => { const t = document.getElementById(id); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); } },
      h("b", {}, name), h("span", {}, hint))])),
  note: (mod, b) => h("div", { class: "fx-note " + (b.kind || "tip") }, h("span", { class: "fx-note-lbl" }, NOTE_LABEL[b.kind] || "Note"), fxHtml(mod, "div", "lesson-text", b.html)),
  more: (mod, b) => h("details", { class: "fx-more" }, h("summary", {}, h("span", { class: "fx-more-kind" }, MORE_LABEL[b.kind] || "More"), b.title), fxHtml(mod, "div", "lesson-text fx-more-body", b.html)),
  message: (mod, b) => msgView(mod, b.msg, b),
  anatomy: (mod, b) => anatomyView(mod, b.msg),
  msgsections: (mod, b) => sectionExplorer(mod, b),
  field: (mod, b) => fieldParts(mod, b),
  flow: (mod, b) => h("div", { class: "fx-flow" }, h("div", { class: "fx-flow-ends" }, h("b", {}, b.left), h("b", {}, b.right)),
    b.rows.map(r => typeof r === "string" ? h("div", { class: "fx-flow-sep" }, r) : (([dir, msg, txt]) => h("div", { class: "fx-flow-row " + (dir === "→" ? "out" : "in") }, h("code", {}, msg), h("span", { class: "fx-flow-arrow" }, dir === "→" ? "──────▶" : "◀──────"), h("span", { class: "xs muted" }, txt)))(r))),
  msgtypes: (mod, b) => msgTypeExplorer(mod, b),
  mtaccordion: (mod, b) => mtAccordion(mod, b),
  exercise: (mod, b) => h("div", { class: "fx-exercise" }, h("div", { class: "fx-ex-lbl" }, "Try it"), renderCheck(mod, b.ex, () => {})),
};
/* Tag number / = / value, with the field name that comes from the dictionary (it is not sent). */
function fieldParts(mod, b) {
  const t = dictOf(mod)[b.tag] || {};
  return h("div", { class: "fx-parts" },
    h("div", { class: "fx-part" }, h("code", {}, String(b.tag)), h("span", {}, "Tag number")),
    h("div", { class: "fx-part eq" }, h("code", {}, "="), h("span", {}, "separator")),
    h("div", { class: "fx-part" }, h("code", {}, b.value), h("span", {}, "Value")),
    h("div", { class: "fx-part" }, delimEl(), h("span", {}, "SOH ends the field")),
    h("div", { class: "fx-part name" }, h("b", {}, t.name || ""), h("span", {}, "Field name: from the dictionary, not sent on the wire")));
}
/* Header → Body → Trailer: click a section to see its purpose and fields. */
/* Section explorer: Header / Body / Trailer selector, one panel with the selected section's explanation, and one persistent
   example message (Visual or Raw FIX) that highlights the selected section's fields.
   { t: "msgsections", msg, example: { title, sub }, sections: [{ name: "Header"|"Body"|"Trailer", hint, html, reading }] } */
function sectionExplorer(mod, b) {
  const m = mod.messages[b.msg];
  let sel = b.sections[0].name, view = "visual";
  const boxes = {}, panel = h("div", { class: "fx-sx-panel", role: "tabpanel" }), msgEl = h("div", { class: "fx-sx-msg" }), reading = h("div", { class: "fx-sx-read" });
  const viewBtns = h("div", { class: "fx-sx-views", role: "group", "aria-label": "Message view" },
    [["visual", "Visual"], ["raw", "Raw FIX"]].map(([k, l]) => h("button", { type: "button", "data-k": k, onclick: () => { view = k; draw(); } }, l)));
  const rawBtn = (t, v) => {
    const d = dictOf(mod)[t];
    const x = h("button", { type: "button", class: "fx-raw-f" + (sectionOf(mod, t) === sel ? " sel" : "") }, h("b", {}, String(t)), "=", v);
    tipOn(x, d ? `<b>${t} · ${esc(d.name)}</b><br>${esc(d.short)}` : `<b>Tag ${t}</b>`, "below");
    x.onclick = () => openTag(mod.id, t, v);
    return [x, h("span", { class: "fx-raw-d" }, "^A")];
  };
  function draw() {
    const S = b.sections.find(x => x.name === sel);
    Object.entries(boxes).forEach(([k, el]) => { el.classList.toggle("on", k === sel); el.setAttribute("aria-selected", String(k === sel)); });
    viewBtns.querySelectorAll("button").forEach(x => x.classList.toggle("on", x.dataset.k === view));
    panel.replaceChildren(h("h3", { class: "fx-sx-title" }, h("span", { class: "fx-sx-dot " + sel.toLowerCase() }), S.name), fxHtml(mod, "div", "lesson-text fx-p", S.html));
    msgEl.replaceChildren(view === "visual"
      ? h("div", { class: "fx-groups" }, ["Header", "Body", "Trailer"].map(G => h("div", { class: `fx-group ${G.toLowerCase()} ${G === sel ? "sel" : "dim"}` },
          h("div", { class: "fx-group-lbl" }, G), h("div", { class: "fx-stream" }, m.fields.filter(([t]) => sectionOf(mod, t) === G).map(([t, v]) => [fieldBtn(mod, t, v), delimEl()])))))
      : h("div", { class: "fx-raw" }, m.fields.map(([t, v]) => rawBtn(t, v))));
    reading.innerHTML = fxText(mod, `<b>${sel}:</b> ${S.reading || ""}`);
  }
  const wrap = h("div", { class: "fx-sx" },
    h("div", { class: "fx-sx-sel", role: "tablist", "aria-label": "Message sections" }, b.sections.map((S, i) => [i ? h("span", { class: "fx-sx-arrow", "aria-hidden": "true" }, "→") : null,
      boxes[S.name] = h("button", { type: "button", role: "tab", class: "fx-sx-box " + S.name.toLowerCase(), onclick: () => { sel = S.name; draw(); },
        onkeydown: e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = b.sections[(b.sections.indexOf(S) + d + b.sections.length) % b.sections.length]; sel = n.name; draw(); boxes[sel].focus(); } } },
        h("span", { class: "fx-sx-dot " + S.name.toLowerCase() }), h("span", { class: "fx-sx-txt" }, h("b", {}, S.name), h("span", {}, S.hint)))])),
    h("div", { class: "fx-sx-grid" }, panel,
      h("aside", { class: "fx-sx-ex" },
        h("div", { class: "fx-sx-exhead" }, h("div", {}, h("b", {}, b.example.title), h("div", { class: "xs muted" }, b.example.sub)), viewBtns),
        msgEl, reading, m.note ? fxHtml(mod, "div", "fx-msg-note", m.note) : null)));
  draw();
  return wrap;
}
function anatomyView(mod, msgId) {
  const m = mod.messages[msgId], seen = new Set();
  const detail = h("div", { class: "fx-anat-detail" }), boxes = {};
  const prog = h("span", { class: "xs muted" });
  const select = S => {
    seen.add(S); prog.textContent = `Explored ${seen.size} of 3 sections` + (seen.size === 3 ? " ✓" : "");
    Object.entries(boxes).forEach(([k, b]) => b.classList.toggle("on", k === S));
    const fs = m.fields.map(([t, v], i) => ({ t, v, pos: i + 1 })).filter(f => sectionOf(mod, f.t) === S);
    detail.replaceChildren(h("h4", {}, S), fxHtml(mod, "div", "lesson-text", mod.anatomy[S]),
      h("ol", { class: "fx-anat-fields" }, fs.map(f => h("li", {}, h("span", { class: "fx-pos" }, `#${f.pos}`), fieldBtn(mod, f.t, f.v),
        h("span", { class: "xs muted" }, (dictOf(mod)[f.t] || {}).name || ""), S === "Header" && f.pos <= 3 ? h("span", { class: "fx-fixed" }, "fixed position") : null,
        S === "Trailer" && f.t === 10 ? h("span", { class: "fx-fixed" }, "always last") : null))));
  };
  const box = (S, sub) => (boxes[S] = h("button", { type: "button", class: "fx-anat-box " + S.toLowerCase(), onclick: () => select(S) }, h("b", {}, S), h("span", {}, sub)));
  const count = S => m.fields.filter(([t]) => sectionOf(mod, t) === S).length;
  return h("div", { class: "fx-anat" },
    h("div", { class: "fx-anat-row" }, box("Header", `${count("Header")} fields · who, what, when`), h("span", { class: "fx-arrow" }, "→"),
      box("Body", `${count("Body")} fields · the business content`), h("span", { class: "fx-arrow" }, "→"), box("Trailer", `${count("Trailer")} field · integrity check`)),
    h("div", { class: "fx-anat-hint" }, h("span", { class: "xs muted" }, "Click a section to explore it."), prog),
    detail);
}

/* ---------- knowledge checks and exercises: each calls done() once when answered correctly ---------- */
function feedback() { return h("div", { class: "task-fb" }); }
const say = (fb, cls, html) => { fb.className = "task-fb " + cls; fb.innerHTML = html; };
const CHECKS = {
  mcq: (mod, c, done, wrong) => mcqBox({ q: fxText(mod, c.q), options: c.options, answer: c.answer, why: fxText(mod, c.why || "") }, done, wrong),
  match: (mod, c, done) => {
    const names = shuffle(c.pairs.map(p => p[1])), fb = feedback();
    const rows = c.pairs.map(([k, v]) => {
      const sel = h("select", { class: "fx-select" }, h("option", { value: "" }, "Choose…"), names.map(n => h("option", { value: n }, n)));
      const mark = h("span", { class: "fx-mark" });
      return { v, sel, mark, el: h("div", { class: "fx-match-row" }, h("code", {}, k), h("span", { class: "muted" }, "→"), sel, mark) };
    });
    const check = () => {
      let right = 0;
      rows.forEach(r => { const ok = r.sel.value === r.v; right += ok; r.mark.textContent = r.sel.value ? (ok ? "✓" : "✗") : ""; r.mark.className = "fx-mark " + (ok ? "ok" : "bad"); });
      if (right === rows.length) { say(fb, "ok", "<b>All correct.</b> " + fxText(mod, c.why || "")); done(); }
      else say(fb, "bad", `${right} of ${rows.length} correct. Fix the ones marked ✗.`);
    };
    return h("div", {}, h("div", { class: "mcq-q", html: fxText(mod, c.q) }), h("div", { class: "fx-match" }, rows.map(r => r.el)),
      h("button", { class: "btn primary", onclick: check }, "Check"), fb);
  },
  sections: (mod, c, done) => {
    const m = mod.messages[c.msg], fb = feedback(), paint = {};
    let brush = "Header";
    const brushes = h("div", { class: "fx-brushes" }, h("span", { class: "xs muted" }, "Section:"), ["Header", "Body", "Trailer"].map(S =>
      h("button", { type: "button", class: "fx-brush " + S.toLowerCase() + (S === brush ? " on" : ""), onclick: e => { brush = S; brushes.querySelectorAll(".fx-brush").forEach(x => x.classList.toggle("on", x === e.currentTarget)); } }, S)));
    const stream = fieldStream(mod, m.fields, (i, b) => { paint[i] = brush; b.dataset.paint = brush.toLowerCase(); b.classList.remove("right", "wrong"); });
    const check = () => {
      let right = 0;
      stream.querySelectorAll(".fx-field").forEach((b, i) => { const ok = paint[i] === sectionOf(mod, m.fields[i][0]); right += ok; b.classList.toggle("right", ok); b.classList.toggle("wrong", !ok); });
      if (right === m.fields.length) { say(fb, "ok", "<b>Correct.</b> " + fxText(mod, c.why || "")); done(); }
      else say(fb, "bad", `${right} of ${m.fields.length} fields are in the right section. Repaint the red ones.`);
    };
    return h("div", {}, h("div", { class: "mcq-q", html: fxText(mod, c.q) }), brushes, stream, h("button", { class: "btn primary", onclick: check }, "Check"), fb);
  },
  pick: (mod, c, done) => {
    const fields = c.fields || mod.messages[c.msg].fields, fb = feedback(), dict = dictOf(mod);
    let finished = false;
    const stream = fieldStream(mod, fields, (i, b) => {
      if (finished) return;
      const [t] = fields[i];
      if (c.answer.includes(t)) { finished = true; b.classList.add("right"); say(fb, "ok", "<b>Correct.</b> " + fxText(mod, c.why || "")); done(); }
      else { b.classList.add("wrong"); say(fb, "bad", `Not that one: ${t} is <b>${esc((dict[t] || {}).name || "?")}</b>. Try again.`); }
    });
    return h("div", {}, h("div", { class: "mcq-q", html: fxText(mod, c.q) }), stream, fb);
  },
  mistakes: (mod, c, done) => {
    const picked = new Set(), fb = feedback(), list = h("ol", { class: "fx-mistake-list" });
    const stream = fieldStream(mod, c.fields, (i, b) => { picked.has(i) ? picked.delete(i) : picked.add(i); b.classList.toggle("sel", picked.has(i)); b.classList.remove("right", "wrong"); });
    const reveal = () => list.replaceChildren(...c.mistakes.map(x => h("li", { html: fxText(mod, x.why) })));
    const check = () => {
      const found = c.mistakes.filter(x => x.at.some(i => picked.has(i))).length;
      const wrong = [...picked].filter(i => !c.mistakes.some(x => x.at.includes(i)));
      stream.querySelectorAll(".fx-field").forEach((b, i) => { if (picked.has(i)) b.classList.add(wrong.includes(i) ? "wrong" : "right"); });
      if (found === c.mistakes.length && !wrong.length) { say(fb, "ok", `<b>All ${found} mistakes found.</b>`); reveal(); done(); }
      else say(fb, "bad", `${found} of ${c.mistakes.length} mistakes found` + (wrong.length ? `, and ${wrong.length} selected field${wrong.length > 1 ? "s are" : " is"} actually fine.` : ". Keep looking."));
    };
    return h("div", {}, h("div", { class: "mcq-q", html: fxText(mod, c.q) }), stream,
      h("div", { class: "task-btns" }, h("button", { class: "btn primary", onclick: check }, "Check"), h("button", { class: "btn", onclick: reveal }, "Show the answer")), fb, list);
  },
  classify: (mod, c, done) => {
    const opts = ["Required", "Optional", "Conditionally required"], solved = new Set();
    const rows = c.items.map((it, i) => {
      const fb = h("div", { class: "fx-cls-fb xs" });
      const btns = opts.map(o => h("button", { type: "button", class: "chip", onclick: e => {
        btns.forEach(x => x.classList.remove("right", "wrong"));
        if (o === it.answer) { e.currentTarget.classList.add("right"); fb.className = "fx-cls-fb xs ok"; fb.innerHTML = fxText(mod, it.why); solved.add(i); if (solved.size === c.items.length) done(); }
        else { e.currentTarget.classList.add("wrong"); fb.className = "fx-cls-fb xs bad"; fb.textContent = "Not quite. Read the context again."; }
      } }, o));
      return h("div", { class: "fx-cls-row" }, h("div", {}, h("code", {}, `${it.tag}`), " ", h("b", {}, (dictOf(mod)[it.tag] || {}).name || ""), h("div", { class: "xs muted", html: fxText(mod, it.ctx) })), h("div", { class: "fx-cls-btns" }, btns), fb);
    });
    return h("div", {}, h("div", { class: "mcq-q", html: fxText(mod, c.q) }), rows);
  },
  identify: (mod, c, done) => {
    const fb = feedback();
    const sels = Object.entries(c.ask).map(([label, o]) => ({ label, o, sel: h("select", { class: "fx-select" }, h("option", { value: "" }, "Choose…"), shuffle(o.options).map(x => h("option", { value: x }, x))) }));
    const check = () => {
      const bad = sels.filter(s => s.sel.value !== s.o.answer);
      sels.forEach(s => s.sel.classList.toggle("bad", s.sel.value !== s.o.answer));
      if (!bad.length) { say(fb, "ok", "<b>Correct.</b> " + fxText(mod, c.why || "")); done(); }
      else say(fb, "bad", `Check: ${bad.map(s => s.label.toLowerCase()).join(", ")}.`);
    };
    return h("div", {}, h("div", { class: "mcq-q", html: fxText(mod, c.q) }), h("div", { class: "fx-big-field" }, h("code", {}, c.show)),
      h("div", { class: "fx-identify" }, sels.map(s => h("label", {}, h("span", { class: "xs muted" }, s.label), s.sel))),
      h("button", { class: "btn primary", onclick: check }, "Check"), fb);
  },
};
function renderCheck(mod, c, done, wrong) { return (CHECKS[c.type] || (() => h("p", {}, "Unknown exercise " + c.type)))(mod, c, done, wrong); }

/* ---------- pages ---------- */
function crumbs(mod, last) {
  const trk = trackById(mod.track), c = groupOfMod(mod);
  return h("div", { class: "crumbs" }, h("a", { href: `#/@${trk.id}` }, trk.label), c ? [" › ", h("a", { href: courseHref(c) }, c.title)] : null,
    " › ", h("a", { href: `#/m/${mod.id}` }, `${mod.code}: ${mod.title}`), last ? ` › ${last}` : "");
}
/* A lesson has three tabs: Theory (the blocks), Key takeaways (L.takeaway) and Knowledge check (L.check). #/m/<mod>/<n>[/takeaways|/check] */
const LESSON_TABS = [["", "Theory", "learn"], ["takeaways", "Key takeaways", "bolt"], ["check", "Knowledge check", "target"]];
let retry = false;   // set by a check's Retry button: re-render the check with the first question open
function renderLesson(mod, n, tab = "") {
  const L = mod.lessons[n - 1];
  if (!L) { location.hash = `#/m/${mod.id}`; return; }
  const has = { "": true, takeaways: !!L.takeaway, check: !!(L.check && L.check.length) };
  if (!has[tab]) tab = "";
  const doneMap = () => Progress.get(mod.id, "checks");
  const main = h("div", { class: "fx-tab-panel" });
  if (tab === "") {
  fxLessonTitle = L.title;
  let lastH = "";
  L.blocks.forEach(b => {
    if (b.t === "h") lastH = b.text;
    main.append(b.t === "message" && !b.label && /^Example\b/.test(lastH) ? msgView(mod, b.msg, { ...b, noLabel: true }) : (BLOCKS[b.t] || BLOCKS.p)(mod, b));
    if (b.t === "message") lastH = "";
  });
  fxLessonTitle = "";
  }
  if (tab === "takeaways") main.append(fxHtml(mod, "div", "lesson-text fx-p fx-takeaways", L.takeaway));
  if (tab === "check") {
    const N = L.check.length, missed = new Set(), now = new Set();   // this visit: questions answered, and those with a wrong first attempt
    const status = h("div", { class: "lesson-status" }), fill = h("div", { class: "bar-fill" });
    const paint = () => {
      const answered = L.check.filter((_, j) => doneMap()[`${L.id}:${j}`]).length;
      fill.style.width = `${100 * answered / N}%`;
      const score = now.size === N ? ` · Score: ${N - missed.size} / ${N} correct on the first try` : "";
      status.className = "lesson-status" + (answered === N ? " ok" : "");
      status.replaceChildren(...[h("span", {}, answered === N ? `✓ Lesson complete${score}` : `${answered} / ${N} answered. Answer all ${N} correctly to complete this lesson.`),
        now.size === N ? h("button", { type: "button", class: "btn fx-retry", onclick: () => { retry = true; route(); } }, "Retry") : null, h("div", { class: "bar" }, fill)].filter(Boolean));
    };
    const firstOpen = retry ? 0 : L.check.findIndex((_, i) => !doneMap()[`${L.id}:${i}`]);
    retry = false;
    const items = L.check.map((c, i) => {
      const key = `${L.id}:${i}`;
      const was = h("span", { class: "fx-qd-st" }, doneMap()[key] ? "✓" : "");
      const d = h("details", { class: "fx-qd", "data-enh": "1", open: i === firstOpen || null },
        h("summary", {}, h("span", { class: "fx-qd-n" }, `Q${i + 1}`), h("span", { class: "fx-qd-q", html: fxText(mod, c.q) }), was),
        h("div", { class: "fx-qd-body" }, renderCheck(mod, c, () => {
        Progress.mark(mod.id, "checks", key); was.textContent = "✓"; now.add(i);
        const nxt = d.parentNode && [...d.parentNode.querySelectorAll(".fx-qd")].find((x, j) => j > i && !doneMap()[`${L.id}:${j}`]);
        if (nxt) nxt.open = true;
        if (L.check.every((_, j) => doneMap()[`${L.id}:${j}`]) && !lessonDone(mod, L)) {
          Progress.mark(mod.id, "lessons", L.id); renderSidebar(`m:${mod.id}/${n}`);
        }
        paint();
      }, () => { if (!now.has(i)) missed.add(i); })));
      return d;
    });
    paint();
    main.append(h("div", { class: "fx-check" }, status, items));
  }
  const prev = mod.lessons[n - 2], next = mod.lessons[n];
  main.append(h("div", { class: "lesson-nav" },
    prev ? h("a", { class: "btn", href: lessonHref(mod, n - 1) }, `← ${prev.title}`) : h("a", { class: "btn", href: `#/m/${mod.id}` }, `← ${(groupOfMod(mod) || mod).title}`),
    (() => { const later = LESSON_TABS.slice(LESSON_TABS.findIndex(([k]) => k === tab) + 1).find(([k]) => has[k]);
      return later ? h("a", { class: "btn primary", href: lessonHref(mod, n) + "/" + later[0] }, `${later[1]} →`) : null; })() ||
    (next ? h("a", { class: "btn primary", href: lessonHref(mod, n + 1) }, `${next.title} →`) : mod.practice ? h("a", { class: "btn primary", href: `#/m/${mod.id}/practice` }, "Practice: read a FIX message →") : null)));
  document.getElementById("main").append(h("div", { class: "page fx-page" },
    h("div", { class: "cmd-header" }, crumbs(mod, `Lesson ${n}`),
      h("div", { class: "fx-lesson-top" },
        h("h1", {}, h("code", {}, `L${n}`), L.title, lessonDone(mod, L) ? h("span", { class: "badge lvl-b" }, "Complete") : null),
        h("div", { class: "fx-lesson-pn" },
          h("a", { class: "btn", href: prev ? lessonHref(mod, n - 1) : `#/m/${mod.id}`, title: prev ? prev.title : (groupOfMod(mod) || mod).title }, "‹ Prev"),
          next || mod.practice ? h("a", { class: "btn primary", href: next ? lessonHref(mod, n + 1) : `#/m/${mod.id}/practice`, title: next ? next.title : "Practice" }, "Next ›") : null))),
    h("nav", { class: "fx-tabs" }, LESSON_TABS.filter(([k]) => has[k]).map(([k, label, ic]) =>
      h("a", { href: lessonHref(mod, n) + (k ? "/" + k : ""), class: k === tab ? "active" : null }, icon(ic), label, k === "check" ? h("span", { class: "pill" }, `${L.check.length}Q`) : null))),
    main));
}
function renderPractice(mod) {
  const P = mod.practice, m = mod.messages[P.msg], dict = dictOf(mod), solved = new Set();
  const ask = h("div", { class: "fx-ask" }, h("p", { class: "muted" }, "Click a field in the message to start."));
  const prog = h("div", { class: "progress-top" }, h("b", {}, "Fields interpreted"), h("span", { class: "muted" }));
  const bar = h("div", { class: "bar-fill", style: "width:0%" });
  const upd = () => {
    prog.lastChild.textContent = `${solved.size} / ${m.fields.length}`; bar.style.width = `${100 * solved.size / m.fields.length}%`;
    if (solved.size === m.fields.length) { Progress.mark(mod.id, "practice", P.msg); ask.replaceChildren(h("div", { class: "lesson-status ok" }, "✓ You can read a FIX message. " + (P.done || ""))); renderSidebar(`m:${mod.id}/practice`); }
  };
  const stream = fieldStream(mod, m.fields, (i, b) => {
    const [t, v] = m.fields[i], d = dict[t];
    if (solved.has(i)) { openTag(mod.id, t, v); return; }
    stream.querySelectorAll(".fx-field").forEach(x => x.classList.remove("sel")); b.classList.add("sel");
    const others = shuffle(Object.entries(dict).filter(([n]) => n !== String(t) && m.fields.some(([x]) => String(x) === n)).map(([, x]) => x.short)).slice(0, 3);
    const opts = shuffle([d.short, ...others]);
    const fb = feedback();
    ask.replaceChildren(h("div", { class: "mcq-q" }, "What does ", h("code", {}, `${t}=${v}`), " tell the receiver?"),
      ...opts.map(o => h("button", { class: "mcq-opt", onclick: e => {
        if (o === d.short) {
          e.currentTarget.classList.add("right"); solved.add(i); b.classList.remove("sel"); b.classList.add("right");
          const meaning = d.values && d.values[v];
          say(fb, "ok", `<b>Correct: ${t} is ${esc(d.name)}.</b>` + (meaning ? ` Here <code>${t}=${esc(v)}</code> means <b>${esc(meaning)}</b>.` : "") + " Pick another field."); upd();
        } else { e.currentTarget.classList.add("wrong"); say(fb, "bad", "Not quite. Hover the field for a hint, or try another answer."); }
      } }, o)), fb);
  });
  const main = h("div", {},
    h("div", { class: "card" }, h("h2", {}, "The message"), h("div", { class: "fx-msg-bar" }, h("span", { class: "fx-msg-label" }, m.label)), stream,
      m.note ? fxHtml(mod, "div", "fx-msg-note", m.note) : null, prog, h("div", { class: "bar" }, bar)),
    h("div", { class: "card" }, h("h2", {}, "Interpret the selected field"), ask));
  document.getElementById("main").append(h("div", { class: "page fx-page" },
    h("div", { class: "cmd-header" }, crumbs(mod, "Practice"), h("h1", {}, "Practice: read a FIX message"), h("p", { class: "lead", html: fxText(mod, P.intro) })),
    main));
  upd();
}
/* A course page: its modules, each with its lessons and practice. The modules have no separate overview page. */
function renderCourse(c, focusModId) {
  const mods = groupMods(c), all = coreMods(c).flatMap(m => m.lessons.map(L => [m, L]));
  const doneN = all.filter(([m, L]) => lessonDone(m, L)).length, next = all.find(([m, L]) => !lessonDone(m, L)) || all[0];
  const row = (href, n, title, done, pill) => h("a", { class: "fx-crow" + (done ? " done" : ""), href },
    h("span", { class: "fx-crow-n" }, done ? "✓" : n), h("span", { class: "fx-crow-t" }, title), pill ? h("span", { class: "pill" }, pill) : null);
  document.getElementById("main").append(h("div", { class: "page fx-page" },
    h("div", { class: "cmd-header" }, h("div", { class: "crumbs" }, h("a", { href: `#/@${c.track}` }, trackById(c.track).label), " › ", c.title),
      h("h1", {}, c.title, c.spec ? h("span", { class: "badge" }, c.spec) : null),
      h("p", { class: "lead", html: c.summary || "" }),
      next ? h("div", { class: "fx-course-go" }, h("a", { class: "btn primary", href: lessonHref(next[0], next[1].n) },
        doneN === 0 ? "Start" : doneN === all.length ? "Revisit" : `Continue: ${next[0].code}, Lesson ${next[1].n}`),
        h("span", { class: "muted xs" }, `${doneN} / ${all.length} lessons`), h("div", { class: "bar" }, h("div", { class: "bar-fill", style: `width:${all.length ? 100 * doneN / all.length : 0}%` }))) : null),
    mods.map(m => [m.optional && !mods[mods.indexOf(m) - 1]?.optional ? h("div", { class: "fx-copt" }, h("b", {}, "Optional"), h("span", { class: "muted xs" }, "Extra reading outside the core path. Not counted in course progress.")) : null,
      h("section", { class: "fx-cmod" + (m.optional ? " opt" : ""), id: `mod-${m.id}` },
      h("div", { class: "fx-cmod-head" }, m.optional ? null : h("span", { class: "fx-cmod-code" }, m.code), h("h2", {}, m.title), h("span", { class: "muted xs" }, `${modDone(m)} / ${m.lessons.length}`)),
      h("div", { class: "fx-clist" }, m.lessons.map(L => row(lessonHref(m, L.n), L.n, L.title, lessonDone(m, L), L.check ? `${L.check.length}Q` : null)),
        m.practice ? row(`#/m/${m.id}/practice`, "★", "Practice: read a message", Object.keys(Progress.get(m.id, "practice")).length, null) : null))])));
  const f = focusModId && document.getElementById(`mod-${focusModId}`);
  if (f) f.scrollIntoView({ block: "start" });
}
PAGES.course = parts => {
  const c = COURSE_GROUPS[parts[1]];
  if (!c || c.soon) { location.hash = "#/@" + (c ? c.track : currentTrack); return; }
  currentTrack = c.track;
  renderSidebar(`course:${c.id}`);
  renderCourse(c);
};
PAGES.m = parts => {
  let mod = COURSE_MODULES[parts[1]];
  if (!mod) { location.hash = "#/@" + currentTrack; return; }
  let sub = parts[2] || "", lookupTag = null;
  if (sub === "tags") {   // tag links (search, old bookmarks): show the lesson that explains the tag, with the FIX lookup open on it
    lookupTag = parts[3] || "";
    const t = dictOf(mod)[lookupTag], home = t && COURSE_MODULES[t.mod];
    if (home && t.lesson) { mod = home; sub = String(t.lesson); } else sub = "";
    history.replaceState(null, "", sub ? lessonHref(mod, sub) : `#/m/${mod.id}`);
  }
  currentTrack = mod.track;
  renderSidebar(`m:${mod.id}/${sub}`);
  if (/^\d+$/.test(sub)) renderLesson(mod, +sub, parts[3] || "");
  else if (sub === "practice" && mod.practice) renderPractice(mod);
  else {
    const c = groupOfMod(mod);
    if (c) { history.replaceState(null, "", courseHref(c)); renderSidebar(`course:${c.id}`); renderCourse(c, mod.id); }
    else { location.hash = lessonHref(mod, 1); }
  }
  if (lookupTag !== null) openLookup(mod.track, lookupTag ? { tag: lookupTag } : {});
};

/* ---------- FIX lookup: one search for every tag (number or name) and every MsgType, from the top bar ---------- */
let LOOKUP = null;
/* All tags of a track's modules: { num: { n, t, home } } */
function trackTags(trackId) {
  const out = {};
  modulesOf(trackId).forEach(m => Object.entries(dictOf(m)).forEach(([n, t]) => { if (!out[n]) out[n] = { n, t, home: COURSE_MODULES[t.mod] || m }; }));
  return out;
}
/* Where a MsgType value is taught: lessons titled "(35=v)", lessons that mention 35=v, and course messages of that type. */
function msgTypeWhere(trackId, v) {
  const re = new RegExp(`35=${v.replace(/[^\w]/g, "\\$&")}(?![0-9A-Za-z])`), titled = [], mentioned = [], examples = [];
  modulesOf(trackId).forEach(m => m.lessons.forEach(L => {
    if (L.title.includes(`(35=${v})`)) titled.push({ m, L });
    else if (re.test(JSON.stringify(L.blocks))) mentioned.push({ m, L });
    L.blocks.forEach(b => { const msg = b.t === "message" && m.messages[b.msg];
      if (msg && msg.fields.some(([t, x]) => t === 35 && x === v) && !examples.some(e => e.msgId === b.msg && e.m === m)) examples.push({ m, L, msgId: b.msg }); });
  }));
  return { titled, mentioned, examples };
}
const lessonRef = (m, L) => h("a", { class: "clink", href: lessonHref(m, L.n) }, `${m.code}, Lesson ${L.n}: ${L.title} →`);
function mtInfoOf(trackId, v) { const m = modulesOf(trackId).find(m => MT_INFO[`${m.dict}:${v}`]); return m ? MT_INFO[`${m.dict}:${v}`] : null; }
function msgTypeCard(trackId, v, name) {
  const w = msgTypeWhere(trackId, v), info = mtInfoOf(trackId, v), ex = !info && w.examples[0];
  const row = (label, ...kids) => h("div", { class: "fx-sec-row" }, h("h4", {}, label), ...kids);
  if (info) { w.titled = [{ m: info.mod, L: info.L }].concat(w.titled); w.mentioned = w.mentioned.filter(x => x.L !== info.L); }
  return h("div", { class: "fx-tagcard" },
    h("div", { class: "fx-tag-top" }, h("span", { class: "fx-tagnum" }, v),
      h("div", {}, h("div", { class: "fx-tagname" }, name || (info && info.item.name) || ""), h("div", { class: "xs muted" }, `MsgType · sent as `, h("code", {}, `35=${v}`)))),
    info ? mtDetail(info.mod, info.item) : null,
    w.titled.length ? row("Explained in", ...w.titled.map(x => h("div", {}, lessonRef(x.m, x.L)))) : null,
    w.mentioned.length ? row(w.titled.length ? "Also mentioned in" : "Mentioned in", ...w.mentioned.slice(0, 4).map(x => h("div", {}, lessonRef(x.m, x.L)))) : null,
    ex ? row("Example from the course", msgView(ex.m, ex.msgId), h("div", { class: "xs" }, "From ", lessonRef(ex.m, ex.L))) : null,
    !w.titled.length && !w.mentioned.length && !ex ? h("p", { class: "muted xs" }, "Not covered in a lesson yet.") : null,
    row("Field", h("span", { class: "kw fx-tagref", tabindex: "0", "data-mod": (trackTags(trackId)[35] || {}).home?.id || "", "data-tag": "35" }, "MsgType (35)"), " is always the third field of the header."));
}
function openLookup(trackId, opts = {}) {
  if (LOOKUP) LOOKUP.close();
  const tags = trackTags(trackId), types = Object.entries(((tags[35] || {}).t || {}).values || {});
  const items = [
    ...types.map(([v, name]) => ({ kind: "MsgType", v, name, label: `35=${v}`, sub: (mtInfoOf(trackId, v) || { item: { purpose: "Message type" } }).item.purpose })),
    ...Object.values(tags).sort((a, b) => a.n - b.n).map(x => ({ kind: "Tag", n: x.n, name: x.t.name, label: x.n, sub: x.t.short, home: x.home })),
  ];
  const input = h("input", { type: "search", placeholder: "Tag number or name (35, 49, Sender…) or MsgType (D, 35=8, logon…)", autocomplete: "off", "aria-label": "Search FIX tags and message types" });
  const list = h("div", { class: "pal-list fxl-list" }), detail = h("div", { class: "fxl-detail" });
  let filter = "all", hits = [], sel = 0, shown = null;
  const tabs = h("div", { class: "fxl-tabs" }, [["all", "All"], ["Tag", "Tags"], ["MsgType", "Message types"]].map(([k, l]) =>
    h("button", { type: "button", class: "chip" + (k === filter ? " on" : ""), onclick: e => { filter = k; tabs.querySelectorAll(".chip").forEach(c => c.classList.toggle("on", c === e.currentTarget)); sel = 0; draw(); input.focus(); } }, l)),
    h("span", { class: "xs muted fxl-count" }));
  const words = s => s.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const score = (it, q) => {
    if (!q) return it.kind === "MsgType" ? 1 : 2;
    const ql = q.toLowerCase(), name = it.name.toLowerCase(), m = /^35\s*=\s*(\S*)$/i.exec(q);
    if (m) return it.kind !== "MsgType" ? Infinity : it.v === m[1] ? 0 : it.v.toLowerCase() === m[1].toLowerCase() ? 0.5 : !m[1] ? 1 : Infinity;
    if (it.kind === "Tag") { if (it.n === q) return 0; if (/^\d+$/.test(q)) return it.n.startsWith(q) ? 1 : Infinity; }
    else if (it.v === q) return /^\d+$/.test(q) ? 0.2 : 0; else if (it.v.toLowerCase() === ql && ql.length < 3) return 0.6;
    if (name.startsWith(ql)) return 2;
    if (words(it.name).some(w => w.startsWith(ql))) return 2.5;
    if (name.replace(/[^a-z0-9]/g, "").includes(ql.replace(/[^a-z0-9]/g, ""))) return 3;
    return it.sub && it.sub.toLowerCase().includes(ql) ? 4 : Infinity;
  };
  const show = it => {
    if (!it) { detail.replaceChildren(h("p", { class: "muted" }, "No tag or message type matches.")); shown = null; return; }
    if (it === shown) return; shown = it;
    detail.replaceChildren(it.kind === "Tag" ? tagCard(it.home, it.n, it.n === String(opts.tag) ? opts.value : undefined) : msgTypeCard(trackId, it.v, it.name)); detail.scrollTop = 0;
  };
  const draw = () => {
    const q = input.value.trim();
    hits = items.filter(it => filter === "all" || it.kind === filter).map(it => [score(it, q), it]).filter(([x]) => x < Infinity).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    sel = Math.min(sel, Math.max(hits.length - 1, 0));
    tabs.querySelector(".fxl-count").textContent = `${hits.length} result${hits.length === 1 ? "" : "s"}`;
    list.replaceChildren(...(hits.length ? hits.map((it, i) => h("button", { type: "button", class: "pal-item fxl-item" + (i === sel ? " sel" : ""), onclick: () => { sel = i; draw(); } },
      h("span", { class: "pal-kind k-" + it.kind.toLowerCase() }, it.kind === "Tag" ? "Tag" : "MsgType"),
      h("span", { class: "pal-label" }, h("code", {}, it.label), " ", it.name), h("span", { class: "pal-sub" }, it.sub))) : [h("div", { class: "pal-empty" }, "No matches.")]));
    const s = list.querySelector(".sel"); if (s) s.scrollIntoView({ block: "nearest" });
    show(hits[sel]);
  };
  const keys = e => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, hits.length - 1); draw(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
  };
  const close = () => { overlay.remove(); document.removeEventListener("keydown", keys, true); window.removeEventListener("hashchange", close); if (LOOKUP === api) LOOKUP = null; };
  const overlay = h("div", { id: "fxlookup", onclick: e => { if (e.target === overlay) close(); } },
    h("div", { class: "pal-box fxl-box", role: "dialog", "aria-label": "FIX lookup" },
      h("div", { class: "fxl-top" }, icon("search"), input, h("button", { type: "button", class: "icon-btn", title: "Close (Esc)", onclick: () => close() }, "×")),
      tabs, h("div", { class: "fxl-body" }, list, detail),
      h("div", { class: "pal-foot" }, "↑↓ to move · Esc to close · click any field or tag to look it up · press / anywhere in FIX to open")));
  const api = { close, showMsgType: v => { input.value = `35=${v}`; filter = "all"; tabs.querySelectorAll(".chip").forEach((c, i) => c.classList.toggle("on", i === 0)); sel = 0; shown = null; draw(); }, showTag: (n, value) => { const x = tags[n]; if (x) { shown = null; detail.replaceChildren(h("button", { class: "btn xs-btn", onclick: () => { shown = null; show(hits[sel]); } }, "← Back"), tagCard(x.home, n, value)); detail.scrollTop = 0; } } };
  LOOKUP = api;
  input.oninput = () => { sel = 0; draw(); };
  document.addEventListener("keydown", keys, true); window.addEventListener("hashchange", close);
  document.body.append(overlay);
  if (opts.tag && tags[opts.tag]) input.value = String(opts.tag);
  if (opts.mt) input.value = `35=${opts.mt}`;
  draw();
  if (opts.tag) { const i = hits.findIndex(it => it.kind === "Tag" && it.n === String(opts.tag)); if (i > 0) { sel = i; draw(); } }
  input.focus();
}
document.addEventListener("keydown", e => {
  if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || LOOKUP || document.getElementById("palette")) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || "")) || e.target.isContentEditable) return;
  if (typeof currentTrack === "undefined" || !modulesOf(currentTrack).length) return;
  e.preventDefault(); openLookup(currentTrack);
});

/* ---------- app chrome: sidebar tree, track overview, rail counts, search ---------- */
(() => {
  const prevSB = HOOKS.sidebarBefore, prevHome = HOOKS.trackHome, prevCount = HOOKS.trackCount, prevSearch = HOOKS.searchItems;
  HOOKS.sidebarBefore = (list, track, q, activeId) => {
    if (prevSB) prevSB(list, track, q, activeId);
    const modGroup = (mod, open) => {
      const a = id => activeId === `m:${mod.id}/${id}`;
      const items = [
        ...mod.lessons.map(L => ({ L, el: sbItem({ href: lessonHref(mod, L.n), name: `${L.n}. ${L.title}`, mono: false, desc: "", status: lessonStatus(mod, L), active: a(L.n), pill: L.check ? `${L.check.length}Q` : null }) }))
          .filter(x => !q || `${x.L.title} ${x.L.summary}`.toLowerCase().includes(q)).map(x => x.el),
        mod.practice ? sbItem({ href: `#/m/${mod.id}/practice`, name: "Practice: read a message", mono: false, desc: "", status: Object.keys(Progress.get(mod.id, "practice")).length ? "done" : "none", active: a("practice") }) : null,
      ].filter(Boolean);
      return sbGroup(`${track.id}:mod:${mod.id}`, mod.title, `${modDone(mod)}/${mod.lessons.length}`, items,
        { badge: mod.optional ? "OPT" : mod.code.replace("Module ", "M"), active: open || (activeId || "").startsWith(`m:${mod.id}/`), force: !!q });
    };
    /* The tree follows the open course: a course page or one of its lessons shows only that course's modules.
       Elsewhere (track overview), or while filtering, every course is listed. */
    const courses = groupsOf(track.id), grouped = new Set(courses.flatMap(c => c.modules || []));
    const act = activeId || "", curMod = act.startsWith("m:") ? COURSE_MODULES[act.slice(2).split("/")[0]] : null;
    const cur = act.startsWith("course:") ? COURSE_GROUPS[act.slice(7)] : curMod ? groupOfMod(curMod) : null;
    if (cur && !q) {
      list.append(h("a", { class: "sb-back", href: `#/@${track.id}` }, "← All courses"));
      list.append(h("a", { class: "sb-course" + (act === `course:${cur.id}` ? " active" : ""), href: courseHref(cur) }, cur.title));
      groupMods(cur).forEach(m => list.append(modGroup(m, act === `course:${cur.id}` && !m.optional)));
      return;
    }
    if (curMod && !q && !cur) { list.append(modGroup(curMod)); return; }
    if (q) courses.filter(c => !c.soon).forEach(c => {
      list.append(h("a", { class: "sb-course", href: courseHref(c) }, c.title));
      groupMods(c).forEach(m => list.append(modGroup(m)));
    });
    else list.append(sbGroup(`${track.id}:courses`, "Courses", "", courses.filter(c => !c.soon).map(c => {
      const mods = coreMods(c), total = mods.reduce((n, m) => n + m.lessons.length, 0), done = mods.reduce((n, m) => n + modDone(m), 0);
      return sbItem({ href: courseHref(c), name: c.title, mono: false, desc: "", status: done === total && total ? "done" : done ? "part" : "none", pill: `${done}/${total}` });
    }), { force: true }));
    modulesOf(track.id).filter(m => !grouped.has(m.id)).forEach(m => list.append(modGroup(m)));
    const soon = courses.filter(c => c.soon);
    if (soon.length && !q) list.append(sbGroup(`${track.id}:soon`, "More courses", "soon", soon.map(c => sbItem({ name: c.title, mono: false, desc: "", status: "soon", tip: `<b>${esc(c.title)}</b>: ${esc(c.summary || "coming soon")}` })), {}));
  };
  HOOKS.topbarTools = track => modulesOf(track.id).length
    ? h("button", { class: "tb-search tb-fix", onclick: () => openLookup(track.id), title: "Search FIX tags by number or name, and message types (35=…)" },
        icon("search"), h("span", {}, "FIX lookup: tags, MsgTypes"), h("kbd", {}, "/")) : null;
  HOOKS.trackHome = track => {
    const courses = groupsOf(track.id);
    const theory = prevHome && (!courses.length || (typeof conceptsOf === "function" && conceptsOf(track.id).length)) ? prevHome(track) : null;
    if (!courses.length) return theory;
    const card = c => {
      if (c.soon) return h("div", { class: "fx-course-card soon" }, h("div", { class: "fx-cc-top" }, h("span", { class: "badge" }, "Coming soon")), h("h2", {}, c.title), h("p", { class: "muted" }, c.summary));
      const mods = coreMods(c), total = mods.reduce((n, m) => n + m.lessons.length, 0), done = mods.reduce((n, m) => n + modDone(m), 0);
      return h("a", { class: "fx-course-card", href: courseHref(c) },
        h("div", { class: "fx-cc-top" }, c.spec ? h("span", { class: "badge" }, c.spec) : null, h("span", { class: "muted xs" }, `${mods.length > 1 ? mods.length + " modules · " : ""}${total} lesson${total === 1 ? "" : "s"}`)),
        h("h2", {}, c.title), h("p", { class: "muted" }, c.summary),
        h("div", { class: "bar" }, h("div", { class: "bar-fill", style: `width:${total ? 100 * done / total : 0}%` })));
    };
    return h("div", {}, theory, h("div", { class: "fx-courses" }, courses.map(card)));
  };
  HOOKS.trackCount = trackId => (prevCount ? prevCount(trackId) : 0) + modulesOf(trackId).reduce((n, m) => n + m.lessons.length, 0);
  HOOKS.searchItems = () => {
    const items = prevSearch ? prevSearch() : [];
    Object.values(COURSE_MODULES).forEach(mod => {
      const t = trackById(mod.track).label;
      mod.lessons.forEach(L => items.push({ kind: "Lesson", label: `${L.n}. ${L.title}`, sub: `${t} · ${mod.code}: ${mod.title}`, href: lessonHref(mod, L.n),
        title: L.title.toLowerCase(), text: `${L.title} ${plainText(L.summary)} ${L.blocks.map(b => plainText(b.html || b.text || b.title || "")).join(" ")}`.toLowerCase() }));
      Object.entries(dictOf(mod)).filter(([, d]) => (d.mod || mod.id) === mod.id).forEach(([n, d]) => items.push({ kind: "Tag", label: `${n} · ${d.name}`, sub: `${t} · ${d.short}`, href: `#/m/${mod.id}/tags/${n}`,
        title: `${n} ${d.name}`.toLowerCase(), text: `${n} ${d.name} ${d.short} tag ${n}=`.toLowerCase() }));
    });
    return items;
  };
})();
