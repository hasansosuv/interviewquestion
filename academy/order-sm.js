/* Interactive FIX order state machine (UI only). Data: academy/courses/fix/order-states.js (ORDER_SM).
   Blocks: { t: "ordersm" } (diagram + Explore / Simulator / Scenarios) and { t: "workingind" } (WorkingIndicator 636). */
const SVGNS = "http://www.w3.org/2000/svg";
function sv(tag, attrs, ...kids) {
  const el = document.createElementNS(SVGNS, tag);
  Object.entries(attrs || {}).forEach(([k, v]) => { if (v != null && v !== false) el.setAttribute(k, v); });
  kids.flat(Infinity).forEach(c => { if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return el;
}
const osmSet = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false));
/* ---------- geometry ---------- */
const osmW = name => Math.max(84, name.length * 7.1 + 24), OSM_H = 28;
const osmBox = n => n.r ? { x: n.x, y: n.y, w: n.r * 2 + 4, h: n.r * 2 + 4 } : { x: n.x, y: n.y, w: osmW(n.name) + 6, h: OSM_H + 6 };
const inBox = (p, b) => Math.abs(p[0] - b.x) <= b.w / 2 && Math.abs(p[1] - b.y) <= b.h / 2;
/* Points of the curve between two nodes, trimmed to the node outlines. */
function osmCurve(a, b, tr) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, bend = tr.bend || 0;
  const c = [(a.x + b.x) / 2 - dy / len * bend, (a.y + b.y) / 2 + dx / len * bend];
  const pts = [];
  for (let i = 0; i <= 80; i++) { const t = i / 80, u = 1 - t; pts.push([u * u * a.x + 2 * u * t * c[0] + t * t * b.x, u * u * a.y + 2 * u * t * c[1] + t * t * b.y]); }
  const ba = osmBox(a), bb = osmBox(b);
  return pts.filter(p => !inBox(p, ba) && !inBox(p, bb));
}
function osmLoop(n, side) {
  const w = osmW(n.name), pts = [], cub = (p0, p1, p2, p3) => { for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t;
    pts.push([0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k])); } };
  const xl = n.x - w / 2 - 2, xr = n.x + w / 2 + 2, yt = n.y - OSM_H / 2 - 2, yb = n.y + OSM_H / 2 + 2;
  if (side === "left") cub([xl, n.y - 8], [xl - 60, n.y - 40], [xl - 60, n.y + 40], [xl, n.y + 8]);
  else if (side === "right") cub([xr, n.y - 8], [xr + 60, n.y - 40], [xr + 60, n.y + 40], [xr, n.y + 8]);
  else if (side === "down") cub([n.x - 26, yb], [n.x - 46, yb + 56], [n.x + 46, yb + 56], [n.x + 26, yb]);
  else cub([n.x - 26, yt], [n.x - 46, yt - 56], [n.x + 46, yt - 56], [n.x + 26, yt]);
  return pts;
}
const polyD = pts => "M" + pts.map(p => p.map(v => v.toFixed(1)).join(" ")).join(" L");
function arrowHead(pts) {
  const [x, y] = pts[pts.length - 1], [px, py] = pts[pts.length - 3], a = Math.atan2(y - py, x - px), s = 7;
  return [[x, y], [x - s * Math.cos(a - 0.4), y - s * Math.sin(a - 0.4)], [x - s * Math.cos(a + 0.4), y - s * Math.sin(a + 0.4)]].map(p => p.map(v => v.toFixed(1)).join(",")).join(" ");
}
/* Label text, wrapped to short lines, with a white halo. */
function osmLabel(text, x, y, cls) {
  const words = text.split(" "), lines = [];
  words.forEach(w => { const l = lines[lines.length - 1]; if (l && (l + " " + w).length <= 24) lines[lines.length - 1] = l + " " + w; else lines.push(w); });
  return sv("text", { class: cls || "osm-lbl", x, y: y - (lines.length - 1) * 6 }, lines.map((l, i) => sv("tspan", { x, dy: i ? 12 : 0 }, l)));
}
/* A clickable, focusable SVG group. */
const osmFocusable = (g, label, onSel) => {
  g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.setAttribute("aria-label", label);
  g.addEventListener("click", onSel); g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSel(); } });
  return g;
};
/* Draw nodes and transitions; returns { svg, nodes: {id: g}, edges: {id: g} }. */
function osmDraw(nodes, transitions, viewBox, onNode, onEdge, extra) {
  const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
  const svg = sv("svg", { viewBox, class: "osm-svg", role: "group" });
  if (extra) svg.append(extra);
  const edges = {}, gn = {}, layer = sv("g", {}), labels = sv("g", {});
  transitions.forEach(tr => {
    const a = tr.sy != null ? { x: byId[tr.from].x, y: tr.sy, r: 1, name: byId[tr.from].name } : byId[tr.from], b = byId[tr.to];
    const pts = tr.loop ? osmLoop(a, tr.loop) : osmCurve(a, b, tr);
    const g = sv("g", { class: "osm-e" + (tr.venue ? " venue" : "") + (b.ghost ? " exit" : ""), "data-id": tr.id },
      sv("path", { class: "osm-hit", d: polyD(pts) }), sv("path", { class: "osm-line", d: polyD(pts) }), sv("polygon", { class: "osm-head", points: arrowHead(pts) }));
    if (tr.label) {
      const p = tr.loop ? { left: [pts[20][0] - 4, pts[20][1] + 22], right: [pts[20][0] + 70, pts[20][1] + 4], down: [pts[20][0], pts[20][1] + 16], up: [pts[20][0], pts[20][1] - 10] }[tr.loop] : pts[Math.round((pts.length - 1) * (tr.lt || 0.5))];
      const [dx, dy] = tr.ld || [0, 0], lbl = osmLabel(tr.label, p[0] + dx, p[1] + dy);
      lbl.addEventListener("click", () => onEdge(tr)); lbl.dataset.id = tr.id; labels.append(lbl);
    }
    edges[tr.id] = osmFocusable(g, `${a.name || "Order entry"} to ${b.name || "outside"}${tr.label ? ": " + tr.label : ""}`, () => onEdge(tr));
    layer.append(g);
  });
  svg.append(layer, labels);
  nodes.forEach(n => {
    if (n.ghost) return;
    if (n.rail) { const ys = transitions.filter(t => t.from === n.id).map(t => t.sy);
      svg.append(sv("g", { class: "osm-entry" }, sv("line", { x1: n.x, x2: n.x, y1: Math.min(...ys) - 10, y2: Math.max(...ys) + 10 }),
        sv("text", { class: "osm-elbl", transform: `translate(${n.x - 8} ${(Math.min(...ys) + Math.max(...ys)) / 2}) rotate(-90)` }, n.label))); return; }
    if (n.r) { svg.append(sv("g", { class: "osm-entry" }, sv("circle", { cx: n.x, cy: n.y, r: n.r }), n.label ? osmLabel(n.label, n.x, n.y + n.r + 14, "osm-elbl") : null)); return; }
    const w = osmW(n.name);
    gn[n.id] = osmFocusable(sv("g", { class: `osm-n k-${n.kind || "open"}`, "data-id": n.id },
      sv("rect", { x: n.x - w / 2, y: n.y - OSM_H / 2, width: w, height: OSM_H, rx: OSM_H / 2 }),
      sv("text", { x: n.x, y: n.y + 4.5 }, n.paren ? `(${n.name})` : n.name)), `State ${n.name}`, () => onNode(n));
    svg.append(gn[n.id]);
  });
  /* edge labels mirror their edge's highlight state */
  const mark = (on, ids) => {
    svg.classList.toggle("focus", on);
    [...Object.entries(gn), ...Object.entries(edges)].forEach(([id, g]) => g.classList.toggle("hl", ids.has(id)));
    labels.querySelectorAll("text").forEach(t => t.classList.toggle("hl", ids.has(t.dataset.id)));
  };
  return { svg, nodes: gn, edges, mark };
}

/* ---------- FIX values ---------- */
const OSM = ORDER_SM;
const osmVal = (tag, v) => `${tag}=${v}`;
const osmExecTxt = tr => tr.venue ? "venue-specific" : tr.fill ? (tr.exec === "1" ? "150=1 Partial fill (FIX 4.2) · 150=F Trade (FIX 4.4+)" : "150=2 Fill (FIX 4.2) · 150=F Trade (FIX 4.4+)") : `${osmVal(150, tr.exec)} ${OSM.execType[tr.exec]}`;

/* ---------- the state machine block ---------- */
function orderStateMachine(mod) {
  const T = Object.fromEntries(OSM.transitions.map(t => [t.id, t])), S = Object.fromEntries(OSM.states.map(s => [s.id, s]));
  const entry = Object.assign({ id: "entry", rail: true, y: 0, name: "" }, OSM.entry);
  const panel = h("div", { class: "osm-panel", "aria-live": "polite" });
  let mode = "explore", sel = null;
  const D = osmDraw([entry, ...OSM.states], OSM.transitions, "0 -34 985 640", n => pick({ state: n.id }), tr => pick({ tr: tr.id }));
  D.svg.setAttribute("aria-label", "FIX order state diagram. Tab to a state or transition and press Enter for details.");
  const sec = (label, ...kids) => h("div", { class: "osm-sec" }, h("h4", {}, label), ...kids);
  const fxl = s => h("span", { html: fxText(mod, s) });
  const trBtn = (tr, text) => h("button", { type: "button", class: "osm-link" + (tr.venue ? " venue" : ""), onclick: () => pick({ tr: tr.id }) }, text);
  const stBtn = id => id === "entry" ? h("span", { class: "muted" }, "Order entry") : h("button", { type: "button", class: `osm-chip k-${S[id].kind}`, onclick: () => pick({ state: id }) }, S[id].name);
  const pill = (txt, cls) => h("span", { class: "osm-pill " + (cls || "") }, txt);

  function statePanel(st) {
    const out = OSM.transitions.filter(t => t.from === st.id), inc = OSM.transitions.filter(t => t.to === st.id && t.from !== st.id);
    return [h("div", { class: "osm-ph" }, h("span", { class: `osm-dot k-${st.kind}` }), h("b", {}, st.name), pill(`39=${st.ord}`), ["filled", "canceled", "expired", "rejected"].includes(st.id) ? pill("Terminal", "end") : null),
      h("p", {}, st.def),
      sec("Quantities", fxl(st.cond.replace(/\((\d+)\)/g, "([[tag:$1|$1]])"))),
      out.length ? sec("Next states", h("div", { class: "osm-list" }, out.map(t => h("div", {}, trBtn(t, t.from === t.to ? "↻ stays " + st.name : "→ " + S[t.to].name), h("span", { class: "muted" }, t.label ? " · " + t.label : ""))))) : sec("Next states", h("p", { class: "muted" }, "None: the order's lifecycle has ended.")),
      inc.length ? sec("Reached from", h("div", { class: "osm-chips" }, [...new Set(inc.map(t => t.from))].map(stBtn))) : null];
  }
  function trPanel(tr) {
    const to = S[tr.to], from = tr.from === "entry" ? null : S[tr.from];
    return [h("div", { class: "osm-ph" }, from ? stBtn(from.id) : h("span", { class: "muted" }, "Order entry"), h("span", { class: "osm-arrow" }, "→"), stBtn(to.id), tr.venue ? pill("Venue-specific", "venue") : null),
      h("div", { class: "osm-trig" }, tr.label || "(not labelled in the source diagram)"),
      h("p", {}, tr.text),
      sec("Execution Report (35=8)", h("table", { class: "osm-er" },
        h("tr", {}, h("td", {}, "ExecType (150)"), h("td", {}, osmExecTxt(tr))),
        h("tr", {}, h("td", {}, "OrdStatus (39)"), h("td", {}, `39=${tr.ord} ${OSM.ordStatus[tr.ord]}`))),
        tr.fill ? h("p", { class: "xs muted" }, OSM.fillNote) : null,
        tr.venue ? h("p", { class: "xs muted" }, "FIX defines the resulting OrdStatus, not one ExecType for this event: check the venue's rules of engagement.") : null)];
  }
  const intro = () => [h("p", { class: "muted" }, "Select a state or an arrow. Every change is reported in the same message type, an Execution Report (35=8); its fields say what happened."),
    h("div", { class: "osm-legend" }, [["open", "Working"], ["pause", "Paused"], ["done", "Filled"], ["end", "Ended"], ["bad", "Rejected"]].map(([k, l]) => h("span", {}, h("span", { class: `osm-dot k-${k}` }), l)),
      h("span", {}, h("span", { class: "osm-dash" }), "Venue-specific reporting"))];

  function pick(s) {
    if (mode !== "explore") setMode("explore", true);
    sel = s;
    if (!s) { D.mark(false, new Set()); osmSet(panel, ...intro()); return; }
    if (s.state) {
      const out = OSM.transitions.filter(t => t.from === s.state);
      D.mark(true, new Set([s.state, ...out.map(t => t.id), ...out.map(t => t.to)]));
      osmSet(panel, ...statePanel(S[s.state]));
    } else {
      const tr = T[s.tr];
      D.mark(true, new Set([tr.id, tr.from, tr.to]));
      osmSet(panel, ...trPanel(tr));
    }
  }

  /* ---------- simulator (also drives the scenarios) ---------- */
  let sim;
  const reset = () => { sim = { cur: "entry", cum: 0, leaves: OSM.qty, n: 0, trail: [], last: null }; };
  const apply = (trId, qty) => {
    const tr = T[trId];
    if (!tr || tr.from !== sim.cur) throw new Error(`invalid transition ${trId} from ${sim.cur}`);
    const exec = tr.fill ? (tr.to === "filled" ? sim.leaves : qty || 40) : 0;
    if (tr.fill && (exec <= 0 || exec > sim.leaves || (tr.to !== "filled" && exec >= sim.leaves))) throw new Error("invalid quantity");
    sim.cum += exec; sim.leaves = ["filled", "canceled", "expired", "rejected", "dfd"].includes(tr.to) ? 0 : sim.leaves - exec;
    sim.n++; sim.cur = tr.to; sim.trail.push(tr.id);
    const cxl = trId === "n_can" || trId === "p_can";
    const f = [[35, "8"], [37, "BRK-9001"], [17, `EXEC-${String(sim.n).padStart(3, "0")}`], [20, "0"], [11, cxl ? "CXL-1001" : "ORD-1001"]];
    if (cxl) f.push([41, "ORD-1001"]);
    f.push([150, tr.fill ? (tr.to === "filled" ? "2" : "1") : tr.exec], [39, tr.ord], [55, OSM.sym], [54, "1"], [38, String(OSM.qty)]);
    if (exec) f.push([32, String(exec)], [31, OSM.px]);
    f.push([14, String(sim.cum)], [151, String(sim.leaves)], [6, sim.cum ? OSM.px : "0"]);
    if (tr.to === "rejected") f.push([58, "Illustrative reject reason"]);
    sim.last = { tr, fields: f, request: cxl ? [[35, "F"], [41, "ORD-1001"], [11, "CXL-1001"], [55, OSM.sym], [54, "1"], [38, String(OSM.qty)]] : null };
  };
  const available = a => a.tr.find(id => T[id].from === sim.cur && (!a.qty || sim.leaves > a.qty));
  const showTrail = () => {
    const ids = new Set(sim.trail); sim.trail.forEach(id => { ids.add(T[id].from); ids.add(T[id].to); });
    D.mark(sim.trail.length > 0, ids);
    Object.entries(D.nodes).forEach(([id, g]) => g.classList.toggle("cur", id === sim.cur));
  };
  const qtyRow = () => h("div", { class: "osm-qty" }, [["OrderQty (38)", OSM.qty], ["CumQty (14)", sim.cum], ["LeavesQty (151)", sim.leaves]].map(([l, v]) => h("div", {}, h("span", { class: "xs muted" }, l), h("b", {}, v))));
  const lastReport = () => sim.last ? [
    sim.last.request ? sec("Client sends: Order Cancel Request", fragView(mod, sim.last.request)) : null,
    sec(`${sim.last.request ? "Broker replies" : "Execution Report"}: ${sim.last.tr.label || "state change"}`, fragView(mod, sim.last.fields))] : [];
  const stateLine = () => h("div", { class: "osm-ph" }, h("span", { class: "xs muted" }, "State"),
    sim.cur === "entry" ? h("b", {}, "Not sent yet") : [h("span", { class: `osm-dot k-${S[sim.cur].kind}` }), h("b", {}, S[sim.cur].name), pill(`39=${S[sim.cur].ord}`)]);

  function simPanel() {
    showTrail();
    const acts = OSM.actions.map(a => { const id = available(a);
      return h("button", { type: "button", class: "btn osm-act", disabled: id ? null : true, title: id ? T[id].label : "Not possible from this state",
        onclick: () => { apply(id, a.qty); simPanel(); } }, a.label); });
    osmSet(panel, stateLine(), h("div", { class: "osm-acts" }, acts, h("button", { type: "button", class: "btn osm-act ghost", onclick: () => { reset(); simPanel(); } }, "Reset")),
      qtyRow(), ...lastReport(),
      sim.cur !== "entry" && !OSM.actions.some(available) ? h("p", { class: "xs muted" }, "The order has reached a terminal state. Reset to start again.") : null,
      h("p", { class: "xs muted osm-disc" }, "Illustrative simulator: 100 AAPL at 200.00, fills of 40. Message-specific fields only; real venues add their own rules."));
  }
  let scen = OSM.scenarios[0], step = 0;
  function scenPanel() {
    reset(); scen.steps.slice(0, step).forEach(([id, q]) => apply(id, q));
    showTrail();
    const N = scen.steps.length, tr = step ? T[scen.steps[step - 1][0]] : null;
    osmSet(panel, 
      h("div", { class: "osm-scens" }, OSM.scenarios.map(s => h("button", { type: "button", class: "osm-scen" + (s === scen ? " on" : ""), onclick: () => { scen = s; step = 0; scenPanel(); } }, s.title))),
      h("div", { class: "osm-steps" }, h("button", { type: "button", class: "btn", disabled: step ? null : true, onclick: () => { step--; scenPanel(); } }, "‹ Back"),
        h("span", { class: "xs muted" }, step ? `Step ${step} of ${N}` : `${N} step${N > 1 ? "s" : ""}`),
        h("button", { type: "button", class: "btn primary", disabled: step < N ? null : true, onclick: () => { step++; scenPanel(); } }, step ? "Next ›" : "Start ›")),
      stateLine(),
      tr ? h("p", {}, tr.text) : h("p", { class: "muted" }, "Press Start to step through the scenario."),
      tr ? qtyRow() : null, ...lastReport(),
      step === N && scen.note ? h("p", { class: "osm-note" }, scen.note) : null);
  }

  const tabs = h("div", { class: "osm-modes", role: "tablist" });
  function setMode(m, quiet) {
    mode = m;
    tabs.querySelectorAll("button").forEach(b => { const on = b.dataset.m === m; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
    Object.values(D.nodes).forEach(g => g.classList.remove("cur"));
    wrap.dataset.mode = m;
    if (quiet) return;
    if (m === "explore") pick(null);
    else if (m === "sim") { reset(); simPanel(); }
    else { step = 0; scenPanel(); }
  }
  [["explore", "Explore"], ["sim", "Simulator"], ["scen", "Scenarios"]].forEach(([m, l]) => tabs.append(h("button", { type: "button", role: "tab", "data-m": m, onclick: () => setMode(m) }, l)));
  const wrap = h("div", { class: "osm" }, h("div", { class: "osm-bar" }, tabs, h("span", { class: "xs muted" }, "Source: FIX Protocol Ltd, Order State Change Diagrams for Exchanges")),
    h("div", { class: "osm-grid" }, h("div", { class: "osm-dia" }, D.svg), panel));
  wrap.addEventListener("keydown", e => { if (e.key === "Escape" && mode === "explore") pick(null); });
  wrap.osm = { T, S, apply: (id, q) => apply(id, q), reset: () => reset(), get sim() { return sim; }, setMode, pick, available };
  reset(); setMode("explore");
  return wrap;
}

/* ---------- WorkingIndicator (636) block ---------- */
function workingIndicator(mod) {
  const W = OSM.working, panel = h("div", { class: "osm-panel" });
  const nodes = [...W.nodes.map(n => Object.assign({ kind: n.id === "Y" ? "open" : "pause" }, n)),
    { id: "in1", ghost: true, r: 1, x: 10, y: 130 }, { id: "in2", ghost: true, r: 1, x: 10, y: 222 }, { id: "out", ghost: true, r: 1, x: 935, y: 50 }];
  const geo = { w_in_n: { bend: 0, lt: 0.42, ld: [0, -22] }, w_in_y: { bend: 20, lt: 0.2, ld: [0, -18] }, w_ny: { bend: 0, ld: [0, -14] }, w_out: { bend: -50, lt: 0.78, ld: [0, -16] } };
  const trs = W.transitions.map(t => Object.assign({}, t, geo[t.id]));
  const frame = sv("g", { class: "osm-frame" }, sv("rect", { x: 260, y: 10, width: 520, height: 236, rx: 14 }), sv("text", { x: 520, y: 32 }, "OrdStatus = New · WorkingIndicator (636)"));
  const D = osmDraw(nodes, trs, "0 0 940 252", n => sel({ n }), tr => sel({ tr }), frame);
  D.svg.setAttribute("aria-label", "WorkingIndicator diagram");
  const intro = () => [h("div", { class: "osm-ph" }, h("b", {}, "WorkingIndicator (636)"), h("span", { class: "osm-pill" }, "Y / N")),
    h("p", { html: fxText(mod, "Applies only while OrdStatus ([[tag:39|39]]) is New. OrdStatus says where the order is in its lifecycle; WorkingIndicator says whether that New order is actually working in the order book.") }),
    h("p", { class: "xs muted" }, "Not part of FIX 4.2; added in a later FIX version. Select a state or an arrow.")];
  function sel(s) {
    if (!s) { D.mark(false, new Set()); osmSet(panel, ...intro()); return; }
    if (s.n) { D.mark(true, new Set([s.n.id, ...trs.filter(t => t.from === s.n.id).map(t => t.id)]));
      osmSet(panel, h("div", { class: "osm-ph" }, h("b", {}, s.n.name), h("span", { class: "osm-pill" }, s.n.id === "N" ? "636=N" : "636=Y")), h("p", {}, s.n.def)); }
    else { D.mark(true, new Set([s.tr.id, s.tr.from, s.tr.to]));
      osmSet(panel, h("div", { class: "osm-trig" }, s.tr.label), h("p", {}, s.tr.text)); }
  }
  sel(null);
  const wrap = h("div", { class: "osm osm-wi" }, h("div", { class: "osm-grid" }, h("div", { class: "osm-dia" }, D.svg), panel));
  wrap.addEventListener("keydown", e => { if (e.key === "Escape") sel(null); });
  return wrap;
}
BLOCKS.ordersm = mod => orderStateMachine(mod);
BLOCKS.workingind = mod => workingIndicator(mod);
