/* Text processing from RA-linux-commands.md (section 10): awk, sed, cut, sort, uniq, wc, tr.
   Outputs are computed from the dummy session.log (SOH-delimited), exactly as in the notes. */
(() => {
const C = (cmd, desc) => ({ cat: "cmd", text: cmd, desc });
const S = (cat, text, desc) => ({ cat, text, desc });
const APP = "/var/log/ra-hub/application.log";
const TYPES = SESSION_LOG.map(l => l.match(/35=[^\x01]*/)[0]);   // what grep -o $'35=[^\001]*' prints
const GREP_O = "grep -o $'35=[^\\001]*' session.log";

/* ------------------------------------------------ awk */
const fieldsOf = (line, F) => F ? line.split(SOH) : line.trim().split(/\s+/);
const AWK_PROGS = [
  { value: "p1", label: "'{print $1}'", desc: "Print the first field of every line.", run: (L, F) => L.map(l => fieldsOf(l, F)[0]) },
  { value: "p3", label: "'{print $3}'", desc: "Print the third field of every line.", run: (L, F) => L.map(l => fieldsOf(l, F)[2] ?? "") },
  { value: "nos", label: "'/35=D/ {print $7, $8, $9, $10, $11}'", desc: "Only lines containing 35=D (orders): print fields 7 to 11 (ClOrdID, Symbol, Side, Qty, Price).",
    run: (L, F) => L.filter(l => l.includes("35=D")).map(l => { const f = fieldsOf(l, F); return [6, 7, 8, 9, 10].map(i => f[i] ?? "").join(" "); }) },
  { value: "rej", label: "'/39=8/ {print $7, $8, $10}'", desc: "Only rejected orders: print ClOrdID, OrdStatus and the reason (Text, tag 58).",
    run: (L, F) => L.filter(l => l.includes("39=8")).map(l => { const f = fieldsOf(l, F); return [6, 7, 9].map(i => f[i] ?? "").join(" "); }) },
  { value: "sum", label: "'/35=D/ {split($10,a,\"=\"); s+=a[2]} END {print \"Total order qty:\", s}'", desc: "Add up tag 38 (OrderQty) of every order, and print the total at the END.",
    run: (L, F) => { let s = 0; L.filter(l => l.includes("35=D")).forEach(l => { s += Number((fieldsOf(l, F)[9] || "").split("=")[1]) || 0; }); return [`Total order qty: ${s}`]; } },
  { value: "nr", label: "'END {print NR}'", desc: "NR is the number of the current record (line). At the END, it is the total number of lines.", run: L => [String(L.length)] },
];
sysCommand({
  id: "awk", name: "awk", title: "Work with fields and columns", level: "Intermediate",
  summary: "awk splits each line into fields and lets you print, filter and add them up. With -F'\\001' it splits FIX messages on SOH, so $3 is the MsgType.",
  outcomes: ["Split FIX messages on SOH", "Print chosen fields", "Filter lines with /pattern/", "Total a column with END"],
  how: `<p>awk reads each line, splits it into fields <code>$1</code>, <code>$2</code>, … and runs your program: <code>/pattern/ {action}</code>. By default fields are separated by spaces. <code>-F'\\001'</code> splits on SOH instead: then each FIX tag=value is its own field. In our log, the timestamp and <code>8=FIX.4.2</code> share field 1, so <code>35=</code> is <code>$3</code>.</p>`,
  syntax: [C("awk", "The command."), S("global", "[-F'\\001']", "The field separator. Default: spaces. <code>-F'\\001'</code>: SOH."), S("test", "'/pattern/ {action}'", "The program: for lines matching the pattern, do the action. END {…} runs once, after the last line."), S("path", "file", "The input file.")],
  controls: [
    { k: "F", q: "How should lines be split into fields?", tech: "-F", mono: false, choices: [opt(true, "-F'\\001'   on SOH (FIX fields)", "Each tag=value is a field. Field 1 is the timestamp plus 8=FIX.4.2."), opt(false, "Default: on spaces", "Split on spaces and tabs, like words.", "(no -F)")] },
    { k: "prog", q: "What should awk do?", tech: "program", choices: AWK_PROGS.map(p => ({ value: p.value, label: p.label, desc: p.desc })) },
    { k: "f", q: "Which file?", tech: "file", choices: [opt("session.log", "session.log", "The FIX log."), opt(APP, APP, "The application log: date, time, level, message.")] },
  ],
  defaults: { F: true, prog: "p3", f: "session.log" },
  build: st => { const P = AWK_PROGS.find(p => p.value === st.prog); return [tok("awk", "cmd", "Pattern scanning and processing."), ...(st.F ? [tok("-F'\\001'", "global", "Split fields on SOH.")] : []), tok(P.label, "test", P.desc), tok(st.f, "path", "The input.")]; },
  run: st => {
    const P = AWK_PROGS.find(p => p.value === st.prog), out = P.run(TEXT_FILES[st.f], st.F).join("\n");
    let m;
    if (st.f === APP) m = st.F ? "The application log has no SOH, so each whole line is field 1." + (st.prog === "p3" ? " $3 is empty." : "") : st.prog === "p3" ? "Split on spaces, $3 is the log <b>level</b> (INFO, WARN, ERROR)." : "Fields split on spaces.";
    else if (!st.F) m = "Split on <b>spaces</b>, the FIX message is mostly one big field (it has no spaces, except inside 58=Insufficient buying power). Use <code>-F'\\001'</code> to split on SOH.";
    else m = { p1: "Field 1 is the timestamp plus 8=FIX.4.2, because there is no SOH between them.", p3: "$3 is the <b>MsgType</b> (35=) of every message: A Logon, D order, 8 Execution Report, 0 Heartbeat, 5 Logout.",
      nos: "The three New Order Singles: ClOrdID, Symbol, Side (1 buy, 2 sell), OrderQty, Price.", rej: "The rejected order ORD2 and its reason from tag 58.", sum: "awk added up tag 38 of the three orders: 100 + 200 + 50.", nr: "The log has 9 lines (messages)." }[st.prog];
    return { out, meaning: m };
  },
  lessons: [
    { id: "fields", level: "Intermediate", title: "Split FIX messages into fields",
      explain: `<p><code>awk -F'\\001' '{print $3}' session.log</code> prints the MsgType of every message. Field numbers depend on the order of tags in each message, so check a line first (<code>tr '\\001' '|'</code>).</p>`,
      example: { cmd: "awk -F'\\001' '{print $3}' session.log", why: "The 35= field of every line." },
      exercise: { task: "Print the <b>first field</b> of every line in session.log, splitting on <b>SOH</b>.", hint: "-F'\\001' and {print $1}.", solution: { F: true, prog: "p1", f: "session.log" } },
      mcq: { q: "Why use <code>-F'\\001'</code> with FIX logs?", answer: 0, why: "FIX fields are separated by SOH (\\001), not spaces.", options: ["FIX fields are separated by SOH", "It makes awk faster", "It prints line numbers", "It ignores heartbeats"] } },
    { id: "filter", level: "Intermediate", title: "Filter lines and print chosen fields",
      explain: `<p>Put a pattern before the action: <code>'/35=D/ {print $7, $8}'</code> runs only on lines containing 35=D. The commas put a space between fields.</p>`,
      example: { cmd: "awk -F'\\001' '/35=D/ {print $7, $8, $9, $10, $11}' session.log", why: "ClOrdID, Symbol, Side, Qty and Price of each order." },
      exercise: { task: "For the <b>rejected orders</b>, print ClOrdID, OrdStatus and the reason.", hint: "The /39=8/ program, splitting on SOH.", solution: { F: true, prog: "rej", f: "session.log" } },
      mcq: { q: "In <code>awk '/35=D/ {print $7}'</code>, what does <code>/35=D/</code> do?", answer: 2, why: "A pattern selects which lines the action runs on.", options: ["Replaces 35=D", "Splits on 35=D", "Runs the action only on lines containing 35=D", "Counts 35=D"] } },
    { id: "sum", level: "Advanced", title: "Add up a column with END",
      explain: `<p>awk can calculate. <code>split($10,a,"=")</code> cuts <code>38=100</code> into <code>a[1]=38</code> and <code>a[2]=100</code>; <code>s+=a[2]</code> adds it up; <code>END {print s}</code> prints the total after the last line.</p>`,
      example: { cmd: "awk -F'\\001' '/35=D/ {split($10,a,\"=\"); s+=a[2]} END {print \"Total order qty:\", s}' session.log", why: "Total quantity of all orders." },
      exercise: { task: "Print the <b>total order quantity</b> of session.log.", hint: "The split/END program, on SOH.", solution: { F: true, prog: "sum", f: "session.log" } },
      mcq: { q: "When does an <code>END {…}</code> block run?", answer: 1, why: "END runs once, after all input has been read.", options: ["Before the first line", "Once, after the last line", "On every line", "Only on errors"] } },
  ],
  challenges: [{ title: "Log levels", task: "Print the <b>log level</b> (INFO, WARN, ERROR) of every line of the application log.", hint: "Split on spaces; the level is $3.", solution: { F: false, prog: "p3", f: APP } },
    { title: "How many messages?", task: "Use awk to print the <b>number of lines</b> in session.log.", hint: "END {print NR}.", solution: { prog: "nr", f: "session.log" } }],
});

/* ------------------------------------------------ sed */
const SED = [
  { value: "soh", label: "$'s/\\001/ | /g'", f: "session.log", desc: "Replace every SOH with ' | ' to make the log readable.", run: L => L.map(l => l.replace(/\x01/g, " | ")) },
  { value: "mask", label: "'s/49=CLIENT1/49=XXXX/'", f: "session.log", desc: "Mask the SenderCompID before sharing the log.", run: L => L.map(l => l.replace("49=CLIENT1", "49=XXXX")) },
  { value: "del", label: "'/35=0/d'", f: "session.log", desc: "Delete (don't print) heartbeat lines.", run: L => L.filter(l => !l.includes("35=0")) },
  { value: "p5", label: "-n '5p'", f: "session.log", desc: "Print only line 5. -n stops sed printing every line; p prints the selected one.", run: L => [L[4]] },
  { value: "err", label: "-n '/ERROR/p'", f: APP, desc: "Print only lines containing ERROR, like grep.", run: L => L.filter(l => l.includes("ERROR")) },
  { value: "warn", label: "'s/ERROR/WARNING/g'", f: APP, desc: "Replace ERROR with WARNING everywhere (g: every match on the line).", run: L => L.map(l => l.replace(/ERROR/g, "WARNING")) },
];
sysCommand({
  id: "sed", name: "sed", title: "Edit text in a stream", level: "Intermediate",
  summary: "sed changes text as it flows past: replace, delete or print chosen lines. The file itself is only changed with -i.",
  outcomes: ["Replace text with s///", "Make SOH readable", "Print or delete chosen lines", "Understand the danger of -i"],
  how: `<p>sed (stream editor) reads each line, applies your script and prints the result. The most used command is <code>s/old/new/g</code>. <code>d</code> deletes lines, and <code>-n</code> with <code>p</code> prints only selected lines. By default the file is <b>not</b> changed; <code>-i</code> edits the file in place.</p>`,
  syntax: [C("sed", "The command."), S("global", "[-n] [-i]", "<code>-n</code>: print only what p selects. <code>-i</code>: edit the file in place."), S("test", "'script'", "s/old/new/g replace, /pattern/d delete, Np print line N."), S("path", "file", "The input.")],
  safety: st => st.i ? "caution" : "safe",
  controls: [{ k: "s", q: "What should sed do?", tech: "script", choices: SED.map(x => ({ value: x.value, label: `${x.label}   ${x.f === APP ? "application.log" : "session.log"}`, desc: x.desc, ref: x.label })) },
    tg("i", "-i", "Edit the file in place", "Write the result back into the file instead of printing it. There is no undo: use -i.bak to keep a backup.")],
  defaults: { s: "soh", i: false },
  build: st => { const X = SED.find(x => x.value === st.s); return [tok("sed", "cmd", "Stream editor."), ...(st.i ? [tok("-i", "action", "Edit the file in place.")] : []), tok(X.label, "test", X.desc), tok(X.f, "path", "The input file.")]; },
  run: st => {
    const X = SED.find(x => x.value === st.s), res = X.run(TEXT_FILES[X.f]);
    if (st.i) return { out: "", meaning: `<b>Nothing is printed, but ${X.f} itself was changed.</b>${X.value === "p5" ? " With <code>-n '5p'</code> it now contains <b>only line 5</b>: the rest of the log is gone." : X.value === "del" ? " The heartbeat lines are gone from the file." : ""} On a production log this destroys evidence. Use <code>sed -i.bak</code> to keep a backup, or don't use -i on logs at all.` };
    return { out: res.join("\n"), meaning: { soh: "Every SOH became ' | ': much easier to read. The file is unchanged.", mask: "CLIENT1 is masked in the output. Safe to paste in a ticket; the file is unchanged.", del: "The heartbeat (35=0) line is gone from the output.", p5: "Only line 5: the rejected order.", err: "Only the ERROR lines, like <code>grep ERROR</code>.", warn: "Every ERROR became WARNING in the output. The file is unchanged." }[X.value] };
  },
  lessons: [
    { id: "s", level: "Intermediate", title: "Replace text with s///",
      explain: `<p><code>sed 's/old/new/g' file</code> prints the file with every <i>old</i> replaced by <i>new</i>. Without <code>g</code>, only the first match on each line changes. In bash, <code>$'s/\\001/ | /g'</code> lets you type SOH as \\001.</p>`,
      example: { cmd: "sed $'s/\\001/ | /g' session.log", why: "Show the log with readable separators." },
      exercise: { task: "Mask the <b>SenderCompID CLIENT1</b> before sharing the log, without changing the file.", hint: "The 49=CLIENT1 script, no -i.", solution: { s: "mask", i: false } },
      mcq: { q: "What does <code>g</code> do in <code>s/ERROR/WARNING/g</code>?", answer: 1, why: "g = global: replace every match on the line, not just the first.", options: ["Ignores case", "Replaces every match on each line", "Edits the file", "Prints only changed lines"] } },
    { id: "lines", level: "Intermediate", title: "Print or delete lines, and the danger of -i",
      explain: `<p><code>sed -n '5p'</code> prints line 5 only. <code>sed '/35=0/d'</code> drops heartbeats. All of this happens on the output only; add <code>-i</code> and sed rewrites the file. Never use <code>-i</code> on a live log.</p>`,
      example: { cmd: "sed -n '5p' session.log", why: "Print line 5." },
      exercise: { task: "Print session.log <b>without the heartbeats</b>.", hint: "The /35=0/d script.", solution: { s: "del", i: false } },
      mcq: { q: "What happens with <code>sed -i -n '5p' session.log</code>?", answer: 3, why: "-i writes the output back: the file then contains only line 5.", options: ["Line 5 is printed", "Line 5 is deleted", "An error: -i and -n can't be combined", "The file now contains only line 5"] } },
  ],
});

/* ------------------------------------------------ cut */
function cutFields(spec) { return spec.split(",").flatMap(p => { const [a, b] = p.split("-").map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; }); }
sysCommand({
  id: "cut", name: "cut", title: "Extract fields or characters", level: "Intermediate",
  summary: "cut keeps only the fields (or character positions) you ask for from each line. With -d$'\\001' it extracts FIX fields.",
  outcomes: ["Extract fields with -d and -f", "Use SOH as the delimiter", "Cut character positions with -c"],
  how: `<p>cut splits each line on one delimiter character (<code>-d</code>) and keeps the fields you list (<code>-f</code>). For FIX, the delimiter is SOH: <code>cut -d$'\\001'</code>. The <code>$'…'</code> form is needed because cut can't read <code>\\001</code> itself. <code>-c</code> cuts by character position instead.</p>`,
  syntax: [C("cut", "The command."), S("global", "-d DELIM -f LIST | -c LIST", "<code>-d</code>: one delimiter character. <code>-f</code>: fields, e.g. 1,3 or 1-3. <code>-c</code>: character positions."), S("path", "[file]", "The input (or a pipe).")],
  controls: [
    { k: "src", q: "What is the input?", tech: "input", mono: false, choices: [opt("file", "session.log", "Every message.", "session.log"), opt("orders", 'grep "35=D" session.log |', "Only the orders, piped in from grep.")] },
    { k: "mode", q: "Cut by?", tech: "-f / -c", mono: false, choices: [opt("f", "Fields (-d … -f …)", "Split on a delimiter and keep fields."), opt("c", "Characters (-c1-19)", "Keep characters 1 to 19: the timestamp.")] },
    { k: "d", q: "Delimiter?", tech: "-d", when: st => st.mode === "f", choices: [opt("soh", "-d$'\\001'   SOH", "The FIX field separator."), opt("sp", "-d' '   space", "A space."), opt("eq", "-d'='   equals sign", "The = between tag and value.")] },
    { k: "f", q: "Which fields?", tech: "-f", when: st => st.mode === "f", choices: [opt("3", "-f3", "Field 3."), opt("7,8", "-f7,8", "Fields 7 and 8."), opt("1-3", "-f1-3", "Fields 1 to 3.")] },
  ],
  defaults: { src: "file", mode: "f", d: "soh", f: "3" },
  build: st => {
    const d = { soh: "-d$'\\001'", sp: "-d' '", eq: "-d'='" }[st.d];
    return [...(st.src === "orders" ? [tok('grep "35=D" session.log', "test", "Only the order lines."), tok("|", "op", "Pipe into cut.")] : []), tok("cut", "cmd", "Keep selected parts of each line."),
      ...(st.mode === "c" ? [tok("-c1-19", "global", "Characters 1 to 19.")] : [tok(d, "global", "The delimiter."), tok("-f" + st.f, "global", "The fields to keep.")]), ...(st.src === "file" ? [tok("session.log", "path", "The input file.")] : [])];
  },
  run: st => {
    const L = st.src === "orders" ? SESSION_LOG.filter(l => l.includes("35=D")) : SESSION_LOG;
    if (st.mode === "c") return { out: L.map(l => l.slice(0, 19)).join("\n"), meaning: "Characters 1-19 are the timestamp of each line." };
    const D = { soh: SOH, sp: " ", eq: "=" }[st.d], F = cutFields(st.f);
    const out = L.map(l => { const p = l.split(D); return p.length === 1 ? l : F.filter(i => i <= p.length).map(i => p[i - 1]).join(D); }).join("\n");
    const m = st.d === "soh" ? (st.f === "7,8" ? (st.src === "orders" ? "ClOrdID and Symbol of each order, still separated by SOH (pipe through <code>tr '\\001' '|'</code> to see a |)." : "Fields 7 and 8 mean different tags in different message types: filter first, e.g. grep 35=D.") : st.f === "3" ? "Field 3 is the MsgType (35=)." : "The first three fields.")
      : st.d === "sp" ? "Split on spaces: field 1 is the date, 2 the time, 3 the rest of the message up to the next space." : "Split on '=': fields mix the end of one value with the next tag, which is rarely useful for FIX. Use SOH.";
    return { out, meaning: m };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Extract FIX fields with cut",
    explain: `<p><code>grep "35=D" session.log | cut -d$'\\001' -f7,8</code> keeps ClOrdID and Symbol of each order. Filter first, because field positions differ between message types. cut is simpler than awk, but it only takes a one-character delimiter and can't filter or calculate.</p>`,
    example: { cmd: "grep \"35=D\" session.log | cut -d$'\\001' -f7,8", why: "ClOrdID and Symbol of each order." },
    exercise: { task: "From the <b>orders only</b>, extract fields <b>7 and 8</b>, splitting on SOH.", hint: "Pipe from grep 35=D; -d$'\\001' -f7,8.", solution: { src: "orders", mode: "f", d: "soh", f: "7,8" } },
    mcq: { q: "Why write <code>-d$'\\001'</code> instead of <code>-d'\\001'</code>?", answer: 0, why: "$'…' makes bash turn \\001 into the real SOH byte; cut itself doesn't understand escapes.", options: ["cut needs the real SOH character, and $'…' makes bash produce it", "It's faster", "It enables regular expressions", "It ignores spaces"] } }],
  challenges: [{ title: "Timestamps only", task: "Print only the <b>timestamp</b> of every line.", hint: "Characters 1-19.", solution: { src: "file", mode: "c" } }],
});

/* ------------------------------------------------ sort */
const COUNTS = ["      1 35=A", "      3 35=D", "      3 35=8", "      1 35=0", "      1 35=5"];
const SORT_IN = { types: TYPES, counts: COUNTS };
function sortLines(L, st) {
  const num = s => parseFloat(s) || 0;
  let r = [...L].sort((a, b) => { if (st.n) { const d = num(a) - num(b); if (d) return d; } return a.trim() < b.trim() ? -1 : a.trim() > b.trim() ? 1 : 0; });
  if (st.r) r.reverse();
  if (st.u) r = r.filter((x, i) => i === 0 || (st.n ? num(x) !== num(r[i - 1]) : x !== r[i - 1]));
  return r;
}
sysCommand({
  id: "sort", name: "sort", title: "Sort lines", level: "Beginner",
  summary: "sort puts lines in order: alphabetical by default, numeric with -n, reversed with -r. It is the step before uniq.",
  outcomes: ["Sort alphabetically", "Sort numbers with -n", "Most frequent first with -rn", "Remove duplicates with -u"],
  how: `<p>sort orders its input lines. Numbers are compared as text unless you add <code>-n</code> (so 10 would come before 9). <code>-r</code> reverses the order, and <code>-u</code> keeps one of each.</p>`,
  syntax: [C("sort", "The command."), S("global", "[-n] [-r] [-u]", "<code>-n</code> numeric, <code>-r</code> reverse, <code>-u</code> unique."), S("path", "[file]", "The input (or a pipe).")],
  controls: [{ k: "in", q: "What do you want to sort?", tech: "input", mono: false, choices: [opt("types", `${GREP_O} |`, "The MsgType of every message, in log order."), opt("counts", "counts.txt", "Counts per message type, as uniq -c prints them, unsorted.")] },
    tg("n", "-n", "Numeric sort", "Compare the leading number as a number."), tg("r", "-r", "Reverse", "Largest or last first."), tg("u", "-u", "Unique", "Keep only one of each identical line.")],
  defaults: { in: "types", n: false, r: false, u: false },
  build: st => [...(st.in === "types" ? [tok(GREP_O, "test", "Print only the 35=… field of every message."), tok("|", "op", "Pipe into sort.")] : []), tok("sort", "cmd", "Sort lines."), ...flagTok(st, [["n", "n", "numeric"], ["r", "r", "reverse"], ["u", "u", "unique"]]), ...(st.in === "counts" ? [tok("counts.txt", "path", "The input file.")] : [])],
  run: st => {
    const out = sortLines(SORT_IN[st.in], st);
    return { out: out.join("\n"), meaning: st.in === "counts" ? (st.n && st.r ? "Most frequent first: D and 8 appear 3 times. This is the classic <code>sort -rn</code> after <code>uniq -c</code>." : st.n ? "Lowest count first. Add <code>-r</code> for most frequent first." : "Sorted as text. With equal-width numbers it looks fine, but 10 would sort before 9: use <code>-n</code>.") :
      st.u ? "One line per message type: the distinct types in the log." : "Identical lines are now next to each other, so <code>uniq</code> can count them." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Sort, then count",
    explain: `<p>The pattern for "how many of each?" is <code>… | sort | uniq -c | sort -rn</code>: sort groups identical lines, uniq -c counts them, sort -rn puts the biggest count first.</p>`,
    example: { cmd: "sort -rn counts.txt", why: "Most frequent message type first." },
    exercise: { task: "Sort counts.txt with the <b>highest count first</b>.", hint: "-n and -r.", solution: { in: "counts", n: true, r: true, u: false } },
    mcq: { q: "Without <code>-n</code>, where does 10 sort relative to 9?", answer: 0, why: "As text, '1' comes before '9', so 10 sorts before 9.", options: ["Before 9", "After 9", "It is removed", "At the end"] } }],
  challenges: [{ title: "Distinct message types", task: "List each <b>distinct</b> message type in session.log once.", hint: "The grep -o input with -u.", solution: { in: "types", u: true, n: false, r: false } }],
});

/* ------------------------------------------------ uniq */
function uniqRun(L, st) {
  const g = [];
  L.forEach(x => { if (g.length && g[g.length - 1].v === x) g[g.length - 1].c++; else g.push({ v: x, c: 1 }); });
  return g.filter(x => !st.d || x.c > 1).filter(x => !st.u || x.c === 1).map(x => st.c ? `${pad(x.c, 7)} ${x.v}` : x.v);
}
sysCommand({
  id: "uniq", name: "uniq", title: "Remove or count repeated lines", level: "Beginner",
  summary: "uniq collapses repeated lines that are next to each other. With -c it counts them. Always sort first.",
  outcomes: ["Count values with uniq -c", "Know why sort comes first", "Show only duplicates or singles"],
  how: `<p>uniq compares each line with the one before it. It only merges <b>consecutive</b> duplicates, so unsorted input gives wrong counts. That's why the pipeline is always <code>sort | uniq -c</code>.</p>`,
  syntax: [S("test", "… | sort |", "Sort first so identical lines are adjacent."), C("uniq", "The command."), S("global", "[-c] [-d] [-u]", "<code>-c</code> count, <code>-d</code> only repeated lines, <code>-u</code> only lines that appear once.")],
  controls: [{ k: "sorted", q: "Sort before uniq?", tech: "| sort |", mono: false, choices: [opt(true, `${GREP_O} | sort | uniq`, "Sorted: identical types are adjacent."), opt(false, `${GREP_O} | uniq`, "Not sorted: types in log order.")] },
    tg("c", "-c", "Count each value", "Prefix each line with how many times it occurred."), tg("d", "-d", "Only repeated values", "Print only values that occur more than once."), tg("u", "-u", "Only unique values", "Print only values that occur exactly once."),
    { k: "then", q: "Then?", tech: "| sort -rn", mono: false, choices: [opt("", "Nothing", "Keep uniq's order.", "(none)"), opt("rn", "| sort -rn", "Most frequent first (use with -c).")] }],
  defaults: { sorted: true, c: false, d: false, u: false, then: "" },
  build: st => [tok(GREP_O, "test", "The MsgType of every message."), tok("|", "op", "Pipe."), ...(st.sorted ? [tok("sort", "cmd", "Group identical lines."), tok("|", "op", "Pipe.")] : []), tok("uniq", "cmd", "Collapse adjacent duplicates."),
    ...flagTok(st, [["c", "c", "count"], ["d", "d", "only repeated"], ["u", "u", "only unique"]]), ...(st.then ? [tok("|", "op", "Pipe."), tok("sort -rn", "cmd", "Numeric, reverse: biggest first.")] : [])],
  run: st => {
    let out = uniqRun(st.sorted ? sortLines(TYPES, {}) : TYPES, st);
    if (st.then) out = sortLines(out, { n: true, r: true });
    return { out: out.join("\n"), meaning: !st.sorted ? "<b>Wrong result</b>: the input wasn't sorted, so 35=D and 35=8 appear several times. uniq only merges <b>adjacent</b> duplicates. Add <code>sort</code> first." :
      st.c ? `The count of each message type${st.then ? ", most frequent first" : ""}: 3 orders (D), 3 Execution Reports (8), and one each of Logon (A), Heartbeat (0) and Logout (5).` : st.d ? "Only types that occur more than once." : st.u ? "Only types that occur exactly once." : "One line per message type." };
  },
  readState: { sorted: false, c: true },
  lessons: [{ id: "use", level: "Beginner", title: "Count message types",
    explain: `<p><code>grep -o $'35=[^\\001]*' session.log | sort | uniq -c</code> counts each message type. Add <code>| sort -rn</code> to put the most frequent first. Forget the sort and you get several lines for the same type.</p>`,
    example: { cmd: "grep -o $'35=[^\\001]*' session.log | sort | uniq -c | sort -rn", why: "Message types, most frequent first." },
    exercise: { task: "Count each message type, <b>most frequent first</b>.", hint: "Sorted input, -c, then | sort -rn.", solution: { sorted: true, c: true, d: false, u: false, then: "rn" } },
    mcq: { q: "Why <code>sort</code> before <code>uniq</code>?", answer: 2, why: "uniq only merges duplicates that are next to each other.", options: ["uniq can't read unsorted files", "To make it faster", "uniq only merges adjacent duplicates", "sort removes duplicates"] } }],
});

/* ------------------------------------------------ wc */
const WC_IN = { "session.log": SESSION_LOG, [APP]: APP_LOG };
sysCommand({
  id: "wc", name: "wc", title: "Count lines, words and bytes", level: "Beginner",
  summary: "wc counts lines (-l), words (-w) and bytes (-c). wc -l is the quick way to count messages in a FIX log.",
  outcomes: ["Count lines with -l", "Count several files", "Count matches from a pipe"],
  how: `<p>wc (word count) prints lines, words and bytes. In FIX logs with one message per line, <code>wc -l</code> is the number of messages. At the end of a pipe it counts whatever comes through: <code>grep "35=D" session.log | wc -l</code>.</p>`,
  syntax: [C("wc", "The command."), S("global", "[-l] [-w] [-c]", "Lines, words, bytes. Default: all three."), S("path", "[file…]", "The input (or a pipe).")],
  controls: [{ k: "in", q: "What do you want to count?", tech: "input", mono: false, choices: [opt("session.log", "session.log", "Today's FIX log."), opt("both", `session.log ${APP}`, "Two files: wc prints a line for each, plus a total."), opt("pipe", 'grep "35=D" session.log |', "Only the orders, from a pipe.")] },
    tg("l", "-l", "Lines", "Count lines."), tg("w", "-w", "Words", "Count words (separated by spaces)."), tg("c", "-c", "Bytes", "Count bytes (the size).")],
  defaults: { in: "session.log", l: true, w: false, c: false },
  build: st => [...(st.in === "pipe" ? [tok('grep "35=D" session.log', "test", "Only the orders."), tok("|", "op", "Pipe into wc.")] : []), tok("wc", "cmd", "Count."), ...flagTok(st, [["l", "l", "lines"], ["w", "w", "words"], ["c", "c", "bytes"]]),
    ...(st.in === "session.log" ? [tok("session.log", "path", "The file.")] : st.in === "both" ? [tok(`session.log ${APP}`, "path", "Two files.")] : [])],
  run: st => {
    const all = !st.l && !st.w && !st.c, cols = L => [(st.l || all) && L.length, (st.w || all) && wordsOf(L), (st.c || all) && bytesOf(L)].filter(x => x !== false);
    const rows = st.in === "pipe" ? [[cols(SESSION_LOG.filter(l => l.includes("35=D"))), ""]] : st.in === "both" ? [[cols(SESSION_LOG), "session.log"], [cols(APP_LOG), APP]] : [[cols(SESSION_LOG), "session.log"]];
    if (st.in === "both") rows.push([rows[0][0].map((x, i) => x + rows[1][0][i]), "total"]);
    const w = rows.length > 1 || rows[0][0].length > 1 ? Math.max(...rows.flatMap(r => r[0]).map(x => String(x).length)) : 0;
    const out = rows.map(([v, name]) => [...v.map(x => pad(x, w)), name].filter(x => x !== "").join(" ")).join("\n");
    return { out, meaning: all ? "Three numbers: <b>lines</b>, <b>words</b> and <b>bytes</b>. Add -l, -w or -c to choose." : st.in === "pipe" ? "3 orders: wc counted the lines grep let through. (Same as <code>grep -c</code>.)" : st.in === "both" ? "One line per file, plus a total." : "session.log has 9 lines: 9 FIX messages." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "How many messages?",
    explain: `<p><code>wc -l session.log</code> counts messages. <code>grep "35=D" session.log | wc -l</code> counts orders (the same as <code>grep -c</code>).</p>`,
    example: { cmd: "wc -l session.log", why: "Number of messages in the log." },
    exercise: { task: "Count the <b>orders</b> (35=D lines) using a pipe into wc.", hint: "The grep input and -l.", solution: { in: "pipe", l: true, w: false, c: false } },
    mcq: { q: "What does plain <code>wc file</code> print?", answer: 1, why: "Lines, words and bytes, then the file name.", options: ["Only the line count", "Lines, words and bytes", "The file size in MB", "The number of characters per line"] } }],
});

/* ------------------------------------------------ tr */
const WIN = SESSION_LOG.slice(0, 2).map(l => l + "\r");
const TR = [
  { value: "pipe", label: "tr '\\001' '|' < session.log", desc: "Translate every SOH into |, so the log is readable.", run: () => SESSION_LOG.map(l => l.replace(/\x01/g, "|")),
    toks: [tok("tr", "cmd", "Translate characters."), tok("'\\001'", "test", "From: SOH."), tok("'|'", "test", "To: a pipe character."), tok("< session.log", "path", "Read the input from session.log.")], m: "Every SOH became |: the classic first step before reading a FIX log." },
  { value: "nl", label: "sed -n 2p session.log | tr '\\001' '\\n'", desc: "Pretty-print one message: each tag on its own line.", run: () => SESSION_LOG[1].split(SOH).filter(Boolean),
    toks: [tok("sed -n 2p session.log", "test", "Take line 2 only."), tok("|", "op", "Pipe."), tok("tr", "cmd", "Translate characters."), tok("'\\001'", "test", "From: SOH."), tok("'\\n'", "test", "To: a newline.")], m: "One tag per line: the easiest way to read a single message." },
  { value: "cr", label: "tr -d '\\r' < windows.log", desc: "Delete Windows carriage returns (\\r), which show up as ^M and break grep patterns anchored at the line end.", run: () => WIN.map(l => l.replace("\r", "")),
    toks: [tok("tr", "cmd", "Translate characters."), tok("-d", "global", "Delete the listed characters."), tok("'\\r'", "test", "Carriage return."), tok("< windows.log", "path", "A log copied from a Windows machine.")], m: "The hidden \\r at each line end is gone (cat -A would have shown ^M$). Patterns like <code>grep '10=101^A$'</code> now work." },
  { value: "sq", label: `tr -s ' ' < ${APP}`, desc: "Squeeze runs of spaces into one, so cut -d' ' works on the application log.", run: () => APP_LOG.map(l => l.replace(/ +/g, " ")),
    toks: [tok("tr", "cmd", "Translate characters."), tok("-s", "global", "Squeeze repeats into one."), tok("' '", "test", "Space."), tok(`< ${APP}`, "path", "The application log.")], m: "The double spaces after INFO and WARN became single spaces, so every column is now separated by exactly one space." },
];
sysCommand({
  id: "tr", name: "tr", title: "Translate or delete characters", level: "Beginner",
  summary: "tr replaces or deletes single characters. In FIX support, tr '\\001' '|' makes logs readable.",
  outcomes: ["Turn SOH into | or newlines", "Delete \\r from Windows files", "Squeeze repeated spaces"],
  how: `<p>tr reads standard input (it doesn't take a file name: use <code>&lt; file</code> or a pipe) and maps characters from the first set to the second. <code>-d</code> deletes characters, <code>-s</code> squeezes repeats.</p>`,
  syntax: [C("tr", "The command."), S("global", "[-d] [-s]", "<code>-d</code>: delete. <code>-s</code>: squeeze repeats."), S("test", "SET1 [SET2]", "Characters to replace, and what to replace them with."), S("path", "< file", "tr reads only standard input.")],
  controls: [{ k: "job", q: "What do you want to do?", tech: "job", choices: TR.map(t => ({ value: t.value, label: t.label, desc: t.desc })) }],
  defaults: { job: "pipe" },
  build: st => TR.find(t => t.value === st.job).toks,
  run: st => { const T = TR.find(t => t.value === st.job); return { out: T.run().join("\n"), meaning: T.m }; },
  lessons: [{ id: "use", level: "Beginner", title: "Make FIX logs readable",
    explain: `<p><code>tr '\\001' '|' &lt; session.log</code> replaces each invisible SOH with a visible |. To read one message tag by tag, use a newline instead: <code>sed -n 2p session.log | tr '\\001' '\\n'</code>.</p>`,
    example: { cmd: "tr '\\001' '|' < session.log | head -2", why: "The first two messages, readable." },
    exercise: { task: "Print <b>one tag per line</b> for message 2.", hint: "The sed -n 2p | tr '\\001' '\\n' job.", solution: { job: "nl" } },
    mcq: { q: "Why <code>tr … &lt; session.log</code> and not <code>tr … session.log</code>?", answer: 0, why: "tr only reads standard input; it takes no file argument.", options: ["tr only reads standard input", "It is faster", "To overwrite the file", "&lt; means 'less than'"] } }],
});
})();
