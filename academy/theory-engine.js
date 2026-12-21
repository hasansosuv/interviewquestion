/* Theory engine: topic pages ("concepts") made of question-and-answer notes, linked both ways to
   commands and other concepts, with hover previews, spaced-repetition review and Cmd/Ctrl+K search.

   Content files (academy/theory/<track>.js) call:
     concept({ id, track: "linux"|"docker"|"kubernetes", category, title, summary,
               qa:    [{ q, a, term? }],      // a: html; [[id]] or [[id|text]] links a concept or command
               links: ["docker-pull", "registry"],   // declared once: the other side gets a backlink automatically
               cards: [{ q, a }],              // extra flashcards
               quiz:  [{ q, options, answer, why }] });
   A qa item with term: "gateway" also becomes the hover card for kw("gateway", ...) anywhere on the site. */

const CONCEPTS = {};
const CONCEPT_ORDER = [];
function concept(c) {
  c.qa = c.qa || []; c.links = c.links || []; c.cards = c.cards || []; c.quiz = c.quiz || [];
  CONCEPTS[c.id] = c; CONCEPT_ORDER.push(c.id); IDX = null;
  TERMS["c:" + c.id] = { title: c.title, body: `<p>${c.summary}</p>`, href: `#/c/${c.id}` };
  c.qa.forEach((x, i) => { if (x.term) TERMS[x.term] = { title: x.q, get body() { return expandLinks(x.a); }, href: `#/c/${c.id}/${i + 1}` }; });
}
const conceptsOf = track => CONCEPT_ORDER.map(id => CONCEPTS[id]).filter(c => !track || c.track === track);

/* ---------- resolving ids: concept, live command, planned ("soon") command, or not written yet ---------- */
function catalogEntry(id) {
  for (const t of TRACKS) for (const cat of t.catalog) for (const e of cat.commands) if (e[0] === id) return { track: t.id, desc: e[1], label: e[2] || e[0] };
  return null;
}
function resolve(id) {
  if (CONCEPTS[id]) return { kind: "concept", id, label: CONCEPTS[id].title, href: `#/c/${id}`, track: CONCEPTS[id].track };
  const e = catalogEntry(id);
  if (MODULES[id]) return { kind: "command", id, label: MODULES[id].name || id, href: `#/${id}/learn`, track: e ? e.track : "linux", desc: MODULES[id].title };
  if (e) return { kind: "soon", id, label: e.label, track: e.track, desc: e.desc };
  return { kind: "missing", id, label: id };
}
/* [[id]] / [[id|text]] inside answers -> links with hover previews */
function expandLinks(html) {
  return String(html).replace(/\[\[([a-z0-9_.-]+)(?:\|([^\]]+))?\]\]/gi, (m, id, label) => {
    const r = resolve(id), text = label || r.label;
    if (r.kind === "concept") return `<a class="kw clink" data-kw="c:${id}" href="${r.href}">${text}</a>`;
    if (r.kind === "command") {
      TERMS["m:" + id] = { title: r.label, body: `<p><b>${esc(MODULES[id].title)}</b>. ${esc(MODULES[id].summary || "")}</p>` };
      return `<a class="kw clink" data-kw="m:${id}" href="${r.href}">${text}</a>`;
    }
    return `<span class="clink soon" title="${r.kind === "soon" ? "Command module coming soon" : "Topic not written yet"}">${text}</span>`;
  });
}
const plainText = html => String(html).replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (m, id, l) => l || id).replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();

/* ---------- link index: out-links (declared + [[...]] in answers) and the backlinks they imply ---------- */
let IDX = null;
function linkIndex() {
  if (IDX) return IDX;
  IDX = { out: {}, in: {} };
  conceptsOf().forEach(c => {
    const outs = new Set(c.links);
    [...c.qa, ...c.cards].forEach(x => String(x.a || "").replace(/\[\[([a-z0-9_.-]+)/gi, (m, id) => outs.add(id)));
    outs.delete(c.id);
    IDX.out[c.id] = [...outs];
    outs.forEach(o => (IDX.in[o] = IDX.in[o] || new Set()).add(c.id));
  });
  return IDX;
}
const backlinks = id => [...(linkIndex().in[id] || [])].filter(x => CONCEPTS[x]);

/* ---------- spaced repetition (Leitner boxes), kept in Progress so it syncs with the LMS ---------- */
const MS_PER_DAY = 864e5, BOX_DAYS = [0, 1, 3, 7, 16, 35];
const SRS = { get: id => Progress.get("_review", "cards")[id], set: (id, v) => Progress.set("_review", "cards", id, v) };
function cardsOf(c) {
  return [...c.qa.map((x, i) => ({ id: `${c.id}#${i + 1}`, c: c.id, n: i + 1, q: x.q, a: x.a })),
    ...c.cards.map((x, i) => ({ id: `${c.id}#x${i + 1}`, c: c.id, q: x.q, a: x.a })),
    ...c.quiz.map((x, i) => ({ id: `${c.id}#q${i + 1}`, c: c.id, mcq: x }))];
}
const isDue = id => { const r = SRS.get(id); return !r || r.due <= Date.now(); };
const isMastered = id => { const r = SRS.get(id); return !!r && r.box >= 3; };
function nextBox(id, g) {   // g: 0 Again, 1 Hard, 2 Good, 3 Easy
  const r = SRS.get(id) || { box: 0 };
  const box = g === 0 ? 0 : g === 1 ? r.box : Math.min(r.box + (g === 3 ? 2 : 1), BOX_DAYS.length - 1);
  const days = g === 0 ? 0 : g === 1 ? Math.max(1, Math.floor(BOX_DAYS[box] / 2)) : Math.max(1, BOX_DAYS[box]);
  return { box, days, seen: (r.seen || 0) + 1 };
}
function gradeCard(id, g) { const n = nextBox(id, g); SRS.set(id, { box: n.box, due: Date.now() + n.days * MS_PER_DAY, seen: n.seen }); }
const dueIn = days => days === 0 ? "now" : days === 1 ? "1 day" : `${days} days`;
function cardStats(cards) { return { total: cards.length, due: cards.filter(x => isDue(x.id)).length, mastered: cards.filter(x => isMastered(x.id)).length }; }

/* ---------- concept page:  #/c/<id>[/<question n>] ---------- */
PAGES.c = parts => {
  const c = CONCEPTS[parts[1]];
  if (!c) { location.hash = `#/@${currentTrack}`; return; }
  currentTrack = c.track; renderSidebar("c:" + c.id);
  const main = document.getElementById("main"), st = cardStats(cardsOf(c)), trk = trackById(c.track);
  const qas = c.qa.map((x, i) => h("details", { class: "qa", id: `q-${i + 1}`, open: true },
    h("summary", {}, h("span", { class: "qa-n" }, `Q${i + 1}`), h("span", { class: "qa-q", html: x.q }),
      h("a", { class: "qa-link", href: `#/c/${c.id}/${i + 1}`, title: "Link to this question", onclick: e => e.stopPropagation() }, "#")),
    h("div", { class: "lesson-text qa-a", html: expandLinks(x.a) })));
  const outs = linkIndex().out[c.id].map(resolve), back = backlinks(c.id).map(resolve);
  const chip = r => r.kind === "concept" ? h("a", { class: "kw clink chip", "data-kw": "c:" + r.id, href: r.href }, r.label)
    : r.kind === "command" ? h("a", { class: "kw chip cmdchip", "data-kw": "m:" + r.id, href: r.href, html: `<code>${esc(r.label)}</code>` })
    : h("span", { class: "chip soon", title: r.kind === "soon" ? "Command module coming soon" : "Topic not written yet" }, r.kind === "soon" ? h("code", {}, r.label) : r.label, h("em", {}, r.kind === "soon" ? "soon" : "coming"));
  outs.filter(r => r.kind === "command").forEach(r => expandLinks(`[[${r.id}]]`));   // registers command hover cards
  const group = (title, list, empty) => h("div", { class: "conn-group" }, h("h4", {}, title), list.length ? h("div", { class: "chips" }, list.map(chip)) : h("p", { class: "muted xs" }, empty));
  main.append(h("div", { class: "page" },
    h("div", { class: "cmd-header" },
      h("div", { class: "crumbs" }, h("a", { href: `#/@${trk.id}` }, trk.label), " › Theory › ", c.category),
      h("h1", {}, c.title),
      h("p", { class: "lead", html: expandLinks(c.summary) }),
      h("div", { class: "concept-bar" },
        h("a", { class: "btn primary", href: `#/review/c/${c.id}` }, st.due ? `Review this topic · ${st.due} due` : "Review this topic"),
        h("span", { class: "muted xs" }, `${st.mastered} / ${st.total} cards mastered`),
        h("span", { class: "spacer" }),
        h("button", { class: "link", onclick: () => qas.forEach(d => d.open = true) }, "Expand all"),
        h("button", { class: "link", onclick: () => qas.forEach(d => d.open = false) }, "Collapse all"))),
    h("div", { class: "concept-layout" },
      h("div", {}, h("div", { class: "card qa-list" }, qas),
        c.quiz.length ? h("div", { class: "card" }, h("h2", {}, "Check yourself"), c.quiz.map(q => mcqBox(q))) : null),
      h("aside", { class: "card conn" },
        group("Connected to", outs, "No links yet."),
        group("Referenced by", back, "Nothing links here yet.")))));
  const n = parseInt(parts[2], 10);
  if (n >= 1 && n <= qas.length) setTimeout(() => { const d = qas[n - 1]; d.open = true; d.scrollIntoView({ block: "start" }); d.classList.add("uc-target"); setTimeout(() => d.classList.remove("uc-target"), 1500); }, 0);
};

/* ---------- review mode:  #/review | #/review/<track> | #/review/c/<concept> ---------- */
let reviewKeys = null;
document.addEventListener("keydown", e => { if (reviewKeys && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA/.test(e.target.tagName) && location.hash.startsWith("#/review")) reviewKeys(e); });
PAGES.review = parts => {
  const scope = parts[1] === "c" && CONCEPTS[parts[2]] ? { concept: parts[2] } : parts[1] && parts[1] !== "c" ? { track: trackById(parts[1]).id } : {};
  if (scope.concept) currentTrack = CONCEPTS[scope.concept].track; else if (scope.track) currentTrack = scope.track;
  renderSidebar("review");
  const pool = conceptsOf(scope.track).filter(c => !scope.concept || c.id === scope.concept).flatMap(cardsOf);
  const main = document.getElementById("main");
  const scopeLabel = scope.concept ? CONCEPTS[scope.concept].title : scope.track ? trackById(scope.track).label : "Everything";
  const tabs = h("div", { class: "chips" }, [["", "Everything"], ...TRACKS.map(t => [t.id, t.label])].map(([id, l]) =>
    h("a", { class: "chip" + ((!scope.concept && (scope.track || "") === id) ? " on" : ""), href: id ? `#/review/${id}` : "#/review" }, l, h("span", { class: "chip-n" }, String(cardStats(conceptsOf(id || null).flatMap(cardsOf)).due)))),
    scope.concept ? h("a", { class: "chip on", href: `#/c/${scope.concept}` }, scopeLabel) : null);
  const stage = h("div");
  const st0 = cardStats(pool);
  const head = h("div", { class: "muted xs" });
  main.append(h("div", { class: "page" }, h("div", { class: "cmd-header" }, h("h1", {}, "Review", h("span", { class: "badge level" }, scopeLabel)),
    h("p", { class: "lead" }, "Flashcards from your theory notes. Cards you know come back less often; cards you miss come back today."), tabs), head, stage));
  let queue = pool.filter(x => isDue(x.id)), done = 0;
  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
  queue = shuffle(queue);
  const updHead = () => { head.textContent = `${done} reviewed · ${queue.length} left · ${cardStats(pool).mastered} / ${pool.length} mastered`; };
  function finish() {
    reviewKeys = null; stage.innerHTML = ""; updHead();
    const next = pool.map(x => SRS.get(x.id)).filter(Boolean).map(r => r.due).sort((a, b) => a - b)[0];
    stage.append(h("div", { class: "card review-done" },
      h("h2", {}, pool.length ? (done ? "Session complete" : "All caught up") : "No cards here yet"),
      h("p", {}, pool.length ? (done ? `You reviewed ${done} card${done === 1 ? "" : "s"}. ` : "Nothing is due. ") + (next ? `Next card due ${new Date(next).toLocaleDateString()}.` : "") : "Theory topics for this section haven't been added yet."),
      pool.length ? h("button", { class: "btn", onclick: () => { queue = shuffle(pool.slice()); show(); } }, "Practise all cards anyway") : null));
  }
  function show() {
    stage.innerHTML = ""; updHead();
    if (!queue.length) return finish();
    const card = queue[0], c = CONCEPTS[card.c];
    const src = h("a", { class: "small", href: card.n ? `#/c/${c.id}/${card.n}` : `#/c/${c.id}` }, `${trackById(c.track).label} › ${c.title}${card.n ? ` › Q${card.n}` : ""}`);
    const box = h("div", { class: "card flash" }, h("div", { class: "flash-src" }, src));
    const after = g => { gradeCard(card.id, g); queue.shift(); if (g === 0) queue.push(card); done++; show(); };
    if (card.mcq) {
      let tries = 0;
      const m = mcqBox(card.mcq, () => { reviewKeys = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); after(tries > 1 ? 0 : 2); } };
        box.append(h("div", { class: "flash-actions" }, h("button", { class: "btn primary", onclick: () => after(tries > 1 ? 0 : 2) }, "Next →"))); });
      m.addEventListener("click", e => { if (e.target.closest(".mcq-opt")) tries++; }, true);
      box.append(h("div", { class: "flash-kind" }, "Quiz"), m); reviewKeys = null;
    } else {
      const ans = h("div", { class: "lesson-text flash-a", html: expandLinks(card.a), style: "display:none" });
      const grades = h("div", { class: "flash-actions", style: "display:none" }, ["Again", "Hard", "Good", "Easy"].map((l, g) =>
        h("button", { class: "btn grade g" + g, onclick: () => after(g) }, h("b", {}, l), h("span", {}, dueIn(nextBox(card.id, g).days)), h("kbd", {}, String(g + 1)))));
      const reveal = () => { ans.style.display = ""; grades.style.display = ""; showBtn.remove(); reviewKeys = e => { const g = "1234".indexOf(e.key); if (g >= 0) after(g); }; };
      const showBtn = h("button", { class: "btn primary flash-show", onclick: reveal }, "Show answer ", h("kbd", {}, "Space"));
      box.append(h("div", { class: "flash-kind" }, "Flashcard"), h("div", { class: "flash-q", html: expandLinks(card.q) }), showBtn, ans, grades);
      reviewKeys = e => { if (e.key === " ") { e.preventDefault(); reveal(); } };
    }
    stage.append(box);
  }
  if (!queue.length) finish(); else show();
};

/* ---------- sidebar: review + search buttons, and the track's theory topics above its commands ---------- */
HOOKS.sidebarTop = track => {
  const due = cardStats(conceptsOf(track.id).flatMap(cardsOf)).due;
  return h("div", { class: "sb-actions" },
    h("button", { class: "sb-btn", onclick: openPalette, title: "Search concepts, questions and commands in every track" }, "Search all", h("kbd", {}, navigator.platform.includes("Mac") ? "⌘K" : "Ctrl K")),
    h("a", { class: "sb-btn" + (due ? " due" : ""), href: `#/review/${track.id}` }, "Review", h("span", { class: "chip-n", title: `${due} cards due` }, String(due))));
};
HOOKS.sidebarBefore = (list, track, q, activeId) => {
  const cs = conceptsOf(track.id).filter(c => !q || `${c.title} ${c.category} ${plainText(c.summary)} ${c.qa.map(x => x.q).join(" ")}`.toLowerCase().includes(q));
  [...new Set(cs.map(c => c.category))].forEach(cat => {
    list.append(h("div", { class: "cat" }, h("span", { class: "cat-kind" }, "Theory"), cat));
    cs.filter(c => c.category === cat).forEach(c => {
      const s = cardStats(cardsOf(c));
      list.append(h("a", { class: "cmd-item concept" + (activeId === "c:" + c.id ? " active" : ""), href: `#/c/${c.id}` },
        h("span", { class: "cmd-name" }, c.title), h("span", { class: "cmd-desc" }, `${c.qa.length} Q&A`), h("span", { class: "pill" }, `${s.mastered}/${s.total}`)));
    });
  });
};
/* command pages: "Theory behind this command" (every concept that links to it) */
HOOKS.commandHeader = mod => {
  const cs = backlinks(mod.id);
  if (!cs.length) return null;
  return h("div", { class: "theory-strip" }, h("span", { class: "muted xs" }, "Theory behind this command:"),
    cs.map(id => h("a", { class: "kw clink chip", "data-kw": "c:" + id, href: `#/c/${id}` }, CONCEPTS[id].title)));
};
HOOKS.trackHome = track => {
  const cs = conceptsOf(track.id), st = cardStats(cs.flatMap(cardsOf));
  return h("div", { class: "card" }, h("h2", {}, "Theory"),
    cs.length ? h("div", {}, h("div", { class: "track-cmds" }, cs.map(c => h("a", { class: "track-cmd", href: `#/c/${c.id}` }, h("b", {}, c.title), h("span", { html: plainText(c.summary) })))),
      h("p", { style: "margin:12px 0 0" }, h("a", { class: "btn primary", href: `#/review/${track.id}` }, `Review ${track.label} · ${st.due} due`), " ", h("span", { class: "muted xs" }, `${st.mastered} / ${st.total} cards mastered`)))
      : h("p", { class: "muted", style: "margin:0" }, "No theory topics in this section yet."));
};

/* ---------- Cmd/Ctrl+K: search every concept, question, answer and command ---------- */
function searchItems() {
  const items = [];
  conceptsOf().forEach(c => {
    const t = trackById(c.track).label;
    items.push({ kind: "Topic", label: c.title, sub: `${t} · ${c.category}`, href: `#/c/${c.id}`, title: c.title.toLowerCase(), text: `${c.title} ${c.category} ${plainText(c.summary)}`.toLowerCase() });
    c.qa.forEach((x, i) => items.push({ kind: "Question", label: plainText(x.q), sub: `${t} · ${c.title}`, href: `#/c/${c.id}/${i + 1}`, title: plainText(x.q).toLowerCase(), text: `${plainText(x.q)} ${plainText(x.a)} ${c.title}`.toLowerCase() }));
  });
  TRACKS.forEach(t => t.catalog.forEach(cat => cat.commands.forEach(([id, desc, label = id]) => {
    const m = MODULES[id];
    items.push({ kind: m ? "Command" : "Soon", label, sub: `${t.label} · ${desc}`, href: m ? `#/${id}/learn` : `#/@${t.id}`, title: label.toLowerCase(), text: `${label} ${desc} ${cat.category} ${m ? `${m.title} ${m.summary}` : ""}`.toLowerCase() });
  })));
  return items;
}
function openPalette() {
  if (document.getElementById("palette")) return;
  const items = searchItems();
  const input = h("input", { type: "search", placeholder: "Search topics, questions, answers and commands…", autocomplete: "off" });
  const list = h("div", { class: "pal-list" });
  let hits = [], sel = 0;
  const close = () => { overlay.remove(); document.removeEventListener("keydown", keys, true); };
  const go = it => { close(); location.hash = it.href; };
  const draw = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    const wordStart = (t, w) => t.startsWith(w) || t.includes(" " + w) || t.includes("-" + w);
    const score = it => (it.title.startsWith(words.join(" ")) ? 0 : words.every(w => wordStart(it.title, w)) ? 1 : words.every(w => it.title.includes(w)) ? 2 : 3)
      + (it.kind === "Soon" ? 0.5 : 0) + (it.kind === "Question" ? 0.2 : 0);
    hits = words.length ? items.filter(it => words.every(w => it.text.includes(w))).sort((a, b) => score(a) - score(b)).slice(0, 40)
      : items.filter(it => it.kind === "Topic").concat(items.filter(it => it.kind === "Command").slice(0, 12));
    sel = Math.min(sel, Math.max(hits.length - 1, 0)); list.innerHTML = "";
    if (!hits.length) list.append(h("div", { class: "pal-empty" }, "No matches."));
    hits.forEach((it, i) => list.append(h("a", { class: "pal-item" + (i === sel ? " sel" : ""), href: it.href, onclick: e => { e.preventDefault(); go(it); }, onmousemove: () => { if (sel !== i) { sel = i; draw(); } } },
      h("span", { class: "pal-kind k-" + it.kind.toLowerCase() }, it.kind), h("span", { class: "pal-label" }, it.label), h("span", { class: "pal-sub" }, it.sub))));
    const s = list.querySelector(".sel"); if (s) s.scrollIntoView({ block: "nearest" });
  };
  const keys = e => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); sel = Math.min(sel + 1, hits.length - 1); draw(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = Math.max(sel - 1, 0); draw(); }
    else if (e.key === "Enter" && hits[sel]) { e.preventDefault(); go(hits[sel]); }
  };
  const overlay = h("div", { id: "palette", onclick: e => { if (e.target === overlay) close(); } },
    h("div", { class: "pal-box" }, input, list, h("div", { class: "pal-foot" }, "↑↓ to move · Enter to open · Esc to close")));
  input.oninput = () => { sel = 0; draw(); };
  document.body.append(overlay); document.addEventListener("keydown", keys, true);
  draw(); input.focus();
}
document.addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openPalette(); } });
