/* FIX Order State Changes: the interactive lesson block { t: "orderstates" }.
   UI only. Data: academy/courses/fix/order-state-changes.js (OSC). Reuses the order state diagram and the
   WorkingIndicator diagram from academy/order-sm.js in the Exchange workflows view. */

const OSC_COLS = "t recv sent exec ord oq cq lv lq c";
const OSC_NUM = ["oq", "px", "coq", "cq", "lv", "avg", "lq", "lpx", "doq", "dcq"];

/* ---------- data helpers ---------- */
function oscRows(s) {
  if (s._rows) return s._rows;
  const cols = (s.cols || OSC_COLS).split(" ");
  s._cols = cols;
  return s._rows = s.rows.trim().split("\n").map((line, i) => {
    const alt = line.startsWith("~"), v = line.replace(/^~/, "").split("|"), r = { i, alt };
    cols.forEach((k, j) => { r[k] = (v[j] || "").trim(); });
    const msg = r.recv || r.sent, m = msg.match(/^(.*?)\s*\(([^)]*)\)\s*$/);
    r.msg = m ? m[1].trim() : msg; r.ids = m ? m[2].split(",").map(x => x.trim()) : [];
    r.dir = r.recv ? "in" : r.sent ? "out" : "event";
    return r;
  });
}
const oscPrec = name => { const p = OSC.precedence.find(x => x[1] === name); return p ? p[0] : null; };
const oscMsg = name => OSC.msgType.find(m => m[0] === name);
const oscAllScen = () => OSC.groups.flatMap(g => g.scen.map(s => Object.assign(s, { _g: g })));
const oscFind = ref => oscAllScen().find(s => s.ref === ref);

/* OrdStatus changes illustrated by the chapter 3 scenarios, derived from the rows:
   prev = OrdStatus last reported for the order; an alternative row (~) branches from prev without moving it;
   a New Order or Status Request with a ClOrdID not seen before starts a new order. */
function oscWalk(s, fn) {
  let prev = null; const seen = new Set();
  oscRows(s).forEach(r => {
    if (r.dir === "in" && /^(New Order|Status Request)$/.test(r.msg) && r.ids[0] && !seen.has(r.ids[0])) prev = null;
    r.ids.forEach(id => seen.add(id));
    if (r.dir === "out" && r.ord) { fn(r, prev); if (!r.alt) prev = r.ord; } else fn(r, undefined);
  });
}
let OSC_TR;
function oscTransitions() {
  if (OSC_TR) return OSC_TR;
  OSC_TR = {};
  oscAllScen().forEach(s => oscWalk(s, (r, prev) => { if (prev) (OSC_TR[prev + ">" + r.ord] = OSC_TR[prev + ">" + r.ord] || []).push({ s, i: r.i }); }));
  return OSC_TR;
}
/* Status a trade-type event would give on its own, to explain when a higher-precedence status is reported instead. */
function oscImplied(r) {
  if (!/^Trade/.test(r.exec) || r.cq === "" || r.oq === "") return null;
  const cq = +r.cq, oq = +r.oq;
  return cq === 0 ? "New" : cq >= oq ? "Filled" : "Partially Filled";
}

/* ---------- small UI pieces ---------- */
const oscPill = (txt, cls) => h("span", { class: "osc-pill " + (cls || "") }, txt);
const oscOrd = name => name ? h("span", { class: "osc-st", "data-st": name }, name) : null;
function oscQty(r, cols) {
  if (!r || r.oq === "" || r.oq == null) return h("div", { class: "osc-qty empty" }, h("span", { class: "xs muted" }, "No quantities in this row."));
  const oq = +r.oq, has = r.cq !== "";
  const cq = has ? +r.cq : 0, lv = has ? +r.lv : oq, pct = v => Math.max(0, Math.min(100, oq ? v / oq * 100 : 0)) + "%";
  const cells = [["OrderQty", "38", r.oq], ["CumQty", "14", r.cq], ["LeavesQty", "151", r.lv], ["LastQty", "32", r.lq]].filter(c => cols.includes({ 38: "oq", 14: "cq", 151: "lv", 32: "lq" }[c[1]]));
  return h("div", { class: "osc-qty" },
    h("div", { class: "osc-bar", role: "img", "aria-label": `CumQty ${r.cq || 0} and LeavesQty ${r.lv || 0} of OrderQty ${r.oq}` },
      has ? h("span", { class: "cq", style: `width:${pct(cq)}` }) : null, h("span", { class: "lv", style: `width:${pct(lv)}` })),
    h("div", { class: "osc-nums" }, cells.map(([n, t, v]) => h("div", { class: "k-" + t }, h("span", {}, `${n} (${t})`), h("b", {}, v === "" ? "–" : v)))));
}

/* ---------- the scenario explorer (general and exchange scenarios) ---------- */
function oscExplorer(mod, groups, opt = {}) {
  const all = groups.flatMap(g => g.scen.map(s => ({ s, g })));
  let cur = all[0], row = 0;
  const list = h("div", { class: "osc-list" + (opt.compact ? " compact" : "") });
  const detail = h("div", { class: "osc-detail" });
  const el = h("div", { class: "osc-x" + (opt.compact ? " compact" : ""), tabindex: "-1" }, list, detail);

  function drawList() {
    list.replaceChildren(...groups.map(g => {
      const btns = g.scen.map(s => h("button", { type: "button", class: "osc-sbtn" + (s === cur.s ? " on" : ""), "aria-current": s === cur.s ? "true" : null, title: s.title,
        onclick: () => open(s.ref, 0, true) }, h("b", {}, s.ref), opt.compact ? null : h("span", {}, s.title)));
      if (opt.compact) return h("div", { class: "osc-cgroup" }, h("span", { class: "osc-gid" }, g.id), h("span", { class: "xs muted" }, g.title), btns);
      return h("details", { class: "osc-group", open: g === cur.g ? true : null },
        h("summary", {}, h("span", { class: "osc-gid" }, g.id), h("span", { class: "osc-gt" }, g.title), h("span", { class: "osc-gd" }, g.desc)), btns);
    }));
  }

  function inspector(r, prev) {
    const s = cur.s, out = r.dir === "out", mt = oscMsg(r.msg);
    const ids = r.ids.length ? h("div", { class: "osc-ids", html: fxText(mod, `[[tag:11|ClOrdID (11)]] <code class="plain">${esc(r.ids[0])}</code>` + (r.ids[1] ? ` · [[tag:41|OrigClOrdID (41)]] <code class="plain">${esc(r.ids[1])}</code>` : "")) }) : null;
    const head = r.dir === "event" ? h("div", { class: "osc-ih" }, oscPill("Event", "ev"), h("span", { class: "muted" }, "No message in this row"))
      : h("div", { class: "osc-ih" }, oscPill(out ? "Sell-side → client" : "Client → sell-side", out ? "out" : "in"),
        h("b", {}, mt ? mt[2] : r.msg), mt ? h("code", { class: "plain" }, "35=" + mt[1]) : null, r.alt ? oscPill("Alternative", "alt") : null);
    const states = out && (r.exec || r.ord) ? h("div", { class: "osc-states" },
      r.exec ? h("div", {}, h("span", { class: "xs muted", html: fxText(mod, "[[tag:150|ExecType (150)]] · why it was sent") }),
        h("div", {}, h("b", {}, r.exec), OSC.execCode[r.exec] ? h("code", { class: "plain" }, "150=" + OSC.execCode[r.exec]) : null)) : null,
      r.ord ? h("div", {}, h("span", { class: "xs muted", html: fxText(mod, "[[tag:39|OrdStatus (39)]] · status now") }),
        h("div", {}, oscOrd(r.ord), OSC.ordCode[r.ord] ? h("code", { class: "plain" }, "39=" + OSC.ordCode[r.ord]) : null,
          oscPrec(r.ord) != null ? h("span", { class: "xs muted" }, `precedence ${oscPrec(r.ord)}`) : null)) : null) : null;
    const imp = out ? oscImplied(r) : null;
    const why = imp && imp !== r.ord && oscPrec(r.ord) > oscPrec(imp)
      ? h("p", { class: "osc-why" }, `The ${r.exec === "Trade" ? "trade" : r.exec.toLowerCase()} alone would leave the order ${imp}. OrdStatus reports ${r.ord} because it has higher precedence (${oscPrec(r.ord)} vs ${oscPrec(imp)}).`) : null;
    const move = out && r.ord && prev && opt.onMatrix ? h("div", { class: "osc-move" }, h("span", { class: "xs muted" }, r.alt ? "Alternative outcome:" : "OrdStatus change:"),
      oscOrd(prev), h("span", { class: "muted" }, "→"), oscOrd(r.ord),
      h("button", { type: "button", class: "osc-link", onclick: () => opt.onMatrix(prev, r.ord) }, prev === r.ord ? "unchanged · matrix" : "see in matrix")) : null;
    return h("div", { class: "osc-insp" }, head, ids, states, why, move,
      r.c ? h("div", { class: "osc-cmt" }, h("span", { class: "xs muted" }, `Comment · time ${r.t}`), h("p", {}, r.c)) : null,
      oscQty(r, s._cols));
  }

  function timeline(rows) {
    return h("ol", { class: "osc-tl", "aria-label": "Message timeline" }, rows.map(r => {
      const mt = oscMsg(r.msg);
      return h("li", { class: `osc-ti d-${r.dir}` + (r.alt ? " alt" : "") + (r.i === row ? " on" : ""), "data-i": r.i },
        h("button", { type: "button", onclick: () => select(r.i, true) },
          h("span", { class: "osc-tt" }, r.t),
          h("span", { class: "osc-ta", "aria-hidden": "true" }, r.dir === "in" ? "→" : r.dir === "out" ? "←" : "·"),
          r.dir === "event" ? h("span", { class: "osc-tm ev" }, r.c) : h("span", { class: "osc-tm" }, mt ? mt[0] : r.msg, r.ids.length ? h("span", { class: "muted" }, ` (${r.ids.join(",")})`) : null),
          r.dir === "out" && r.ord ? oscOrd(r.ord) : null));
    }));
  }

  function table(rows) {
    const cols = cur.s._cols;
    return h("div", { class: "osc-tw" }, h("table", { class: "osc-tbl" },
      h("thead", {}, h("tr", {}, cols.map(k => h("th", { class: "c-" + k }, OSC.cols[k])))),
      h("tbody", {}, rows.map(r => h("tr", { class: (r.alt ? "alt" : "") + (r.i === row ? " on" : ""), "data-i": r.i, onclick: () => select(r.i, true) },
        cols.map(k => h("td", { class: "c-" + k + (OSC_NUM.includes(k) ? " num" : "") }, r[k])))))));
  }

  let prevOf = {};
  function render(focus) {
    const s = cur.s, rows = oscRows(s), idx = all.indexOf(cur);
    prevOf = {}; oscWalk(s, (r, p) => { prevOf[r.i] = p; });
    const r = rows[row], N = rows.length;
    const stepNav = h("div", { class: "osc-step" },
      h("button", { type: "button", class: "btn", disabled: row ? null : true, onclick: () => select(row - 1, true) }, "‹ Prev"),
      h("span", { class: "xs muted" }, `Row ${row + 1} of ${N}`),
      h("button", { type: "button", class: "btn primary", disabled: row < N - 1 ? null : true, onclick: () => select(row + 1, true) }, "Next ›"));
    osmSet(detail,
      h("div", { class: "osc-dh" },
        h("div", {}, h("div", { class: "osc-ref" }, oscPill(s.ref, "ref"), s.sub ? h("span", { class: "xs muted" }, s.sub) : h("span", { class: "xs muted" }, cur.g.title)),
          h("h3", {}, s.title), h("p", { class: "muted" }, s.sum)),
        h("div", { class: "osc-sn" },
          h("button", { type: "button", class: "btn", disabled: idx ? null : true, title: idx ? all[idx - 1].s.ref : null, onclick: () => open(all[idx - 1].s.ref, 0, true) }, "‹ Scenario"),
          h("button", { type: "button", class: "btn", disabled: idx < all.length - 1 ? null : true, title: idx < all.length - 1 ? all[idx + 1].s.ref : null, onclick: () => open(all[idx + 1].s.ref, 0, true) }, "Scenario ›"))),
      h("div", { class: "osc-dg" }, h("div", { class: "osc-left" }, timeline(rows)), h("div", { class: "osc-right" }, stepNav, inspector(r, prevOf[r.i]))),
      table(rows),
      h("p", { class: "xs muted osc-legend" }, h("span", { class: "osc-altkey" }, "Italic rows"), " are alternative outcomes (italics in the source). Select a row, or use ↑ ↓."),
      s.note ? h("p", { class: "osc-note" }, h("b", {}, "Note "), s.note) : null);
    if (focus) { const b = detail.querySelector(`.osc-ti[data-i="${row}"] button`); if (b) b.focus({ preventScroll: true }); }
    const tr = detail.querySelector(`.osc-tbl tr[data-i="${row}"]`); if (tr && tr.scrollIntoView && focus) tr.scrollIntoView({ block: "nearest", inline: "nearest" });
    if (opt.onRow) opt.onRow(r, prevOf[r.i], s);
  }
  function select(i, focus) { row = Math.max(0, Math.min(oscRows(cur.s).length - 1, i)); render(focus); }
  function open(ref, i = 0, focus) {
    const f = all.find(x => x.s.ref === ref); if (!f) return;
    cur = f; row = 0; drawList();
    const rows = oscRows(f.s);
    row = typeof i === "string" ? Math.max(0, rows.findIndex(r => r.t === i && !r.alt)) : Math.max(0, Math.min(rows.length - 1, i));
    render(focus);
  }
  el.addEventListener("keydown", e => {
    if (!detail.contains(e.target) || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.key === "ArrowDown") { e.preventDefault(); select(row + 1, true); }
    else if (e.key === "ArrowUp") { e.preventDefault(); select(row - 1, true); }
  });
  drawList(); render(false);
  return { el, open, get cur() { return cur.s; }, get row() { return row; }, select };
}

/* ---------- the five views ---------- */
function oscFundamentals(mod, go) {
  const ex = oscFind(OSC.example.ref), r = oscRows(ex).find(x => x.t === OSC.example.time && !x.alt);
  const q = (tag, label, txt) => h("div", { class: "osc-card" }, h("div", { class: "osc-ck", html: fxText(mod, `[[tag:${tag}|${label} (${tag})]]`) }), h("p", {}, txt));
  return h("div", { class: "osc-view" },
    h("div", { class: "osc-2" },
      q(150, "ExecType", OSC.intro.exec.replace("ExecType(150) conveys", "Conveys")),
      q(39, "OrdStatus", OSC.intro.ord.replace("OrdStatus(39) conveys", "Conveys"))),
    h("h4", { class: "osc-h" }, "Quantity fields"),
    h("div", { class: "osc-tw" }, h("table", { class: "osc-tbl plain" },
      h("tr", {}, h("th", {}, "Tag"), h("th", {}, "Field"), h("th", {}, "Meaning")),
      OSC.qtyFields.map(([t, n, d]) => h("tr", {}, h("td", { class: "num", html: fxText(mod, `[[tag:${t}|${t}]]`) }), h("td", {}, n), h("td", {}, d))))),
    h("p", { class: "osc-formula", html: fxText(mod, "<b>LeavesQty = OrderQty − CumQty</b> while the order can still execute. Once it is Canceled, Done for Day, Expired or Rejected, LeavesQty is 0: in A.1.b the order ends with CumQty 3000 and LeavesQty 0.") }),
    h("h4", { class: "osc-h" }, `Example · ${ex.ref}, time ${r.t}`),
    h("p", {}, `${ex.title}. A 1000 fill arrives after the cancel request has been acknowledged:`),
    h("div", { class: "osc-tw" }, h("table", { class: "osc-tbl" },
      h("tr", {}, ["ExecType", "OrdStatus", "OrderQty", "CumQty", "LeavesQty", "LastQty"].map(c => h("th", {}, c))),
      h("tr", {}, [r.exec, r.ord, r.oq, r.cq, r.lv, r.lq].map((v, i) => h("td", { class: i > 1 ? "num" : "" }, v))))),
    h("ul", { class: "osc-read" },
      h("li", {}, h("b", {}, "ExecType Trade"), ": a fill is why the report was sent."),
      h("li", {}, h("b", {}, "OrdStatus Pending Cancel"), ": the order is Partially Filled and has a pending cancel; Pending Cancel has the higher precedence."),
      h("li", {}, h("b", {}, `LeavesQty ${r.lv}`), ` = ${r.oq} − ${r.cq}: the cancel is not done yet, so the rest can still execute.`)),
    h("button", { type: "button", class: "btn", onclick: () => go("scen", { ref: ex.ref, t: r.t }) }, `Open ${ex.ref} in Scenarios ›`),
    h("h4", { class: "osc-h" }, "Message names in the tables"),
    h("div", { class: "osc-mts" }, OSC.msgType.map(([n, c, full]) => h("span", { title: full }, h("b", {}, n), h("code", { class: "plain" }, "35=" + c)))),
    h("p", { class: "xs muted" }, "The source tables use FIX Latest values: an execution is ExecType Trade (150=F). FIX 4.2 reports it as 150=1 (Partial fill) or 150=2 (Fill) instead."));
}

function oscPrecedenceView(mod, go) {
  const panel = h("div", { class: "osc-panel", "aria-live": "polite" });
  const lower = p => OSC.precedence.filter(x => x[0] < p[0]).map(x => x[1]);
  const uses = name => { const out = []; oscAllScen().forEach(s => oscRows(s).forEach(r => { if (r.dir === "out" && r.ord === name) out.push({ s, r }); })); return out; };
  let selRow = null;
  const rows = OSC.precedence.map(p => h("tr", { tabindex: "0", "data-st": p[1], onclick: () => pick(p), onkeydown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(p); } } },
    h("td", { class: "num" }, p[0]), h("td", {}, oscOrd(p[1]), h("code", { class: "plain" }, "39=" + OSC.ordCode[p[1]])), h("td", {}, p[2])));
  function pick(p) {
    rows.forEach(tr => tr.classList.toggle("on", tr.dataset.st === p[1])); selRow = p;
    const u = uses(p[1]), differ = u.filter(x => x.r.exec && x.r.exec !== p[1]);
    const lo = lower(p);
    osmSet(panel, h("div", { class: "osc-ih" }, oscOrd(p[1]), h("code", { class: "plain" }, "39=" + OSC.ordCode[p[1]]), oscPill("precedence " + p[0])),
      h("p", {}, lo.length ? `Reported instead of: ${lo.join(", ")}.` : "Lowest precedence: reported only when nothing else applies."),
      h("h4", { class: "osc-h" }, `In the scenarios · ${u.length} row${u.length === 1 ? "" : "s"}`),
      u.length ? null : h("p", { class: "muted" }, "Not used in the scenarios."),
      differ.length ? h("p", { class: "xs muted" }, "Rows where ExecType differs, so the event and the status tell different things:") : null,
      h("div", { class: "osc-hits" }, (differ.length ? differ : u).slice(0, 8).map(x => h("button", { type: "button", class: "osc-hit", onclick: () => go("scen", { ref: x.s.ref, i: x.r.i }) },
        h("b", {}, x.s.ref), h("span", {}, `time ${x.r.t}`), h("span", { class: "muted" }, x.r.exec ? `ExecType ${x.r.exec}` : x.r.msg)))));
  }
  const ex = oscFind(OSC.example.ref), r = oscRows(ex).find(x => x.t === OSC.example.time && !x.alt);
  osmSet(panel, h("p", { class: "muted" }, "Select a status."));
  return h("div", { class: "osc-view" },
    h("blockquote", { class: "osc-q" }, OSC.intro.multi, " ", OSC.intro.precedence),
    h("div", { class: "osc-ex" }, h("span", { class: "xs muted" }, `${ex.ref}, time ${r.t}`),
      h("div", { class: "osc-vs" }, h("span", { class: "lose" }, oscOrd("Partially Filled"), h("span", { class: "xs muted" }, oscPrec("Partially Filled"))), h("span", { class: "muted" }, "<"),
        h("span", { class: "win" }, oscOrd("Pending Cancel"), h("span", { class: "xs muted" }, oscPrec("Pending Cancel")))),
      h("span", {}, "A fill while a cancel is pending: OrdStatus is ", h("b", {}, "Pending Cancel"), ", ExecType is Trade."),
      h("button", { type: "button", class: "osc-link", onclick: () => go("scen", { ref: ex.ref, t: r.t }) }, "Open ›")),
    h("div", { class: "osc-split" },
      h("div", { class: "osc-tw" }, h("table", { class: "osc-tbl prec" }, h("thead", {}, h("tr", {}, h("th", {}, "Precedence"), h("th", {}, "OrdStatus"), h("th", {}, "Description"))), h("tbody", {}, rows))),
      panel),
    h("p", { class: "xs muted" }, OSC.precedenceNote));
}

function oscMatrixView(mod, go) {
  const M = OSC.matrix, TR = oscTransitions(), panel = h("div", { class: "osc-panel", "aria-live": "polite" });
  const from = Object.keys(M.rows);
  const cells = {};
  const tbl = h("table", { class: "osc-mx" },
    h("thead", {}, h("tr", {}, h("th", { class: "corner" }, h("span", {}, "From ↓ · To →")), M.cols.map(c => h("th", { class: "ch" }, h("span", {}, c))))),
    h("tbody", {}, from.map(f => h("tr", {},
      h("th", { class: "rh" }, h("button", { type: "button", onclick: () => pickRow(f) }, f)),
      M.cols.map(c => { const on = M.rows[f].includes(c), n = (TR[f + ">" + c] || []).length;
        return cells[f + ">" + c] = h("td", { class: on ? "mk" : n ? "rows" : "" }, h("button", { type: "button", "aria-label": `${f} to ${c}${on ? ", marked in the source matrix" : n ? ", shown in scenario rows only" : ""}`, onclick: () => pickCell(f, c) }, on ? "●" : n ? "○" : "")); })))));
  const mark = keys => Object.entries(cells).forEach(([k, td]) => td.classList.toggle("sel", keys.includes(k)));
  function pickRow(f) {
    mark(M.cols.map(c => f + ">" + c));
    const nx = M.rows[f];
    osmSet(panel, h("div", { class: "osc-ih" }, h("span", { class: "xs muted" }, "From"), oscOrd(f)),
      nx.length ? h("p", {}, "Next statuses illustrated: ") : h("p", {}, "No transition out of this status is illustrated."),
      nx.length ? h("div", { class: "osc-hits" }, nx.map(c => h("button", { type: "button", class: "osc-hit", onclick: () => pickCell(f, c) }, oscOrd(c), h("span", { class: "muted" }, `${(TR[f + ">" + c] || []).length} rows`)))) : null);
  }
  function pickCell(f, c) {
    mark([f + ">" + c]);
    const on = M.rows[f].includes(c), list = TR[f + ">" + c] || [];
    const by = {}; list.forEach(x => { (by[x.s.ref] = by[x.s.ref] || []).push(x); });
    osmSet(panel, h("div", { class: "osc-ih" }, oscOrd(f), h("span", { class: "muted" }, "→"), oscOrd(c)),
      h("p", {}, on ? (list.length ? "Marked in the source matrix." : "Marked in the source matrix, but no scenario row shows this exact change.")
        : list.length ? "Not marked in the source matrix, although these scenario rows show it." : "Not marked in the source matrix, and no scenario row shows it."),
      list.length ? h("h4", { class: "osc-h" }, `Scenario rows · ${list.length}`) : null,
      h("div", { class: "osc-hits" }, Object.values(by).map(xs => h("button", { type: "button", class: "osc-hit", onclick: () => go("scen", { ref: xs[0].s.ref, i: xs[0].i }) },
        h("b", {}, xs[0].s.ref), h("span", {}, "time " + xs.map(x => oscRows(x.s)[x.i].t).join(", ")), h("span", { class: "muted" }, xs[0].s.title)))));
  }
  osmSet(panel, h("p", { class: "muted" }, "Select a status (row) or a cell. Each cell lists the scenario rows that show that change."));
  const view = h("div", { class: "osc-view" },
    h("p", { class: "osc-caveat" }, h("b", {}, "Caveat "), M.caveat),
    h("div", { class: "osc-split mx" }, h("div", { class: "osc-tw" }, tbl), panel),
    h("p", { class: "xs muted" }, "Rows: OrdStatus before the change. Columns: OrdStatus after it. ● marked in the source matrix. ○ not marked, but shown in scenario rows."));
  view.pickCell = pickCell; view.pickRow = pickRow;
  return view;
}

const OSC_DIA = { "New": "new", "Partially Filled": "pf", "Filled": "filled", "Canceled": "canceled", "Rejected": "rejected", "Done for Day": "dfd", "Expired": "expired", "Suspended": "suspended" };
function oscExchangeView(mod, go) {
  const dia = BLOCKS.ordersm(mod);
  const sync = (r, prev) => {
    if (r.dir !== "out" || !OSC_DIA[r.ord]) { dia.osm.pick(null); return; }
    const from = prev && OSC_DIA[prev] ? OSC_DIA[prev] : "entry", to = OSC_DIA[r.ord];
    const tr = Object.values(dia.osm.T).find(t => t.from === from && t.to === to && (from !== to || r.exec === "Trade"));
    dia.osm.pick(tr ? { tr: tr.id } : { state: to });
  };
  const X = oscExplorer(mod, OSC.exchange, { compact: true, onRow: (r, prev) => sync(r, prev) });
  return h("div", { class: "osc-view" },
    h("p", {}, OSC.exchangeIntro),
    h("blockquote", { class: "osc-q" }, OSC.intro.exchange),
    h("ul", { class: "osc-rules" }, OSC.exchangeRules.map(t => h("li", {}, t))),
    h("h4", { class: "osc-h" }, "State diagram for exchanges (4.2)"),
    dia,
    h("h4", { class: "osc-h" }, "Exchange scenarios (4.3)"),
    h("p", { class: "xs muted" }, "Selecting a row highlights the matching transition in the diagram above."),
    X.el,
    h("h4", { class: "osc-h" }, "WorkingIndicator (636)"),
    BLOCKS.workingind(mod),
    h("p", { class: "xs muted" }, "General scenario ", h("button", { type: "button", class: "osc-link", onclick: () => go("scen", { ref: "E.1.f", t: "3" }) }, "E.1.f"), " shows a stop order accepted with WorkingIndicator N, then activated with WorkingIndicator Y."));
}

/* ---------- the block ---------- */
function orderStateChanges(mod) {
  const views = [["fund", "Fundamentals"], ["prec", "Precedence"], ["mx", "Transition matrix"], ["scen", "Scenarios"], ["exch", "Exchange workflows"]];
  const built = {}, body = h("div", { class: "osc-body" }), nav = h("div", { class: "osc-nav", role: "tablist" });
  let explorer;
  const make = {
    fund: () => oscFundamentals(mod, go),
    prec: () => oscPrecedenceView(mod, go),
    mx: () => oscMatrixView(mod, go),
    scen: () => { explorer = oscExplorer(mod, OSC.groups, { onMatrix: (f, t) => go("mx", { f, t }) }); return h("div", { class: "osc-view" }, explorer.el); },
    exch: () => oscExchangeView(mod, go),
  };
  function go(v, arg) {
    if (!built[v]) built[v] = make[v]();
    nav.querySelectorAll("button").forEach(b => { const on = b.dataset.v === v; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    body.replaceChildren(built[v]); wrap.dataset.view = v;
    if (v === "scen" && arg) explorer.open(arg.ref, arg.t != null ? arg.t : arg.i || 0, true);
    if (v === "mx" && arg) built.mx.pickCell(arg.f, arg.t);
    if (arg) wrap.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  views.forEach(([v, l], i) => nav.append(h("button", { type: "button", role: "tab", "data-v": v, onclick: () => go(v) }, h("span", { class: "n" }, String(i + 1).padStart(2, "0")), l)));
  const wrap = h("div", { class: "osc", "data-noenh": "" }, nav, body,
    h("p", { class: "osc-src xs muted", html: `Source: FIX Trading Community, <i>FIX Application Layer – Order State Changes</i> (FIX Latest, EP284, November 2023), <a href="https://creativecommons.org/licenses/by-nd/4.0/" target="_blank" rel="noopener">CC BY-ND 4.0</a>. Tables and quoted text as published; one-line summaries and highlighted explanations are added by this lesson.` }));
  wrap.osc = { go, get explorer() { return explorer; }, built };
  go("fund");
  return wrap;
}
BLOCKS.orderstates = mod => orderStateChanges(mod);
