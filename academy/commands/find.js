/* find: command definition, builder, lessons, challenges and reference.
   Everything the UI shows for find is driven by the data in this file. */
(() => {

/* =============================== options =============================== */
const SIGNS = [
  { value: "+", label: "+  more than", desc: "<code>+N</code>: more than N." },
  { value: "-", label: "-  less than", desc: "<code>-N</code>: less than N." },
  { value: "",  label: "exactly",      desc: "<code>N</code> with no sign: exactly N (after find rounds the value)." },
];
const UNIT_WORD = { c: "bytes", k: "KB", M: "MB", G: "GB" };
const signText = s => s === "+" ? "more than" : s === "-" ? "less than" : "exactly";
const TYPE_PLAIN = { f: "regular files", d: "directories (folders)", l: "symbolic links", s: "sockets", p: "named pipes", b: "block devices", c: "character devices" };

const OPTS = {
  "-name": {
    label: "Search by filename",
    help: "Match the file name against a pattern. * means any characters, ? means exactly one character. Upper/lower case must match. Keep the quotes so the shell passes the pattern to find unchanged.",
    fields: [{ k: "v", kind: "text", def: "*.log", placeholder: "*.log" }],
    token: r => ["-name", `"${r.v}"`],
    test: (e, r) => glob(r.v).test(baseName(e.path)),
    plain: r => `Name matches <code>${esc(r.v)}</code>${r.v.includes("*") ? " (* = any characters)" : ""}.`,
  },
  "-iname": {
    label: "Search by filename (ignore case)",
    help: "Same as -name, but upper and lower case are treated the same, so \"*.LOG\" also matches session.log.",
    fields: [{ k: "v", kind: "text", def: "*.LOG", placeholder: "*.LOG" }],
    token: r => ["-iname", `"${r.v}"`],
    test: (e, r) => glob(r.v, true).test(baseName(e.path)),
    plain: r => `Name matches <code>${esc(r.v)}</code>, ignoring upper/lower case.`,
  },
  "-type": {
    label: "Search by file type",
    help: "Choose what kind of entry to match: regular files, directories, links and so on.",
    fields: [{ k: "v", kind: "select", def: "f", choices: [
      { value: "f", label: "f  regular file", desc: "<code>-type f</code>: ordinary files such as logs, configs and scripts." },
      { value: "d", label: "d  directory", desc: "<code>-type d</code>: folders." },
      { value: "l", label: "l  symbolic link", desc: "<code>-type l</code>: shortcuts to another file, e.g. <code>current.log → session.log</code>. Note: <code>-type f</code> does not match links." },
      { value: "s", label: "s  socket", desc: "<code>-type s</code>: special files processes use to talk to each other." },
      { value: "p", label: "p  named pipe", desc: "<code>-type p</code>: FIFOs (named pipes)." },
      { value: "b", label: "b  block device", desc: "<code>-type b</code>: disks, usually under /dev." },
      { value: "c", label: "c  character device", desc: "<code>-type c</code>: terminals and similar devices, usually under /dev." },
    ] }],
    token: r => ["-type", r.v],
    test: (e, r) => e.type === r.v,
    plain: r => `Only ${TYPE_PLAIN[r.v]}.`,
  },
  "-mmin": {
    label: "Changed within N minutes",
    help: "Match by when the file was last changed, in minutes. -60 = changed in the last hour. +120 = changed more than 2 hours ago.",
    fields: [{ k: "sign", kind: "select", def: "-", choices: SIGNS }, { k: "n", kind: "number", def: 60, min: 0 }],
    token: r => ["-mmin", `${r.sign}${r.n}`],
    test: (e, r) => cmp(e.age, r.sign, r.n),
    plain: r => r.sign === "-" ? `Changed within the last ${r.n} minute(s).` : r.sign === "+" ? `Changed more than ${r.n} minute(s) ago.` : `Changed exactly ${r.n} minute(s) ago.`,
  },
  "-mtime": {
    label: "Changed within N days",
    help: "Match by when the file was last changed, in whole days (24-hour periods). -1 = changed in the last 24 hours. +7 = changed more than 7 full days ago.",
    fields: [{ k: "sign", kind: "select", def: "-", choices: SIGNS }, { k: "n", kind: "number", def: 1, min: 0 }],
    token: r => ["-mtime", `${r.sign}${r.n}`],
    test: (e, r) => cmp(Math.floor(e.age / DAY), r.sign, r.n),
    plain: r => r.sign === "-" ? `Changed within the last ${r.n} day(s).` : r.sign === "+" ? `Changed more than ${r.n} full day(s) ago.` : `Changed ${r.n} full day(s) ago.`,
  },
  "-size": {
    label: "Search by size",
    help: "Match by file size. +N = bigger than N, -N = smaller than N. find rounds sizes UP to whole units before comparing.",
    fields: [{ k: "sign", kind: "select", def: "+", choices: SIGNS }, { k: "n", kind: "number", def: 1, min: 0 }, { k: "unit", kind: "select", def: "M", choices: [
      { value: "c", label: "c  bytes", desc: "<code>c</code>: bytes. Exact, no rounding." },
      { value: "k", label: "k  KB", desc: "<code>k</code>: kilobytes (1024 bytes)." },
      { value: "M", label: "M  MB", desc: "<code>M</code>: megabytes (1024 KB)." },
      { value: "G", label: "G  GB", desc: "<code>G</code>: gigabytes (1024 MB)." },
    ] }],
    token: r => ["-size", `${r.sign}${r.n}${r.unit}`],
    test: (e, r) => cmp(Math.ceil(e.size / { c: 1, k: K, M: M, G: G }[r.unit]), r.sign, r.n),
    plain: r => `Size is ${signText(r.sign)} ${r.n} ${UNIT_WORD[r.unit]}.`,
  },
  "-user": {
    label: "Search by owner",
    help: "Match files owned by a particular user account.",
    fields: [{ k: "v", kind: "select", def: "fix", choices: [
      { value: "fix", label: "fix", desc: "The account the FIX engine runs as." },
      { value: "rahub", label: "rahub", desc: "The account the RA hub application runs as." },
      { value: "root", label: "root", desc: "The administrator (superuser) account." },
    ] }],
    token: r => ["-user", r.v],
    test: (e, r) => e.owner === r.v,
    plain: r => `Owned by user <code>${r.v}</code>.`,
  },
  "-perm": {
    label: "Search by permissions",
    help: "Match by permission bits written as an octal number, e.g. 644, 600, 755.",
    fields: [{ k: "mode", kind: "select", def: "", choices: [
      { value: "", label: "exactly", desc: "<code>-perm 644</code>: permissions are exactly 644." },
      { value: "-", label: "-  all of", desc: "<code>-perm -644</code>: at least all of these permissions are set (extra ones allowed)." },
      { value: "/", label: "/  any of", desc: "<code>-perm /022</code>: any of these permissions is set, e.g. files writable by group or others." },
    ] }, { k: "v", kind: "text", def: "644", placeholder: "644", width: 70 }],
    token: r => ["-perm", `${r.mode}${r.v}`],
    test: (e, r) => {
      if (!/^[0-7]{1,4}$/.test(r.v)) return false;
      const want = parseInt(r.v, 8), have = parseInt(e.perm, 8) & 0o7777;
      if (r.mode === "-") return (have & want) === want;
      if (r.mode === "/") return want === 0 || (have & want) !== 0;
      return have === want;
    },
    plain: r => r.mode === "-" ? `Has at least permissions ${r.v}.` : r.mode === "/" ? `Has any of the permission bits ${r.v}.` : `Permissions are exactly ${r.v}.`,
  },
  "-empty": {
    label: "Empty files and folders",
    help: "Match files with 0 bytes and folders with nothing inside. Needs no value.",
    fields: [],
    token: () => ["-empty"],
    test: e => e.isEmpty,
    plain: () => "Empty file (0 bytes) or empty folder.",
  },
  "-newer": {
    label: "Changed after another file",
    help: "Match entries changed more recently than a reference file you choose.",
    fields: [{ k: "v", kind: "select", mono: true, def: "/opt/fix/config/session.cfg",
      choices: FS.filter(e => e.type === "f").map(e => ({ value: e.path, label: e.path, desc: `Reference file, last changed ${ago(e.age)}.` })) }],
    token: r => ["-newer", r.v],
    test: (e, r) => e.age < byPath[r.v].age,
    plain: r => `Changed more recently than <code>${esc(baseName(r.v))}</code>.`,
  },
  "-maxdepth": {
    global: true,
    label: "Limit how deep to search",
    help: "Additional setting: go at most N folder levels below the starting folder. 0 = only the starting folder itself, 1 = its direct contents.",
    fields: [{ k: "n", kind: "number", def: 1, min: 0 }],
    token: r => ["-maxdepth", String(r.n)],
    plain: r => `Go at most ${r.n} level(s) below the starting folder.`,
  },
  "-mindepth": {
    global: true,
    label: "Skip the top levels",
    help: "Additional setting: ignore anything less than N levels below the starting folder. 1 = don't list the starting folder itself.",
    fields: [{ k: "n", kind: "number", def: 1, min: 0 }],
    token: r => ["-mindepth", String(r.n)],
    plain: r => `Skip anything less than ${r.n} level(s) below the starting folder.`,
  },
};
const optItems = () => Object.entries(OPTS).map(([k, o]) => ({
  value: k, label: `${k}   ${o.label}`, desc: `<b>${k}</b>${o.global ? " (additional setting)" : ""}: ${esc(o.help)}`,
}));

const ACTIONS = {
  "":          { label: "Just show the matching paths (default)", tokens: [], safety: "safe", plain: "", desc: "No action written, so find prints the path of each match. Same as <code>-print</code>." },
  "-print":    { label: "-print   Show matching paths", tokens: ["-print"], safety: "safe", plain: "Print the path of each match.", desc: "<code>-print</code>: print the full path of each match, one per line." },
  "-ls":       { label: "-ls   Show details (size, owner, date)", tokens: ["-ls"], safety: "safe", plain: "Show details for each match: permissions, owner, size and date.", desc: "<code>-ls</code>: a long listing for each match, like <code>ls -l</code>." },
  "exec-ls":   { label: "-exec ls -lh {} \\;   List each match", tokens: ["-exec ls -lh {} \\;"], safety: "safe", plain: "Run <code>ls -lh</code> on each match. <code>{}</code> is replaced by the path and <code>\\;</code> ends the command.", desc: "Run <code>ls -lh</code> on each match. A matched folder lists its contents." },
  "exec-du":   { label: "-exec du -sh {} \\;   Disk space used", tokens: ["-exec du -sh {} \\;"], safety: "safe", plain: "Run <code>du -sh</code> on each match to show the disk space it uses.", desc: "Run <code>du -sh</code> on each match. Folders include everything inside them." },
  "exec-wc":   { label: "-exec wc -c {} \\;   Size in bytes", tokens: ["-exec wc -c {} \\;"], safety: "safe", plain: "Run <code>wc -c</code> on each match to count its bytes.", desc: "Run <code>wc -c</code> on each match to print its size in bytes." },
  "exec-gzip": { label: "-exec gzip {} \\;   Compress each match", tokens: ["-exec gzip {} \\;"], safety: "caution", plain: "Compress each match with gzip. <b>This changes the files.</b>", desc: "<b>Changes files.</b> Compress each match (file becomes file.gz). Common for old logs." },
  "-delete":   { label: "-delete   Delete each match", tokens: ["-delete"], safety: "destructive", plain: "Delete each match. <b>This cannot be undone.</b>", desc: "<b>Deletes files.</b> Always run with -print first and check the list." },
};

const START_PATHS = [
  { value: "/", label: "/", desc: "The whole server." },
  { value: "/var/log", label: "/var/log", desc: "All system and application logs." },
  { value: "/var/log/fix", label: "/var/log/fix", desc: "FIX engine logs: session, messages and event logs, plus older copies." },
  { value: "/var/log/ra-hub", label: "/var/log/ra-hub", desc: "RA hub application logs." },
  { value: "/opt/fix", label: "/opt/fix", desc: "FIX engine install: scripts, config, runtime files and message store." },
  { value: "/opt/fix/config", label: "/opt/fix/config", desc: "Session configuration files and TLS keystores." },
  { value: "/opt/fix/store", label: "/opt/fix/store", desc: "FIX message store: message bodies, headers and sequence numbers." },
  { value: "/tmp", label: "/tmp", desc: "Temporary files such as packet captures and crash dumps." },
];

/* Technical structure, introduced after the plain three-step version */
const SYNTAX = [
  { cat: "cmd",    text: "find",                  desc: "<b>find</b>: the command. It walks through folders and checks every entry." },
  { cat: "path",   text: "[where-to-search…]",    desc: "<b>Starting path</b>: the folder to start in, e.g. <code>/var/log</code>. You can give several." },
  { cat: "global", text: "[additional-settings]", desc: "<b>Additional settings</b> (technical name: <i>global options</i>): <code>-maxdepth</code> and <code>-mindepth</code>, which limit how deep find goes. Put them before the conditions." },
  { cat: "test",   text: "[what-to-look-for]",    desc: "<b>Conditions</b> (technical name: <i>tests</i>): e.g. <code>-type f</code>, <code>-name \"*.log\"</code>, <code>-size +1G</code>, <code>-mtime -1</code>." },
  { cat: "op",     text: "[how-to-combine]",      desc: "<b>Combining conditions</b> (technical name: <i>operators</i>): side by side = AND, <code>-o</code> = OR, <code>!</code> = NOT, <code>\\( \\)</code> = group." },
  { cat: "action", text: "[what-to-do]",          desc: "<b>What to do with matches</b> (technical name: <i>action</i>): <code>-print</code> (default), <code>-ls</code>, <code>-exec … {} \\;</code>, <code>-delete</code>." },
];
const CAT_LABEL = { cmd: "command", path: "where to search", global: "additional setting", test: "condition (test)", op: "operator", action: "action" };

/* ============================== find logic ============================== */
function glob(pat, icase) {
  let re = "";
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === "*") re += ".*";
    else if (c === "?") re += ".";
    else if (c === "[") { const j = pat.indexOf("]", i + 1); if (j > i) { re += "[" + pat.slice(i + 1, j).replace(/^!/, "^").replace(/\\/g, "\\\\") + "]"; i = j; } else re += "\\["; }
    else re += c.replace(/[.+^${}()|\\\]]/g, "\\$&");
  }
  return new RegExp("^" + re + "$", icase ? "i" : "");
}
function cmp(val, sign, n) { n = Number(n); return sign === "+" ? val > n : sign === "-" ? val < n : val === n; }

let rowId = 0;
function newRow(opt, vals = {}, join = "and", neg = false) {
  const r = { id: ++rowId, opt, join, neg };
  OPTS[opt].fields.forEach(f => r[f.k] = vals[f.k] !== undefined ? vals[f.k] : f.def);
  return r;
}
/* compact state spec: S("/var/log", [["-type",{v:"f"}], ["-name",{v:"*.gz"},"or"], ["-name",{v:"*.bak"},"and",true]], "-ls") */
const S = (start, rows = [], action = "") => ({ start, action, rows: rows.map(([o, v, j, n]) => newRow(o, v || {}, j || "and", !!n)) });

function evaluate(st) {
  const globals = st.rows.filter(r => OPTS[r.opt].global);
  const tests = st.rows.filter(r => !OPTS[r.opt].global);
  const hasOr = tests.some((r, i) => i > 0 && r.join === "or");
  const action = ACTIONS[st.action];
  const T = (t, cat, tip, plain) => ({ t, cat, tip, plain });
  const optTip = r => `<b>${r.opt}</b>: ${esc(OPTS[r.opt].help)}`;

  const expr = [];
  tests.forEach((r, i) => {
    if (i > 0 && r.join === "or") expr.push(T("-o", "op", "<b>-o</b>: OR.", "<b>OR</b>: the conditions before it, or the ones after it, may match."));
    if (r.neg) expr.push(T("!", "op", "<b>!</b>: NOT.", "<b>NOT</b>: the next condition must <i>not</i> match."));
    expr.push(T(OPTS[r.opt].token(r).join(" "), "test", optTip(r), OPTS[r.opt].plain(r)));
  });
  const wrap = hasOr && action.tokens.length > 0;
  const tokens = [
    T("find", "cmd", SYNTAX[0].desc, "Start searching."),
    T(st.start, "path", (START_PATHS.find(p => p.value === st.start) || {}).desc, `Search inside <code>${st.start}</code> and everything below it.`),
    ...globals.map(r => T(OPTS[r.opt].token(r).join(" "), "global", optTip(r), OPTS[r.opt].plain(r))),
    ...(wrap ? [T("\\(", "op", "<b>\\(</b>: start a group.", "Start a group, so the action applies to every OR branch. The backslash stops the shell interpreting the bracket."), ...expr, T("\\)", "op", "<b>\\)</b>: end the group.", "End the group.")] : expr),
    ...(action.tokens.length ? [T(action.tokens.join(" "), "action", action.desc, action.plain)] : []),
  ];

  const groups = [[]];  // AND binds tighter than OR, as in find
  tests.forEach((r, i) => { if (i > 0 && r.join === "or") groups.push([]); groups[groups.length - 1].push(r); });
  const maxd = globals.filter(r => r.opt === "-maxdepth").map(r => r.n);
  const mind = globals.filter(r => r.opt === "-mindepth").map(r => r.n);
  const maxDepth = maxd.length ? Math.min(...maxd) : Infinity, minDepth = mind.length ? Math.max(...mind) : 0;
  const baseDepth = depthOf(st.start);
  const results = FS.map(e => {
    if (!isUnder(e, st.start)) return { e, state: "out" };
    const d = depthOf(e.path) - baseDepth;
    if (d > maxDepth || d < minDepth) return { e, state: "out" };
    const ok = tests.length === 0 || groups.some(g => g.every(r => OPTS[r.opt].test(e, r) !== r.neg));
    return { e, state: ok ? "hit" : "miss" };
  });
  return { tokens, text: tokens.map(x => x.t).join(" "), tests, globals, groups, wrap, results, hits: results.filter(r => r.state === "hit").map(r => r.e), action };
}

function sentence(st, b) {
  const say = r => (r.neg ? "NOT " : "") + OPTS[r.opt].plain(r).replace(/<[^>]+>/g, "").replace(/\.$/, "").replace(/^./, c => c.toLowerCase());
  const parts = b.groups.filter(g => g.length).map(g => g.map(say).join(" AND "));
  let s = `Search ${st.start}`;
  if (b.globals.length) s += ` (${b.globals.map(say).join(", ")})`;
  s += parts.length ? ` for entries that are: ${parts.map(p => b.groups.length > 1 ? `(${p})` : p).join(" OR ")}` : " and match everything";
  const a = ACTIONS[st.action];
  s += a.tokens.length ? `. Then: ${a.plain.replace(/<[^>]+>/g, "")}` : ". Display each match.";
  return s;
}

function notesFor(st, b) {
  const notes = [];
  if (b.action.safety === "destructive") notes.push(["danger", "This command deletes files on a real server. Run it with -print first, check the list, and only then add -delete."]);
  if (b.action.safety === "caution") notes.push(["warn", "This command changes files on a real server. Check the list of matches first."]);
  if (b.wrap) notes.push(["info", "The conditions use OR and there is an action, so the builder wraps them in \\( \\). Without the brackets the action would only apply to the last OR branch."]);
  b.tests.forEach(r => {
    if (r.opt === "-size" && r.sign === "-" && Number(r.n) === 1 && r.unit !== "c")
      notes.push(["warn", `-size -1${r.unit} only matches empty files, because find rounds sizes up to whole units. Use a smaller unit, e.g. -size -1024k.`]);
    if (r.opt === "-mtime" && r.sign === "+" && Number(r.n) === 1)
      notes.push(["warn", "-mtime +1 means at least 2 full days old, not 'older than 1 day': find ignores partial days. Use -mtime +0 for 'older than 24 hours'."]);
    if ((r.opt === "-name" || r.opt === "-iname") && r.v.includes("/"))
      notes.push(["warn", `${r.opt} only looks at the file name, never the folder path, so a pattern with "/" matches nothing.`]);
    if (r.opt === "-perm" && !/^[0-7]{1,4}$/.test(r.v))
      notes.push(["warn", "-perm needs an octal number such as 644, 600 or 022."]);
  });
  return notes;
}

function runAction(st, hits) {
  const a = st.action;
  if (a === "-delete" || a === "exec-gzip")
    return `(no output)\n\n# These ${hits.length} entries would be ${a === "-delete" ? "deleted" : "compressed"}:\n` + hits.map(e => "#   " + e.path).join("\n");
  if (a === "-ls") return hits.map(e => `${pad(e.inode, 7)} ${pad(e.type === "d" ? 4 : Math.ceil(e.size / 4096) * 4, 7)} ${permString(e)} ${pad(e.type === "d" ? 2 : 1, 3)} ${padR(e.owner, 6)} ${padR(e.group, 6)} ${pad(e.size, 10)} ${lsDate(e.age)} ${e.path}${e.target ? " -> " + e.target : ""}`).join("\n");
  if (a === "exec-ls") return hits.map(e => {
    if (e.type !== "d") return lsLine(e, e.path);
    const kids = childrenOf(e.path), total = kids.reduce((t, k) => t + (k.type === "d" ? 4096 : Math.ceil(k.size / 4096) * 4096), 0);
    return `${e.path}:\ntotal ${human(total)}` + (kids.length ? "\n" + kids.map(k => lsLine(k, baseName(k.path))).join("\n") : "");
  }).join("\n");
  if (a === "exec-du") return hits.map(e => `${duSize(e) ? human(duSize(e)) : "0"}\t${e.path}`).join("\n");
  if (a === "exec-wc") return hits.map(e => e.type === "d" ? `wc: ${e.path}: read: Is a directory` : `${pad(e.size, 8)} ${e.path}`).join("\n");
  return hits.map(e => e.path).join("\n");
}
const lsLine = (e, name) => `${permString(e)} ${e.type === "d" ? 2 : 1} ${padR(e.owner, 5)} ${padR(e.group, 5)} ${pad(e.type === "d" ? "4.0K" : human(e.size), 5)} ${lsDate(e.age)} ${name}${e.target ? " -> " + e.target : ""}`;
function duSize(e) {
  const blk = x => x.type === "d" ? 4096 : x.type === "l" ? 0 : Math.ceil(x.size / 4096) * 4096;
  return e.type !== "d" ? blk(e) : FS.filter(x => isUnder(x, e.path)).reduce((t, x) => t + blk(x), 0);
}

/* ============================== builder UI ============================== */
function FindBuilder(el, init, opts = {}) {
  let st = clone(init), confirmed = false;
  const left = h("div", { class: "card" });
  const cmdCard = h("div", { class: "card" }), partsCard = h("div", { class: "card" }), outCard = h("div", { class: "card" });
  const fsBody = h("div");
  const fsCard = h("details", { class: "card fs-card", open: opts.fsOpen || null }, h("summary", {}, "Files on the sample server (matches in green)"), fsBody);
  el.innerHTML = "";
  el.append(h("div", { class: "grid" }, left, h("div", {}, cmdCard, partsCard, outCard)), fsCard);
  const changed = () => { confirmed = false; opts.onChange && opts.onChange(clone(st)); };

  function draw() {
    left.innerHTML = "";
    left.append(h("h2", {}, "Build your command"));
    left.append(h("div", { class: "q" }, "1. Where should Linux start searching?", h("small", {}, "(starting path)")));
    left.append(dropdown(START_PATHS, st.start, v => { st.start = v; changed(); update(); }, { mono: true }));

    left.append(h("div", { class: "q" }, "2. What should Linux look for?", h("small", {}, "(conditions, also called tests)")));
    if (!st.rows.length) left.append(h("div", { class: "empty-rows" }, "No conditions yet, so everything matches. Add a condition to narrow the search."));
    let firstTest = true;
    st.rows.forEach((r, idx) => {
      const def = OPTS[r.opt];
      if (!def.global) {
        if (!firstTest) left.append(h("div", { class: "joinwrap" }, "combine with",
          dropdown([
            { value: "and", label: "AND", desc: "<b>AND</b>: both conditions must match. This is the default when conditions sit side by side." },
            { value: "or", label: "OR  (-o)", desc: "<b>OR</b> (<code>-o</code>): either side may match. AND is applied before OR, so <code>A B -o C</code> means (A AND B) OR C." },
          ], r.join, v => { r.join = v; changed(); update(); }, { cls: "join" })));
        firstTest = false;
      }
      const top = h("div", { class: "row-top" });
      top.append(dropdown(optItems(), r.opt, v => { st.rows[idx] = newRow(v, {}, r.join, r.neg); changed(); draw(); }, { mono: true }));
      def.fields.forEach(f => {
        if (f.kind === "select") { top.append(dropdown(f.choices, r[f.k], v => { r[f.k] = v; changed(); update(); }, { mono: f.mono })); return; }
        const inp = h("input", { type: f.kind === "number" ? "number" : "text", min: f.min, placeholder: f.placeholder, style: f.width ? `width:${f.width}px` : null });
        inp.value = r[f.k];
        inp.oninput = () => { r[f.k] = f.kind === "number" ? Math.max(0, parseInt(inp.value || "0", 10)) : inp.value; changed(); update(); };
        top.append(inp);
      });
      if (!def.global) {
        const cb = h("input", { type: "checkbox" }); cb.checked = r.neg;
        cb.onchange = () => { r.neg = cb.checked; changed(); update(); };
        top.append(tipOn(h("label", { class: "neg" }, cb, "NOT (!)"), "<b>NOT</b> (<code>!</code>): reverse this condition. <code>! -name \"*.bak\"</code> matches everything that is <i>not</i> a .bak file."));
      }
      const rm = tipOn(h("button", { class: "remove" }, "×"), "Remove this condition");
      rm.onclick = () => { hideTip(); st.rows.splice(idx, 1); changed(); draw(); };
      top.append(rm);
      left.append(h("div", { class: "row" }, top, h("div", { class: "help" }, def.help)));
    });
    left.append(h("button", { class: "btn", onclick: () => { st.rows.push(newRow("-name")); changed(); draw(); } }, "+ Add a condition"));

    left.append(h("div", { class: "q" }, "3. What should Linux do with matching files?", h("small", {}, "(action)")));
    left.append(h("div", { class: "act-row" },
      dropdown(Object.entries(ACTIONS).map(([k, a]) => ({ value: k, label: a.label, desc: a.desc + `<br><i>Safety: ${SAFETY[a.safety][0]}</i>` })), st.action, v => { st.action = v; changed(); draw(); }),
      safetyBadge(ACTIONS[st.action].safety)));
    update();
  }

  function update() {
    const b = evaluate(st);
    // your command
    const line = h("code", { class: "cmd-line" });
    b.tokens.forEach((x, i) => { line.append(tipOn(h("span", { class: "c-" + x.cat }, x.t), `<span style="opacity:.7">${CAT_LABEL[x.cat]}</span><br>${x.tip || ""}`)); if (i < b.tokens.length - 1) line.append(" "); });
    const copy = h("button", { class: "btn primary" }, "Copy"); copy.onclick = () => copyText(b.text, copy);
    cmdCard.innerHTML = "";
    cmdCard.append(h("h2", {}, "Your command"), h("div", { class: "cmdbox" }, line, copy), h("div", { class: "explain" }, sentence(st, b)),
      h("div", { class: "notes", html: notesFor(st, b).map(([c, t]) => `<div class="${c}">${esc(t)}</div>`).join("") }));
    // understand your command
    partsCard.innerHTML = "";
    partsCard.append(h("h2", {}, "Understand your command"),
      h("table", { class: "parts" }, b.tokens.map(x => h("tr", {}, h("td", {}, h("code", { class: "c-" + x.cat }, x.t)), h("td", { html: x.plain }))),
        b.action.tokens.length ? null : h("tr", {}, h("td", { class: "muted" }, "(no action)"), h("td", {}, "Nothing written at the end, so find shows each matching path."))));
    // example results
    outCard.innerHTML = "";
    outCard.append(h("h2", {}, "Example results"));
    if (b.action.safety === "destructive" && !confirmed) {
      const go = h("button", { class: "btn" }, "I understand, show what would be deleted");
      go.onclick = () => { confirmed = true; update(); };
      outCard.append(h("div", { class: "gate" }, h("b", {}, "This command deletes files."), " On a real server the matches would be gone for good. Nothing runs here, but confirm to see what would be removed.", h("br"), go));
    } else {
      outCard.append(h("pre", { class: "term", html:
        `<span class="prompt">fix@prod-fix01:~$</span> ${esc(b.text)}\n` +
        (b.hits.length ? esc(runAction(st, b.hits)) : `<span class="dim">(no output: nothing matched)</span>`) +
        `\n<span class="dim">\n${b.hits.length} of ${b.results.filter(r => r.state !== "out").length} searched entries matched</span>` }));
    }
    outCard.append(h("div", { class: "disclaimer" }, "Simulated on a sample FIX server. No real files are read or changed."));
    // filesystem table
    fsBody.innerHTML = "";
    fsBody.append(h("div", { class: "legend", html: `<span style="background:var(--ok-bg)"></span>matched<span style="background:var(--panel);border:1px solid var(--rule-strong)"></span>searched, not matched &nbsp;·&nbsp; <i style="color:var(--dim)">grey text</i> = not searched (outside the starting folder or depth limits)` }),
      h("div", { class: "fs-wrap" }, h("table", { class: "fs", html:
        `<tr><th>Path</th><th>Type</th><th>Size</th><th>Last changed</th><th>Owner</th><th>Permissions</th></tr>` +
        b.results.map(({ e, state }) => `<tr class="${state === "hit" ? "hit" : state === "out" ? "skip" : ""}"><td class="path">${esc(e.path)}${e.target ? " → " + esc(e.target) : ""}</td><td>${{ f: "file", d: "folder", l: "link", s: "socket" }[e.type]}</td><td>${e.type === "d" ? "–" : human(e.size)}</td><td>${ago(e.age)}</td><td>${e.owner}</td><td>${e.perm}</td></tr>`).join("") })));
  }

  draw();
  return { getState: () => clone(st), setState: s => { st = clone(s); confirmed = false; draw(); } };
}

/* check a learner's command by comparing what it finds with a model answer */
function checkAgainst(user, sol) {
  const u = evaluate(user), s = evaluate(sol);
  const uh = new Set(u.hits.map(e => e.path)), sh = new Set(s.hits.map(e => e.path));
  const extra = [...uh].filter(p => !sh.has(p)), missing = [...sh].filter(p => !uh.has(p));
  const norm = a => a === "-print" ? "" : a;
  const actionOk = norm(user.action) === norm(sol.action);
  if (!extra.length && !missing.length && actionOk)
    return { ok: true, html: `<b>Correct!</b> Your command finds exactly the right ${sh.size} entr${sh.size === 1 ? "y" : "ies"}.` };
  const list = a => "<ul>" + a.slice(0, 4).map(p => `<li><code>${esc(p)}</code></li>`).join("") + (a.length > 4 ? `<li>…and ${a.length - 4} more</li>` : "") + "</ul>";
  const msg = [];
  if (extra.length || missing.length) {
    if (user.start !== sol.start && !isUnder({ path: sol.start }, user.start)) msg.push(`Check where you are searching: the answer is not inside <code>${esc(user.start)}</code>.`);
    if (extra.length) {
      msg.push(`Your command also finds ${extra.length} entr${extra.length === 1 ? "y" : "ies"} it shouldn't:${list(extra)}`);
      if (extra.some(p => byPath[p].type === "d") && !s.hits.some(e => e.type === "d")) msg.push("Tip: folders are matching. Add <code>-type f</code> to keep only files.");
    }
    if (missing.length) msg.push(`It misses ${missing.length} entr${missing.length === 1 ? "y" : "ies"} it should find:${list(missing)}`);
  }
  if (!actionOk) msg.push(`${extra.length || missing.length ? "Also check" : "The matches are right. Now check"} the action (step 3): it should be <code>${esc(ACTIONS[sol.action].tokens.join(" ") || "-print")}</code>.`);
  return { ok: false, html: msg.join("<br>") };
}

function taskBox(task, getState, onPass) {
  const fb = h("div", { class: "task-fb" });
  const show = (cls, html) => { fb.className = "task-fb " + cls; fb.innerHTML = html; };
  return h("div", {},
    h("div", { class: "task-text", html: task.task }),
    h("div", { class: "task-btns" },
      h("button", { class: "btn primary", onclick: () => { const r = checkAgainst(getState(), task.solution); show(r.ok ? "ok" : "bad", r.html); if (r.ok) onPass && onPass(); } }, "Check my command"),
      h("button", { class: "btn", onclick: () => show("hint", "<b>Hint:</b> " + task.hint) }, "Hint"),
      h("button", { class: "btn", onclick: () => show("hint", `<b>One possible answer:</b> <code>${esc(evaluate(task.solution).text)}</code>`) }, "Show answer")),
    fb);
}

/* ============================== content ============================== */
const LESSONS = [
  { id: "intro", level: "Beginner", title: "Introduction",
    explain: `<p><b>find</b> searches through folders and lists every file and folder that matches what you ask for. On a FIX server you use it to locate log files, find what is filling the disk, or see what changed recently.</p>
      <p>Linux needs three things from you:</p>
      <ol><li><b>Where should it search?</b> For example <code>/var/log</code>.</li><li><b>What should it look for?</b> For example, only regular files. (Optional: without this, everything matches.)</li><li><b>What should it do with the results?</b> For example, display them. (Optional: displaying is the default.)</li></ol>
      <p>The simplest command gives only the first one: where to search.</p>`,
    example: { cmd: "find /var/log/fix", why: "Lists /var/log/fix itself and everything inside it, including sub-folders." },
    preset: S("/var/log/fix"),
    exercise: { task: "Change the command so it lists everything inside <code>/opt/fix/config</code>.", hint: "Change step 1, the starting folder.", solution: S("/opt/fix/config") },
    mcq: { q: "What does <code>find /var/log</code> do on its own?", answer: 1, why: "With no conditions, every entry matches, and the default action prints each path, including <code>/var/log</code> itself.",
      options: ["Deletes old logs in /var/log", "Lists /var/log and everything below it, including sub-folders", "Lists only the files directly inside /var/log", "Shows how much disk space /var/log uses"] } },

  { id: "basic", level: "Beginner", title: "Basic usage",
    explain: `<p>By default find goes into every sub-folder, however deep. Often you only want to look at the top level.</p>
      <ul><li><code>-maxdepth 1</code>: the starting folder and what is directly inside it.</li><li><code>-maxdepth 0</code>: only the starting folder itself.</li><li><code>-mindepth 1</code>: don't list the starting folder itself.</li></ul>
      <p>These are <i>additional settings</i> (technically called <i>global options</i>), so they go right after the starting folder.</p>`,
    example: { cmd: "find /var/log -maxdepth 1", why: "Shows /var/log and its two sub-folders, but nothing deeper." },
    preset: S("/var/log", [["-maxdepth", { n: 1 }]]),
    exercise: { task: "List what is directly inside <code>/opt/fix</code>, without listing <code>/opt/fix</code> itself and without going deeper.", hint: "Use -maxdepth 1 and -mindepth 1 together.", solution: S("/opt/fix", [["-maxdepth", { n: 1 }], ["-mindepth", { n: 1 }]]) },
    mcq: { q: "What does <code>-maxdepth 0</code> return?", answer: 2, why: "Depth 0 is the starting path itself, so nothing below it is checked.",
      options: ["Nothing at all", "Every entry, with no limit", "Only the starting path itself", "Only the files directly inside the starting path"] } },

  { id: "name", level: "Beginner", title: "Search by name",
    explain: `<p><code>-name</code> matches the <b>file name</b> against a pattern:</p>
      <ul><li><code>*</code> means any characters: <code>"*.log"</code> matches session.log and gc.log.</li><li><code>?</code> means exactly one character.</li><li><code>-iname</code> does the same but ignores upper and lower case.</li></ul>
      <p>Always put the pattern in quotes. Without them, the shell may expand <code>*.log</code> into file names before find sees it.</p>`,
    example: { cmd: 'find /var/log -name "*.gz"', why: "Finds every compressed (rotated) log under /var/log." },
    preset: S("/var/log", [["-name", { v: "*.gz" }]]),
    exercise: { task: "Find every entry in <code>/var/log/fix</code> whose name <b>starts with</b> <code>session</code>.", hint: "Put * at the end of the pattern: session*", solution: S("/var/log/fix", [["-name", { v: "session*" }]]) },
    mcq: { q: 'Why do we write <code>-name "*.log"</code> with quotes?', answer: 0, why: "Unquoted, the shell may replace <code>*.log</code> with matching names in your current folder, and find receives the wrong pattern.",
      options: ["So the shell doesn't expand the * before find sees it", "Because find requires quotes around every value", "To make the search case-insensitive", "To search the full path instead of the name"] } },

  { id: "type", level: "Beginner", title: "Search by type",
    explain: `<p><code>-type</code> chooses what kind of entry to match:</p>
      <ul><li><code>f</code>: regular files (logs, configs, scripts)</li><li><code>d</code>: directories (folders)</li><li><code>l</code>: symbolic links (shortcuts)</li></ul>
      <p>It is very common to add <code>-type f</code> so folders don't show up in your results.</p>`,
    example: { cmd: "find /opt/fix -type d", why: "Lists only the folders inside the FIX install." },
    preset: S("/opt/fix", [["-type", { v: "d" }]]),
    exercise: { task: "Find only the <b>regular files</b> (no folders) under <code>/var/log/ra-hub</code>.", hint: "Starting folder /var/log/ra-hub, condition -type f.", solution: S("/var/log/ra-hub", [["-type", { v: "f" }]]) },
    mcq: { q: "<code>/var/log/fix/current.log</code> is a symbolic link to session.log. Which condition matches it?", answer: 2, why: "Links have their own type, <code>l</code>. <code>-type f</code> does not match links unless you use <code>find -L</code>.",
      options: ["-type f", "-type d", "-type l", "-type s"] } },

  { id: "time", level: "Beginner", title: "Search by modification time",
    explain: `<p>Find files by <b>when they last changed</b>:</p>
      <ul><li><code>-mmin -30</code>: changed in the last 30 minutes.</li><li><code>-mtime -1</code>: changed in the last 24 hours.</li><li><code>-mtime +7</code>: changed more than 7 full days ago.</li></ul>
      <p><code>-</code> means "less than" (recent), <code>+</code> means "more than" (old). <code>-mtime</code> counts whole days and ignores partial days, so <code>+1</code> really means at least 2 days old.</p>`,
    example: { cmd: "find /var/log -mmin -60", why: "Shows what changed in the last hour: the logs that are being written right now." },
    preset: S("/var/log", [["-mmin", { sign: "-", n: 60 }]]),
    exercise: { task: "Find the <b>files</b> under <code>/var/log</code> that changed in the <b>last 30 minutes</b>.", hint: "Two conditions: -type f and -mmin -30.", solution: S("/var/log", [["-type", { v: "f" }], ["-mmin", { sign: "-", n: 30 }]]) },
    mcq: { q: "What does <code>-mtime -1</code> mean?", answer: 1, why: "<code>-</code> means less than: changed less than 1 day (24 hours) ago.",
      options: ["Changed exactly one day ago", "Changed within the last 24 hours", "Changed more than one day ago", "Created yesterday"] } },

  { id: "size", level: "Beginner", title: "Search by size",
    explain: `<p><code>-size</code> finds files bigger or smaller than a size:</p>
      <ul><li><code>-size +1G</code>: bigger than 1 GB.</li><li><code>-size +100M</code>: bigger than 100 MB.</li><li><code>-size -10k</code>: smaller than 10 KB.</li></ul>
      <p>Watch out: find rounds sizes <b>up</b> to whole units, so <code>-size -1M</code> only matches empty files. Use a smaller unit (<code>-size -1024k</code>) instead.</p>`,
    example: { cmd: "find / -size +1G", why: "The classic 'what is filling the disk?' check." },
    preset: S("/", [["-size", { sign: "+", n: 1, unit: "G" }]]),
    exercise: { task: "Find every <b>file</b> on the server larger than <b>10 MB</b>.", hint: "Start at /, then -type f and -size +10M.", solution: S("/", [["-type", { v: "f" }], ["-size", { sign: "+", n: 10, unit: "M" }]]) },
    mcq: { q: "Which files does <code>-size -1M</code> match?", answer: 3, why: "Sizes are rounded up to whole MB, so a 2 KB file counts as 1 MB, which is not less than 1. Only 0-byte files count as 0 MB.",
      options: ["Files smaller than 1 MB", "Files larger than 1 MB", "Files of exactly 1 MB", "Only empty (0-byte) files"] } },

  { id: "combine", level: "Intermediate", title: "Combine conditions",
    explain: `<p>You can combine conditions:</p>
      <ul><li><b>AND</b>: conditions side by side must <i>all</i> match. This is the default.</li><li><b>OR</b> (<code>-o</code>): <i>either</i> side may match.</li><li><b>NOT</b> (<code>!</code>): the condition must <i>not</i> match.</li></ul>
      <p>AND is applied before OR: <code>A B -o C</code> means (A AND B) OR C. Use <code>\\( \\)</code> to group conditions yourself.</p>`,
    example: { cmd: 'find /var/log/fix -name "*.log" -o -name "*.gz"', why: "Matches current logs OR compressed old logs." },
    preset: S("/var/log/fix", [["-name", { v: "*.log" }], ["-name", { v: "*.gz" }, "or"]]),
    exercise: { task: "Under <code>/var/log</code>, find compressed logs (<code>*.gz</code>) <b>OR</b> empty <b>files</b> (but not empty folders).", hint: '-name "*.gz", then OR, then -type f AND -empty.', solution: S("/var/log", [["-name", { v: "*.gz" }], ["-type", { v: "f" }, "or"], ["-empty", {}]]) },
    mcq: { q: 'What does <code>find . -name "*.log" -o -name "*.gz" -delete</code> delete?', answer: 2, why: "AND binds tighter than OR, so <code>-delete</code> is attached to the last branch only. Write <code>\\( -name \"*.log\" -o -name \"*.gz\" \\) -delete</code> to delete both.",
      options: ["All .log and .gz files", "Only the .log files", "Only the .gz files", "Nothing, it is a syntax error"] } },

  { id: "actions", level: "Intermediate", title: "Perform actions",
    explain: `<p>After finding matches, find can <b>do something</b> with each one:</p>
      <ul><li><code>-print</code>: show the path (the default). <span class="badge safety-safe">Safe</span></li><li><code>-ls</code>: show details like size, owner and date. <span class="badge safety-safe">Safe</span></li><li><code>-exec cmd {} \\;</code>: run any command on each match. <code>{}</code> is replaced by the path. <span class="badge safety-caution">Depends on the command</span></li><li><code>-delete</code>: delete each match. <span class="badge safety-destructive">Destructive</span></li></ul>
      <p>Golden rule: run the command with <code>-print</code> first, check the list, and only then add <code>-delete</code>.</p>`,
    example: { cmd: 'find /var/log -name "*.gz" -exec ls -lh {} \\;', why: "Shows size and date for every compressed log." },
    preset: S("/var/log", [["-name", { v: "*.gz" }]], "exec-ls"),
    exercise: { task: "Show a detailed listing (<code>-ls</code>) of every <b>file</b> on the server larger than <b>1 GB</b>.", hint: "Start at /, -type f, -size +1G, and choose -ls in step 3.", solution: S("/", [["-type", { v: "f" }], ["-size", { sign: "+", n: 1, unit: "G" }]], "-ls") },
    mcq: { q: "In <code>-exec gzip {} \\;</code>, what is <code>{}</code>?", answer: 0, why: "find replaces <code>{}</code> with the path of each match and runs the command once per match. <code>\\;</code> marks the end of the command.",
      options: ["A placeholder that find replaces with each matching path", "An empty argument that gzip ignores", "A shell variable for the current folder", "A wildcard meaning every file"] } },

  { id: "scenarios", level: "Advanced", title: "Practical scenarios",
    explain: `<p>Real problems usually need several conditions together. Think through the three questions:</p>
      <ol><li><b>Where?</b> The whole server, or one folder?</li><li><b>What?</b> Which type, name, size and age?</li><li><b>Do what?</b> Just look, or act on the files?</li></ol>
      <p><b>Scenario:</b> the FIX server's disk is almost full. You want candidates for cleanup: big files that nobody has touched for a while.</p>`,
    example: { cmd: "find / -type f -size +1G -mtime +5 -ls", why: "Big (over 1 GB) files that haven't changed for more than 5 days, with their sizes." },
    preset: S("/", [["-type", { v: "f" }], ["-size", { sign: "+", n: 1, unit: "G" }]]),
    exercise: { task: "Finish the command: list (<code>-ls</code>) <b>files</b> over <b>1 GB</b> that have <b>not changed for more than 5 full days</b>.", hint: "Add -mtime +5 and set the action to -ls.", solution: S("/", [["-type", { v: "f" }], ["-size", { sign: "+", n: 1, unit: "G" }], ["-mtime", { sign: "+", n: 5 }]], "-ls") },
    mcq: { q: "What is the safest way to clean up old files with find?", answer: 1, why: "Always look before you delete. <code>-delete</code> cannot be undone.",
      options: ["Add -delete straight away to save time", "Run with -print (or -ls) first, check the list, then add -delete", "Use -delete with -maxdepth 0", "Run it as root so nothing is skipped"] } },
];

const CHALLENGES = [
  { id: "c1", level: "Beginner", title: "A FIX log is growing fast",
    task: "Disk usage is climbing. Find the <b>files</b> under <code>/var/log</code> that are larger than <b>10 MB</b>.",
    hint: "-type f and -size +10M, starting at /var/log.", solution: S("/var/log", [["-type", { v: "f" }], ["-size", { sign: "+", n: 10, unit: "M" }]]) },
  { id: "c2", level: "Beginner", title: "What changed in the last 30 minutes?",
    task: "An incident started 30 minutes ago. Find every <b>file</b> on the server that changed in the <b>last 30 minutes</b>.",
    hint: "Start at /, -type f, -mmin -30.", solution: S("/", [["-type", { v: "f" }], ["-mmin", { sign: "-", n: 30 }]]) },
  { id: "c3", level: "Beginner", title: "Locate the TLS keystores",
    task: "A certificate is about to expire. Find the Java keystore files (<code>*.jks</code>) under <code>/opt/fix</code>.",
    hint: '-name "*.jks".', solution: S("/opt/fix", [["-name", { v: "*.jks" }]]) },
  { id: "c4", level: "Intermediate", title: "Uncompressed FIX logs",
    task: "Under <code>/var/log/fix</code>, find the <b>files</b> owned by <code>fix</code> that are <b>not</b> compressed (<code>*.gz</code>).",
    hint: '-type f, -user fix, and -name "*.gz" with NOT ticked.', solution: S("/var/log/fix", [["-type", { v: "f" }], ["-user", { v: "fix" }], ["-name", { v: "*.gz" }, "and", true]]) },
  { id: "c5", level: "Intermediate", title: "Leftovers from a crash",
    task: "A process crashed and left empty files behind. Find all <b>empty files</b> (not folders) on the server.",
    hint: "Start at /, -type f and -empty.", solution: S("/", [["-type", { v: "f" }], ["-empty", {}]]) },
  { id: "c6", level: "Intermediate", title: "What changed after the config edit?",
    task: "Someone edited <code>session.cfg</code>. Which <b>files</b> under <code>/opt/fix</code> changed after it?",
    hint: "-type f and -newer /opt/fix/config/session.cfg.", solution: S("/opt/fix", [["-type", { v: "f" }], ["-newer", { v: "/opt/fix/config/session.cfg" }]]) },
  { id: "c7", level: "Advanced", title: "Audit private files",
    task: "Security review: show a detailed listing (<code>-ls</code>) of <b>files</b> under <code>/opt/fix/config</code> with permissions exactly <code>600</code>.",
    hint: "-type f, -perm 600, action -ls.", solution: S("/opt/fix/config", [["-type", { v: "f" }], ["-perm", { mode: "", v: "600" }]], "-ls") },
  { id: "c8", level: "Advanced", title: "How big are the rotated logs?",
    task: "Show the disk space (<code>du -sh</code>) used by each compressed log (<code>*.gz</code>) under <code>/var/log</code> that is <b>older than 24 hours</b>.",
    hint: '-name "*.gz", -mtime +0, action -exec du -sh {} \\;', solution: S("/var/log", [["-name", { v: "*.gz" }], ["-mtime", { sign: "+", n: 0 }]], "exec-du") },
  { id: "c9", level: "Advanced", title: "Compress stale logs",
    task: "In <code>/var/log/fix</code>, compress (<code>gzip</code>) the <b>files</b> that haven't changed for <b>more than 7 full days</b> and are <b>not already</b> <code>*.gz</code>.",
    hint: '-type f, -mtime +7, NOT -name "*.gz", action -exec gzip {} \\;', solution: S("/var/log/fix", [["-type", { v: "f" }], ["-mtime", { sign: "+", n: 7 }], ["-name", { v: "*.gz" }, "and", true]], "exec-gzip") },
];

const PRESETS = [
  { label: "All .log files under /var/log", desc: "Regular files whose name ends in .log, anywhere under /var/log.", st: S("/var/log", [["-type", { v: "f" }], ["-name", { v: "*.log" }]]) },
  { label: "Changed in the last 24 hours", desc: "Log files changed within the last day.", st: S("/var/log", [["-type", { v: "f" }], ["-mtime", { sign: "-", n: 1 }]]) },
  { label: "Changed in the last hour", desc: "Every file on the server changed in the last 60 minutes.", st: S("/", [["-type", { v: "f" }], ["-mmin", { sign: "-", n: 60 }]]) },
  { label: "Files larger than 1 GB", desc: "What is filling the disk, with sizes shown.", st: S("/", [["-type", { v: "f" }], ["-size", { sign: "+", n: 1, unit: "G" }]], "-ls") },
  { label: "Empty files and folders", desc: "0-byte files and empty folders, often leftovers from crashes.", st: S("/", [["-empty", {}]]) },
  { label: "Rotated .gz logs older than 1 day", desc: "Compressed logs at least 24 hours old, listed with ls -lh.", st: S("/var/log", [["-name", { v: "*.gz" }], ["-mtime", { sign: "+", n: 0 }]], "exec-ls") },
  { label: ".log OR .gz (top level only)", desc: "Uses OR and -maxdepth 1.", st: S("/var/log/fix", [["-maxdepth", { n: 1 }], ["-name", { v: "*.log" }], ["-name", { v: "*.gz" }, "or"]]) },
  { label: "Config files, excluding backups", desc: "Uses NOT to drop *.bak files.", st: S("/opt/fix/config", [["-type", { v: "f" }], ["-name", { v: "*.cfg*" }], ["-name", { v: "*.bak" }, "and", true]]) },
  { label: "Delete empty temp files (destructive)", desc: "Shows the safety gate for -delete.", st: S("/var/log/fix", [["-type", { v: "f" }], ["-name", { v: "*.tmp" }], ["-empty", {}]], "-delete") },
];

/* ============================== areas ============================== */
function learn(c, sub) {
  const done = Progress.get("find", "lessons");
  const idx = Math.min(Math.max((parseInt(sub, 10) || 1) - 1, 0), LESSONS.length - 1);
  const L = LESSONS[idx];
  const count = () => Object.keys(Progress.get("find", "lessons")).length;
  const fill = h("div", { class: "bar-fill", style: `width:${count() / LESSONS.length * 100}%` });
  const countEl = h("span", { class: "muted" }, `${count()} / ${LESSONS.length} lessons complete`);
  const steps = LESSONS.map((l, i) => h("a", { class: "step" + (i === idx ? " cur" : "") + (done[l.id] ? " done" : ""), href: `#/find/learn/${i + 1}` }, h("span", { class: "step-n" }, done[l.id] ? "✓" : String(i + 1)), l.title));
  c.append(h("div", { class: "card" },
    h("div", { class: "progress-top" }, h("b", {}, "Learning path"), countEl,
      h("button", { class: "link", onclick: () => { if (confirm("Reset your find progress (lessons and challenges)?")) { Progress.reset("find"); route(); } } }, "Reset progress")),
    h("div", { class: "bar" }, fill), h("div", { class: "stepper" }, steps)));

  c.append(h("div", { class: "card" },
    h("div", { class: "lesson-head" }, h("span", { class: "muted" }, `Lesson ${idx + 1} of ${LESSONS.length}`), levelBadge(L.level)),
    h("h2", { class: "lesson-title" }, L.title),
    h("div", { class: "lesson-text", html: L.explain }),
    h("div", { class: "example" }, h("span", { class: "small" }, "Example"), h("code", { class: "ex-cmd" }, L.example.cmd), h("div", { class: "ex-why" }, L.example.why))));

  c.append(h("h3", { class: "section-h" }, "Try it"), h("p", { class: "section-p muted" }, "The builder starts with the example loaded. Change anything and watch the command and results update."));
  const bw = h("div"); c.append(bw);
  const builder = FindBuilder(bw, L.preset);

  let taskOk = !!done[L.id], quizOk = !!done[L.id];
  const status = h("div", { class: "lesson-status" });
  const refresh = () => {
    if (taskOk && quizOk) {
      if (!Progress.get("find", "lessons")[L.id]) { Progress.mark("find", "lessons", L.id); renderSidebar("find"); }
      status.className = "lesson-status ok"; status.textContent = "Lesson complete.";
      steps[idx].classList.add("done"); steps[idx].firstChild.textContent = "✓";
      fill.style.width = `${count() / LESSONS.length * 100}%`; countEl.textContent = `${count()} / ${LESSONS.length} lessons complete`;
    } else status.textContent = `To complete this lesson: ${taskOk ? "✓" : "○"} solve the exercise   ${quizOk ? "✓" : "○"} answer the question`;
  };
  c.append(h("div", { class: "grid2" },
    h("div", { class: "card" }, h("h3", {}, "Your turn"), taskBox(L.exercise, builder.getState, () => { taskOk = true; refresh(); })),
    h("div", { class: "card" }, h("h3", {}, "Check your understanding"), mcqBox(L.mcq, () => { quizOk = true; refresh(); }))));
  c.append(status, h("div", { class: "lesson-nav" },
    idx > 0 ? h("a", { class: "btn", href: `#/find/learn/${idx}` }, `← ${LESSONS[idx - 1].title}`) : h("span"),
    idx < LESSONS.length - 1 ? h("a", { class: "btn", href: `#/find/learn/${idx + 2}` }, `Next: ${LESSONS[idx + 1].title} →`) : h("a", { class: "btn", href: "#/find/practice" }, "Go to Practice →")));
  refresh();
}

function lab(c) {
  const bw = h("div");
  let builder;
  const exDesc = h("div", { class: "example-desc" });
  const syn = h("div", { class: "syntax" });
  SYNTAX.forEach((p, i) => {
    const s = h("span", { class: `ph c-${p.cat}` }, p.text);
    s.addEventListener("mouseenter", () => { showTip(s, p.desc); bw.querySelectorAll(`.cmd-line .c-${p.cat}`).forEach(x => x.classList.add("lit")); });
    s.addEventListener("mouseleave", () => { hideTip(); bw.querySelectorAll(".cmd-line .lit").forEach(x => x.classList.remove("lit")); });
    syn.append(s); if (i < SYNTAX.length - 1) syn.append(" ");
  });
  c.append(h("div", { class: "card" },
    h("h2", {}, "How the find command works"),
    h("p", { class: "muted", style: "margin:0" }, "Linux needs three basic things:"),
    h("div", { class: "three" },
      h("div", {}, h("span", { class: "n" }, "1"), h("b", {}, "Where should it search?"), h("div", { class: "eg", html: "Example: <code>/var/log</code>" })),
      h("div", {}, h("span", { class: "n" }, "2"), h("b", {}, "What should it look for?"), h("div", { class: "eg", html: "Example: only regular files, <code>-type f</code>" })),
      h("div", {}, h("span", { class: "n" }, "3"), h("b", {}, "What should it do with the results?"), h("div", { class: "eg", html: "Example: display them (the default)" }))),
    h("div", { class: "together" }, h("span", { class: "muted" }, "Put together:"), h("code", {}, "find /var/log -type f"), h("span", { class: "muted" }, "Search /var/log and display only regular files.")),
    h("div", { class: "structure-foot" },
      h("div", { style: "flex:1;min-width:320px" }, h("span", { class: "small" }, "Full command structure: hover over each part to learn its technical name"), syn),
      h("div", {}, h("span", { class: "small" }, "Load an example"),
        dropdown(PRESETS.map((p, i) => ({ value: i, label: p.label, desc: p.desc })), null, i => { builder.setState(PRESETS[i].st); exDesc.textContent = PRESETS[i].desc; },
          { placeholder: "Choose an example…", btnTip: "Load a ready-made search into the builder. Hover over each one to see what it does." }),
        exDesc))));
  c.append(bw);
  builder = FindBuilder(bw, S("/var/log", [["-type", { v: "f" }]]), { fsOpen: true });
}

let practiceLevel = "All";
function practice(c, sub) {
  const solved = Progress.get("find", "challenges");
  const ch = CHALLENGES.find(x => x.id === sub);
  if (ch) {
    const i = CHALLENGES.indexOf(ch), next = CHALLENGES[i + 1];
    c.append(h("a", { class: "back", href: "#/find/practice" }, "← All challenges"));
    c.append(h("div", { class: "card scenario" },
      h("div", { class: "lesson-head" }, h("span", { class: "muted" }, `Challenge ${i + 1} of ${CHALLENGES.length}`), levelBadge(ch.level), solved[ch.id] ? h("span", { class: "solved" }, "✓ Solved") : null),
      h("h2", { class: "lesson-title" }, ch.title)));
    const bw = h("div"); c.append(bw);
    const builder = FindBuilder(bw, S("/"));
    const taskCard = h("div", { class: "card scenario" }, h("h3", {}, "Your task"), taskBox(ch, builder.getState, () => Progress.mark("find", "challenges", ch.id)));
    c.querySelector(".scenario").after(taskCard);   // task text + check buttons sit above the builder
    c.append(h("div", { class: "lesson-nav" }, h("span"), next ? h("a", { class: "btn", href: `#/find/practice/${next.id}` }, `Next challenge: ${next.title} →`) : h("a", { class: "btn", href: "#/find/practice" }, "Back to all challenges")));
    return;
  }
  const n = Object.keys(solved).length;
  const listBox = h("div", { class: "challenges" });
  const chips = h("div", { class: "chips" });
  const draw = () => {
    chips.innerHTML = ""; listBox.innerHTML = "";
    ["All", "Beginner", "Intermediate", "Advanced"].forEach(l => chips.append(h("button", { class: "chip" + (l === practiceLevel ? " on" : ""), onclick: () => { practiceLevel = l; draw(); } }, l)));
    CHALLENGES.filter(x => practiceLevel === "All" || x.level === practiceLevel).forEach(x => listBox.append(
      h("a", { class: "chal", href: `#/find/practice/${x.id}` },
        h("div", { class: "chal-top" }, levelBadge(x.level), solved[x.id] ? h("span", { class: "solved" }, "✓ Solved") : null),
        h("div", { class: "chal-title" }, x.title), h("div", { class: "chal-text", html: x.task }))));
  };
  draw();
  c.append(h("div", { class: "card" },
    h("h2", {}, "Challenges: real problems on a FIX server"),
    h("p", { class: "muted", style: "margin-top:0" }, `Read the problem, build the command yourself, and check it. ${n} / ${CHALLENGES.length} solved.`),
    chips, listBox));
  c.append(h("div", { class: "card" }, h("h2", {}, "Quick quiz"), h("div", {}, LESSONS.map((l, i) => h("div", { class: "quiz-item" }, h("span", { class: "small" }, `${i + 1}. ${l.title}`), mcqBox(l.mcq))))));
}

function reference(c) {
  c.append(h("div", { class: "card" }, h("h2", {}, "Conditions and settings"),
    h("table", { class: "ref" }, h("tr", {}, h("th", {}, "Option"), h("th", {}, "What it does"), h("th", {}, "Example")),
      Object.entries(OPTS).map(([k, o]) => {
        const r = newRow(k);
        return h("tr", {}, h("td", {}, k), h("td", {}, h("b", {}, o.label + (o.global ? " (additional setting)" : "")), h("div", { class: "muted" }, o.help)), h("td", {}, h("code", {}, ["find /var/log", ...o.token(r)].join(" "))));
      }))));
  c.append(h("div", { class: "card" }, h("h2", {}, "Combining conditions"),
    h("table", { class: "ref" }, h("tr", {}, h("th", {}, "Operator"), h("th", {}, "Meaning"), h("th", {}, "Example")),
      [["(side by side)", "AND: all conditions must match (the default). -a also means AND.", 'find . -type f -name "*.log"'],
       ["-o", "OR: either side may match. AND is applied before OR.", 'find . -name "*.log" -o -name "*.gz"'],
       ["!", "NOT: the next condition must not match.", 'find . -type f ! -name "*.bak"'],
       ["\\( \\)", "Group conditions. Needed when OR is combined with an action.", 'find . \\( -name "*.log" -o -name "*.gz" \\) -ls']]
        .map(([a, b, x]) => h("tr", {}, h("td", {}, a), h("td", {}, b), h("td", {}, h("code", {}, x)))))));
  c.append(h("div", { class: "card" }, h("h2", {}, "Actions"),
    h("table", { class: "ref" }, h("tr", {}, h("th", {}, "Action"), h("th", {}, "What it does"), h("th", {}, "Safety")),
      Object.entries(ACTIONS).filter(([k]) => k).map(([, a]) => h("tr", {}, h("td", {}, a.tokens.join(" ")), h("td", { html: a.plain }), h("td", {}, safetyBadge(a.safety)))))));
}

registerCommand({
  id: "find", title: "Find files and directories", level: "Beginner → Advanced",
  summary: "Learn how to search the Linux filesystem: by name, type, age and size, and how to act on what you find.",
  outcomes: ["Search by name", "Search by file type", "Search by modification time", "Search by size", "Combine conditions", "Perform actions on matching files"],
  lessons: LESSONS,
  areas: { learn, lab, practice, reference },
});
})();
