/* Searching and reading logs, from RA-linux-commands.md (sections 3 and 4):
   grep, cat, less, head, tail, zcat, zgrep. Every output is computed from the dummy logs in sys-engine.js. */
(() => {
const C = (cmd, desc) => ({ cat: "cmd", text: cmd, desc });
const S = (cat, text, desc) => ({ cat, text, desc });
const APP = "/var/log/ra-hub/application.log";
const DAY_BEFORE = fixLog(`
2026-12-17 09:30:00 8=FIX.4.2^A9=70^A35=A^A34=1^A49=CLIENT1^A56=BROKER^A98=0^A108=30^A10=081^A
2026-12-17 16:00:00 8=FIX.4.2^A9=60^A35=5^A34=2^A49=CLIENT1^A56=BROKER^A10=082^A
2026-12-17 16:00:01 8=FIX.4.2^A9=60^A35=5^A34=2^A49=BROKER^A56=CLIENT1^A10=083^A`);
const GZ = { "session.log.1.gz": YESTERDAY_LOG, "session.log.2.gz": DAY_BEFORE };
const n = (c, w) => `${c} line${c === 1 ? "" : "s"}${w ? " " + w : ""}`;

/* ------------------------------------------------ grep */
const GREP_PATTERNS = [
  { value: "35=8", label: '"35=8"   Execution Reports', desc: "Tag 35 (MsgType) = 8: Execution Report.", src: "35=8" },
  { value: "35=D", label: '"35=D"   New Order Single', desc: "Tag 35 = D: New Order Single.", src: "35=D" },
  { value: "39=8", label: '"39=8"   rejected orders', desc: "Tag 39 (OrdStatus) = 8: Rejected.", src: "39=8" },
  { value: "35=5", label: '"35=5"   Logout', desc: "Tag 35 = 5: Logout.", src: "35=5" },
  { value: "35=0", label: '"35=0"   Heartbeat', desc: "Tag 35 = 0: Heartbeat. Usually something you exclude with -v.", src: "35=0" },
  { value: "tag35", label: "$'35=[^\\001]*'   any message type", desc: "35= followed by everything up to the next SOH: the whole MsgType field. Use it with -o.", src: "35=[^\\x01]*", shown: "$'35=[^\\001]*'" },
  { value: "ERROR", label: '"ERROR"', desc: "The word ERROR, in capitals.", src: "ERROR" },
  { value: "error", label: '"error"   (lower case)', desc: "error in lower case: only finds ERROR with -i.", src: "error" },
  { value: "multi", label: '"Reject|Logout|Disconnect"', desc: "Three words. The | means OR only with -E (extended regular expressions).", src: null, shown: '"Reject|Logout|Disconnect"' },
  { value: "SenderCompID", label: '"SenderCompID"', desc: "The SenderCompID setting in FIX configuration files.", src: "SenderCompID" },
];
const GREP_FILES = [
  opt("session.log", "session.log   (FIX messages)", "Today's FIX log, in the current directory."),
  opt(APP, APP, "The RA Hub application log, with INFO, WARN and ERROR lines."),
  opt("/opt/fix/", "/opt/fix/   (a directory)", "The FIX installation directory. A directory needs -r."),
];
const gpat = st => GREP_PATTERNS.find(p => p.value === st.p);
function grepOut(st) {
  const P = gpat(st);
  const src = P.src != null ? P.src : (st.E ? "Reject|Logout|Disconnect" : "Reject\\|Logout\\|Disconnect");
  if (st.f === "/opt/fix/" && !st.r) return { out: "grep: /opt/fix/: Is a directory", lines: null };
  const files = st.f === "/opt/fix/" ? Object.entries(CONFIG_FILES).map(([name, lines]) => ({ name, lines })) : [{ name: st.f, lines: TEXT_FILES[st.f] }];
  const ctx = { "": [0, 0], A: [2, 0], B: [0, 2], C: [2, 2] }[st.ctx];
  const lines = grepRun(files, src, { i: st.i, v: st.v, n: st.n, c: st.c, o: st.o, A: ctx[0], B: ctx[1], H: files.length > 1 });
  return { out: lines.join("\n"), lines };
}
function grepMeaning(st, r) {
  if (!r.lines) return "grep searches files, not directories. Add <code>-r</code> to search everything inside the directory.";
  const P = gpat(st);
  if (st.c) return `grep counted the matching lines: <b>${r.out}</b>${st.v ? " lines <b>don't</b> contain the pattern" : ""}. <code>-c</code> counts lines, not occurrences.`;
  if (!r.out) {
    if (P.value === "error" && !st.i) return "<b>No output</b>: grep is case-sensitive and the log says ERROR, not error. Add <code>-i</code>.";
    if (P.value === "multi" && !st.E) return "<b>No output</b>: without <code>-E</code>, the | is a normal character, so grep looked for the literal text <i>Reject|Logout|Disconnect</i>. Add <code>-E</code>.";
    if (st.o && st.v) return "No output: <code>-o</code> prints matched text, and <code>-v</code> selects lines that don't match, so there's nothing to print.";
    return "<b>No output</b>: no line matches (grep's exit code is 1). Check the pattern and the file.";
  }
  const cnt = r.lines.filter(l => l !== "--").length;
  let m = st.o ? `Only the matched text is printed, ${cnt} times.` : st.v ? `${n(cnt)} that do <b>not</b> contain the pattern.` : `${n(cnt, "printed")}.`;
  if (st.ctx) m += ` Context lines are included${st.n ? " (a <code>-</code> after the line number marks context, a <code>:</code> marks the match)" : ""}; <code>--</code> separates groups.`;
  if (st.f === "/opt/fix/") m += " With <code>-r</code>, each line starts with the file it came from. Note the old backup file still points at a different host!";
  if (st.n && !st.ctx) m += " The number before each line is its line number in the file.";
  if (P.value === "39=8" && !st.v && st.f === "session.log") m += " This is the reject for ORD2; tag 58 gives the reason.";
  return m;
}
sysCommand({
  id: "grep", name: "grep", title: "Search FIX logs", level: "Beginner",
  summary: "grep prints the lines that contain a pattern. It is the most used command in FIX support: find orders, rejects, logouts and errors in seconds.",
  outcomes: ["Find FIX messages by tag", "Ignore case, number lines, exclude lines", "Count and extract with -c and -o", "Search several words, with context, in many files"],
  how: `<p>grep reads a file line by line and prints every line that matches the pattern. Because FIX logs have one message per line, <code>grep "35=8" session.log</code> prints every Execution Report. Options change what is printed: line numbers, counts, only the match, non-matching lines, or the lines around each match.</p>`,
  syntax: [C("grep", "The command."), S("global", "[options]", "<code>-i</code> ignore case, <code>-n</code> line numbers, <code>-v</code> invert, <code>-c</code> count, <code>-o</code> only the match, <code>-E</code> extended patterns, <code>-r</code> recursive, <code>-A/-B/-C N</code> context."), S("test", "pattern", "What to look for. Quote it."), S("path", "file…", "Where to look.")],
  toggleQ: "Which options do you want?",
  controls: [
    { k: "p", q: "What are you looking for?", tech: "pattern", choices: GREP_PATTERNS },
    { k: "f", q: "Where?", tech: "file", choices: GREP_FILES },
    { k: "ctx", q: "Show lines around each match?", tech: "-A / -B / -C", mono: false, choices: [
      opt("", "No context", "Only the matching lines.", "(none)"), opt("A", "-A 2   2 lines after", "After each match, also print the next 2 lines."),
      opt("B", "-B 2   2 lines before", "Before each match, also print the 2 lines before it."), opt("C", "-C 2   2 lines before and after", "Print 2 lines of context on both sides.")] },
    tg("i", "-i", "Ignore case", "Match ERROR, Error and error alike."),
    tg("n", "-n", "Show line numbers", "Prefix each line with its line number."),
    tg("v", "-v", "Invert: lines that DON'T match", "Print every line that does not contain the pattern."),
    tg("c", "-c", "Only count matching lines", "Print the number of matching lines instead of the lines."),
    tg("o", "-o", "Print only the matched text", "Print just the part that matched, one per line."),
    tg("E", "-E", "Extended patterns (| means OR)", "Extended regular expressions: <code>a|b</code> matches a or b."),
    tg("r", "-r", "Search directories recursively", "Search every file inside a directory."),
  ],
  defaults: { p: "35=8", f: "session.log", ctx: "", i: false, n: false, v: false, c: false, o: false, E: false, r: false },
  build: st => {
    const P = gpat(st);
    return [tok("grep", "cmd", "Print lines matching a pattern."),
      ...flagTok(st, [["i", "i", "ignore case"], ["n", "n", "line numbers"], ["v", "v", "invert the match"], ["c", "c", "count matching lines"], ["o", "o", "only the matched text"], ["E", "E", "extended regular expressions"], ["r", "r", "recursive"]]),
      ...(st.ctx ? [tok(`-${st.ctx} 2`, "global", { A: "2 lines after each match.", B: "2 lines before each match.", C: "2 lines before and after each match." }[st.ctx])] : []),
      tok(P.shown || `"${P.value}"`, "test", P.desc), tok(st.f, "path", st.f === "/opt/fix/" ? "A directory: needs -r." : "The file to search.")];
  },
  run: st => { const r = grepOut(st); return { out: r.out, meaning: grepMeaning(st, r) }; },
  lessons: [
    { id: "basic", level: "Beginner", title: "Find FIX messages by tag",
      explain: `<p>Every FIX field is <code>tag=value</code>, so you search for the tag and value:</p><table class="ref"><tr><td>35=8</td><td>Execution Reports</td></tr><tr><td>35=D</td><td>New Order Single</td></tr><tr><td>39=8</td><td>Rejected orders (OrdStatus)</td></tr><tr><td>35=5</td><td>Logout</td></tr></table>`,
      example: { cmd: 'grep "35=8" session.log', why: "Every Execution Report." },
      exercise: { task: "Find the <b>rejected orders</b> in session.log.", hint: "OrdStatus is tag 39; Rejected is 8.", solution: { p: "39=8", f: "session.log", v: false, c: false, o: false } },
      mcq: { q: "Which pattern finds Logout messages?", answer: 2, why: "Logout is MsgType (tag 35) = 5.", options: ['"39=5"', '"35=0"', '"35=5"', '"Logout=Y"'] } },
    { id: "inv", level: "Beginner", title: "Line numbers, ignoring case, excluding lines",
      explain: `<ul><li><code>-n</code> shows where each match is, so you can jump there in <code>less</code>.</li><li><code>-i</code> ignores case: <code>error</code> finds ERROR too.</li><li><code>-v</code> inverts: <code>grep -v "35=0"</code> hides the heartbeats, which are usually noise.</li></ul>`,
      example: { cmd: 'grep -vn "35=0" session.log', why: "Everything except heartbeats, with line numbers." },
      exercise: { task: "Show every line of session.log <b>except heartbeats</b>, with <b>line numbers</b>.", hint: "Pattern 35=0 with -v and -n.", solution: { p: "35=0", f: "session.log", v: true, n: true, c: false, o: false } },
      mcq: { q: '<code>grep "error" application.log</code> prints nothing, but the log contains ERROR lines. Why?', answer: 1, why: "grep is case-sensitive. Add -i.", options: ["The file is compressed", "grep is case-sensitive; add -i", "You need -r", "ERROR lines are hidden"] } },
    { id: "count", level: "Beginner", title: "Count with -c, extract with -o",
      explain: `<p><code>grep -c "35=D" session.log</code> prints the number of orders, not the lines. <code>-o</code> prints only the matching text: <code>grep -o $'35=[^\\001]*' session.log</code> prints just the MsgType of every message. Pipe it to <code>sort | uniq -c</code> to count each type.</p>`,
      example: { cmd: "grep -o $'35=[^\\001]*' session.log", why: "Only the 35=… field of every line." },
      exercise: { task: "<b>Count</b> the New Order Single messages in session.log.", hint: "35=D with -c.", solution: { p: "35=D", f: "session.log", c: true, v: false, o: false } },
      mcq: { q: "What does <code>-o</code> print?", answer: 0, why: "Only the part of the line that matched, one match per line.", options: ["Only the matched text", "Only the line numbers", "Only lines that don't match", "The output to a file"] } },
    { id: "ctx", level: "Intermediate", title: "Several words, and context around errors",
      explain: `<p><code>-E</code> lets you search several words at once: <code>grep -E "Reject|Logout|Disconnect"</code>. Without <code>-E</code>, the | is just a character.</p><p>To understand an error, you need what happened around it: <code>-A 5</code> (after), <code>-B 5</code> (before), <code>-C 5</code> (both).</p>`,
      example: { cmd: 'grep -C 2 "ERROR" /var/log/ra-hub/application.log', why: "Each ERROR with 2 lines before and after." },
      exercise: { task: "In the application log, show each <b>ERROR</b> with the <b>2 lines before</b> it, and line numbers.", hint: "Pattern ERROR, the application log, -B 2 and -n.", solution: { p: "ERROR", f: APP, ctx: "B", n: true, v: false, c: false, o: false } },
      mcq: { q: 'Why does <code>grep "Reject|Logout" app.log</code> find nothing?', answer: 3, why: "In basic patterns the | is literal. Use -E.", options: ["The words are in lower case", "You need -r", "The file is empty", "Without -E, | is not OR"] } },
    { id: "rec", level: "Intermediate", title: "Search a whole directory with -r",
      explain: `<p><code>grep -r "SenderCompID" /opt/fix/</code> searches every file under /opt/fix and prefixes each match with its file name. Perfect for "which config has CompID X?"</p>`,
      example: { cmd: 'grep -r "SenderCompID" /opt/fix/', why: "Every SenderCompID setting in every config file." },
      exercise: { task: "Find every <b>SenderCompID</b> setting under <b>/opt/fix/</b>.", hint: "The directory needs -r.", solution: { p: "SenderCompID", f: "/opt/fix/", r: true, v: false, c: false, o: false } },
      mcq: { q: "<code>grep \"x\" /opt/fix/</code> says <i>Is a directory</i>. What do you add?", answer: 0, why: "-r searches recursively inside the directory.", options: ["-r", "-d", "-a", "-f"] } },
  ],
  challenges: [
    { title: "How many Execution Reports?", task: "Count the <b>Execution Reports</b> in session.log.", hint: "35=8 with -c.", solution: { p: "35=8", f: "session.log", c: true, v: false, o: false } },
    { title: "Where did the session drop?", task: "Find the <b>Logout</b> in session.log and show its <b>line number</b>.", hint: "35=5 with -n.", solution: { p: "35=5", f: "session.log", n: true, v: false, c: false, o: false } },
    { title: "Every message type", level: "Intermediate", task: "Print <b>only the MsgType field</b> (35=…) of every line in session.log.", hint: "The any-message-type pattern with -o.", solution: { p: "tag35", f: "session.log", o: true, v: false, c: false } },
    { title: "Problems in the application log", level: "Intermediate", task: "In the application log, find every line with <b>Reject, Logout or Disconnect</b>, in any case.", hint: "The three-word pattern needs -E; rejected is lower case, so add -i.", solution: { p: "multi", f: APP, E: true, i: true, v: false, c: false, o: false } },
    { title: "What happened after the error?", level: "Intermediate", task: "Show each <b>ERROR</b> in the application log with the <b>2 lines after</b> it.", hint: "-A 2.", solution: { p: "ERROR", f: APP, ctx: "A", v: false, c: false, o: false } },
  ],
  refExamples: [['<code>grep "35=8" session.log</code>', "Execution Reports"], ['<code>grep -c "35=D" session.log</code>', "Count orders"], ['<code>grep -v "35=0" session.log</code>', "Hide heartbeats"],
    ["<code>grep -o $'35=[^\\001]*' session.log | sort | uniq -c</code>", "Count each message type"], ['<code>grep -E "Reject|Logout|Disconnect" app.log</code>', "Several words"], ['<code>grep -C 5 "ERROR" app.log</code>', "Context around errors"], ['<code>grep -r "SenderCompID" /opt/fix/</code>', "Search a directory"]],
});

/* ------------------------------------------------ cat */
const CAT_FILES = [opt("session.log", "session.log", "Today's FIX log."), opt("/opt/fix/config/session.cfg", "/opt/fix/config/session.cfg", "The FIX session configuration."), opt(APP, APP, "The application log.")];
sysCommand({
  id: "cat", name: "cat", title: "Print a whole file", level: "Beginner",
  summary: "cat prints a file's entire content. Good for short files like configs; for big logs use less, head or tail.",
  outcomes: ["Print a file", "Number lines with -n", "Make SOH and line ends visible with -A"],
  how: `<p>cat (concatenate) writes files to the screen. It's perfect for a 10-line config, but a 2 GB log will flood your terminal: use <code>less</code>, <code>head</code> or <code>tail</code> instead.</p>`,
  syntax: [C("cat", "The command."), S("global", "[-n] [-A]", "<code>-n</code>: number lines. <code>-A</code>: show invisible characters (SOH as ^A, tabs as ^I, line ends as $)."), S("path", "file…", "The file(s).")],
  controls: [{ k: "f", q: "Which file?", tech: "file", choices: CAT_FILES }, tg("n", "-n", "Number the lines", "Prefix each line with its number."), tg("A", "-A", "Show invisible characters", "Show SOH as ^A, Windows line endings as ^M, and $ at the end of each line.")],
  defaults: { f: "/opt/fix/config/session.cfg", n: false, A: false },
  build: st => [tok("cat", "cmd", "Print the file."), ...flagTok(st, [["n", "n", "number lines"], ["A", "A", "show invisible characters"]]), tok(st.f, "path", "The file.")],
  run: st => {
    const L = TEXT_FILES[st.f];
    const out = L.map((l, i) => (st.n ? pad(i + 1, 6) + "\t" : "") + (st.A ? l.replace(/\x01/g, "^A") + "$" : l)).join("\n");
    return { out, meaning: st.f === "session.log" ? (st.A ? "With <code>-A</code>, every SOH separator shows as <b>^A</b> and each line ends with <b>$</b>: now you can see the field boundaries for real." : "In a real terminal, SOH is <b>invisible</b>, so the fields run together (here they are shown as a dim ^A). Use <code>cat -A</code>, or <code>tr '\\001' '|'</code>, to see the separators.") : `The whole file, ${L.length} lines.${st.n ? " Line numbers help when you discuss a line with a colleague." : ""}` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Print a short file",
    explain: `<p>Use cat for short files: <code>cat /opt/fix/config/session.cfg</code>. For FIX logs, <code>cat -A</code> is a quick way to see the SOH separators (as ^A) and spot stray Windows line endings (^M).</p>`,
    example: { cmd: "cat -A session.log", why: "Make SOH and line ends visible." },
    exercise: { task: "Print session.log with <b>line numbers</b> and <b>invisible characters shown</b>.", hint: "-n and -A.", solution: { f: "session.log", n: true, A: true } },
    mcq: { q: "Why should you avoid <code>cat</code> on a 2 GB log?", answer: 1, why: "It prints everything at once. Use less, head, tail or grep.", options: ["cat can't read logs", "It floods the terminal with millions of lines", "It changes the file", "It needs root"] } }],
});

/* ------------------------------------------------ less */
const SCREEN = 7;
sysCommand({
  id: "less", name: "less", title: "Read large files page by page", level: "Beginner",
  summary: "less opens a file one screen at a time. You can scroll, search, jump to the end and even follow a live log, without loading it all.",
  outcomes: ["Open big logs safely", "Search with /", "Jump to the end with G", "Follow a live log with F"],
  how: `<p>less shows one screen of the file and waits for keys. It reads only what it shows, so it opens a 10 GB log instantly. Keys: <b>Space</b> next page, <b>b</b> back, <b>/text</b> search, <b>n</b> next match, <b>G</b> end, <b>g</b> start, <b>F</b> follow, <b>q</b> quit.</p>`,
  syntax: [C("less", "The command."), S("global", "[-N] [-S] [+cmd]", "<code>-N</code>: line numbers. <code>-S</code>: don't wrap long lines. <code>+G</code> / <code>+F</code> / <code>+/text</code>: run a less command when it opens."), S("path", "file", "The file.")],
  controls: [{ k: "f", q: "Which file?", tech: "file", choices: [opt("session.log", "session.log", "Today's FIX log."), opt(APP, APP, "The application log.")] },
    { k: "start", q: "Where should it start?", tech: "+command", mono: false, choices: [
      opt("", "At the top", "Open at the first line.", "(none)"), opt("+G", "+G   at the end", "Jump to the last line straight away."),
      opt("+/39=8", "+/39=8   at the first reject", "Search for 39=8 and open at the first match."), opt("+F", "+F   follow (like tail -f)", "Show the end and wait for new lines. Ctrl+C stops following; then q quits.")] },
    tg("N", "-N", "Show line numbers", "Number each line."), tg("S", "-S", "Chop long lines", "Don't wrap long lines; scroll sideways with the arrow keys. FIX lines are long, so this keeps one message per screen line.")],
  defaults: { f: "session.log", start: "", N: false, S: false },
  build: st => [tok("less", "cmd", "Page through a file."), ...flagTok(st, [["N", "N", "line numbers"], ["S", "S", "chop long lines"]]), ...(st.start ? [tok(st.start, "action", { "+G": "Start at the end.", "+/39=8": "Start at the first 39=8.", "+F": "Follow the file as it grows." }[st.start])] : []), tok(st.f, "path", "The file.")],
  run: st => {
    const L = TEXT_FILES[st.f], total = L.length;
    let from = 0;
    if (st.start === "+G" || st.start === "+F") from = Math.max(0, total - SCREEN);
    if (st.start === "+/39=8") { const i = L.findIndex(l => l.includes("39=8")); from = i >= 0 ? i : total; }
    const shown = L.slice(from, from + SCREEN).map((l, i) => (st.N ? pad(from + i + 1, 6) + " " : "") + (st.S && l.length > 90 ? l.slice(0, 90) : l));
    while (shown.length < SCREEN) shown.push("~");
    const end = from + SCREEN >= total;
    const status = st.start === "+F" ? "Waiting for data... (interrupt to abort)" : st.start === "+/39=8" && from >= total ? "Pattern not found  (press RETURN)" : end ? "(END)" : from === 0 ? st.f.split("/").pop() : ":";
    return { out: shown.join("\n") + "\n" + status, meaning: (st.start === "+/39=8" ? (from < total ? "less opened at the first line containing 39=8. Press <b>n</b> for the next match." : "There is no 39=8 in this file.") : st.start === "+F" ? "less shows the end and waits for new lines, like tail -f. Press <b>Ctrl+C</b> to stop following and look around, then <b>q</b> to quit." : end ? "<b>(END)</b> at the bottom means you are on the last page. Press <b>q</b> to quit." : "The bottom line is the prompt: press <b>Space</b> for the next page, <b>/</b> to search, <b>q</b> to quit.") + (st.S ? " With <code>-S</code>, long lines are cut at the screen edge instead of wrapping." : "") };
  },
  lessons: [{ id: "keys", level: "Beginner", title: "Move around and search",
    explain: `<table class="ref"><tr><th>Key</th><th>Does</th></tr><tr><td>Space / b</td><td>next / previous page</td></tr><tr><td>/39=8</td><td>search forward for 39=8</td></tr><tr><td>n / N</td><td>next / previous match</td></tr><tr><td>G / g</td><td>end / start of file</td></tr><tr><td>F</td><td>follow new lines (Ctrl+C to stop)</td></tr><tr><td>q</td><td>quit</td></tr></table>`,
    example: { cmd: "less +G session.log", why: "Open the log at the end, where the latest messages are." },
    exercise: { task: "Open session.log at the <b>first rejected order</b>, with <b>line numbers</b>.", hint: "Start at +/39=8 and add -N.", solution: { f: "session.log", start: "+/39=8", N: true } },
    mcq: { q: "You are in less. How do you search for <code>35=5</code>?", answer: 2, why: "/ starts a forward search; n repeats it.", options: ["Ctrl+F then 35=5", ":find 35=5", "Type /35=5 and press Enter", "s 35=5"] } }],
  challenges: [{ title: "Watch the log live", task: "Open session.log so it <b>follows new lines</b> as they are written.", hint: "+F.", solution: { f: "session.log", start: "+F" } }],
});

/* ------------------------------------------------ head */
sysCommand({
  id: "head", name: "head", title: "Show the first lines of a file", level: "Beginner",
  summary: "head prints the beginning of a file: 10 lines by default, or as many as you ask for with -n.",
  outcomes: ["Peek at the start of a file", "Choose how many lines with -n", "Check a log's start time"],
  how: `<p>head prints the first lines of a file. Use it to see when a log starts, to check a file's format, or (in a pipe) to keep only the top results: <code>sort | uniq -c | sort -rn | head -5</code>.</p>`,
  syntax: [C("head", "The command."), S("global", "[-n N]", "How many lines. Default 10."), S("path", "file", "The file.")],
  controls: [{ k: "n", q: "How many lines?", tech: "-n", mono: false, choices: [opt("", "Default (10)", "No -n: print 10 lines.", "(no -n)"), opt("1", "-n 1", "Just the first line."), opt("3", "-n 3", "The first 3 lines."), opt("20", "-20", "The first 20 lines (short form of -n 20).")] },
    { k: "f", q: "Which file?", tech: "file", choices: [opt("session.log", "session.log", "Today's FIX log (9 lines)."), opt(APP, APP, "The application log (14 lines).")] }],
  defaults: { n: "", f: "session.log" },
  build: st => [tok("head", "cmd", "Print the first lines."), ...(st.n ? [tok(st.n === "20" ? "-20" : `-n ${st.n}`, "global", `The first ${st.n} lines.`)] : []), tok(st.f, "path", "The file.")],
  run: st => {
    const L = TEXT_FILES[st.f], k = Number(st.n || 10), out = L.slice(0, k);
    return { out: out.join("\n"), meaning: k >= L.length ? `The file has only ${L.length} lines, so you see all of them.` : `The first ${k} of ${L.length} lines.${st.f === "session.log" && k === 1 ? " The first line of a FIX log is normally the Logon (35=A), and its timestamp tells you when the session started." : ""}` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "When did the session start?",
    explain: `<p><code>head -n 1 session.log</code> shows the first message, usually the Logon (35=A), with the time the session started. <code>head -20</code> is the short form of <code>head -n 20</code>.</p>`,
    example: { cmd: "head -20 session.log", why: "The first 20 lines." },
    exercise: { task: "Show only the <b>first line</b> of session.log.", hint: "-n 1.", solution: { n: "1", f: "session.log" } },
    mcq: { q: "How many lines does <code>head file</code> print?", answer: 1, why: "10 by default.", options: ["5", "10", "20", "The whole file"] } }],
});

/* ------------------------------------------------ tail */
const LIVE = fixLog(`
2026-12-19 09:31:40 8=FIX.4.2^A9=70^A35=A^A34=7^A49=CLIENT1^A56=BROKER^A98=0^A108=30^A10=110^A
2026-12-19 09:31:40 8=FIX.4.2^A9=70^A35=A^A34=5^A49=BROKER^A56=CLIENT1^A98=0^A108=30^A10=111^A
2026-12-19 09:32:10 8=FIX.4.2^A9=60^A35=0^A34=8^A49=CLIENT1^A56=BROKER^A10=112^A
2026-12-19 09:32:15 8=FIX.4.2^A9=95^A35=D^A34=9^A49=CLIENT1^A56=BROKER^A11=ORD4^A55=TSLA^A54=1^A38=500^A44=240.00^A10=113^A
2026-12-19 09:32:15 8=FIX.4.2^A9=118^A35=8^A34=6^A49=BROKER^A56=CLIENT1^A11=ORD4^A39=8^A55=TSLA^A58=Symbol not permitted^A10=114^A`);
sysCommand({
  id: "tail", name: "tail", title: "Show the last lines and follow a live log", level: "Beginner",
  summary: "tail prints the end of a file. With -f it keeps running and prints new lines as they are written: the standard way to watch FIX traffic live.",
  outcomes: ["See the latest messages", "Follow a live log with -f", "Survive log rotation with -F", "Filter live traffic with grep"],
  how: `<p>tail prints the last 10 lines. <code>-f</code> (follow) keeps the file open and prints new lines as they arrive, until you press Ctrl+C. <code>-F</code> also notices when the log is rotated (renamed and recreated) and switches to the new file; <code>-f</code> keeps watching the old one.</p>`,
  syntax: [C("tail", "The command."), S("global", "[-n N] [-f | -F]", "<code>-n N</code>: how many lines. <code>-f</code>: follow. <code>-F</code>: follow by name, survives rotation."), S("path", "file", "The file."), S("op", "[| grep pattern]", "Optional: filter the live stream.")],
  situations: [
    { id: "live", label: "The session reconnects and keeps trading", desc: "New messages are written to session.log while you watch." },
    { id: "rotated", label: "The log is rotated while you watch", desc: "logrotate renames session.log to session.log.1 and a new session.log is created. New messages go to the new file." }],
  controls: [
    { k: "n", q: "How many lines first?", tech: "-n", mono: false, choices: [opt("", "Default (10)", "The last 10 lines.", "(no -n)"), opt("3", "-n 3", "The last 3 lines."), opt("50", "-50", "The last 50 lines (short form).")] },
    { k: "fo", q: "Keep following the file?", tech: "-f / -F", mono: false, choices: [opt("", "No, print and exit", "Print the lines and stop.", "(none)"), opt("f", "-f   follow", "Keep printing new lines until Ctrl+C."), opt("F", "-F   follow, survive rotation", "Follow by name: if the file is renamed and recreated, switch to the new one.")] },
    { k: "g", q: "Filter the output?", tech: "| grep", mono: false, choices: [opt("", "No filter", "Show every line.", "(none)"), opt("39=8", '| grep "39=8"   only rejects', "Show only rejected orders."), opt("v0", '| grep -v "35=0"   hide heartbeats', "Show everything except heartbeats.")] },
  ],
  defaults: { n: "", fo: "", g: "" },
  readState: { n: "3", fo: "f" },
  build: st => [tok("tail", "cmd", "Print the last lines."), ...(st.n ? [tok(st.n === "50" ? "-50" : `-n ${st.n}`, "global", `The last ${st.n} lines.`)] : []), ...(st.fo ? [tok("-" + st.fo, "action", st.fo === "f" ? "Follow: keep printing new lines." : "Follow by name, even after rotation.")] : []), tok("session.log", "path", "Today's FIX log."),
    ...(st.g ? [tok("|", "op", "Pipe the output into the next command."), tok(st.g === "39=8" ? 'grep "39=8"' : 'grep -v "35=0"', "test", st.g === "39=8" ? "Keep only rejects." : "Drop heartbeats.")] : [])],
  run: (st, sc) => {
    const k = Number(st.n || 10), first = SESSION_LOG.slice(-k);
    const filt = L => st.g === "39=8" ? L.filter(l => l.includes("39=8")) : st.g === "v0" ? L.filter(l => !l.includes("35=0")) : L;
    let out = filt(first);
    if (!st.fo) return { out: out.join("\n"), meaning: `The last ${Math.min(k, SESSION_LOG.length)} lines, then tail exits. The newest message is at the bottom.${st.g ? " grep filtered them." : ""}` };
    let more = [], meaning;
    if (sc === "live") { more = filt(LIVE); meaning = "tail printed the last lines, then <b>kept running</b>: the later lines (from 09:31:40) arrived while you watched. Press <b>Ctrl+C</b> to stop."; }
    else if (st.fo === "F") { more = ["tail: 'session.log' has been replaced;  following new file", ...filt(LIVE)]; meaning = "The log was rotated. With <code>-F</code>, tail noticed and <b>switched to the new session.log</b>, so you keep seeing new messages."; }
    else meaning = "<b>Nothing new appears</b>, although the session is trading: the log was rotated and <code>-f</code> keeps watching the old, renamed file. Use <code>tail -F</code>.";
    if (st.g === "39=8") meaning += sc === "live" || st.fo === "F" ? " The filter shows only rejects: the new reject for ORD4 (58=Symbol not permitted) popped up live." : "";
    return { out: [...out, ...more, "^C"].join("\n"), meaning };
  },
  lessons: [
    { id: "last", level: "Beginner", title: "The latest messages",
      explain: `<p><code>tail -50 session.log</code> shows the last 50 messages: what happened just now. The newest is at the bottom.</p>`,
      example: { cmd: "tail -50 session.log", why: "The last 50 lines." },
      exercise: { task: "Show the <b>last 3 lines</b> of session.log.", hint: "-n 3, no follow.", solution: { n: "3", fo: "", g: "" } },
      mcq: { q: "Where is the newest message in tail's output?", answer: 0, why: "Logs are written top to bottom, so the newest line is last.", options: ["At the bottom", "At the top", "In the middle", "It depends on the file"] } },
    { id: "follow", level: "Beginner", title: "Watch live traffic: -f and -F",
      explain: `<p><code>tail -f session.log</code> prints new lines as the engine writes them. Logs are usually <b>rotated</b> at night (renamed, and a new file created). <code>-f</code> keeps following the old renamed file and goes silent; <code>-F</code> follows the <i>name</i> and switches to the new file. Use <code>-F</code> for long watches.</p>
        <p>Pipe it through grep to watch only what matters: <code>tail -f session.log | grep "39=8"</code>.</p>`,
      example: { cmd: 'tail -F session.log | grep "39=8"', why: "Watch for rejects live, even across log rotation." },
      exercise: { task: "Watch session.log live, <b>surviving log rotation</b>, showing <b>only rejected orders</b>.", hint: '-F and | grep "39=8".', solution: { fo: "F", g: "39=8" } },
      mcq: { q: "You run <code>tail -f session.log</code> and output stops at midnight, although trading continues. Why?", answer: 2, why: "The log rotated; -f follows the old file. Use -F.", options: ["The disk is full", "The session logged out", "The log rotated and -f is still watching the old file", "tail has a time limit"] } },
  ],
  refExamples: [["<code>tail -50 session.log</code>", "Last 50 lines"], ["<code>tail -f session.log</code>", "Follow live"], ["<code>tail -F session.log</code>", "Follow, even after rotation"], ['<code>tail -f session.log | grep "39=8"</code>', "Watch only rejects"]],
});

/* ------------------------------------------------ zcat */
sysCommand({
  id: "zcat", name: "zcat", title: "Read compressed logs", level: "Beginner",
  summary: "zcat prints the content of a .gz file without unpacking it on disk. Rotated FIX logs are usually gzipped.",
  outcomes: ["Read a rotated .gz log", "Pipe it to head or grep", "Recognise 'not in gzip format'"],
  how: `<p>Old logs are compressed (<code>session.log.1.gz</code>) to save space. <code>zcat</code> decompresses to the screen only, leaving the file untouched, so it's safe on production. Combine it with head, grep or less: <code>zcat file.gz | less</code>.</p>`,
  syntax: [C("zcat", "The command."), S("path", "file.gz", "The compressed file."), S("op", "[| command]", "Optional: pipe into another command.")],
  controls: [{ k: "f", q: "Which file?", tech: "file", choices: [opt("session.log.1.gz", "session.log.1.gz", "Yesterday's log, compressed."), opt("session.log", "session.log", "Today's log, which is not compressed.")] },
    { k: "pipe", q: "Then what?", tech: "| command", mono: false, choices: [opt("", "Print everything", "No pipe.", "(none)"), opt("head", "| head -3", "Only the first 3 lines."), opt("grep", '| grep "35=3"', "Only session-level rejects (35=3).")] }],
  defaults: { f: "session.log.1.gz", pipe: "" },
  build: st => [tok("zcat", "cmd", "Print a compressed file."), tok(st.f, "path", "The file."), ...(st.pipe ? [tok("|", "op", "Pipe into the next command."), tok(st.pipe === "head" ? "head -3" : 'grep "35=3"', "test", st.pipe === "head" ? "First 3 lines." : "Session-level rejects.")] : [])],
  run: st => {
    if (st.f === "session.log") return { out: "gzip: session.log: not in gzip format", meaning: "<b>not in gzip format</b>: the file isn't compressed. Use <code>cat</code>, <code>less</code> or <code>grep</code> instead." };
    const L = st.pipe === "head" ? YESTERDAY_LOG.slice(0, 3) : st.pipe === "grep" ? YESTERDAY_LOG.filter(l => l.includes("35=3")) : YESTERDAY_LOG;
    return { out: L.join("\n"), meaning: st.pipe === "grep" ? "Yesterday's only session-level Reject (35=3): tag 45 points at the rejected message's sequence number, 373=1 means Required tag missing." : "Yesterday's log, decompressed on the fly. The .gz file on disk is unchanged." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Read yesterday's log",
    explain: `<p><code>zcat session.log.1.gz | less</code> lets you browse a compressed log. To search it, use <code>zgrep</code> or <code>zcat file.gz | grep ...</code>.</p>`,
    example: { cmd: "zcat session.log.1.gz | head -3", why: "The first lines of yesterday's log." },
    exercise: { task: "Find <b>session-level rejects</b> (35=3) in yesterday's compressed log.", hint: 'Pipe into grep "35=3".', solution: { f: "session.log.1.gz", pipe: "grep" } },
    mcq: { q: "Does <code>zcat file.gz</code> decompress the file on disk?", answer: 1, why: "zcat only writes the decompressed data to the screen.", options: ["Yes, it replaces file.gz with file", "No, it only prints the content", "Yes, but it keeps both", "Only with sudo"] } }],
});

/* ------------------------------------------------ zgrep */
sysCommand({
  id: "zgrep", name: "zgrep", title: "Search compressed logs", level: "Beginner",
  summary: "zgrep is grep for .gz files: it searches compressed logs directly, with the usual grep options.",
  outcomes: ["Search rotated logs", "Search several days at once", "Count with -c"],
  how: `<p>zgrep decompresses on the fly and runs grep. It accepts the usual options (<code>-i</code>, <code>-n</code>, <code>-c</code>, <code>-v</code>). With a wildcard, it searches several days at once and prefixes each line with the file name.</p>`,
  syntax: [C("zgrep", "The command."), S("global", "[-i] [-n] [-c]", "The usual grep options."), S("test", "pattern", "What to look for."), S("path", "file.gz…", "The compressed file(s).")],
  controls: [{ k: "p", q: "What are you looking for?", tech: "pattern", choices: [opt("35=5", '"35=5"   Logout', "Logout messages."), opt("35=3", '"35=3"   session-level Reject', "Session-level rejects."), opt("35=D", '"35=D"   New Order Single', "Orders.")] },
    { k: "f", q: "Which files?", tech: "file", choices: [opt("session.log.1.gz", "session.log.1.gz", "Yesterday."), opt("session.log.*.gz", "session.log.*.gz", "Every rotated log: yesterday and the day before.")] },
    tg("n", "-n", "Show line numbers", "Prefix each line with its line number."), tg("c", "-c", "Only count", "Count matching lines per file.")],
  defaults: { p: "35=5", f: "session.log.1.gz", n: false, c: false },
  build: st => [tok("zgrep", "cmd", "grep inside compressed files."), ...flagTok(st, [["n", "n", "line numbers"], ["c", "c", "count"]]), tok(`"${st.p}"`, "test", "The pattern."), tok(st.f, "path", st.f.includes("*") ? "A wildcard: every matching file." : "The compressed file.")],
  run: st => {
    const files = (st.f.includes("*") ? ["session.log.1.gz", "session.log.2.gz"] : [st.f]).map(name => ({ name, lines: GZ[name] }));
    const out = grepRun(files, st.p, { n: st.n, c: st.c, H: files.length > 1 }).join("\n");
    return { out, meaning: !out ? "No match." : st.c ? "The number of matching lines" + (files.length > 1 ? " in each file." : ".") : files.length > 1 ? "Matches from both days; each line starts with the file name." : st.p === "35=3" ? "Yesterday's session-level Reject: 45=3 is the RefSeqNum and 373=1 the reason (Required tag missing)." : "The matching lines from the compressed log." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Search past days",
    explain: `<p><code>zgrep "35=5" session.log.1.gz</code> finds yesterday's Logouts without unpacking the file. Use a wildcard to search every rotated log: <code>zgrep -c "35=5" session.log.*.gz</code>.</p>`,
    example: { cmd: 'zgrep "35=5" session.log.1.gz', why: "Yesterday's Logout messages." },
    exercise: { task: "<b>Count</b> Logout messages in <b>every rotated log</b>.", hint: "The wildcard and -c.", solution: { p: "35=5", f: "session.log.*.gz", c: true } },
    mcq: { q: "What is <code>zgrep</code>?", answer: 3, why: "It runs grep over decompressed content.", options: ["A faster grep", "grep with colours", "A tool to compress search results", "grep for gzip-compressed files"] } }],
});
})();
