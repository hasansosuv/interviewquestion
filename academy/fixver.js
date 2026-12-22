/* FIX Versions course: small diagrams and message fragments. UI only; data in academy/courses/fix/m4-fix-versions.js. */

/* Chronological order of the releases, with the FIX 5.0 Service Packs grouped. No dates: the lesson teaches order, not history. */
BLOCKS.vertimeline = () => {
  const step = (name, sub, cls) => h("div", { class: "fv-tl-step " + (cls || "") }, h("b", {}, name), sub ? h("span", {}, sub) : null);
  return h("div", { class: "fv-tl", role: "img", "aria-label": "FIX 4.2, then FIX 4.4, then FIX 5.0 with SP1 and SP2, then FIX Latest" },
    step("FIX 4.2"), step("FIX 4.4"),
    h("div", { class: "fv-tl-fam" }, h("div", { class: "fv-tl-famlbl" }, "FIX 5.0 family · Service Packs"),
      h("div", { class: "fv-tl-row" }, step("FIX 5.0"), step("SP1"), step("SP2", "last numbered release"))),
    step("FIX Latest", "Extension Packs", "latest"));
};

BLOCKS.versupport = (mod, b) => h("div", { class: "fv-sup" },
  h("div", { class: "fv-sup-box ok" }, h("div", { class: "fv-sup-lbl" }, "Supported"), h("div", {}, b.supported.map(v => h("span", { class: "fv-chip" }, v)))),
  h("div", { class: "fv-sup-box old" }, h("div", { class: "fv-sup-lbl" }, "Unsupported legacy"), h("div", {}, b.unsupported.map(v => h("span", { class: "fv-chip" }, v)))),
  h("p", { class: "fv-sup-note" }, `Support status according to the FIX Trading Community update of ${b.date}. `, b.note));

/* FIX 5.0 SP2 → FIX Latest, and the cumulative published specification. */
BLOCKS.verlatest = () => h("div", { class: "fv-latest" },
  h("div", { class: "fv-tl" },
    h("div", { class: "fv-tl-step" }, h("b", {}, "FIX 5.0 SP2"), h("span", {}, "Last traditional numbered release")),
    h("div", { class: "fv-tl-step latest" }, h("b", {}, "FIX Latest"), h("span", {}, "Introduced through EP260")),
    h("div", { class: "fv-tl-step ep" }, h("b", {}, "EP261 → EP262 → EP263 → …"), h("span", {}, "Incremental approved changes"))),
  h("div", { class: "fv-cum" }, h("span", { class: "xs muted" }, "Published FIX Latest"),
    h("div", { class: "fv-cum-bar" }, ["EP260", "EP261", "EP262", "EP263", "…"].map(x => h("span", {}, x))),
    h("span", { class: "xs muted" }, "Each published FIX Latest repository incorporates previous approved Extension Packs.")));

BLOCKS.verlayers = (mod, b) => h("div", { class: "fv-layers" }, b.layers.map(L => h("div", { class: "fv-layer" },
  h("div", { class: "fv-layer-h" }, h("b", {}, L.name), h("span", { class: "fv-q" }, L.q)),
  h("p", {}, L.sum), h("ul", {}, L.items.map(i => h("li", {}, i))))));

/* A message fragment: only the fields that matter here, every field clickable (popover). Not a complete wire-format message. */
BLOCKS.verfrag = (mod, b) => {
  const parts = [];
  b.fields.forEach(([t, v], i) => {
    if (i) parts.push(h("span", { class: "fv-gap", title: "Other fields left out" }, "…"));
    parts.push(fieldBtn(mod, t, v, x => fieldPop(x, mod, t, v), (b.hl || []).includes(t) ? "fv-hl" : ""));
  });
  parts.push(h("span", { class: "fv-gap", title: "Other fields left out" }, "…"));
  return h("div", { class: "fv-frag" },
    h("div", { class: "fv-frag-h" }, h("b", {}, b.title), h("span", { class: "xs muted" }, "Message fragment, not a complete wire-format message · … = fields left out")),
    h("div", { class: "fv-frag-f" }, parts),
    h("ul", { class: "fv-read" }, b.read.map(([t, txt]) => { const v = (b.fields.find(f => f[0] === t) || [])[1];
      return h("li", {}, h("code", { class: "plain" }, `${t}=${v}`), h("span", {}, txt)); })),
    b.after ? h("p", { class: "fv-after" }, b.after) : null);
};
