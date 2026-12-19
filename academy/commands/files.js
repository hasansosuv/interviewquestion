/* File and directory commands from RA-linux-commands.md (sections 1 and 2). */
(() => {
const C = (cmd, desc) => ({ cat: "cmd", text: cmd, desc });
const S = (cat, text, desc) => ({ cat, text, desc });

/* ------------------------------------------------ ls */
const LS_PATHS = [
  opt("", "(current directory)", "No path: list the directory you are in, /var/log/fix.", "(no path)"),
  opt("/opt/fix/config", "/opt/fix/config", "The FIX session configuration files."),
  opt("/opt/fix/store", "/opt/fix/store", "The FIX engine's message store: sequence numbers and stored messages."),
];
function lsRun(st) {
  const dir = st.path || "/var/log/fix";
  let ents = childrenOf(dir).map(e => ({ ...e, name: baseName(e.path) }));
  const byName = (a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase());
  ents.sort(byName);
  if (st.t) ents.sort((a, b) => a.age - b.age);
  if (st.S) ents.sort((a, b) => b.size - a.size);
  if (st.r) ents.reverse();
  if (st.a) ents = [{ ...byPath[dir], name: "." }, { ...byPath[parentOf(dir)], name: ".." }, ...ents];
  if (!st.l) return ents.map(e => e.name).join("  ");
  const nlink = e => e.type === "d" ? 2 + childrenOf(e.path).filter(x => x.type === "d").length : 1;
  const size = e => st.h ? human(e.size) : String(e.size);
  const total = ents.filter(e => !["l", "s"].includes(e.type)).reduce((n, e) => n + Math.ceil(e.size / 4096) * 4, 0);
  const w = Math.max(...ents.map(e => size(e).length));
  return [`total ${st.h ? human(total * 1024) : total}`, ...ents.map(e =>
    `${permString(e)} ${pad(nlink(e), 2)} ${padR(e.owner, 4)} ${padR(e.group, 4)} ${pad(size(e), w)} ${lsDate(e.age)} ${e.name}${e.target ? " -> " + e.target : ""}`)].join("\n");
}
sysCommand({
  id: "ls", name: "ls", title: "List files and folders", level: "Beginner",
  summary: "ls lists what is in a directory. With options it shows sizes, owners, permissions and dates, sorted the way you need.",
  outcomes: ["Read the long listing (-l)", "Find the newest log with -ltr", "Show readable sizes (-h)", "Sort by size (-S)"],
  how: `<p>ls (list) shows the contents of a directory. On its own it prints just the names. The options you will use every day are <code>-l</code> (details), <code>-t</code> (newest first), <code>-r</code> (reverse) and <code>-h</code> (sizes in K, M, G).</p>`,
  syntax: [C("ls", "The command."), S("global", "[-ltrhSa]", "Options: <code>-l</code> long listing, <code>-t</code> sort by time, <code>-r</code> reverse, <code>-h</code> human sizes, <code>-S</code> sort by size, <code>-a</code> show hidden entries."), S("path", "[directory]", "What to list. Default: the current directory.")],
  toggleQ: "Which options do you want?",
  controls: [
    { k: "path", q: "Which directory?", tech: "directory", choices: LS_PATHS },
    tg("l", "-l", "Long listing (details)", "Show permissions, owner, size and date for each entry."),
    tg("t", "-t", "Sort by time, newest first", "Sort by modification time instead of by name."),
    tg("r", "-r", "Reverse the order", "Reverse the sort. With <code>-t</code>, the newest file ends up at the bottom, right above your prompt."),
    tg("h", "-h", "Human-readable sizes", "Print sizes as 2.4M or 1.3G instead of bytes. Only matters with <code>-l</code>."),
    tg("S", "-S", "Sort by size, largest first", "Sort by file size. Good for finding what fills a disk."),
    tg("a", "-a", "Show hidden entries", "Include names starting with a dot, and the . (this directory) and .. (parent) entries."),
  ],
  defaults: { path: "", l: false, t: false, r: false, h: false, S: false, a: false },
  build: st => [tok("ls", "cmd", "List directory contents."), ...flagTok(st, [["l", "l", "long listing"], ["t", "t", "sort by time, newest first"], ["r", "r", "reverse the order"], ["h", "h", "human-readable sizes"], ["S", "S", "sort by size"], ["a", "a", "show hidden entries"]]),
    ...(st.path ? [tok(st.path, "path", "The directory to list.")] : [])],
  run: st => ({ out: lsRun(st), meaning: st.l
    ? `Each line is: <b>permissions</b>, link count, <b>owner</b>, <b>group</b>, <b>size</b>${st.h ? "" : " (in bytes: add <code>-h</code> to read it easily)"}, <b>last modified</b>, <b>name</b>. A line starting with <code>d</code> is a directory, <code>l</code> a symbolic link (the arrow shows its target), <code>s</code> a socket.${st.t ? (st.r ? " With <code>-tr</code> the newest file is at the bottom." : " With <code>-t</code> the newest file is at the top.") : ""}`
    : "Only the names. Add <code>-l</code> to see sizes, owners, permissions and dates." }),
  lessons: [
    { id: "long", level: "Beginner", title: "Read the long listing",
      explain: `<p><code>ls -l</code> prints one line per file:</p><pre class="term small-term">-rw-r--r--  1 fix fix 2516582 Dec 19 09:55 session.log</pre>
        <ul><li><b>-rw-r--r--</b>: the type (<code>-</code> file, <code>d</code> directory, <code>l</code> link) and the permissions.</li><li><b>fix fix</b>: the owner and the group.</li><li><b>2516582</b>: the size in bytes.</li><li><b>Dec 19 09:55</b>: when it was last changed.</li></ul>`,
      example: { cmd: "ls -l /opt/fix/config", why: "Who owns the config files, and who may read them?" },
      exercise: { task: "Show the <b>details</b> of the files in <b>/opt/fix/config</b>.", hint: "Pick the directory and switch on -l.", solution: { path: "/opt/fix/config", l: true, t: false, r: false, h: false, S: false, a: false } },
      mcq: { q: "A line in <code>ls -l</code> starts with <code>d</code>. What is it?", answer: 1, why: "The first character is the type: <code>d</code> directory, <code>-</code> regular file, <code>l</code> symbolic link.", options: ["A deleted file", "A directory", "A file you can't read", "A compressed file"] } },
    { id: "ltr", level: "Beginner", title: "Find the newest log: ls -ltr",
      explain: `<p>The classic support command is <code>ls -ltr</code>: long listing, sorted by time, <b>reversed</b>. The most recently changed file is printed last, right above your prompt, so you see it without scrolling.</p><p>Add <code>-h</code> to read the sizes easily: <code>ls -ltrh</code>.</p>`,
      example: { cmd: "ls -ltrh /var/log/fix/", why: "Newest file at the bottom, readable sizes." },
      exercise: { task: "List the current directory with details, <b>newest file at the bottom</b>, and <b>human-readable</b> sizes.", hint: "-l, -t, -r and -h.", solution: { path: "", l: true, t: true, r: true, h: true, S: false, a: false } },
      mcq: { q: "Why add <code>-r</code> to <code>ls -lt</code>?", answer: 2, why: "<code>-t</code> puts the newest first (at the top). <code>-r</code> reverses it, so the newest is at the bottom, next to your prompt.", options: ["To list folders recursively", "To show hidden files", "To put the newest file at the bottom", "To show sizes in MB"] } },
    { id: "size", level: "Beginner", title: "Sort by size",
      explain: `<p>When a disk fills up, <code>ls -lhS</code> lists the biggest files first. Here it quickly shows the 1.3 GB <code>session.log.old</code>.</p>`,
      example: { cmd: "ls -lhS", why: "Largest files first, readable sizes." },
      exercise: { task: "In the current directory, list files with details and readable sizes, <b>largest first</b>.", hint: "-l, -h and -S.", solution: { path: "", l: true, h: true, S: true, t: false, r: false, a: false } },
      mcq: { q: "What does <code>-h</code> change?", answer: 0, why: "<code>-h</code> prints sizes like 2.4M or 1.3G instead of a long number of bytes.", options: ["Sizes are shown as K, M and G", "Hidden files are shown", "Help is printed", "Files are sorted by size"] } },
  ],
  challenges: [
    { title: "What changed in the store?", level: "Beginner", task: "List <b>/opt/fix/store</b> with details, <b>newest at the bottom</b>.", hint: "-ltr and the store directory.", solution: { path: "/opt/fix/store", l: true, t: true, r: true, h: false, S: false, a: false } },
    { title: "Every entry, even hidden ones", level: "Intermediate", task: "Show <b>all</b> entries of the current directory, including <code>.</code> and <code>..</code>, with details and readable sizes.", hint: "-l, -a and -h.", solution: { path: "", l: true, a: true, h: true, t: false, r: false, S: false } },
  ],
  refExamples: [["<code>ls -ltr /var/log/fix/</code>", "Newest file at the bottom"], ["<code>ls -lh</code>", "Readable sizes"], ["<code>ls -lhS</code>", "Largest files first"], ["<code>ls -la</code>", "Include hidden files"]],
});

/* ------------------------------------------------ cd */
const CD_SITS = [
  { id: "home", label: "You are in your home directory (/home/fix)", desc: "You just logged in. The previous directory was /var/log/fix." },
  { id: "logs", label: "You are in /var/log/fix", desc: "The previous directory was /opt/fix/config." },
  { id: "config", label: "You are in /opt/fix/config", desc: "The previous directory was /var/log/fix." },
];
const CD_START = { home: "/home/fix", logs: "/var/log/fix", config: "/opt/fix/config" };
const CD_OLD = { home: "/var/log/fix", logs: "/opt/fix/config", config: "/var/log/fix" };
const showDir = d => d === "/home/fix" ? "~" : d;
function cdTarget(st) {
  const from = CD_START[st.sc];
  switch (st.to) {
    case "/var/log/fix": return { dir: "/var/log/fix" };
    case "": case "~": return { dir: "/home/fix" };
    case "..": return { dir: from === "/home/fix" ? "/home" : parentOf(from) };
    case "-": return { dir: CD_OLD[st.sc], print: true };
    case "archive": return from === "/var/log/fix" ? { dir: "/var/log/fix/archive" } : { err: "bash: cd: archive: No such file or directory" };
    case "/var/log/fix/session.log": return { err: "bash: cd: /var/log/fix/session.log: Not a directory" };
  }
}
sysCommand({
  id: "cd", name: "cd", title: "Move between directories", level: "Beginner",
  summary: "cd (change directory) moves you to another folder. Absolute paths start with /, relative paths start from where you are.",
  outcomes: ["Use absolute and relative paths", "Go up with ..", "Go home with ~", "Jump back with cd -"],
  how: `<p>cd changes your current directory. It prints nothing when it works: your prompt changes instead. An <b>absolute</b> path starts with <code>/</code> and works from anywhere. A <b>relative</b> path (like <code>archive</code> or <code>..</code>) starts from where you are now.</p>`,
  syntax: [C("cd", "The command (a shell built-in)."), S("path", "[directory]", "Where to go. Nothing or <code>~</code>: your home. <code>..</code>: one level up. <code>-</code>: the previous directory.")],
  situations: CD_SITS, situationQ: "Where are you now?", situationHelp: "Relative paths depend on where you start. Pick a starting directory.", autoRead: false,
  cwdOf: st => showDir(CD_START[st.sc]),
  controls: [{ k: "to", q: "Where do you want to go?", tech: "directory", choices: [
    opt("/var/log/fix", "/var/log/fix", "An absolute path: starts with /, works from anywhere."),
    opt("..", "..", "One level up: the parent directory."),
    opt("archive", "archive", "A relative path: the folder named archive inside the current directory."),
    opt("~", "~", "Your home directory (/home/fix). Plain <code>cd</code> does the same."),
    opt("-", "-", "Back to the previous directory, like the back button in a browser. cd prints where it took you."),
    opt("/var/log/fix/session.log", "/var/log/fix/session.log", "A file, not a directory: you can't cd into it.")] }],
  defaults: { to: "/var/log/fix" },
  build: st => [tok("cd", "cmd", "Change the current directory."), tok(st.to, "path", { "..": "The parent directory.", "~": "Your home directory.", "-": "The previous directory.", archive: "A relative path, from the current directory." }[st.to] || "An absolute path.")],
  run: st => {
    const r = cdTarget(st);
    if (r.err) return { out: r.err, meaning: "cd failed and you stay where you are. Check the path with <code>ls</code>: relative paths only work from the right starting directory." };
    return { out: `${r.print ? r.dir + "\n" : ""}fix@${NET.host}:${showDir(r.dir)}$ pwd\n${r.dir}`,
      meaning: `You are now in <b>${r.dir}</b>. cd itself prints nothing${r.print ? " (except <code>cd -</code>, which prints where it took you)" : ""}; the prompt shows the new directory, and <code>pwd</code> confirms it.` };
  },
  lessons: [{ id: "paths", level: "Beginner", title: "Absolute and relative paths",
    explain: `<ul><li><code>cd /var/log/fix</code>: absolute, works from anywhere.</li><li><code>cd archive</code>: relative, only works if <code>archive</code> is inside the current directory.</li><li><code>cd ..</code>: up one level. <code>cd ~</code> or just <code>cd</code>: home. <code>cd -</code>: back to where you were.</li></ul>`,
    example: { cmd: "cd /var/log/fix", why: "Go to the FIX logs from anywhere." },
    exercise: { task: "You are in /opt/fix/config. Go <b>back to the previous directory</b>.", hint: "The previous directory is a single dash.", solution: { to: "-" }, },
    preset: { sc: "config" },
    mcq: { q: "You are in <code>/var/log/fix</code>. Where does <code>cd ..</code> take you?", answer: 1, why: "<code>..</code> is the parent: one level up.", options: ["/", "/var/log", "/home/fix", "/var/log/fix/archive"] } }],
  challenges: [
    { title: "Into the archive", task: "You are in /var/log/fix. Go into its <b>archive</b> folder with a relative path.", hint: "Just the folder name.", solution: { to: "archive" }, preset: { sc: "logs" } },
    { title: "Home again", task: "Go to your <b>home</b> directory.", hint: "The tilde.", solution: { to: "~" } },
  ],
  refExamples: [["<code>cd /var/log/fix/</code>", "Go to the FIX logs"], ["<code>cd ..</code>", "Up one level"], ["<code>cd -</code>", "Back to the previous directory"], ["<code>cd</code> or <code>cd ~</code>", "Home"]],
});

/* ------------------------------------------------ pwd */
sysCommand({
  id: "pwd", name: "pwd", title: "Show where you are", level: "Beginner",
  summary: "pwd (print working directory) shows the full path of the directory you are in.",
  outcomes: ["Check your current directory", "See through symbolic links with -P"],
  how: `<p>pwd prints the absolute path of your current directory. Use it before running anything that uses relative paths, like <code>rm *.tmp</code>.</p>`,
  syntax: [C("pwd", "The command."), S("global", "[-P]", "<code>-P</code>: print the physical path, with symbolic links resolved.")],
  situations: [
    { id: "logs", label: "You are in /var/log/fix", desc: "A normal directory." },
    { id: "link", label: "You are in /opt/ra-hub/current", desc: "current is a symbolic link to the deployed release, /opt/ra-hub/releases/4.2.1." }],
  situationQ: "Where are you now?", situationHelp: "Pick where you are.", autoRead: false,
  cwdOf: st => st.sc === "link" ? "/opt/ra-hub/current" : "/var/log/fix",
  controls: [tg("P", "-P", "Resolve symbolic links", "Print the real (physical) directory instead of the path through the link.")],
  defaults: { P: false },
  build: st => [tok("pwd", "cmd", "Print the current directory."), ...(st.P ? [tok("-P", "global", "Physical path: resolve symbolic links.")] : [])],
  run: st => st.sc === "link"
    ? (st.P ? { out: "/opt/ra-hub/releases/4.2.1", meaning: "With <code>-P</code> you see the <b>real</b> directory: the deployed release is <b>4.2.1</b>." }
            : { out: "/opt/ra-hub/current", meaning: "The path you used to get here. <code>current</code> is a link: add <code>-P</code> to see which release it points to." })
    : { out: "/var/log/fix", meaning: "You are in /var/log/fix. No links are involved, so <code>-P</code> prints the same." },
  lessons: [{ id: "use", level: "Beginner", title: "Where am I?",
    explain: `<p>Run <code>pwd</code> before any command that uses relative paths. Deployments often use a <code>current</code> link to the live release; <code>pwd -P</code> shows the real directory behind it.</p>`,
    example: { cmd: "pwd -P", why: "Which release directory is current really?" },
    preset: { sc: "link" },
    exercise: { task: "You are in /opt/ra-hub/current. Find out which <b>release</b> directory it really is.", hint: "The physical path option.", solution: { P: true } },
    mcq: { q: "Why run <code>pwd</code> before <code>rm *.log</code>?", answer: 0, why: "<code>*.log</code> is relative to the current directory. Being in the wrong place deletes the wrong files.", options: ["To be sure which directory's files will be deleted", "It makes rm faster", "rm needs the output of pwd", "To see hidden files"] } }],
});

/* ------------------------------------------------ mkdir */
const MK_T = [
  opt("backup", "backup", "A new folder called backup inside the current directory."),
  opt("/opt/fix/backup/2026-12-19", "/opt/fix/backup/2026-12-19", "A dated folder inside /opt/fix/backup, which may not exist yet."),
  opt("archive", "archive", "A folder that already exists."),
  opt("/var/log/newapp", "/var/log/newapp", "In /var/log, which belongs to root."),
];
sysCommand({
  id: "mkdir", name: "mkdir", title: "Create directories", level: "Beginner",
  summary: "mkdir creates directories. With -p it also creates missing parents and doesn't complain if the directory already exists.",
  outcomes: ["Create a directory", "Create a whole path with -p", "Read File exists and Permission denied"],
  how: `<p>mkdir (make directory) creates a new folder. <code>-p</code> creates every missing parent along the way and is silent if the folder already exists: ideal in scripts. <code>-v</code> prints each folder it creates.</p>`,
  syntax: [C("mkdir", "The command."), S("global", "[-p] [-v]", "<code>-p</code>: create parents, no error if it exists. <code>-v</code>: print what was created."), S("path", "directory", "The folder to create.")],
  situations: [
    { id: "new", label: "backup and /opt/fix/backup don't exist yet", desc: "A fresh server." },
    { id: "exists", label: "backup and /opt/fix/backup already exist", desc: "Someone created them earlier." }],
  controls: [{ k: "dir", q: "Which directory do you want to create?", tech: "directory", choices: MK_T },
    tg("p", "-p", "Create parents as needed", "Create every missing directory in the path, and don't fail if it already exists."),
    tg("v", "-v", "Print each directory created", "Verbose: say what was created.")],
  defaults: { dir: "backup", p: false, v: false },
  build: st => [tok("mkdir", "cmd", "Make directories."), ...flagTok(st, [["p", "p", "create parents, no error if it exists"], ["v", "v", "print each created directory"]]), tok(st.dir, "path", "The directory to create.")],
  run: (st, sc) => {
    const ex = sc === "exists", e = (why) => `mkdir: cannot create directory '${st.dir}': ${why}`;
    if (st.dir === "/var/log/newapp") return { out: e("Permission denied"), meaning: "<b>Permission denied</b>: /var/log belongs to root and you are user fix. Ask for it to be created with <code>sudo</code>." };
    if (st.dir === "archive" || (st.dir === "backup" && ex)) return st.p ? { out: "", meaning: "The directory already exists. With <code>-p</code>, mkdir says nothing and succeeds." } : { out: e("File exists"), meaning: "<b>File exists</b>: there is already something with that name. Nothing was changed. Use <code>-p</code> if that's fine." };
    if (st.dir === "backup") return { out: st.v ? "mkdir: created directory 'backup'" : "", meaning: "The folder <b>backup</b> was created inside /var/log/fix." };
    if (!ex && !st.p) return { out: e("No such file or directory"), meaning: "<b>No such file or directory</b>: the parent folder /opt/fix/backup doesn't exist. Add <code>-p</code> to create it too." };
    return { out: st.v ? (ex ? "" : "mkdir: created directory '/opt/fix/backup'\n") + "mkdir: created directory '/opt/fix/backup/2026-12-19'" : "", meaning: ex ? "The dated folder was created inside the existing /opt/fix/backup." : "With <code>-p</code>, mkdir created <b>both</b> /opt/fix/backup and the dated folder inside it." };
  },
  readState: { dir: "/opt/fix/backup/2026-12-19" },
  lessons: [{ id: "use", level: "Beginner", title: "Create folders safely with -p",
    explain: `<p><code>mkdir backup</code> creates one folder. To create a nested path such as <code>/opt/fix/backup/2026-12-19</code> in one go, use <code>mkdir -p</code>. It's also silent when the folder exists, so a script can run it every day.</p>`,
    example: { cmd: "mkdir -p /opt/fix/backup/2026-12-19", why: "Create the dated backup folder and its parent." },
    exercise: { task: "Create <b>/opt/fix/backup/2026-12-19</b>, creating missing parents, and print each folder created.", hint: "-p and -v.", solution: { dir: "/opt/fix/backup/2026-12-19", p: true, v: true } },
    mcq: { q: "<code>mkdir /opt/fix/backup/2026-12-19</code> fails with <i>No such file or directory</i>. Why?", answer: 2, why: "Without <code>-p</code>, mkdir only creates the last folder; its parent must already exist.", options: ["You don't have permission", "The folder already exists", "The parent /opt/fix/backup doesn't exist", "Dates are not allowed in names"] } }],
  refExamples: [["<code>mkdir backup</code>", "Create a folder"], ["<code>mkdir -p /opt/fix/backup/2026-12-19</code>", "Create a path, parents included"]],
});

/* ------------------------------------------------ cp */
const CP_JOBS = [
  opt("log", "session.log  session.log.bak", "Copy a file to a new name (a quick backup).", "session.log session.log.bak"),
  opt("cfg", "/opt/fix/config/session.cfg  /tmp/", "Copy a file into another directory, keeping its name.", "/opt/fix/config/session.cfg /tmp/"),
  opt("dir", "/opt/fix/config  /tmp/config-backup", "Copy a whole directory. Needs -r.", "/opt/fix/config /tmp/config-backup"),
];
const CP_SRC = { log: ["session.log", "session.log.bak"], cfg: ["/opt/fix/config/session.cfg", "/tmp/"], dir: ["/opt/fix/config", "/tmp/config-backup"] };
const CFG_NAMES = ["client-ABC.cfg", "keystore.jks", "session.cfg", "session.cfg.bak", "truststore.jks"];
sysCommand({
  id: "cp", name: "cp", title: "Copy files and directories", level: "Beginner",
  summary: "cp copies files, or whole directories with -r. Use -i so you are asked before something is overwritten.",
  outcomes: ["Back up a file", "Copy a directory with -r", "Avoid overwriting with -i", "Keep timestamps with -p"],
  how: `<p>cp copies <i>source</i> to <i>destination</i>. If the destination is a directory, the copy keeps its name. If the destination file already exists, cp <b>overwrites it without asking</b>, unless you add <code>-i</code>.</p>`,
  syntax: [C("cp", "The command."), S("global", "[-r] [-p] [-i] [-v]", "<code>-r</code>: copy directories. <code>-p</code>: keep timestamps, owner and mode. <code>-i</code>: ask before overwriting. <code>-v</code>: print each copy."), S("path", "source destination", "What to copy, and where to.")],
  situations: [
    { id: "new", label: "The destination doesn't exist yet", desc: "Nothing will be overwritten." },
    { id: "exists", label: "The destination already exists", desc: "session.log.bak, /tmp/session.cfg and /tmp/config-backup are already there." }],
  safety: st => "caution",
  controls: [{ k: "job", q: "What do you want to copy?", tech: "source destination", choices: CP_JOBS },
    tg("r", "-r", "Copy directories (recursive)", "Copy a directory and everything inside it."),
    tg("p", "-p", "Keep timestamps and permissions", "Preserve the modification time, owner and mode. The copy then shows the original date in ls -l."),
    tg("i", "-i", "Ask before overwriting", "Interactive: if the destination exists, ask first."),
    tg("v", "-v", "Print each copy", "Verbose: show every file copied.")],
  defaults: { job: "log", r: false, p: false, i: false, v: false },
  build: st => [tok("cp", "cmd", "Copy."), ...flagTok(st, [["r", "r", "recursive (directories)"], ["p", "p", "preserve timestamps, owner and mode"], ["i", "i", "ask before overwriting"], ["v", "v", "print each copy"]]),
    tok(CP_SRC[st.job][0], "path", "The source."), tok(CP_SRC[st.job][1], "path", "The destination.")],
  run: (st, sc) => {
    const [src, dst] = CP_SRC[st.job], ex = sc === "exists";
    const keep = st.p ? " With <code>-p</code> the copy keeps the original timestamp." : " The copy gets the current time as its date (add <code>-p</code> to keep the original).";
    if (st.job === "dir") {
      if (!st.r) return { out: `cp: -r not specified; omitting directory '${src}'`, meaning: "Nothing was copied: cp skips directories unless you add <code>-r</code>." };
      const to = ex ? "/tmp/config-backup/config" : dst;
      return { out: st.v ? [`'${src}' -> '${to}'`, ...CFG_NAMES.map(n => `'${src}/${n}' -> '${to}/${n}'`)].join("\n") : "",
        meaning: (ex ? "Because /tmp/config-backup already existed, cp put the copy <b>inside</b> it, as /tmp/config-backup/config. Run it twice and you get nested copies." : "The whole config directory was copied to /tmp/config-backup.") + keep };
    }
    const to = st.job === "cfg" ? "/tmp/session.cfg" : dst;
    if (ex && st.i) return { out: `cp: overwrite '${to}'? `, meaning: "With <code>-i</code>, cp stops and asks before overwriting. Type <b>y</b> to overwrite or <b>n</b> to keep the existing file." };
    return { out: st.v ? `'${src}' -> '${to}'` : "", meaning: (ex ? "<b>Careful:</b> the destination already existed and cp <b>overwrote it without asking</b>. Use <code>-i</code> to be asked first." : `The copy <b>${to}</b> was created.`) + keep };
  },
  readState: { job: "log", i: true },
  lessons: [
    { id: "backup", level: "Beginner", title: "Back up a file before you change it",
      explain: `<p>Before editing a FIX config or trimming a log, take a copy: <code>cp session.cfg session.cfg.bak</code>. Add <code>-p</code> so the backup keeps the original date, and <code>-i</code> so you never overwrite an older backup by accident.</p>`,
      example: { cmd: "cp -pi session.log session.log.bak", why: "Keep the timestamp, ask before overwriting." },
      exercise: { task: "Back up <b>session.log</b> to session.log.bak, <b>keeping its timestamp</b> and <b>asking before overwriting</b>.", hint: "-p and -i.", solution: { job: "log", p: true, i: true, r: false } },
      mcq: { q: "session.log.bak already exists. What does <code>cp session.log session.log.bak</code> do?", answer: 1, why: "cp overwrites silently by default. <code>-i</code> makes it ask.", options: ["Refuses and prints an error", "Overwrites it without asking", "Creates session.log.bak.1", "Appends to it"] } },
    { id: "dir", level: "Beginner", title: "Copy a directory with -r",
      explain: `<p>cp skips directories unless you add <code>-r</code> (recursive). <code>cp -r /opt/fix/config /tmp/config-backup</code> copies the folder and everything in it.</p>`,
      example: { cmd: "cp -rv /opt/fix/config /tmp/config-backup", why: "Copy the whole config folder and list each file." },
      exercise: { task: "Copy the whole <b>/opt/fix/config</b> directory to /tmp/config-backup, printing each file copied.", hint: "The directory job, with -r and -v.", solution: { job: "dir", r: true, v: true } },
      mcq: { q: "cp prints <code>-r not specified; omitting directory</code>. What happened?", answer: 0, why: "Directories need <code>-r</code>.", options: ["Nothing was copied, because the source is a directory", "The directory was copied, without its files", "The disk is full", "Permission was denied"] } },
  ],
  refExamples: [["<code>cp session.log session.log.bak</code>", "Back up a file"], ["<code>cp -r config/ /tmp/config-backup</code>", "Copy a directory"], ["<code>cp -pi a b</code>", "Keep timestamps, ask before overwriting"]],
});

/* ------------------------------------------------ mv */
const MV_JOBS = [
  opt("rename", "session.log.old  session.log.20261209", "Rename a file in the same directory.", "session.log.old session.log.20261209"),
  opt("move", "session.log.old  archive/", "Move a file into another directory.", "session.log.old archive/"),
  opt("cfg", "/opt/fix/config/client-ABC.cfg  /opt/fix/config/client-ABC.cfg.disabled", "Rename a config file so the engine no longer loads it.", "client-ABC.cfg client-ABC.cfg.disabled"),
];
const MV_SRC = { rename: ["session.log.old", "session.log.20261209"], move: ["session.log.old", "archive/"], cfg: ["/opt/fix/config/client-ABC.cfg", "/opt/fix/config/client-ABC.cfg.disabled"] };
sysCommand({
  id: "mv", name: "mv", title: "Move or rename files", level: "Beginner",
  summary: "mv moves files to another directory, or renames them. Like cp, it overwrites an existing destination unless you add -i.",
  outcomes: ["Rename a file", "Move a file into a directory", "Avoid overwriting with -i"],
  how: `<p>mv renames <i>source</i> to <i>destination</i>. If the destination is a directory, the file is moved into it. Moving within the same disk is instant, whatever the file size.</p>`,
  syntax: [C("mv", "The command."), S("global", "[-i] [-v]", "<code>-i</code>: ask before overwriting. <code>-v</code>: print what was done."), S("path", "source destination", "What to move, and where to.")],
  situations: [
    { id: "new", label: "The destination name is free", desc: "Nothing will be overwritten." },
    { id: "exists", label: "The destination already exists", desc: "A file with the new name is already there." }],
  safety: "caution",
  controls: [{ k: "job", q: "What do you want to do?", tech: "source destination", choices: MV_JOBS },
    tg("i", "-i", "Ask before overwriting", "Interactive: if the destination exists, ask first."),
    tg("v", "-v", "Print what was done", "Verbose.")],
  defaults: { job: "rename", i: false, v: false },
  build: st => [tok("mv", "cmd", "Move or rename."), ...flagTok(st, [["i", "i", "ask before overwriting"], ["v", "v", "print what was done"]]),
    tok(MV_SRC[st.job][0], "path", "The source."), tok(MV_SRC[st.job][1], "path", st.job === "move" ? "A directory: the file goes inside it." : "The new name.")],
  run: (st, sc) => {
    const [src, dst0] = MV_SRC[st.job], dst = st.job === "move" ? "archive/session.log.old" : dst0;
    if (sc === "exists" && st.i) return { out: `mv: overwrite '${dst}'? `, meaning: "With <code>-i</code>, mv asks first. Answer <b>n</b> to keep both files." };
    return { out: st.v ? `renamed '${src}' -> '${dst}'` : "", meaning: sc === "exists" ? `<b>Careful:</b> ${dst} already existed and was <b>overwritten without asking</b>. Its old content is gone. Use <code>-i</code>.` : st.job === "cfg" ? "The config file was renamed. An engine that loads <code>*.cfg</code> will ignore it after a restart." : `Done: the file is now <b>${dst}</b>.` };
  },
  readState: { i: false },
  lessons: [{ id: "use", level: "Beginner", title: "Rename and move",
    explain: `<ul><li><code>mv old.log new.log</code>: rename.</li><li><code>mv session.log.old archive/</code>: move into a directory.</li></ul><p>mv overwrites an existing destination silently, so use <code>-i</code> when you are not sure.</p>`,
    example: { cmd: "mv -iv session.log.old archive/", why: "Move it, ask before overwriting, and report." },
    exercise: { task: "Move <b>session.log.old</b> into <b>archive/</b>, asking before overwriting and printing what was done.", hint: "The move job, with -i and -v.", solution: { job: "move", i: true, v: true } },
    mcq: { q: "Which command renames <code>old.log</code> to <code>new.log</code>?", answer: 3, why: "Linux has no rename-only command in everyday use: renaming is a move to a new name.", options: ["rename old.log", "cp -r old.log new.log", "ren old.log new.log", "mv old.log new.log"] } }],
  refExamples: [["<code>mv old.log new.log</code>", "Rename"], ["<code>mv file dir/</code>", "Move into a directory"], ["<code>mv -i a b</code>", "Ask before overwriting"]],
});

/* ------------------------------------------------ rm */
const RM_T = [
  opt("session.log.old", "session.log.old", "A 1.3 GB old log file."),
  opt("*.tmp", "*.tmp", "Every file ending in .tmp in the current directory (here: heartbeat.tmp)."),
  opt("archive", "archive", "A directory."),
  opt("/tmp/core.1234", "/tmp/core.1234", "A 2.1 GB core dump owned by root, in /tmp."),
];
sysCommand({
  id: "rm", name: "rm", title: "Delete files and directories", level: "Intermediate",
  summary: "rm deletes files, or directories with -r. There is no recycle bin: deleted data is gone.",
  outcomes: ["Delete a file", "Delete a directory with -r", "Ask first with -i", "Know what -f really does"],
  how: `<p>rm removes files <b>permanently</b>. Check with <code>ls</code> first, especially when using wildcards like <code>*.tmp</code>. <code>-r</code> removes directories and everything in them. <code>-f</code> never asks and hides "No such file" errors, so <code>rm -rf</code> is the most dangerous command on a server.</p>`,
  syntax: [C("rm", "The command."), S("global", "[-i] [-r] [-f] [-v]", "<code>-i</code>: ask for each file. <code>-r</code>: directories too. <code>-f</code>: force, never ask. <code>-v</code>: print each removal."), S("path", "file…", "What to delete.")],
  situations: [
    { id: "here", label: "The files are there", desc: "Everything listed exists." },
    { id: "gone", label: "Someone already deleted them", desc: "The files no longer exist." }],
  safety: "destructive",
  controls: [{ k: "t", q: "What do you want to delete?", tech: "file", choices: RM_T },
    tg("i", "-i", "Ask before each removal", "Interactive: confirm each file. The safest option."),
    tg("r", "-r", "Remove directories (recursive)", "Remove a directory and everything inside it."),
    tg("f", "-f", "Force: never ask, ignore missing files", "No questions and no error for missing files. Use with great care."),
    tg("v", "-v", "Print each removal", "Verbose.")],
  defaults: { t: "session.log.old", i: false, r: false, f: false, v: false },
  build: st => [tok("rm", "cmd", "Remove (permanently)."), ...flagTok(st, [["i", "i", "ask before each removal"], ["r", "r", "recursive (directories)"], ["f", "f", "force: never ask, ignore missing files"], ["v", "v", "print each removal"]]),
    tok(st.t, "path", st.t === "*.tmp" ? "A wildcard: the shell expands it to every matching file in the current directory." : "What to delete.")],
  run: (st, sc) => {
    const name = st.t === "*.tmp" ? "heartbeat.tmp" : st.t, isDir = st.t === "archive";
    const ask = st.i && !st.f;
    if (sc === "gone") return st.f ? { out: "", meaning: "Nothing to delete. With <code>-f</code>, rm stays silent about missing files, so you would not notice a typo either." }
      : { out: `rm: cannot remove '${st.t}': No such file or directory`, meaning: "<b>No such file or directory</b>: it is already gone (or the name or directory is wrong)." };
    if (isDir && !st.r) return { out: `rm: cannot remove 'archive': Is a directory`, meaning: "rm won't delete a directory unless you add <code>-r</code>. Nothing was removed." };
    if (st.t === "/tmp/core.1234") {
      if (!st.f) return { out: `rm: remove write-protected regular file '/tmp/core.1234'? `, meaning: "The file belongs to root and is write-protected, so rm asks first. Even if you answer y, it fails: in /tmp you may only delete your own files. Ask an admin (<code>sudo</code>)." };
      return { out: "rm: cannot remove '/tmp/core.1234': Operation not permitted", meaning: "<b>Operation not permitted</b>: /tmp has the sticky bit, so only the file's owner (root) can delete it. Use <code>sudo</code> if you are allowed to." };
    }
    if (ask) return { out: isDir ? "rm: remove directory 'archive'? " : `rm: remove regular ${name.endsWith(".tmp") ? "empty " : ""}file '${name}'? `, meaning: "With <code>-i</code>, rm asks for every file. Type <b>y</b> to delete or <b>n</b> to keep it." };
    return { out: st.v ? (isDir ? "removed directory 'archive'" : `removed '${name}'`) : "", meaning: `<b>${name}</b> was deleted permanently. There is no undo.` };
  },
  readState: { t: "session.log.old" },
  lessons: [
    { id: "use", level: "Intermediate", title: "Delete safely",
      explain: `<p>A safe routine: <b>1.</b> <code>pwd</code> to check where you are. <b>2.</b> <code>ls *.tmp</code> to see exactly what matches. <b>3.</b> <code>rm -i *.tmp</code> to confirm each file.</p>`,
      example: { cmd: "rm -i *.tmp", why: "Delete the temporary files, confirming each one." },
      exercise: { task: "Delete every <b>.tmp</b> file in the current directory, <b>asking for each one</b>.", hint: "The *.tmp wildcard with -i.", solution: { t: "*.tmp", i: true, r: false, f: false } },
      mcq: { q: "Why is <code>rm -rf</code> dangerous?", answer: 1, why: "<code>-r</code> deletes whole directory trees and <code>-f</code> removes every safety prompt and error.", options: ["It is slow on large directories", "It deletes whole directories without asking or warning", "It needs root", "It only moves files to a trash folder"] } },
    { id: "dir", level: "Intermediate", title: "Directories and permissions",
      explain: `<p>rm refuses directories without <code>-r</code>. It also can't delete files you don't own in <code>/tmp</code>: <i>Operation not permitted</i>. That's a permission problem, not a typo.</p>`,
      example: { cmd: "rm -rv archive", why: "Delete the archive directory and report what was removed." },
      exercise: { task: "Delete the <b>archive</b> directory and print what was removed.", hint: "-r and -v.", solution: { t: "archive", r: true, v: true, f: false, i: false } },
      mcq: { q: "<code>rm /tmp/core.1234</code> says <i>Operation not permitted</i>. Why?", answer: 2, why: "/tmp has the sticky bit: you may only delete files you own.", options: ["The file is in use", "The disk is read-only", "Only the owner (root) may delete it from /tmp", "Core files can't be deleted"] } },
  ],
  refExamples: [["<code>rm old.log</code>", "Delete a file"], ["<code>rm -i *.tmp</code>", "Delete, confirming each file"], ["<code>rm -r dir</code>", "Delete a directory"]],
});

/* ------------------------------------------------ touch */
const TOUCH_T = [opt("test.log", "test.log", "A file that does not exist yet."), opt("session.log", "session.log", "An existing 2.4 MB log file.")];
sysCommand({
  id: "touch", name: "touch", title: "Create an empty file or update its time", level: "Beginner",
  summary: "touch creates an empty file if it doesn't exist, or sets the modification time of an existing file to now.",
  outcomes: ["Create an empty file", "Update a timestamp", "Set a specific time with -d", "Don't create with -c"],
  how: `<p>touch updates a file's timestamp. If the file doesn't exist, touch creates it, empty. It never changes the content. It prints nothing; check the effect with <code>ls -l</code>.</p>`,
  syntax: [C("touch", "The command."), S("global", "[-c] [-d time]", "<code>-c</code>: don't create missing files. <code>-d</code>: use this time instead of now."), S("path", "file", "The file.")],
  safety: "caution",
  controls: [{ k: "f", q: "Which file?", tech: "file", choices: TOUCH_T },
    { k: "d", q: "Which time?", tech: "-d", mono: false, choices: [opt("", "Now", "No <code>-d</code>: use the current time.", "(no -d)"), opt("2026-12-18 09:00", '-d "2026-12-18 09:00"', "Set the time to yesterday 09:00. Handy for testing find -mtime or cleanup scripts.")] },
    tg("c", "-c", "Don't create missing files", "Only update existing files; skip names that don't exist.")],
  defaults: { f: "test.log", d: "", c: false },
  build: st => [tok("touch", "cmd", "Update the timestamp (create if missing)."), ...(st.c ? [tok("-c", "global", "Don't create missing files.")] : []), ...(st.d ? [tok(`-d "${st.d}"`, "global", "Use this time instead of now.")] : []), tok(st.f, "path", "The file.")],
  run: st => {
    const when = st.d ? "Dec 18 09:00" : "Dec 19 10:00";
    if (st.f === "test.log" && st.c) return { out: "", meaning: "With <code>-c</code>, touch skipped test.log because it doesn't exist. Nothing was created." };
    const ls = st.f === "test.log" ? `-rw-r--r-- 1 fix fix       0 ${when} test.log` : `-rw-r--r-- 1 fix fix 2516582 ${when} session.log`;
    return { out: "", meaning: `touch prints nothing. Afterwards, <code>ls -l ${st.f}</code> shows:<pre class="term small-term">${ls}</pre>${st.f === "test.log" ? "A new, empty (0 bytes) file." : "Same size and content, but the modification time changed."}` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Create files and set times",
    explain: `<p><code>touch test.log</code> creates an empty file: useful to test permissions in a log folder. <code>touch -d "2026-12-18 09:00" test.log</code> sets an old timestamp, so you can test a cleanup command such as <code>find -mtime +0</code>.</p>`,
    example: { cmd: "touch test.log", why: "Create an empty file to check you can write here." },
    exercise: { task: "Create <b>test.log</b> with the timestamp <b>2026-12-18 09:00</b>.", hint: "Use -d.", solution: { f: "test.log", d: "2026-12-18 09:00", c: false } },
    mcq: { q: "What does <code>touch session.log</code> do to an existing log?", answer: 0, why: "touch only changes the timestamp of an existing file.", options: ["Updates its modification time; the content is unchanged", "Empties it", "Deletes it", "Opens it in an editor"] } }],
});

/* ------------------------------------------------ file */
const FILE_T = {
  "session.log": "session.log: ASCII text, with very long lines (305)",
  "session.log.1.gz": 'session.log.1.gz: gzip compressed data, was "session.log.1", last modified: Fri Dec 18 23:59:01 2026, from Unix',
  "current.log": "current.log: symbolic link to session.log",
  "/opt/fix/bin/start-fix.sh": "/opt/fix/bin/start-fix.sh: Bourne-Again shell script, ASCII text executable",
  "/opt/fix/config/keystore.jks": "/opt/fix/config/keystore.jks: Java KeyStore",
  "/opt/fix/run/fix.sock": "/opt/fix/run/fix.sock: socket",
  "/tmp/core.1234": "/tmp/core.1234: ELF 64-bit LSB core file, x86-64, version 1 (SYSV), SVR4-style, from 'java -Xmx4g -jar /opt/ra-hub/ra-hub.jar'",
};
sysCommand({
  id: "file", name: "file", title: "Identify a file's type", level: "Beginner",
  summary: "file looks inside a file and tells you what it really is, whatever its name says.",
  outcomes: ["Check whether a log is text or compressed", "Spot links, sockets and scripts", "Identify core dumps"],
  how: `<p>Linux doesn't rely on file extensions. <code>file</code> reads the first bytes of a file and reports its real type: text, gzip, script, link, Java keystore, core dump and so on.</p>`,
  syntax: [C("file", "The command."), S("path", "file…", "One or more files.")],
  controls: [{ k: "f", q: "Which file?", tech: "file", choices: Object.keys(FILE_T).map(f => opt(f, f, ""))}],
  defaults: { f: "session.log" },
  build: st => [tok("file", "cmd", "Identify the file type."), tok(st.f, "path", "The file to check.")],
  run: st => ({ out: FILE_T[st.f], meaning: {
    "session.log": "Plain text: you can read it with cat, less or grep. FIX logs are text, with SOH characters between fields.",
    "session.log.1.gz": "gzip-compressed: read it with <code>zcat</code>, <code>zgrep</code> or <code>zless</code>, not cat.",
    "current.log": "A symbolic link (a shortcut): reading it reads session.log.",
    "/opt/fix/bin/start-fix.sh": "A bash script you can read and run.",
    "/opt/fix/config/keystore.jks": "A Java keystore, holding the TLS private key and certificate. Binary: inspect it with keytool, not cat.",
    "/opt/fix/run/fix.sock": "A Unix socket: a communication endpoint for a running process, not a file with content.",
    "/tmp/core.1234": "A <b>core dump</b>: the memory of the java process when it crashed. It's evidence for the developers, and it's big (2.1 GB).",
  }[st.f] }),
  lessons: [{ id: "use", level: "Beginner", title: "What kind of file is this?",
    explain: `<p>Before you <code>cat</code> an unknown file (and fill your terminal with garbage), run <code>file</code>. It tells you whether it's text, compressed, a link or binary.</p>`,
    example: { cmd: "file session.log.1.gz", why: "Is the rotated log compressed?" },
    exercise: { task: "Find out what <b>/tmp/core.1234</b> is.", hint: "Pick it in the list.", solution: { f: "/tmp/core.1234" } },
    mcq: { q: "<code>file</code> says <i>gzip compressed data</i>. How do you search it?", answer: 2, why: "zgrep searches compressed files directly.", options: ["grep", "cat | grep", "zgrep", "less -z"] } }],
});

/* ------------------------------------------------ locate */
const LOC = {
  "session.log": ["/var/log/fix/session.log", "/var/log/fix/session.log.1.gz", "/var/log/fix/session.log.2.gz", "/var/log/fix/session.log.old"],
  "*.cfg": ["/opt/fix/config/client-ABC.cfg", "/opt/fix/config/session.cfg"],
  "eod-report.py": ["/tmp/eod-report.py"],
};
sysCommand({
  id: "locate", name: "locate", title: "Find files by name, instantly", level: "Beginner",
  summary: "locate searches a pre-built database of file names, so it is much faster than find, but it can be out of date.",
  outcomes: ["Find files by name fast", "Understand substring matching", "Know when the database is stale", "Count with -c"],
  how: `<p>locate looks names up in a database that <code>updatedb</code> rebuilds once a day. That makes it instant, but files created since the last update are missing, and deleted ones may still be listed. A plain word matches anywhere in the path.</p>`,
  syntax: [C("locate", "The command."), S("global", "[-i] [-c]", "<code>-i</code>: ignore case. <code>-c</code>: only count matches."), S("test", "pattern", "Part of the name, or a wildcard pattern.")],
  situations: [
    { id: "ok", label: "The database is up to date", desc: "updatedb ran after the newest files were created." },
    { id: "stale", label: "The database is from last night", desc: "Files created this morning (like /tmp/eod-report.py) are not in it yet." }],
  controls: [{ k: "p", q: "What are you looking for?", tech: "pattern", choices: [
      opt("session.log", "session.log", "Every path containing session.log."), opt("*.cfg", '"*.cfg"', "A wildcard: paths ending in .cfg. Quote it so the shell doesn't expand it.", '"*.cfg"'), opt("eod-report.py", "eod-report.py", "A script someone created this morning.")] },
    tg("i", "-i", "Ignore case", "Match upper and lower case."), tg("c", "-c", "Only count", "Print the number of matches instead of the paths.")],
  defaults: { p: "session.log", i: false, c: false },
  build: st => [tok("locate", "cmd", "Search the file-name database."), ...flagTok(st, [["i", "i", "ignore case"], ["c", "c", "only count"]]), tok(st.p === "*.cfg" ? '"*.cfg"' : st.p, "test", "The name pattern.")],
  run: (st, sc) => {
    const hits = st.p === "eod-report.py" && sc === "stale" ? [] : LOC[st.p];
    if (st.c) return { out: String(hits.length), meaning: `${hits.length} matching paths.` };
    if (!hits.length) return { out: "", meaning: "No output: the file isn't in the database. It may have been created after the last <code>updatedb</code>. Run <code>sudo updatedb</code>, or search live with <code>find</code>." };
    return { out: hits.join("\n"), meaning: st.p === "session.log" ? "A plain word matches <b>anywhere</b> in the path, so you also get the rotated and old logs." : "The matching paths, from the database." };
  },
  readState: { p: "eod-report.py" },
  lessons: [{ id: "use", level: "Beginner", title: "locate vs find",
    explain: `<p><code>locate session.log</code> answers instantly from a database. <code>find</code> searches the disk live: slower, but always current, and it can filter by size, age and owner. If locate finds nothing for a file you know exists, the database is stale: run <code>sudo updatedb</code> or use find.</p>`,
    example: { cmd: "locate session.log", why: "Every path containing session.log." },
    exercise: { task: "Count how many paths contain <b>session.log</b>.", hint: "-c.", solution: { p: "session.log", c: true, i: false } },
    mcq: { q: "A file was created 5 minutes ago, but locate can't find it. Why?", answer: 1, why: "locate's database is rebuilt by updatedb, usually once a day.", options: ["locate only finds .log files", "The database hasn't been updated since the file was created", "The file is hidden", "You need -i"] } }],
});

/* ------------------------------------------------ which */
const WHICH = { java: ["/usr/local/bin/java", "/usr/bin/java"], python3: ["/usr/bin/python3"], tcpdump: ["/usr/sbin/tcpdump"], fixctl: [] };
const PATHV = "/home/fix/.local/bin:/home/fix/bin:/usr/local/bin:/usr/bin:/usr/local/sbin:/usr/sbin";
sysCommand({
  id: "which", name: "which", title: "Find which program will run", level: "Beginner",
  summary: "which shows the full path of the program the shell runs when you type its name.",
  outcomes: ["Find a program's location", "Spot several versions with -a", "Read a not-found message"],
  how: `<p>When you type <code>java</code>, the shell searches the directories in <code>$PATH</code>, in order, and runs the first match. <code>which java</code> shows which file that is. <code>-a</code> shows every match, which reveals duplicate installations.</p>`,
  syntax: [C("which", "The command."), S("global", "[-a]", "<code>-a</code>: show all matches in $PATH, not just the first."), S("path", "program", "The program name.")],
  controls: [{ k: "p", q: "Which program?", tech: "program", choices: Object.keys(WHICH).map(p => opt(p, p, p === "fixctl" ? "A tool that isn't installed." : "")) }, tg("a", "-a", "Show all matches", "List every matching file in $PATH.")],
  defaults: { p: "java", a: false },
  build: st => [tok("which", "cmd", "Show the full path of a command."), ...(st.a ? [tok("-a", "global", "All matches.")] : []), tok(st.p, "path", "The program to look for.")],
  run: st => {
    const r = WHICH[st.p];
    if (!r.length) return { out: `/usr/bin/which: no ${st.p} in (${PATHV})`, meaning: "Not found in any directory in $PATH: it isn't installed, or it lives somewhere not in your PATH." };
    const out = st.a ? r : [r[0]];
    return { out: out.join("\n"), meaning: out.length > 1 ? "<b>Two</b> java programs are in your PATH. The first one listed, <b>/usr/local/bin/java</b>, is the one that runs, because /usr/local/bin comes before /usr/bin in $PATH. A second copy usually means a second Java version: check with <code>java -version</code>." : `Typing <code>${st.p}</code> runs <b>${r[0]}</b>.${st.p === "java" ? " Add <code>-a</code> to check for other copies." : ""}` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Which java am I running?",
    explain: `<p>A FIX engine misbehaving after an upgrade may be running a different Java than you think. <code>which -a java</code> lists every java in your PATH; the first one wins.</p>`,
    example: { cmd: "which -a java", why: "Show every java the shell could run." },
    exercise: { task: "Show <b>every</b> java in your PATH.", hint: "-a.", solution: { p: "java", a: true } },
    mcq: { q: "<code>which</code> prints <i>no fixctl in (…)</i>. What does it mean?", answer: 3, why: "None of the PATH directories contains fixctl.", options: ["fixctl is running", "fixctl is broken", "You need sudo", "fixctl isn't in any directory in your PATH"] } }],
});

/* ------------------------------------------------ whereis */
const WHEREIS = {
  java: { b: ["/usr/bin/java", "/usr/lib/jvm/java-17-openjdk/bin/java"], m: ["/usr/share/man/man1/java.1.gz"] },
  tcpdump: { b: ["/usr/sbin/tcpdump"], m: ["/usr/share/man/man8/tcpdump.8.gz"] },
  fixctl: { b: [], m: [] },
};
sysCommand({
  id: "whereis", name: "whereis", title: "Find a program's binary and manual", level: "Beginner",
  summary: "whereis lists the binary, source and manual page locations of a command, searching standard system directories.",
  outcomes: ["Locate binaries and manuals", "Limit to binaries (-b) or manuals (-m)"],
  how: `<p>whereis searches the standard system locations (not your PATH) and prints every binary and manual page it finds for a name.</p>`,
  syntax: [C("whereis", "The command."), S("global", "[-b | -m]", "<code>-b</code>: binaries only. <code>-m</code>: manual pages only."), S("path", "name", "The command name.")],
  controls: [{ k: "p", q: "Which command?", tech: "name", choices: Object.keys(WHEREIS).map(p => opt(p, p, p === "fixctl" ? "Not installed." : "")) },
    { k: "only", q: "What should it list?", mono: false, choices: [opt("", "Everything", "Binaries, sources and manual pages.", "(none)"), opt("-b", "-b  binaries only", "Only the program files."), opt("-m", "-m  manual pages only", "Only the man pages.")] }],
  defaults: { p: "java", only: "" },
  build: st => [tok("whereis", "cmd", "Locate binary, source and manual."), ...(st.only ? [tok(st.only, "global", st.only === "-b" ? "Binaries only." : "Manual pages only.")] : []), tok(st.p, "path", "The name.")],
  run: st => {
    const w = WHEREIS[st.p], list = st.only === "-b" ? w.b : st.only === "-m" ? w.m : [...w.b, ...w.m];
    return { out: `${st.p}:${list.length ? " " + list.join(" ") : ""}`, meaning: list.length ? "The locations found. The <code>/usr/lib/jvm/...</code> path shows which JDK is installed." : "Only the name and a colon: nothing was found. The program isn't installed in the standard locations." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "whereis vs which",
    explain: `<p><code>which</code> answers "what runs when I type this?" (it follows your PATH). <code>whereis</code> answers "where are this program's files?", including manual pages and the real JDK directory.</p>`,
    example: { cmd: "whereis java", why: "Binaries and manual pages for java." },
    exercise: { task: "Show only the <b>binaries</b> for java.", hint: "-b.", solution: { p: "java", only: "-b" } },
    mcq: { q: "<code>whereis fixctl</code> prints just <code>fixctl:</code>. What does it mean?", answer: 0, why: "An empty list after the colon means nothing was found.", options: ["Nothing was found: it isn't installed", "It is installed in the current directory", "It is a shell built-in", "Permission denied"] } }],
});
})();
