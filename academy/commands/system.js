/* Transfer, disk, processes, services, system information, permissions and archives,
   from RA-linux-commands.md (sections 5, 6, 7, 9 and 11). */
(() => {
const C = (cmd, desc) => ({ cat: "cmd", text: cmd, desc });
const S = (cat, text, desc) => ({ cat, text, desc });
const RH = "rapid@10.10.1.20";
const table = (rows, right = []) => {
  const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i] ?? "").length)));
  return rows.map(r => r.map((c, i) => i === r.length - 1 ? c : right.includes(i) ? pad(c, w[i]) : padR(c, w[i])).join(" ")).join("\n");
};
const pick = ids => PROC_SITS.filter(s => ids.includes(s.id));

/* ======================= file transfer ======================= */
const XFER_SITS = [
  { id: "ok", label: "Everything works", desc: "SSH key login to the remote server works." },
  { id: "auth", label: "Login is refused", desc: "Our SSH key isn't authorised on the remote server, and the password is wrong." },
  { id: "down", label: "The remote server is unreachable", desc: "Port 22 on 10.10.1.20 doesn't answer (server down or firewall)." },
  { id: "nofile", label: "The remote file doesn't exist", desc: "The remote server has no /var/log/fix/session.log." },
];
const sshErr = sc => sc === "auth" ? `${RH}: Permission denied (publickey,password).` : sc === "down" ? "ssh: connect to host 10.10.1.20 port 22: Connection timed out" : null;
const sshMeaning = sc => sc === "auth" ? "<b>Permission denied</b>: the remote server refused the login. Check the user name, and that our public key is in the remote <code>~/.ssh/authorized_keys</code>." : "<b>Connection timed out</b>: nothing answers on port 22. The server is down or a firewall blocks SSH. Test with <code>nc -zv 10.10.1.20 22</code>.";
const bar = (name, size) => `${padR(name, 44)}100% ${pad(size, 6)}  41.2MB/s   00:00`;
const CFG = ["client-ABC.cfg", "keystore.jks", "session.cfg", "session.cfg.bak", "truststore.jks"];
const CFG_KB = ["1.5KB", "4.0KB", "2.1KB", "2.0KB", "3.0KB"];

sysCommand({
  id: "scp", name: "scp", title: "Copy files between servers", level: "Beginner",
  summary: "scp copies files over SSH: from your server to another one, or back. Remote paths are written user@host:path.",
  outcomes: ["Upload a file", "Download a file", "Copy a directory with -r", "Read SSH errors"],
  how: `<p>scp works like cp, but either side can be remote: <code>user@host:/path</code>. It uses SSH, so the same login (key or password) and port 22 apply. A trailing <code>.</code> means "here, in the current directory".</p>`,
  syntax: [C("scp", "The command."), S("global", "[-r] [-p]", "<code>-r</code>: directories. <code>-p</code>: keep timestamps."), S("path", "source destination", "Either can be remote: user@host:path.")],
  situations: XFER_SITS, situationQ: "What is happening?",
  controls: [{ k: "job", q: "What do you want to copy?", tech: "source destination", choices: [
      opt("up", `session.log  ${RH}:/tmp/`, "Upload our log to /tmp on the remote server.", `session.log ${RH}:/tmp/`),
      opt("down", `${RH}:/var/log/fix/session.log  .`, "Download their log into the current directory.", `${RH}:/var/log/fix/session.log .`),
      opt("dir", `/opt/fix/config  ${RH}:/tmp/`, "Upload a whole directory. Needs -r.", `/opt/fix/config ${RH}:/tmp/`)] },
    tg("r", "-r", "Copy directories (recursive)", "Copy a directory and its contents."), tg("p", "-p", "Keep timestamps and modes", "Preserve modification times and permissions.")],
  defaults: { job: "up", r: false, p: false },
  build: st => { const [a, b] = { up: ["session.log", `${RH}:/tmp/`], down: [`${RH}:/var/log/fix/session.log`, "."], dir: ["/opt/fix/config", `${RH}:/tmp/`] }[st.job];
    return [tok("scp", "cmd", "Secure copy over SSH."), ...flagTok(st, [["r", "r", "recursive"], ["p", "p", "preserve times and modes"]]), tok(a, "path", a.includes("@") ? "Remote source: user rapid on 10.10.1.20." : "Local source."), tok(b, "path", b === "." ? "Here: the current directory." : "Remote destination.")]; },
  run: (st, sc) => {
    if (st.job === "dir" && !st.r) return { out: "scp: local \"/opt/fix/config\" is not a regular file\nscp: failed to upload directory /opt/fix/config to /tmp/", meaning: "scp skips directories without <code>-r</code>. Nothing was copied." };
    if (sshErr(sc)) return { out: sshErr(sc) + "\nscp: Connection closed", meaning: sshMeaning(sc) };
    if (st.job === "down" && sc === "nofile") return { out: "scp: /var/log/fix/session.log: No such file or directory", meaning: "The login worked, but the remote file doesn't exist. Check the path with <code>ssh rapid@10.10.1.20 ls -l /var/log/fix/</code>." };
    if (st.job === "dir") return { out: CFG.map((f, i) => bar(f, CFG_KB[i])).join("\n"), meaning: "Every file in the directory was copied to /tmp/config on the remote server." };
    return { out: bar("session.log", "2458KB"), meaning: st.job === "down" ? "Their session.log is now in your current directory." : "Copied: 100% of 2.4 MB. It is now /tmp/session.log on 10.10.1.20." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Upload and download",
    explain: `<ul><li>Upload: <code>scp session.log rapid@10.10.1.20:/tmp/</code></li><li>Download: <code>scp rapid@10.10.1.20:/var/log/fix/session.log .</code></li><li>Directory: <code>scp -r config/ rapid@10.10.1.20:/tmp/</code></li></ul><p>Errors come from SSH: <i>Permission denied</i> is a login problem, <i>Connection timed out</i> a network one.</p>`,
    example: { cmd: "scp rapid@10.10.1.20:/var/log/fix/session.log .", why: "Fetch the counterparty-side log into the current directory." },
    exercise: { task: "<b>Download</b> session.log from 10.10.1.20 into the current directory, <b>keeping its timestamp</b>.", hint: "The download job, with -p.", solution: { job: "down", p: true, r: false } },
    mcq: { q: "scp says <i>Permission denied (publickey,password)</i>. What's wrong?", answer: 2, why: "The SSH login was refused: wrong user, key not authorised, or wrong password.", options: ["The file is read-only", "The disk is full", "The SSH login was refused", "Port 22 is blocked"] } }],
});

const RS_LIST = (slash) => slash ? ["./", ...CFG] : ["config/", ...CFG.map(f => "config/" + f)];
sysCommand({
  id: "rsync", name: "rsync", title: "Synchronise files efficiently", level: "Intermediate",
  summary: "rsync copies only what changed, so a second run is almost instant. -a keeps permissions and times; -n shows what would happen first.",
  outcomes: ["Sync a directory with -a", "Preview with -n (dry run)", "Understand the trailing slash", "Read rsync's summary"],
  how: `<p>rsync compares source and destination and sends only the differences. <code>-a</code> (archive) copies directories recursively and keeps permissions, times and owners. <code>-v</code> lists files, <code>-z</code> compresses on the way, <code>-n</code> is a dry run. <b>The trailing slash matters:</b> <code>config</code> copies the folder itself, <code>config/</code> copies only its contents.</p>`,
  syntax: [C("rsync", "The command."), S("global", "[-a] [-v] [-z] [-n]", "Archive, verbose, compress, dry run."), S("path", "source destination", "Local or user@host:path.")],
  situations: [XFER_SITS[0], { id: "same", label: "The destination is already up to date", desc: "rsync ran before and nothing has changed since." }, XFER_SITS[1], XFER_SITS[2]], situationQ: "What is happening?",
  controls: [{ k: "src", q: "Source", tech: "trailing slash", choices: [opt("config", "/opt/fix/config", "No slash: the folder itself is copied, so you get backup/fix/config/…"), opt("config/", "/opt/fix/config/", "Trailing slash: only the contents are copied, straight into backup/fix/.")] },
    tg("a", "-a", "Archive mode", "Recursive, and keep permissions, times, owners and links."), tg("v", "-v", "List files", "Print each file transferred."), tg("z", "-z", "Compress in transit", "Faster over slow links."), tg("n", "-n", "Dry run", "Show what would be copied, change nothing.")],
  defaults: { src: "config", a: true, v: true, z: false, n: false },
  build: st => [tok("rsync", "cmd", "Remote sync."), ...flagTok(st, [["a", "a", "archive"], ["v", "v", "verbose"], ["z", "z", "compress"], ["n", "n", "dry run"]]), tok("/opt/fix/" + st.src, "path", st.src.endsWith("/") ? "The contents of config." : "The config folder itself."), tok(`${RH}:/backup/fix/`, "path", "Remote destination.")],
  safety: st => st.n ? "safe" : "caution",
  run: (st, sc) => {
    if (sshErr(sc)) return { out: sshErr(sc) + "\nrsync: connection unexpectedly closed (0 bytes received so far) [sender]\nrsync error: unexplained error (code 255) at io.c(232) [sender=3.2.7]", meaning: sshMeaning(sc) };
    if (!st.a) return { out: `skipping directory ${st.src === "config" ? "config" : "."}`, meaning: "Without <code>-a</code> (or -r), rsync skips directories. Nothing was copied." };
    const dry = st.n ? " (DRY RUN)" : "";
    if (sc === "same") return { out: st.v ? `sending incremental file list\n\nsent 213 bytes  received 19 bytes  464.00 bytes/sec\ntotal size is 12,672  speedup is 54.62${dry}` : "", meaning: "<b>Nothing was transferred</b>: the destination already matches. The high <i>speedup</i> shows how much rsync saved." };
    return { out: st.v ? `sending incremental file list\n${RS_LIST(st.src.endsWith("/")).join("\n")}\n\nsent 13,105 bytes  received 115 bytes  26,440.00 bytes/sec\ntotal size is 12,672  speedup is 0.96${dry}` : "",
      meaning: (st.n ? "<b>Dry run</b>: this is what <i>would</i> be copied; nothing was sent. " : "") + (st.src.endsWith("/") ? "With the trailing slash, the files land directly in /backup/fix/." : "Without the slash, rsync creates /backup/fix/config/ and puts the files inside.") + (st.v ? "" : " Add <code>-v</code> to see the file list.") };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Preview, then sync",
    explain: `<p>Always preview first: <code>rsync -avn /opt/fix/config/ rapid@10.10.1.20:/backup/fix/</code>. When the list looks right, run it again without <code>-n</code>. Run it every day and only the changes travel.</p>`,
    example: { cmd: "rsync -avz /opt/fix/config rapid@10.10.1.20:/backup/fix/", why: "Back up the config folder to the remote server." },
    exercise: { task: "Do a <b>dry run</b> copying only the <b>contents</b> of /opt/fix/config, in archive mode, listing the files.", hint: "Trailing slash, -a, -v and -n.", solution: { src: "config/", a: true, v: true, n: true } },
    mcq: { q: "What is the difference between <code>rsync -a config dest/</code> and <code>rsync -a config/ dest/</code>?", answer: 1, why: "Without the slash the folder is copied; with it, only its contents.", options: ["None", "The first creates dest/config/, the second copies the files straight into dest/", "The second is a dry run", "The first deletes extra files"] } }],
});

sysCommand({
  id: "sftp", name: "sftp", title: "Interactive file transfer", level: "Beginner",
  summary: "sftp opens an interactive file-transfer session over SSH, with commands like ls, get, put and bye.",
  outcomes: ["Open an SFTP session", "Download with get, upload with put", "Leave with bye"],
  how: `<p>sftp logs in like ssh and gives you an <code>sftp&gt;</code> prompt. Inside, <code>ls</code> and <code>cd</code> work on the remote side, <code>lls</code> and <code>lcd</code> on yours. <code>get</code> downloads, <code>put</code> uploads, <code>bye</code> quits. Counterparties often exchange files this way.</p>`,
  syntax: [C("sftp", "The command."), S("path", "user@host", "Who to log in as, and where."), S("action", "sftp> get / put / ls / bye", "Commands typed at the sftp prompt.")],
  situations: XFER_SITS.slice(0, 3), situationQ: "What is happening?",
  controls: [{ k: "act", q: "What do you do at the sftp> prompt?", tech: "sftp command", choices: [
    opt("ls", "ls -l /var/log/fix", "List the remote directory."), opt("get", "get /var/log/fix/session.log", "Download a file into your current local directory."), opt("put", "put session.log /tmp/", "Upload a local file to the remote /tmp.")] }],
  defaults: { act: "get" },
  build: () => [tok("sftp", "cmd", "Interactive secure file transfer."), tok(RH, "path", "User rapid on 10.10.1.20.")],
  run: (st, sc) => {
    if (sshErr(sc)) return { out: sshErr(sc) + "\nConnection closed", meaning: sshMeaning(sc) };
    const body = { ls: "sftp> ls -l /var/log/fix\n-rw-r--r--    1 rapid    rapid     2516582 Dec 19 09:55 session.log\n-rw-r--r--    1 rapid    rapid      389120 Dec 18 23:59 session.log.1.gz",
      get: "sftp> get /var/log/fix/session.log\nFetching /var/log/fix/session.log to session.log\n" + bar("session.log", "2458KB"),
      put: "sftp> put session.log /tmp/\nUploading session.log to /tmp/session.log\n" + bar("session.log", "2458KB") }[st.act];
    return { out: `Connected to 10.10.1.20.\n${body}\nsftp> bye`, meaning: { ls: "The remote directory listing.", get: "Downloaded to your local current directory.", put: "Uploaded to /tmp on the remote server." }[st.act] + " <code>bye</code> ends the session." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "An SFTP session",
    explain: `<pre class="term small-term">$ sftp rapid@10.10.1.20\nsftp&gt; ls -l /var/log/fix\nsftp&gt; get /var/log/fix/session.log\nsftp&gt; put session.log /tmp/\nsftp&gt; bye</pre>`,
    example: { cmd: "sftp rapid@10.10.1.20", why: "Open the session." },
    exercise: { task: "In an sftp session, <b>upload</b> session.log to the remote /tmp.", hint: "put.", solution: { act: "put" } },
    mcq: { q: "Inside sftp, which command downloads a file?", answer: 0, why: "get downloads, put uploads.", options: ["get", "put", "fetch", "scp"] } }],
});

/* ======================= disk ======================= */
function dfRows(sc) {
  const KB = 1024, var_used = sc === "full" ? 52403200 : 22015000;
  return [
    ["devtmpfs", "devtmpfs", 8000000, 0, "/dev", 2000000, 512],
    ["tmpfs", "tmpfs", 8120000, 1200, "/run", 2030000, 921],
    ["/dev/mapper/rhel-root", "xfs", 20961280, 6389000, "/", 10485760, 98231],
    ["/dev/mapper/rhel-var", "ext4", 52403200, var_used, "/var", 3276800, sc === "inodes" ? 3276800 : 152331],
    ["/dev/mapper/rhel-opt", "xfs", 31441920, 8800000, "/opt", 15728640, 4120],
    ["/dev/sda1", "xfs", 1038336, 293900, "/boot", 524288, 360],
  ].map(([fs, type, size, used, mnt, ino, iused]) => ({ fs, type, size: size * KB, used: used * KB, mnt, ino, iused }));
}
sysCommand({
  id: "df", name: "df", title: "Check free disk space", level: "Beginner",
  summary: "df shows how full each filesystem is. A full /var stops FIX engines writing logs and message stores.",
  outcomes: ["Read df -h", "Spot a full filesystem", "Check inodes with -i", "Check one path"],
  how: `<p>df (disk free) lists each mounted filesystem with its size, used and available space. <code>-h</code> makes the numbers readable. A filesystem can also run out of <b>inodes</b> (one per file) while space is still free: check with <code>-i</code>.</p>`,
  syntax: [C("df", "The command."), S("global", "[-h] [-i] [-T]", "<code>-h</code> readable sizes, <code>-i</code> inodes, <code>-T</code> filesystem type."), S("path", "[path]", "Only the filesystem holding this path.")],
  situations: DISK_SITS,
  controls: [{ k: "path", q: "Which filesystems?", tech: "path", choices: [opt("", "All", "Every mounted filesystem.", "(none)"), opt("/var/log/fix", "/var/log/fix", "Only the filesystem that holds the FIX logs.")] },
    tg("h", "-h", "Human-readable sizes", "Show 50G instead of 52403200 (1K blocks)."), tg("i", "-i", "Inodes instead of space", "Show how many files the filesystem can still hold."), tg("T", "-T", "Show filesystem type", "Add a Type column (xfs, ext4, tmpfs).")],
  defaults: { path: "", h: true, i: false, T: false },
  readState: { path: "" },
  build: st => [tok("df", "cmd", "Report filesystem space."), ...flagTok(st, [["h", "h", "human-readable"], ["i", "i", "inodes"], ["T", "T", "filesystem type"]]), ...(st.path ? [tok(st.path, "path", "Only the filesystem holding this path.")] : [])],
  run: (st, sc) => {
    let R = dfRows(sc); if (st.path) R = R.filter(r => r.mnt === "/var");
    const H = v => st.h ? human(v) : String(Math.round(v / 1024)), Hn = v => st.h ? (v < 1000 ? String(v) : human(v * 1024 / 1000).replace(/K/, "K")) : String(v);
    const pct = (a, b) => b ? Math.ceil(a / b * 100) + "%" : "-";
    const head = st.i ? ["Filesystem", ...(st.T ? ["Type"] : []), "Inodes", "IUsed", "IFree", "IUse%", "Mounted on"] : ["Filesystem", ...(st.T ? ["Type"] : []), st.h ? "Size" : "1K-blocks", "Used", st.h ? "Avail" : "Available", "Use%", "Mounted on"];
    const rows = R.map(r => st.i ? [r.fs, ...(st.T ? [r.type] : []), Hn(r.ino), Hn(r.iused), Hn(r.ino - r.iused), pct(r.iused, r.ino), r.mnt]
      : [r.fs, ...(st.T ? [r.type] : []), H(r.size), H(r.used), H(r.size - r.used), pct(r.used, r.size), r.mnt]);
    const off = st.T ? 2 : 1, right = [off, off + 1, off + 2, off + 3];
    const out = table([head, ...rows], right);
    let m;
    if (sc === "full" && !st.i) m = "<b>/var is 100% full</b> (0 available). The FIX engine can't write logs or its message store, and sessions may drop. Find the culprit with <code>du -h --max-depth=1 /var/log</code>.";
    else if (sc === "inodes" && st.i) m = "<b>/var has used 100% of its inodes</b>: no new file can be created there, even though space is free. Look for millions of small files (here /var/log/fix/archive).";
    else if (sc === "inodes") m = "Space looks fine (42% used on /var)… but this situation hides a problem only <code>-i</code> shows. If writes fail with <i>No space left on device</i> while space is free, check inodes.";
    else if (sc === "full" && st.i) m = "Inodes are fine. The problem is space: check <code>df -h</code>.";
    else m = "Every filesystem has room. /var, where the logs live, is 42% used.";
    return { out, meaning: m };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Is the disk full?",
    explain: `<p><code>df -h</code> first, when a FIX engine suddenly can't write logs. Look at <b>Use%</b> and <b>Avail</b> for /var (logs) and /opt (application and message store). If the error says <i>No space left on device</i> but space is free, run <code>df -i</code>.</p>`,
    example: { cmd: "df -h /var/log/fix", why: "How full is the filesystem with the FIX logs?" },
    exercise: { task: "Check <b>inode</b> usage, readable, for the filesystem holding <b>/var/log/fix</b>.", hint: "-i, -h and the path.", solution: { path: "/var/log/fix", h: true, i: true, T: false } },
    mcq: { q: "df -h shows 40% used, but creating files fails with <i>No space left on device</i>. What should you check?", answer: 3, why: "The filesystem may be out of inodes. df -i shows it.", options: ["File permissions", "Memory with free", "The network", "Inodes, with df -i"] } }],
});

const DUV = sc => {
  const fix = 1.4 * G + (sc === "full" ? 29 * G : 0), arch = sc === "inodes" ? 9.6 * G : 4 * K;
  return {
    "/var/log": [["/var/log/audit", 24 * M], ["/var/log/fix", fix + arch], ["/var/log/journal", 1.1 * G], ["/var/log/ra-hub", 56 * M], ["/var/log/sssd", 12 * K]],
    "/var/log/fix": [["/var/log/fix/archive", arch]],
    "/opt/fix": [["/opt/fix/bin", 8 * K], ["/opt/fix/config", 24 * K], ["/opt/fix/lib", 210 * M], ["/opt/fix/run", 4 * K], ["/opt/fix/store", 7.9 * G]],
    tot: { "/var/log": 4 * K, "/var/log/fix": fix, "/opt/fix": 4 * K },
  };
};
sysCommand({
  id: "du", name: "du", title: "Find what uses disk space", level: "Beginner",
  summary: "du adds up the space used by directories. With --max-depth=1 and sort -h, it shows which folder fills the disk.",
  outcomes: ["Total a directory with -sh", "Compare subdirectories", "Sort by size", "Track down a full disk"],
  how: `<p>df tells you <i>that</i> a filesystem is full; du tells you <i>where</i>. <code>du -sh dir</code> gives one total. <code>du -h --max-depth=1 dir</code> lists each subdirectory; pipe it to <code>sort -h</code> to put the biggest last.</p>`,
  syntax: [C("du", "The command."), S("global", "[-s] [-h] [--max-depth=N]", "<code>-s</code> total only, <code>-h</code> readable, <code>--max-depth=1</code> one line per subdirectory."), S("path", "directory", "Where to measure."), S("op", "[| sort -h]", "Sort readable sizes.")],
  situations: DISK_SITS,
  controls: [{ k: "path", q: "Which directory?", tech: "directory", choices: [opt("/var/log", "/var/log", "All logs."), opt("/var/log/fix", "/var/log/fix", "FIX logs."), opt("/opt/fix", "/opt/fix", "The FIX installation and message store.")] },
    tg("s", "-s", "Total only (summarise)", "One line: the total for the directory."), tg("h", "-h", "Human-readable sizes", "1.4G instead of 1468006."),
    tg("d", "--max-depth=1", "One line per subdirectory", "Show each subdirectory's total, one level down."), tg("sort", "| sort -h", "Sort by size", "Pipe into sort -h: smallest first, biggest last.")],
  defaults: { path: "/var/log", s: false, h: true, d: true, sort: false },
  readState: { path: "/var/log", s: false, h: true, d: true, sort: true },
  build: st => [tok("du", "cmd", "Estimate disk usage."), ...flagTok(st, [["s", "s", "total only"], ["h", "h", "human-readable"]]), ...(st.d ? [tok("--max-depth=1", "global", "One level of subdirectories.")] : []), tok(st.path, "path", "The directory."), ...(st.sort ? [tok("|", "op", "Pipe."), tok("sort -h", "cmd", "Sort human-readable sizes.")] : [])],
  run: (st, sc) => {
    if (st.s && st.d) return { out: "du: cannot both summarize and show all entries\nTry 'du --help' for more information.", meaning: "<code>-s</code> (one total) and <code>--max-depth=1</code> (one line per subdirectory) contradict each other. Pick one." };
    const D = DUV(sc), kids = D[st.path], total = kids.reduce((a, k) => a + k[1], 0) + D.tot[st.path];
    const fmt = v => st.h ? human(v) : String(Math.ceil(v / 1024));
    const sub = kids.map(([p, v]) => [v, p]);
    let rows = st.s ? [[total, st.path]] : [...sub, [total, st.path]];
    if (st.sort) rows = [...rows].sort((a, b) => a[0] - b[0]);
    const out = rows.map(([v, p]) => `${fmt(v)}\t${p}`).join("\n");
    const big = kids.reduce((a, b) => b[1] > a[1] ? b : a);
    return { out, meaning: st.s ? `${st.path} uses ${human(total)} in total. Use <code>--max-depth=1</code> to see which subdirectory.` :
      sc === "full" && st.path !== "/opt/fix" ? `<b>${big[0]}</b> is huge (${human(big[1])}). In /var/log/fix, <code>ls -lhS</code> shows the culprit: messages.log at 29 GB.` :
      sc === "inodes" && st.path !== "/opt/fix" ? "/var/log/fix/archive is large, and it holds millions of tiny files: that's what used up the inodes." :
      `The biggest is <b>${big[0]}</b> (${human(big[1])}).${st.sort ? " With sort -h, it's at the bottom." : " Add <code>| sort -h</code> to sort."}` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Which directory is eating the disk?",
    explain: `<p>Start broad and drill down: <code>du -h --max-depth=1 /var/log | sort -h</code>, then repeat inside the biggest directory, then <code>ls -lhS</code> to find the file.</p>`,
    example: { cmd: "du -h --max-depth=1 /var/log/ | sort -h", why: "Each log directory's size, biggest last." },
    exercise: { task: "Show the <b>total</b> size of <b>/opt/fix</b>, readable.", hint: "-s and -h, no max-depth.", solution: { path: "/opt/fix", s: true, h: true, d: false, sort: false } },
    mcq: { q: "df shows /var at 100%. What do you run next?", answer: 0, why: "du per subdirectory shows where the space went.", options: ["du -h --max-depth=1 /var/log | sort -h", "df -i", "free -h", "rm -rf /var/log/*"] } }],
});

/* ======================= processes ======================= */
const GREP_P = { user: "fix", pid: 2301, ppid: 2215, cpu: 0, mem: 0, vsz: 6420, rss: 2300, stat: "S+", start: "10:00", time: "0:00", cmd: "grep --color=auto java", tty: "pts/0" };
const PS_P = { user: "fix", pid: 2300, ppid: 2215, cpu: 0, mem: 0, vsz: 10100, rss: 3800, stat: "R+", start: "10:00", time: "0:00", tty: "pts/0" };
const ttyOf = p => p.tty || (p.pid === 2215 ? "pts/0" : "?");
const longT = t => { const [m, s] = t.split(":").map(Number); return `00:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`; };
const ETIME = { 1: "2-01:58:10", 640: "2-01:58:08", 701: "2-01:58:05", 812: "2-01:58:04", 1234: "30:03", 2210: "48:12", 2215: "48:11", 4410: "19:02", 2300: "00:00", 2301: "00:00" };
sysCommand({
  id: "ps", name: "ps", title: "List running processes", level: "Beginner",
  summary: "ps shows a snapshot of running processes: who runs them, their PID, CPU and memory, and the full command line.",
  outcomes: ["List every process", "Find the FIX engine's PID", "Avoid the grep self-match", "Sort by CPU or memory"],
  how: `<p><code>ps -ef</code> and <code>ps aux</code> both list every process. aux adds %CPU, %MEM and memory size; -ef shows the parent PID. Filter with grep, or sort with <code>--sort=-%cpu</code>. It's a snapshot: for a live view use top.</p>`,
  syntax: [C("ps", "The command."), S("global", "-ef | aux | -eo …", "Output format."), S("op", "[| grep pattern]", "Filter.")],
  situations: PROC_SITS, situationQ: "What is happening on the server?",
  controls: [{ k: "fmt", q: "Which format?", tech: "format", mono: false, choices: [opt("ef", "ps -ef", "UID, PID, parent PID, start time, CPU time and command."), opt("aux", "ps aux", "USER, PID, %CPU, %MEM, memory sizes, state and command."), opt("eo", "ps -eo pid,user,%cpu,%mem,etime,cmd", "Only the columns you choose. etime = how long it has been running.")] },
    { k: "f", q: "Filter or sort?", tech: "| grep / --sort", mono: false, choices: [opt("", "Show everything", "No filter.", "(none)"), opt("grep", "| grep java", "Only lines containing java."), opt("grep2", "| grep [j]ava", "Same, without matching the grep process itself."), opt("cpu", "--sort=-%cpu | head -4", "Top CPU users first (aux and -eo only)."), opt("mem", "--sort=-%mem | head -4", "Top memory users first (aux and -eo only).")] }],
  defaults: { fmt: "ef", f: "" },
  readState: { fmt: "aux", f: "grep" },
  build: st => { const fm = { ef: "-ef", aux: "aux", eo: "-eo pid,user,%cpu,%mem,etime,cmd" }[st.fmt];
    return [tok("ps", "cmd", "Process snapshot."), tok(fm, "global", { ef: "Every process, full format.", aux: "Every process, with CPU and memory.", eo: "Every process, chosen columns." }[st.fmt]),
      ...(st.f === "cpu" || st.f === "mem" ? [tok(`--sort=-%${st.f}`, "global", `Sort by %${st.f.toUpperCase()}, highest first.`), tok("|", "op", "Pipe."), tok("head -4", "cmd", "Header plus the top 3.")] : st.f ? [tok("|", "op", "Pipe."), tok(st.f === "grep" ? "grep java" : "grep [j]ava", "test", st.f === "grep" ? "Lines containing java (including grep's own line!)." : "[j]ava matches java, but not the text '[j]ava' in grep's own command line.")] : [])]; },
  run: (st, sc) => {
    if ((st.f === "cpu" || st.f === "mem") && st.fmt === "ef") return { out: "error: conflicting format options", meaning: "ps -ef doesn't mix with these sort options here. Use <code>ps aux --sort=-%cpu</code>." };
    let P = procs(sc).map(p => ({ ...p }));
    if (st.f === "grep") P = P.filter(p => p.cmd.includes("java")).concat([GREP_P]);
    else if (st.f === "grep2") P = P.filter(p => p.cmd.includes("java"));
    else P.push({ ...PS_P, cmd: "ps " + { ef: "-ef", aux: "aux", eo: "-eo pid,user,%cpu,%mem,etime,cmd" }[st.fmt] });
    if (st.f === "cpu") P.sort((a, b) => b.cpu - a.cpu); if (st.f === "mem") P.sort((a, b) => b.mem - a.mem);
    let rows;
    if (st.fmt === "ef") rows = [["UID", "PID", "PPID", "C", "STIME", "TTY", "TIME", "CMD"], ...P.map(p => [p.user, p.pid, p.ppid, Math.floor(p.cpu), p.start, ttyOf(p), longT(p.time), p.cmd])];
    else if (st.fmt === "aux") rows = [["USER", "PID", "%CPU", "%MEM", "VSZ", "RSS", "TTY", "STAT", "START", "TIME", "COMMAND"], ...P.map(p => [p.user, p.pid, p.cpu.toFixed(1), p.mem.toFixed(1), p.vsz, p.rss, ttyOf(p), p.stat, p.start, p.time, p.cmd])];
    else rows = [["PID", "USER", "%CPU", "%MEM", "ELAPSED", "CMD"], ...P.map(p => [p.pid, p.user, p.cpu.toFixed(1), p.mem.toFixed(1), ETIME[p.pid], p.cmd])];
    if (st.f === "grep" || st.f === "grep2") rows = rows.slice(1);
    if (st.f === "cpu" || st.f === "mem") rows = rows.slice(0, 4);
    const right = st.fmt === "ef" ? [1, 2, 3, 6] : st.fmt === "aux" ? [1, 2, 3, 4, 5, 9] : [0, 2, 3, 4];
    const out = rows.length ? table(rows, right) : "";
    const ra = procs(sc).find(p => p.pid === 1234);
    let m;
    if (!ra) m = st.f === "grep" ? "<b>Only the grep line itself</b> matched: the java process is <b>not running</b>. Don't be fooled by grep finding itself; use <code>grep [j]ava</code> or <code>pgrep</code>." : st.f === "grep2" ? "<b>No output</b>: no java process is running. RA Hub is down: check <code>systemctl status ra-hub</code>." : "There is no java process in the list: RA Hub is <b>not running</b>.";
    else if (sc === "cpu") m = "java (PID 1234) is at <b>99.7% CPU</b> with a lot of CPU time: it's stuck in a loop. Take a thread dump (<code>kill -3 1234</code>) before restarting.";
    else if (sc === "mem") m = "A <b>python3 report (PID 4410, user analyst) uses 71% of memory</b>. It is starving the server; RA Hub itself is normal.";
    else m = `RA Hub is java <b>PID 1234</b>, run by user fix.${st.f === "grep" ? " The last line is grep finding itself; ignore it, or use <code>grep [j]ava</code>." : ""}`;
    return { out, meaning: m };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Is the FIX engine running?",
    explain: `<p><code>ps -ef | grep java</code> is the classic check. It has a trap: grep's own line also contains "java", so you always get at least one line. Use <code>grep [j]ava</code>, or <code>pgrep -af java</code>.</p><p>To see what is eating the server: <code>ps aux --sort=-%cpu | head</code> or <code>--sort=-%mem</code>.</p>`,
    example: { cmd: "ps -ef | grep [j]ava", why: "The java processes, without grep's own line." },
    exercise: { task: "Show the processes using the most <b>memory</b>, with %CPU and %MEM columns.", hint: "ps aux and the %mem sort.", solution: { fmt: "aux", f: "mem" } },
    mcq: { q: "<code>ps -ef | grep java</code> prints one line: <code>fix 2301 … grep --color=auto java</code>. Is the engine running?", answer: 1, why: "That line is grep itself. No other line means no java process.", options: ["Yes, PID 2301", "No: that line is the grep command itself", "Yes, but it's hung", "Can't tell without sudo"] } }],
  challenges: [{ title: "Who's using the CPU?", task: "List processes with the <b>highest CPU</b> first, showing how long each has been running.", hint: "-eo with the %cpu sort.", solution: { fmt: "eo", f: "cpu" } }],
});

const topRows = (sc, st) => {
  let P = procs(sc).map(p => ({ ...p, name: p.cmd.startsWith("java") ? "java" : p.cmd.startsWith("python3") ? "python3" : p.cmd.startsWith("sshd") ? "sshd" : p.cmd === "-bash" ? "bash" : baseName(p.cmd.split(" ")[0]) }));
  if (st.u) P = P.filter(p => p.user === "fix");
  P.sort((a, b) => st.o ? b.mem - a.mem : b.cpu - a.cpu || a.pid - b.pid);
  return P;
};
function topHeader(sc) {
  const m = memOf(sc), mib = g => (g * 1024).toFixed(1);
  const up = "up 2 days,  1:58,  2 users";
  const cpu = sc === "cpu" ? " 25.1 us,  0.3 sy,  0.0 ni, 74.5 id,  0.0 wa,  0.0 hi,  0.1 si,  0.0 st" : sc === "mem" ? " 10.2 us,  6.8 sy,  0.0 ni, 52.4 id, 30.1 wa,  0.0 hi,  0.5 si,  0.0 st" : "  1.2 us,  0.4 sy,  0.0 ni, 98.3 id,  0.0 wa,  0.0 hi,  0.1 si,  0.0 st";
  return `top - 10:00:00 ${up},  load average: ${loadOf(sc)}\nTasks: 142 total,   ${sc === "ok" ? 1 : 2} running, ${sc === "ok" ? 141 : 140} sleeping,   0 stopped,   0 zombie\n%Cpu(s):${cpu}\nMiB Mem :  ${mib(m.total)} total,   ${mib(m.free)} free,  ${mib(m.used)} used,   ${mib(m.cache)} buff/cache\nMiB Swap:   ${mib(m.swap)} total,   ${mib(m.swap - m.swapUsed)} free,   ${mib(m.swapUsed)} used.   ${mib(m.avail)} avail Mem`;
}
const res = kb => kb > 1048576 ? (kb / 1048576).toFixed(1) + "g" : String(kb);
sysCommand({
  id: "top", name: "top", title: "Live CPU and memory view", level: "Beginner",
  summary: "top shows the busiest processes and the server's load, CPU and memory, refreshed every few seconds.",
  outcomes: ["Read the top header", "Spot a CPU hog", "Sort by memory", "Use top in scripts with -b"],
  how: `<p>top refreshes every 3 seconds. The header shows <b>load average</b> (1, 5 and 15 minutes), CPU use (<b>us</b> user, <b>sy</b> system, <b>id</b> idle, <b>wa</b> waiting for disk) and memory. Keys inside top: <b>P</b> sort by CPU, <b>M</b> by memory, <b>1</b> show each CPU, <b>k</b> kill, <b>q</b> quit.</p>`,
  syntax: [C("top", "The command."), S("global", "[-b -n 1] [-o %MEM] [-u user]", "<code>-b -n 1</code>: print once and exit (for scripts and tickets). <code>-o</code>: sort field. <code>-u</code>: one user.")],
  situations: pick(["ok", "cpu", "mem"]), situationQ: "What is happening on the server?",
  controls: [tg("b", "-b -n 1", "Print once and exit", "Batch mode, one iteration: a snapshot you can paste into a ticket."), tg("o", "-o %MEM", "Sort by memory", "Highest memory first (the default is CPU)."), tg("u", "-u fix", "Only user fix", "Show only processes run by fix.")],
  defaults: { b: true, o: false, u: false },
  build: st => [tok("top", "cmd", "Live process view."), ...(st.b ? [tok("-b -n 1", "global", "Batch mode, one snapshot.")] : []), ...(st.o ? [tok("-o %MEM", "global", "Sort by memory.")] : []), ...(st.u ? [tok("-u fix", "global", "Only processes of user fix.")] : [])],
  run: (st, sc) => {
    const rows = [["PID", "USER", "PR", "NI", "VIRT", "RES", "SHR", "S", "%CPU", "%MEM", "TIME+", "COMMAND"], ...topRows(sc, st).map(p => [p.pid, p.user, 20, 0, p.vsz, res(p.rss), 28420, p.stat[0], p.cpu.toFixed(1), p.mem.toFixed(1), p.time + ".20", p.name])];
    const out = topHeader(sc) + "\n\n" + table(rows, [0, 2, 3, 4, 5, 6, 8, 9, 10]) + (st.b ? "" : "\n(top keeps refreshing: press q to quit)");
    return { out, meaning: sc === "cpu" ? "Load is about 1.0 and java uses <b>99.7%</b> of one CPU: RA Hub is spinning. Note %CPU is per core, so 100% = one full core out of 4." :
      sc === "mem" ? "Only <b>389 MiB available</b>, swap almost full, and 30% <b>wa</b> (waiting for disk, because of swapping). python3 (PID 4410) uses 71% of memory." + (st.o ? "" : " Press <b>M</b> (or use -o %MEM) to sort by memory.") :
      "A calm server: load 0.2, 98% idle, plenty of memory available." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Read the top screen",
    explain: `<ul><li><b>load average</b>: how many processes want CPU. Compare to the number of CPUs (4 here).</li><li><b>%Cpu(s) wa</b>: time waiting for disk. High wa with full swap means memory pressure.</li><li><b>avail Mem</b>: memory still available for new work.</li><li>In the list: <b>%CPU</b> (100% = one core), <b>%MEM</b>, <b>RES</b> (real memory used).</li></ul>`,
    example: { cmd: "top -b -n 1 -o %MEM", why: "One snapshot, sorted by memory: paste it into the ticket." },
    exercise: { task: "Take <b>one snapshot</b> of <b>user fix's</b> processes, sorted by <b>memory</b>.", hint: "-b -n 1, -o %MEM and -u fix.", solution: { b: true, o: true, u: true } },
    mcq: { q: "A process shows <b>%CPU 99.7</b> on a 4-CPU server. What does it mean?", answer: 2, why: "%CPU is per core: 100% is one core fully busy.", options: ["The whole server is at 100%", "It's using 99.7% of memory", "It's using one full CPU core", "It's idle"] } }],
});

sysCommand({
  id: "htop", name: "htop", title: "Interactive process monitor", level: "Beginner",
  summary: "htop is a friendlier top: coloured CPU and memory bars, scrolling, a tree view, searching and killing with function keys.",
  outcomes: ["Read htop's bars", "Filter to one user", "Use the tree view", "Know the function keys"],
  how: `<p>htop shows one bar per CPU and bars for memory and swap, then the process list. Use the arrow keys to select a process, <b>F3</b> search, <b>F4</b> filter, <b>F5</b> tree, <b>F6</b> sort, <b>F9</b> kill, <b>F10</b> or <b>q</b> quit. It's often not installed by default: <code>top</code> is always there.</p>`,
  syntax: [C("htop", "The command."), S("global", "[-u user] [-t] [-s COLUMN]", "<code>-u</code>: one user. <code>-t</code>: tree view. <code>-s</code>: sort column.")],
  situations: pick(["ok", "cpu", "mem"]), situationQ: "What is happening on the server?",
  controls: [tg("u", "-u fix", "Only user fix", "Show only fix's processes."), tg("t", "-t", "Tree view", "Show which process started which."), tg("s", "-s PERCENT_MEM", "Sort by memory", "Highest memory first.")],
  defaults: { u: false, t: false, s: false },
  build: st => [tok("htop", "cmd", "Interactive process viewer."), ...(st.u ? [tok("-u fix", "global", "Only fix.")] : []), ...(st.t ? [tok("-t", "global", "Tree view.")] : []), ...(st.s ? [tok("-s PERCENT_MEM", "global", "Sort by memory.")] : [])],
  run: (st, sc) => {
    const m = memOf(sc), barOf = (p, w = 24) => "|".repeat(Math.round(p / 100 * w)).padEnd(w);
    const cpus = sc === "cpu" ? [99.7, 0.7, 0.3, 0.4] : sc === "mem" ? [38.2, 12.1, 8.4, 6.0] : [2.1, 0.7, 0.0, 0.4];
    const head = cpus.map((c, i) => `  ${i}[${barOf(c)}${pad(c.toFixed(1) + "%", 6)}]`);
    head.push(`  Mem[${barOf(m.used / m.total * 100)}${pad(m.used.toFixed(2) + "G/" + m.total + "G", 12)}]`, `  Swp[${barOf(m.swapUsed / m.swap * 100)}${pad(m.swapUsed.toFixed(2) + "G/" + m.swap.toFixed(2) + "G", 12)}]`);
    head[0] += `   Tasks: 42, 98 thr; ${sc === "ok" ? 1 : 2} running`; head[1] += `   Load average: ${loadOf(sc).replace(/,/g, "")}`; head[2] += "   Uptime: 2 days, 01:58:10";
    let P = topRows(sc, { u: st.u, o: st.s });
    if (st.t) P = procs(sc).filter(p => !st.u || p.user === "fix").map(p => ({ ...p, cmd: (p.ppid > 1 ? "  └─ " : p.pid === 1 ? "" : "├─ ") + p.cmd }));
    const rows = [["PID", "USER", "PRI", "NI", "VIRT", "RES", "S", "CPU%", "MEM%", "TIME+", "Command"], ...P.map(p => [p.pid, p.user, 20, 0, human(p.vsz * 1024), human(p.rss * 1024), p.stat[0], p.cpu.toFixed(1), p.mem.toFixed(1), p.time + ".20", p.cmd])];
    const out = head.join("\n") + "\n\n" + table(rows, [0, 2, 3, 4, 5, 7, 8, 9]) + "\nF1Help  F2Setup F3SearchF4FilterF5Tree  F6SortByF7Nice -F8Nice +F9Kill  F10Quit";
    return { out, meaning: sc === "cpu" ? "CPU 0's bar is full: one core is pinned by java." : sc === "mem" ? "The Mem bar is nearly full and swap is almost used up. Sort by memory (F6, or -s PERCENT_MEM) to find PID 4410." : "Low CPU on every core, memory comfortably below the limit." + (st.t ? " The tree shows sshd started the bash session." : "") };
  },
  lessons: [{ id: "keys", level: "Beginner", title: "Bars and keys",
    explain: `<table class="ref"><tr><th>Key</th><th>Does</th></tr><tr><td>F3 or /</td><td>search for a process</td></tr><tr><td>F4</td><td>filter the list</td></tr><tr><td>F5</td><td>tree view</td></tr><tr><td>F6</td><td>choose the sort column</td></tr><tr><td>F9</td><td>send a signal (kill)</td></tr><tr><td>F10 or q</td><td>quit</td></tr></table>`,
    example: { cmd: "htop -u fix", why: "Only the FIX user's processes." },
    exercise: { task: "Open htop in <b>tree view</b> for <b>user fix</b>.", hint: "-u fix and -t.", solution: { u: true, t: true, s: false } },
    mcq: { q: "Which htop key sends a signal to the selected process?", answer: 3, why: "F9 opens the kill menu.", options: ["F2", "F5", "F6", "F9"] } }],
});

sysCommand({
  id: "pgrep", name: "pgrep", title: "Find a process by name", level: "Beginner",
  summary: "pgrep prints the PIDs of processes whose name (or, with -f, full command line) matches. Cleaner than ps | grep.",
  outcomes: ["Get a PID by name", "Match the full command line with -f", "Show the command with -a"],
  how: `<p>pgrep matches against the process <b>name</b> (for Java apps that's just "java"). <code>-f</code> matches the whole command line instead, so <code>pgrep -f ra-hub</code> finds the java process running ra-hub.jar. <code>-a</code> prints the full command; <code>-l</code> prints the name. No match: no output and exit code 1.</p>`,
  syntax: [C("pgrep", "The command."), S("global", "[-a] [-f] [-l] [-u user]", "<code>-a</code> full command, <code>-f</code> match full command line, <code>-l</code> name, <code>-u</code> user."), S("test", "pattern", "What to match.")],
  situations: pick(["ok", "down", "mem"]), situationQ: "What is happening on the server?",
  controls: [{ k: "p", q: "What are you looking for?", tech: "pattern", choices: [opt("java", "java", "The java process name."), opt("ra-hub", "ra-hub", "Appears only in the command line (ra-hub.jar), not in the name."), opt("python", "python", "Python processes.")] },
    tg("a", "-a", "Show the full command", "Print the PID and full command line."), tg("f", "-f", "Match the full command line", "Search the whole command line, not just the name."), tg("l", "-l", "Show the process name", "Print the PID and process name."), tg("u", "-u fix", "Only user fix", "Only processes owned by fix.")],
  defaults: { p: "java", a: true, f: true, l: false, u: false },
  readState: { p: "java", a: true, f: false },
  build: st => [tok("pgrep", "cmd", "Look up processes."), ...flagTok(st, [["a", "a", "full command line"], ["f", "f", "match full command line"], ["l", "l", "process name"]]), ...(st.u ? [tok("-u fix", "global", "Only user fix.")] : []), tok(st.p, "test", "The pattern.")],
  run: (st, sc) => {
    const P = procs(sc).filter(p => !st.u || p.user === "fix").filter(p => { const name = p.cmd.split(" ")[0].split("/").pop().replace(":", ""); return st.f ? p.cmd.includes(st.p) : name.includes(st.p); });
    const out = P.map(p => st.a ? `${p.pid} ${p.cmd}` : st.l ? `${p.pid} ${p.cmd.startsWith("python3") ? "python3" : p.cmd.split(" ")[0].split("/").pop()}` : String(p.pid)).join("\n");
    if (!out) return { out, meaning: st.p === "ra-hub" && !st.f && procs(sc).some(p => p.pid === 1234) ? "<b>No match</b>, although RA Hub runs: its process name is java. ra-hub only appears in the command line: add <code>-f</code>." : st.u && st.p === "python" ? "No python process belongs to fix (PID 4410 belongs to user analyst)." : "<b>No output</b> (exit code 1): no such process is running." };
    return { out, meaning: P.some(p => p.pid === 4410) ? "PID 4410: a python3 report run by user analyst." : "RA Hub is running as <b>PID 1234</b>." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Get the engine's PID",
    explain: `<p><code>pgrep -af java</code> prints the PID and full command of every java process, without the grep self-match of <code>ps | grep</code>. To find a specific app among several java processes, match its jar: <code>pgrep -af ra-hub</code>.</p>`,
    example: { cmd: "pgrep -af java", why: "PID and full command of each java process." },
    exercise: { task: "Find the RA Hub process by <b>ra-hub</b>, printing its <b>full command</b>.", hint: "ra-hub needs -f; add -a.", solution: { p: "ra-hub", a: true, f: true } },
    mcq: { q: "<code>pgrep ra-hub</code> prints nothing, but RA Hub is running. Why?", answer: 0, why: "pgrep matches the process name (java) unless you add -f.", options: ["The process name is java; ra-hub is only in the command line", "pgrep needs sudo", "RA Hub is hung", "pgrep only finds root processes"] } }],
});

const KILL_SIG = [opt("", "(none) = SIGTERM 15", "Ask the process to shut down cleanly. A FIX engine sends Logout and saves its sequence numbers.", "(none)"), opt("-3", "-3   SIGQUIT", "For Java: print a thread dump to its log and keep running. Do this before restarting a hung engine."), opt("-9", "-9   SIGKILL", "Kill immediately. No cleanup, no Logout, sequence numbers may not be saved. Last resort.")];
sysCommand({
  id: "kill", name: "kill", title: "Send a signal to a process", level: "Intermediate",
  summary: "kill sends a signal to a process: by default a polite request to stop (SIGTERM). -9 forces it; -3 asks Java for a thread dump.",
  outcomes: ["Stop a process cleanly", "Know when to use -9", "Get a Java thread dump with -3", "Read kill's errors"],
  how: `<p>Despite its name, kill sends <b>signals</b>. Plain <code>kill PID</code> sends SIGTERM: the program can clean up (a FIX engine logs out and saves state). <code>kill -9</code> can't be caught: the process dies instantly, mid-write. <code>kill -3</code> makes a Java process print a thread dump and keep running. You can only signal your own processes, unless you use sudo.</p>`,
  syntax: [C("kill", "The command."), S("global", "[-signal]", "Default 15 (TERM). -9 KILL. -3 QUIT (Java thread dump)."), S("path", "PID", "The process ID, from ps or pgrep.")],
  situations: pick(["ok", "cpu", "mem", "down"]), situationQ: "What is happening on the server?",
  controls: [{ k: "sig", q: "Which signal?", tech: "-signal", mono: false, choices: KILL_SIG }, { k: "pid", q: "Which process?", tech: "PID", choices: [opt("1234", "1234   RA Hub (java, user fix)", "Our FIX application."), opt("4410", "4410   python3 report (user analyst)", "Someone else's process.")] },
    tg("sudo", "sudo", "Run as root", "Needed to signal another user's process.")],
  defaults: { sig: "", pid: "1234", sudo: false },
  safety: st => st.sig === "-9" ? "destructive" : st.sig === "-3" ? "safe" : "caution",
  root: st => st.sudo,
  build: st => [...(st.sudo ? [tok("sudo", "action", "Run as root.")] : []), tok("kill", "cmd", "Send a signal."), ...(st.sig ? [tok(st.sig, "global", { "-3": "SIGQUIT: Java thread dump.", "-9": "SIGKILL: immediate, no cleanup." }[st.sig])] : []), tok(st.pid, "path", "The target PID.")],
  run: (st, sc) => {
    const p = procs(sc).find(x => String(x.pid) === st.pid);
    if (!p) return { out: `bash: kill: (${st.pid}) - No such process`, meaning: "<b>No such process</b>: nothing runs with that PID (it already exited, or the PID is wrong). Check with <code>pgrep</code>." };
    if (p.user !== "fix" && !st.sudo) return { out: `bash: kill: (${st.pid}) - Operation not permitted`, meaning: "<b>Operation not permitted</b>: the process belongs to user analyst. Only its owner or root can signal it; use <code>sudo</code> if you're allowed, and tell the owner." };
    const m = { "": `SIGTERM sent: PID ${st.pid} shuts down cleanly.${st.pid === "1234" ? " RA Hub sends Logout and saves sequence numbers. (Prefer <code>systemctl stop ra-hub</code> for services.)" : " The report stops and frees its memory."}`,
      "-3": st.pid === "1234" ? "The process <b>keeps running</b>; Java wrote a thread dump to its output (see <code>journalctl -u ra-hub</code>). " + (sc === "cpu" ? "It will show which thread is spinning: send it to the developers, then restart." : "") : "Python's default response to SIGQUIT is to exit with a core dump.",
      "-9": `PID ${st.pid} was killed instantly, with no cleanup.${st.pid === "1234" ? " No Logout was sent and the store may be inconsistent: expect a sequence-number reset or resend at the next Logon. Only use -9 when plain kill doesn't work." : ""}` }[st.sig];
    return { out: "", meaning: "kill prints nothing when it works. " + m };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "TERM first, KILL last",
    explain: `<ol><li>Hung Java process? <code>kill -3 PID</code> for a thread dump (evidence).</li><li><code>kill PID</code> (SIGTERM): clean shutdown. Wait 10-30 seconds.</li><li>Still there? Only then <code>kill -9 PID</code>.</li></ol><p>For services, prefer <code>systemctl stop/restart</code>, which does the same steps for you.</p>`,
    example: { cmd: "kill -3 1234", why: "Java thread dump: see what the stuck engine is doing." },
    exercise: { task: "RA Hub is stuck at 100% CPU. Get a <b>thread dump</b> without stopping it.", hint: "Signal -3 to PID 1234.", solution: { sig: "-3", pid: "1234", sudo: false } },
    preset: { sc: "cpu" },
    mcq: { q: "Why avoid <code>kill -9</code> on a FIX engine?", answer: 1, why: "SIGKILL gives no chance to log out or flush the message store.", options: ["It needs root", "The engine can't log out or save its state, causing sequence problems", "It only works on Java", "It restarts the engine"] } }],
  challenges: [{ title: "Free the memory", level: "Intermediate", task: "A python3 report by another user is eating the memory. Ask it to <b>stop cleanly</b>.", hint: "PID 4410, default signal, you need sudo.", solution: { sig: "", pid: "4410", sudo: true }, preset: { sc: "mem" } }],
});

/* ======================= services ======================= */
const SVC_LOADED = "     Loaded: loaded (/etc/systemd/system/ra-hub.service; enabled; preset: disabled)";
const SVC_STATUS = {
  ok: `● ra-hub.service - RA Hub FIX application\n${SVC_LOADED}\n     Active: active (running) since Sat 2026-12-19 09:29:57 EST; 30min ago\n   Main PID: 1234 (java)\n      Tasks: 58 (limit: 99999)\n     Memory: 4.1G\n        CPU: 41.203s\n     CGroup: /system.slice/ra-hub.service\n             └─1234 ${RA_CMD}\n\nDec 19 09:29:57 prod-fix01 systemd[1]: Started ra-hub.service - RA Hub FIX application.\nDec 19 09:30:01 prod-fix01 java[1234]: INFO  Session CLIENT1->BROKER: Logon accepted, HeartBtInt=30`,
  down: `× ra-hub.service - RA Hub FIX application\n${SVC_LOADED}\n     Active: failed (Result: exit-code) since Sat 2026-12-19 09:52:13 EST; 7min ago\n   Duration: 22min 16.004s\n    Process: 1234 ExecStart=/usr/bin/${RA_CMD} (code=exited, status=1/FAILURE)\n   Main PID: 1234 (code=exited, status=1/FAILURE)\n        CPU: 44.120s\n\nDec 19 09:52:12 prod-fix01 java[1234]: Exception in thread "main" java.lang.OutOfMemoryError: Java heap space\nDec 19 09:52:13 prod-fix01 systemd[1]: ra-hub.service: Main process exited, code=exited, status=1/FAILURE\nDec 19 09:52:13 prod-fix01 systemd[1]: ra-hub.service: Failed with result 'exit-code'.`,
  stopped: `○ ra-hub.service - RA Hub FIX application\n${SVC_LOADED}\n     Active: inactive (dead) since Sat 2026-12-19 09:45:02 EST; 14min ago\n   Duration: 15min 5.112s\n    Process: 1234 ExecStart=/usr/bin/${RA_CMD} (code=exited, status=143)\n   Main PID: 1234 (code=exited, status=143)\n\nDec 19 09:45:01 prod-fix01 systemd[1]: Stopping ra-hub.service - RA Hub FIX application...\nDec 19 09:45:02 prod-fix01 java[1234]: INFO  Session CLIENT1->BROKER: Logout sent\nDec 19 09:45:02 prod-fix01 systemd[1]: Stopped ra-hub.service - RA Hub FIX application.`,
};
sysCommand({
  id: "systemctl", name: "systemctl", title: "Check and control services", level: "Beginner",
  summary: "systemctl manages services: status shows whether RA Hub runs, its PID and its latest log lines; start, stop and restart control it.",
  outcomes: ["Read systemctl status", "Tell failed from stopped", "Restart a service safely", "Check state in scripts with is-active"],
  how: `<p>Services (daemons) are managed by systemd. <code>systemctl status ra-hub</code> is the first command when a FIX application misbehaves: it shows the state (<b>active</b>, <b>failed</b>, <b>inactive</b>), since when, the main PID and the last log lines. Changing state (start, stop, restart) needs root.</p>`,
  syntax: [S("action", "[sudo]", "Needed for start, stop and restart."), C("systemctl", "The command."), S("global", "status | start | stop | restart | is-active", "What to do."), S("path", "service", "The service name.")],
  situations: pick(["ok", "down", "stopped"]), situationQ: "What is the state of RA Hub?",
  controls: [{ k: "act", q: "What do you want to do?", tech: "action", choices: [opt("status", "status", "Show state, PID, memory and the last log lines."), opt("is-active", "is-active", "Print just active, inactive or failed. Handy in scripts."), opt("restart", "restart", "Stop and start again."), opt("start", "start", "Start the service."), opt("stop", "stop", "Stop the service cleanly (SIGTERM).")] },
    tg("sudo", "sudo", "Run as root", "Needed to start, stop or restart.")],
  defaults: { act: "status", sudo: false },
  safety: st => ["restart", "start", "stop"].includes(st.act) ? "caution" : "safe",
  root: st => ["restart", "start", "stop"].includes(st.act),
  build: st => [...(st.sudo ? [tok("sudo", "action", "Run as root.")] : []), tok("systemctl", "cmd", "Control systemd services."), tok(st.act, "global", { status: "Show the status.", "is-active": "Print only the state.", restart: "Stop, then start.", start: "Start it.", stop: "Stop it." }[st.act]), tok("ra-hub", "path", "The RA Hub service.")],
  run: (st, sc) => {
    if (st.act === "status") return { out: SVC_STATUS[sc], meaning: { ok: "<b>active (running)</b> since 09:29, main PID 1234. Healthy.", down: "<b>failed</b>: the java process exited with status 1, and the log line above says why: <b>OutOfMemoryError</b>. Restart it, then investigate (heap size, message store).", stopped: "<b>inactive (dead)</b>, after a clean Stopping/Stopped: someone stopped it on purpose (status 143 = SIGTERM). Not a crash. Check with the team before starting it." }[sc] };
    if (st.act === "is-active") return { out: { ok: "active", down: "failed", stopped: "inactive" }[sc], meaning: "Just the state. The exit code is 0 only for active, so scripts can test it." };
    if (!st.sudo) return { out: `Failed to ${st.act} ra-hub.service: Interactive authentication required.\nSee system logs and 'systemctl status ra-hub.service' for details.`, meaning: "Changing a service needs root. Add <code>sudo</code>." };
    const m = { restart: "RA Hub was restarted: it logs out (if running) and logs on again. Check with <code>systemctl status ra-hub</code>.", start: sc === "ok" ? "It was already running; nothing changed." : "RA Hub is starting. Watch it with <code>journalctl -u ra-hub -f</code>.", stop: sc === "ok" ? "RA Hub was stopped cleanly: Logout sent, state saved. Sessions are now down!" : "It wasn't running; nothing changed." }[st.act];
    return { out: "", meaning: "systemctl prints nothing when it works. " + m };
  },
  readState: { act: "status" },
  lessons: [{ id: "status", level: "Beginner", title: "Read systemctl status",
    explain: `<ul><li><b>● active (running)</b>: up. The Main PID is the java process.</li><li><b>× failed</b>: it crashed. The log lines at the bottom usually say why.</li><li><b>○ inactive (dead)</b>: stopped, normally on purpose.</li></ul><p>To restart: <code>sudo systemctl restart ra-hub</code>, then check the status again.</p>`,
    example: { cmd: "systemctl status ra-hub", why: "Is RA Hub up, and what did it log last?" },
    exercise: { task: "Restart RA Hub (you need root).", hint: "restart, with sudo.", solution: { act: "restart", sudo: true } },
    mcq: { q: "<code>systemctl status</code> shows <b>failed (Result: exit-code)</b>. What happened?", answer: 0, why: "The main process exited with an error code: a crash.", options: ["The process crashed with an error", "Someone stopped it cleanly", "It's still starting", "It's running but slow"] } }],
});

const J_OK = [
  ["Dec 19 09:29:57 prod-fix01 systemd[1]: Started ra-hub.service - RA Hub FIX application.", 6],
  ["Dec 19 09:29:58 prod-fix01 java[1234]: INFO  Starting RA Hub 4.2.1", 6],
  ["Dec 19 09:30:01 prod-fix01 java[1234]: INFO  Session CLIENT1->BROKER: Logon accepted, HeartBtInt=30", 6],
  ["Dec 19 09:30:20 prod-fix01 java[1234]: ERROR Order ORD2 rejected: Insufficient buying power", 3],
  ["Dec 19 09:31:10 prod-fix01 java[1234]: ERROR Session CLIENT1->BROKER: Disconnected", 3],
  ["Dec 19 09:31:40 prod-fix01 java[1234]: INFO  Session CLIENT1->BROKER: Logon accepted, HeartBtInt=30", 6],
];
const JOURNAL = {
  ok: J_OK,
  down: [...J_OK, ['Dec 19 09:52:12 prod-fix01 java[1234]: Exception in thread "main" java.lang.OutOfMemoryError: Java heap space', 3], ["Dec 19 09:52:12 prod-fix01 java[1234]:         at com.ra.hub.store.MessageStore.load(MessageStore.java:214)", 3],
    ["Dec 19 09:52:13 prod-fix01 systemd[1]: ra-hub.service: Main process exited, code=exited, status=1/FAILURE", 5], ["Dec 19 09:52:13 prod-fix01 systemd[1]: ra-hub.service: Failed with result 'exit-code'.", 4]],
  stopped: [...J_OK, ["Dec 19 09:45:01 prod-fix01 systemd[1]: Stopping ra-hub.service - RA Hub FIX application...", 6], ["Dec 19 09:45:02 prod-fix01 java[1234]: INFO  Session CLIENT1->BROKER: Logout sent", 6], ["Dec 19 09:45:02 prod-fix01 systemd[1]: Stopped ra-hub.service - RA Hub FIX application.", 6]],
};
sysCommand({
  id: "journalctl", name: "journalctl", title: "Read service logs", level: "Beginner",
  summary: "journalctl reads the systemd journal: everything a service printed, plus systemd's own messages about starts, stops and crashes.",
  outcomes: ["Read one service's log with -u", "Limit with -n and --since", "Follow live with -f", "Show only errors with -p err"],
  how: `<p>Services started by systemd log to the journal. <code>journalctl -u ra-hub</code> shows RA Hub's lines, oldest first, in a pager. Narrow it down with <code>-n 20</code> (last 20 lines), <code>--since "10 min ago"</code>, or <code>-p err</code> (errors only). <code>-f</code> follows live, like tail -f.</p>`,
  syntax: [C("journalctl", "The command."), S("global", "-u service", "Only this service."), S("global", "[-n N] [--since …] [-f] [-p err]", "Limit, follow or filter by priority.")],
  situations: pick(["ok", "down", "stopped"]), situationQ: "What happened to RA Hub?",
  controls: [{ k: "r", q: "Which lines?", tech: "range", mono: false, choices: [opt("", "All", "Everything, oldest first, in a pager.", "(none)"), opt("n", "-n 5", "The last 5 lines."), opt("since", '--since "10 min ago"', "Only lines from the last 10 minutes (since 09:50)."), opt("f", "-f", "The last lines, then follow new ones live.")] },
    tg("p", "-p err", "Errors only", "Only messages with priority error or worse.")],
  defaults: { r: "n", p: false },
  readState: { r: "n", p: false },
  build: st => [tok("journalctl", "cmd", "Query the systemd journal."), tok("-u ra-hub", "global", "Only the ra-hub service."), ...(st.r ? [tok({ n: "-n 5", since: '--since "10 min ago"', f: "-f" }[st.r], "global", { n: "Last 5 lines.", since: "Last 10 minutes.", f: "Follow live." }[st.r])] : []), ...(st.p ? [tok("-p err", "global", "Errors only.")] : [])],
  run: (st, sc) => {
    let L = JOURNAL[sc];
    if (st.p) L = L.filter(x => x[1] <= 3);
    if (st.r === "since") L = L.filter(x => x[0].slice(7, 15) >= "09:50:00");
    if (st.r === "n") L = L.slice(-5);
    if (st.r === "f") L = L.slice(-10);
    const out = L.length ? L.map(x => x[0]).join("\n") + (st.r === "f" ? "\n^C" : "") : "-- No entries --";
    return { out, meaning: !L.length ? "<b>No entries</b> for that filter: nothing was logged in the last 10 minutes." :
      sc === "down" ? "The journal shows the crash: <b>OutOfMemoryError</b> while loading the message store, then systemd records the failure." + (st.p ? " With <code>-p err</code> only the error lines remain." : "") :
      sc === "stopped" ? "A clean stop at 09:45: systemd's Stopping/Stopped lines, and RA Hub sent Logout. Someone stopped it." : "Normal activity, including the ORD2 reject and a disconnect followed by a successful reconnect." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Why did the service stop?",
    explain: `<p><code>systemctl status</code> shows the last few lines; <code>journalctl -u ra-hub</code> shows everything. Jump to the end with <code>-n 50</code>, or follow live with <code>-f</code> after a restart. <code>-p err</code> cuts the noise.</p>`,
    example: { cmd: "journalctl -u ra-hub -n 50", why: "The last 50 lines from RA Hub." },
    exercise: { task: "Show only RA Hub's <b>errors</b> from the <b>last 10 minutes</b>.", hint: '--since "10 min ago" and -p err.', solution: { r: "since", p: true } },
    preset: { sc: "down" },
    mcq: { q: "How do you follow a service's log live?", answer: 2, why: "-f follows, like tail -f.", options: ["journalctl -u ra-hub -n", "journalctl --live ra-hub", "journalctl -u ra-hub -f", "tail -f ra-hub"] } }],
});

/* ======================= system information ======================= */
sysCommand({
  id: "uptime", name: "uptime", title: "Uptime and load", level: "Beginner",
  summary: "uptime prints the time, how long the server has been up, how many users are logged in, and the load average.",
  outcomes: ["Spot an unexpected reboot", "Read the load average", "Use -p and -s"],
  how: `<p>The load average is the average number of processes running or waiting, over 1, 5 and 15 minutes. Compare it with the number of CPUs (4 here): below 4 is fine. A short uptime you didn't expect means the server rebooted, which explains every FIX session dropping at once.</p>`,
  syntax: [C("uptime", "The command."), S("global", "[-p | -s]", "<code>-p</code>: pretty uptime. <code>-s</code>: when it booted.")],
  situations: [...pick(["ok", "cpu"]), { id: "reboot", label: "The server rebooted a few minutes ago", desc: "A kernel panic triggered an automatic reboot at 09:56." }], situationQ: "What is happening on the server?",
  controls: [{ k: "o", q: "Which form?", tech: "option", mono: false, choices: [opt("", "Default", "Time, uptime, users and load.", "(none)"), opt("-p", "-p   pretty", "Just the uptime, in words."), opt("-s", "-s   since", "The date and time it booted.")] }],
  defaults: { o: "" },
  build: st => [tok("uptime", "cmd", "How long the system has been running."), ...(st.o ? [tok(st.o, "global", st.o === "-p" ? "Pretty format." : "Boot time.")] : [])],
  run: (st, sc) => {
    const rb = sc === "reboot";
    if (st.o === "-p") return { out: rb ? "up 4 minutes" : "up 2 days, 1 hour, 58 minutes", meaning: rb ? "Up only 4 minutes: <b>the server rebooted</b>." : "Up for 2 days." };
    if (st.o === "-s") return { out: rb ? "2026-12-19 09:56:00" : "2026-12-17 08:02:00", meaning: rb ? "It booted at 09:56 today: that's when every session dropped." : "It booted on 17 December." };
    return { out: rb ? " 10:00:00 up 4 min,  1 user,  load average: 1.85, 0.62, 0.22" : ` 10:00:00 up 2 days,  1:58,  2 users,  load average: ${loadOf(sc)}`,
      meaning: rb ? "<b>up 4 min</b>: an unexpected reboot. The high 1-minute load is the start-up. Check <code>journalctl -b -1</code> (the previous boot) for the cause." : sc === "cpu" ? "Load ≈ 1 on a 4-CPU server: one process is keeping one CPU busy. Not overloaded, but check <code>top</code>." : "Up 2 days, load 0.2 on 4 CPUs: idle." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Did the server reboot?",
    explain: `<p>Every FIX session dropped at the same moment? Run <code>uptime</code>. If it says <i>up 4 min</i>, the server rebooted. Then read the load average: three numbers for the last 1, 5 and 15 minutes.</p>`,
    example: { cmd: "uptime", why: "Uptime and load at a glance." },
    exercise: { task: "Show <b>when</b> the server booted.", hint: "-s.", solution: { o: "-s" } },
    mcq: { q: "On a 4-CPU server, the load average is 0.21. Is it busy?", answer: 1, why: "Load well below the number of CPUs means mostly idle.", options: ["Yes, 21% busy", "No, it's mostly idle", "It's overloaded", "Load average is a memory figure"] } }],
});

sysCommand({
  id: "free", name: "free", title: "Check memory usage", level: "Beginner",
  summary: "free shows total, used and available memory and swap. Look at 'available', not 'free'.",
  outcomes: ["Read free -h", "Understand available vs free", "Spot swapping"],
  how: `<p>Linux uses spare memory as disk cache (<b>buff/cache</b>), so <b>free</b> is usually small. That's fine: the cache is given back when needed. The number that matters is <b>available</b>. Heavy <b>swap</b> use means real memory pressure: everything slows down, and FIX heartbeats can be missed.</p>`,
  syntax: [C("free", "The command."), S("global", "[-h | -m | -g]", "Units: human-readable, MiB, GiB.")],
  situations: pick(["ok", "mem"]), situationQ: "What is happening on the server?",
  controls: [{ k: "u", q: "Which units?", tech: "units", mono: false, choices: [opt("-h", "-h   human-readable", "Gi and Mi."), opt("-m", "-m   MiB", "Mebibytes."), opt("", "Default (KiB)", "Kibibytes.", "(none)")] }],
  defaults: { u: "-h" },
  build: st => [tok("free", "cmd", "Memory usage."), ...(st.u ? [tok(st.u, "global", st.u === "-h" ? "Human-readable." : "In MiB.")] : [])],
  run: (st, sc) => {
    const m = memOf(sc), f = g => st.u === "-h" ? (g === 0 ? "0B" : g < 1 ? Math.round(g * 1024) + "Mi" : (g >= 10 ? Math.round(g) : g.toFixed(1)) + "Gi") : st.u === "-m" ? String(Math.round(g * 1024)) : String(Math.round(g * 1048576));
    const out = table([["", "total", "used", "free", "shared", "buff/cache", "available"], ["Mem:", f(m.total), f(m.used), f(m.free), f(m.shared), f(m.cache), f(m.avail)], ["Swap:", f(m.swap), f(m.swapUsed), f(m.swap - m.swapUsed), "", "", ""]], [1, 2, 3, 4, 5, 6]);
    return { out: out.replace(/ +$/gm, ""), meaning: sc === "mem" ? "<b>Only 380 Mi available</b> and swap nearly full: the server is out of memory. Find the culprit with <code>ps aux --sort=-%mem | head</code>." : "<b>8.9 Gi available</b>. 'free' looks low only because Linux uses spare memory as cache; that's normal." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Available, not free",
    explain: `<p>In <code>free -h</code>, read <b>available</b>: how much memory new work can still get. Low available plus growing swap use is the real warning sign.</p>`,
    example: { cmd: "free -h", why: "Memory and swap, readable." },
    exercise: { task: "Show memory in <b>MiB</b>.", hint: "-m.", solution: { u: "-m" } },
    mcq: { q: "free shows 'free 210Mi' but 'available 8.9Gi'. Is memory short?", answer: 0, why: "Most of the memory is cache that can be reclaimed. Available is what counts.", options: ["No: 8.9Gi is available", "Yes: only 210Mi is free", "Yes: swap is used", "Can't tell"] } }],
});

const EPOCH = Date.UTC(2026, 11, 19, 15, 0, 0) / 1000;
const DATE_F = [
  opt("", "date", "Default: local date and time, with the time zone.", "(none)"),
  opt("-u", "date -u", "The same moment in UTC. FIX timestamps (tag 52 SendingTime) are UTC."),
  opt("iso", "date '+%Y-%m-%d %H:%M:%S'", "Your own format: year-month-day hours:minutes:seconds, like the log timestamps."),
  opt("fix", "date -u '+%Y%m%d-%H:%M:%S.%3N'", "The FIX UTCTimestamp format used in SendingTime (52), with milliseconds."),
  opt("s", "date +%s", "Seconds since 1 Jan 1970 (epoch). Handy for calculating time differences."),
  opt("y", "date -d yesterday +%F", "Yesterday's date as YYYY-MM-DD: useful for finding yesterday's log file."),
];
sysCommand({
  id: "date", name: "date", title: "Check the server date and time", level: "Beginner",
  summary: "date prints the current date and time, in local time or UTC, in any format you choose.",
  outcomes: ["Check local time and UTC", "Print the FIX timestamp format", "Format dates for file names"],
  how: `<p>FIX timestamps (SendingTime, TransactTime) are in <b>UTC</b>; the server's local clock here is New York time. <code>date -u</code> shows UTC. A <code>+FORMAT</code> builds any layout: <code>%Y</code> year, <code>%m</code> month, <code>%d</code> day, <code>%H:%M:%S</code> time, <code>%3N</code> milliseconds.</p>`,
  syntax: [C("date", "The command."), S("global", "[-u] [-d when]", "<code>-u</code>: UTC. <code>-d</code>: another date, like yesterday."), S("test", "[+FORMAT]", "The output format.")],
  controls: [{ k: "f", q: "What do you want to see?", tech: "format", choices: DATE_F }],
  defaults: { f: "" },
  build: st => { const L = DATE_F.find(x => x.value === st.f).label.split(" ").slice(1).join(" "); return [tok("date", "cmd", "Print the date and time."), ...(L ? [tok(L, "global", DATE_F.find(x => x.value === st.f).desc)] : [])]; },
  run: st => ({ out: { "": "Sat Dec 19 10:00:00 EST 2026", "-u": "Sat Dec 19 15:00:00 UTC 2026", iso: "2026-12-19 10:00:00", fix: "20261219-15:00:00.000", s: String(EPOCH), y: "2026-12-18" }[st.f],
    meaning: { "": "Local time, New York (EST, UTC-5).", "-u": "UTC is 5 hours ahead of New York in winter. Compare this with SendingTime (52) when a counterparty complains about timestamps.", iso: "The same layout as our log timestamps.", fix: "Exactly the FIX UTCTimestamp layout: YYYYMMDD-HH:MM:SS.sss.", s: "Epoch seconds: subtract two of them to get a difference in seconds.", y: "Yesterday's date, e.g. to build a file name like application.log.2026-12-18.gz." }[st.f] }),
  lessons: [{ id: "use", level: "Beginner", title: "Local time vs UTC",
    explain: `<p>Our logs use local time (New York), but FIX timestamps use UTC. When matching a log line with a SendingTime, convert first: <code>date -u</code>.</p>`,
    example: { cmd: "date -u '+%Y%m%d-%H:%M:%S.%3N'", why: "The current time as a FIX UTCTimestamp." },
    exercise: { task: "Print the current time in <b>UTC</b>.", hint: "date -u.", solution: { f: "-u" } },
    mcq: { q: "Which time zone does FIX use in SendingTime (52)?", answer: 2, why: "FIX UTCTimestamp fields are always UTC.", options: ["The sender's local time", "The exchange's local time", "UTC", "Whatever the session config says"] } }],
});

sysCommand({
  id: "timedatectl", name: "timedatectl", title: "Check time zone and clock sync", level: "Beginner",
  summary: "timedatectl shows the local time, UTC, time zone and whether the clock is synchronised with NTP.",
  outcomes: ["Check the time zone", "Check NTP synchronisation", "Turn on NTP"],
  how: `<p>A drifting clock causes FIX problems: counterparties reject messages whose SendingTime is too far off (session Reject 35=3 with 373=10, SendingTime accuracy problem). <code>timedatectl</code> shows at a glance whether the clock is synchronised (<b>System clock synchronized: yes</b>).</p>`,
  syntax: [C("timedatectl", "The command."), S("global", "[status | list-timezones | set-ntp true]", "Show status (default), list zones, or enable NTP.")],
  situations: TIME_SITS, situationQ: "What is happening with the clock?",
  controls: [{ k: "a", q: "What do you want to do?", tech: "action", choices: [opt("", "status", "Show the time, zone and sync state (the default).", "(none)"), opt("tz", "list-timezones | grep -E 'London|New_York|Tokyo'", "Find time zone names."), opt("ntp", "set-ntp true", "Turn on NTP synchronisation. Needs root.")] }, tg("sudo", "sudo", "Run as root", "Needed for set-ntp.")],
  defaults: { a: "", sudo: false },
  root: st => st.a === "ntp",
  safety: st => st.a === "ntp" ? "caution" : "safe",
  build: st => [...(st.sudo ? [tok("sudo", "action", "Run as root.")] : []), tok("timedatectl", "cmd", "Time and date settings."), ...(st.a === "tz" ? [tok("list-timezones", "global", "List zone names."), tok("|", "op", "Pipe."), tok("grep -E 'London|New_York|Tokyo'", "test", "Only these three.")] : st.a === "ntp" ? [tok("set-ntp true", "global", "Enable NTP sync.")] : [])],
  run: (st, sc) => {
    if (st.a === "tz") return { out: "America/New_York\nAsia/Tokyo\nEurope/London", meaning: "Time zone names, to use with <code>timedatectl set-timezone</code>." };
    if (st.a === "ntp") return st.sudo ? { out: "", meaning: sc === "drift" ? "NTP is turned on; chronyd starts and pulls the clock back in sync within minutes. Check the status again." : "NTP was already on; nothing changed." } : { out: "Failed to set ntp: Interactive authentication required.", meaning: "Needs root: add <code>sudo</code>." };
    const s = sc === "drift" ? "02" : "00";
    return { out: `               Local time: Sat 2026-12-19 10:00:${s} EST\n           Universal time: Sat 2026-12-19 15:00:${s} UTC\n                 RTC time: Sat 2026-12-19 15:00:${s}\n                Time zone: America/New_York (EST, -0500)\nSystem clock synchronized: ${sc === "drift" ? "no" : "yes"}\n              NTP service: ${sc === "drift" ? "inactive" : "active"}\n          RTC in local TZ: no`,
      meaning: sc === "drift" ? "<b>System clock synchronized: no</b> and <b>NTP service: inactive</b>: nothing keeps the clock right, and it has already drifted. Counterparties may reject our messages for SendingTime accuracy. Fix: <code>sudo timedatectl set-ntp true</code>." : "The clock is synchronised by NTP, and the zone is New York (UTC-5)." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Is the clock synchronised?",
    explain: `<p>Look for two lines: <b>System clock synchronized: yes</b> and <b>NTP service: active</b>. If either is wrong, turn NTP on (<code>sudo timedatectl set-ntp true</code>) and tell the infrastructure team.</p>`,
    example: { cmd: "timedatectl", why: "Time zone and sync status." },
    exercise: { task: "The clock isn't synchronised. <b>Turn on NTP</b>.", hint: "set-ntp true, with sudo.", solution: { a: "ntp", sudo: true } },
    preset: { sc: "drift" },
    mcq: { q: "A counterparty rejects messages with 373=10 (SendingTime accuracy problem). What do you check?", answer: 1, why: "A drifting clock makes SendingTime wrong.", options: ["df -h", "timedatectl: is the clock synchronised?", "ss -tnp", "ls -l"] } }],
});

sysCommand({
  id: "who", name: "who", title: "Who is logged in", level: "Beginner",
  summary: "who lists the users logged in to the server, where from and since when. who -b shows the last boot time.",
  outcomes: ["See who's logged in", "Check the boot time with -b"],
  how: `<p>Before restarting a service or rebooting, check who else is working on the server. Each line shows the user, terminal, login time and the IP they came from.</p>`,
  syntax: [C("who", "The command."), S("global", "[-H] [-b]", "<code>-H</code>: column headings. <code>-b</code>: last boot time.")],
  controls: [tg("H", "-H", "Column headings", "Print a header line."), tg("b", "-b", "Last boot time", "Show when the system booted instead of the users.")],
  defaults: { H: false, b: false },
  build: st => [tok("who", "cmd", "Show who is logged on."), ...flagTok(st, [["H", "H", "headings"], ["b", "b", "boot time"]])],
  run: st => {
    const head = st.H ? "NAME     LINE         TIME             COMMENT\n" : "";
    if (st.b) return { out: head + "         system boot  2026-12-17 08:02", meaning: "The server booted on 17 December at 08:02." };
    return { out: head + "fix      pts/0        2026-12-19 09:12 (10.10.5.5)\nalice    pts/1        2026-12-19 09:40 (10.10.5.8)", meaning: "Two people are logged in: you (fix) and <b>alice</b>, since 09:40. Tell her before restarting anything." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Who else is here?",
    explain: `<p>Run <code>who</code> before a restart. <code>who -b</code> gives the boot time, like <code>uptime -s</code>.</p>`,
    example: { cmd: "who -H", why: "Logged-in users with headings." },
    exercise: { task: "Show the <b>last boot time</b>.", hint: "-b.", solution: { b: true } },
    mcq: { q: "What does the last column in <code>who</code> show?", answer: 3, why: "Where the user connected from (IP or host).", options: ["Idle time", "The process ID", "The shell", "Where the user logged in from"] } }],
});

/* ======================= permissions ======================= */
const PERM_FILES = { "session.log": ["644", "fix"], "/opt/fix/bin/start-fix.sh": ["755", "fix"], "/opt/fix/config": ["750", "fix", true], "/var/log/ra-hub/application.log": ["640", "rahub"] };
const rwx = m => [6, 3, 0].map(s => { const v = (m >> s) & 7; return (v & 4 ? "r" : "-") + (v & 2 ? "w" : "-") + (v & 1 ? "x" : "-"); }).join("");
function applyMode(old, mode) {
  if (/^\d+$/.test(mode)) return parseInt(mode, 8);
  const [, who, op, what] = mode.match(/^([ugoa]+)([+-])([rwx]+)$/);
  let bits = 0; [...what].forEach(c => bits |= { r: 4, w: 2, x: 1 }[c]);
  let mask = 0; [...who].forEach(w => mask |= { u: bits << 6, g: bits << 3, o: bits, a: (bits << 6) | (bits << 3) | bits }[w]);
  return op === "+" ? old | mask : old & ~mask;
}
sysCommand({
  id: "chmod", name: "chmod", title: "Change permissions", level: "Intermediate",
  summary: "chmod changes who may read, write and execute a file. Use numbers (640) or letters (u+x, o-r).",
  outcomes: ["Read rwx and numeric modes", "Make a script executable", "Lock down a config", "Avoid breaking directories with -R"],
  how: `<p>Each file has three permission sets: <b>u</b>ser (owner), <b>g</b>roup, <b>o</b>thers. Each is r (4), w (2), x (1). <code>640</code> = owner rw-, group r--, others ---. For directories, <b>x</b> means "may enter". Only the owner (or root) can chmod a file.</p>`,
  syntax: [C("chmod", "The command."), S("global", "[-R] [-v]", "<code>-R</code>: recursive. <code>-v</code>: print each change."), S("test", "mode", "Numeric (640) or symbolic (u+x, o-r)."), S("path", "file", "The target.")],
  safety: "caution",
  controls: [{ k: "mode", q: "Which permissions?", tech: "mode", choices: [opt("640", "640   rw-r-----", "Owner read/write, group read, others nothing. Good for logs and configs."), opt("600", "600   rw-------", "Owner only. For keys and passwords."), opt("644", "644   rw-r--r--", "Everyone can read."), opt("755", "755   rwxr-xr-x", "Executable by everyone; for scripts and directories."), opt("u+x", "u+x", "Add execute for the owner."), opt("o-r", "o-r", "Remove read for others.")] },
    { k: "f", q: "Which file?", tech: "file", choices: [opt("session.log", "session.log", "Our FIX log (owner fix, 644)."), opt("/opt/fix/bin/start-fix.sh", "/opt/fix/bin/start-fix.sh", "A start script (owner fix, 755)."), opt("/opt/fix/config", "/opt/fix/config", "The config directory (owner fix, 750)."), opt("/var/log/ra-hub/application.log", "/var/log/ra-hub/application.log", "Owned by user rahub, not us.")] },
    tg("R", "-R", "Recursive", "Apply to a directory and everything inside it."), tg("v", "-v", "Print each change", "Verbose.")],
  defaults: { mode: "u+x", f: "/opt/fix/bin/start-fix.sh", R: false, v: true },
  build: st => [tok("chmod", "cmd", "Change mode."), ...flagTok(st, [["R", "R", "recursive"], ["v", "v", "print each change"]]), tok(st.mode, "test", "The new permissions."), tok(st.f, "path", "The target.")],
  run: st => {
    const [p0, owner, isDir] = PERM_FILES[st.f], old = parseInt(p0, 8);
    if (owner !== "fix") return { out: `chmod: changing permissions of '${st.f}': Operation not permitted`, meaning: "<b>Operation not permitted</b>: only the owner (rahub) or root can change it." };
    const line = (name, o) => { const n = applyMode(o, st.mode); return n === o ? `mode of '${name}' retained as 0${o.toString(8)} (${rwx(o)})` : `mode of '${name}' changed from 0${o.toString(8)} (${rwx(o)}) to 0${n.toString(8)} (${rwx(n)})`; };
    const items = [[st.f, old], ...(isDir && st.R ? CFG.map(f => [`${st.f}/${f}`, parseInt(f.endsWith(".jks") ? "600" : "640", 8)]) : [])];
    const out = st.v ? items.map(([n, o]) => line(n, o)).join("\n") : "";
    const n = applyMode(old, st.mode);
    let m = `Now <code>${(isDir ? "d" : "-") + rwx(n)}</code>.`;
    if (isDir && !(n & 0o100)) m += " <b>Careful:</b> the directory lost its <b>x</b> bit, so nobody (not even you) can open files in it any more. Directories need x; restore it with <code>chmod 750</code>.";
    else if (isDir && st.R && /^\d/.test(st.mode) && st.mode !== "640" && st.mode !== "600") m += " With -R the same number went onto every file, including the private keystores. Use symbolic modes, or find -type f / -type d, to treat files and directories differently.";
    else if (st.f.endsWith(".sh") && (n & 0o100)) m += " The owner can run the script.";
    else if (!(n & 0o004)) m += " Others can no longer read it.";
    return { out, meaning: m };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Numbers and letters",
    explain: `<p>Numbers set everything at once: <code>chmod 640 session.log</code>. Letters change one thing: <code>chmod u+x start-fix.sh</code>, <code>chmod o-r session.cfg</code>. Be careful with <code>-R</code> and numbers on directories: <code>chmod -R 640 dir</code> removes the x that directories need.</p>`,
    example: { cmd: "chmod 640 session.log", why: "Owner read/write, group read, others nothing." },
    exercise: { task: "Make session.log readable only by its owner and group (<b>640</b>), printing the change.", hint: "640, with -v.", solution: { mode: "640", f: "session.log", R: false, v: true } },
    mcq: { q: "What does 640 mean?", answer: 0, why: "6 = rw (4+2), 4 = r, 0 = nothing.", options: ["Owner rw, group r, others none", "Owner rwx, group r, others none", "Everyone can read", "Owner r, group rw"] } }],
  challenges: [{ title: "Break the config directory", level: "Advanced", task: "See what happens with <b>chmod -R 640</b> on /opt/fix/config (with -v).", hint: "640, the config directory, -R and -v.", solution: { mode: "640", f: "/opt/fix/config", R: true, v: true } }],
});

sysCommand({
  id: "chown", name: "chown", title: "Change owner and group", level: "Intermediate",
  summary: "chown changes a file's owner and group (owner:group). Only root can give files away, so it is used with sudo.",
  outcomes: ["Change owner:group", "Change a directory tree with -R", "Read Operation not permitted"],
  how: `<p><code>chown rapid:rapid session.log</code> makes rapid the owner and group. Only root can change the owner, so you'll usually run it with sudo. A typical case: files copied as root that the FIX user can no longer write.</p>`,
  syntax: [S("action", "[sudo]", "Changing the owner needs root."), C("chown", "The command."), S("global", "[-R] [-v]", "Recursive, verbose."), S("test", "owner:group", "The new owner and group."), S("path", "file", "The target.")],
  safety: "caution",
  controls: [{ k: "o", q: "New owner and group?", tech: "owner:group", choices: [opt("rapid:rapid", "rapid:rapid", "User and group rapid."), opt("fix:fix", "fix:fix", "User and group fix (already the owner).")] },
    { k: "f", q: "Which file?", tech: "file", choices: [opt("session.log", "session.log", "A file owned by fix."), opt("/opt/fix/config", "/opt/fix/config", "A directory with 5 files.")] },
    tg("sudo", "sudo", "Run as root", "Needed to change ownership."), tg("R", "-R", "Recursive", "The directory and everything in it."), tg("v", "-v", "Print each change", "Verbose.")],
  defaults: { o: "rapid:rapid", f: "session.log", sudo: false, R: false, v: true },
  root: () => true,
  build: st => [...(st.sudo ? [tok("sudo", "action", "Run as root.")] : []), tok("chown", "cmd", "Change owner."), ...flagTok(st, [["R", "R", "recursive"], ["v", "v", "print each change"]]), tok(st.o, "test", "New owner:group."), tok(st.f, "path", "The target.")],
  run: st => {
    const items = [st.f, ...(st.f === "/opt/fix/config" && st.R ? CFG.map(f => `${st.f}/${f}`) : [])];
    const same = st.o === "fix:fix";
    if (!st.sudo && !same) return { out: items.map(i => `chown: changing ownership of '${i}': Operation not permitted`).join("\n"), meaning: "Only root can give a file to another user. Add <code>sudo</code>." };
    const out = st.v ? items.map(i => same ? `ownership of '${i}' retained as fix:fix` : `changed ownership of '${i}' from fix:fix to ${st.o}`).join("\n") : "";
    return { out, meaning: same ? "Nothing changed: fix already owns it." : `${st.o.split(":")[0]} now owns ${items.length > 1 ? "the directory and all its files" : st.f}. User fix can no longer change ${items.length > 1 ? "them" : "it"} unless group permissions allow it.` + (st.f === "/opt/fix/config" && !st.R ? " Without -R, only the directory itself changed, not the files inside." : "") };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Give files to the right user",
    explain: `<p><code>sudo chown -R fix:fix /opt/fix/config</code> hands the whole config tree back to fix, e.g. after someone copied files in as root.</p>`,
    example: { cmd: "sudo chown rapid:rapid session.log", why: "Make rapid the owner." },
    exercise: { task: "Give the whole <b>/opt/fix/config</b> directory and its files to <b>rapid:rapid</b>, printing each change.", hint: "sudo, -R and -v.", solution: { o: "rapid:rapid", f: "/opt/fix/config", sudo: true, R: true, v: true } },
    mcq: { q: "Why does <code>chown rapid session.log</code> fail as user fix?", answer: 2, why: "Only root may change a file's owner.", options: ["rapid doesn't exist", "The file is open", "Only root can change the owner", "You need -R"] } }],
});

sysCommand({
  id: "sudo", name: "sudo", title: "Run a command as root", level: "Beginner",
  summary: "sudo runs one command with root privileges, if the sudoers rules allow it. sudo -l lists what you may run.",
  outcomes: ["Run an allowed command as root", "List your rights with -l", "Read sudo's refusals"],
  how: `<p>Production users usually get <b>limited</b> sudo: only specific commands, such as restarting their own service. sudo asks for <b>your</b> password (not root's) and logs every command. <code>sudo -l</code> shows exactly what you're allowed to run.</p>`,
  syntax: [C("sudo", "The command."), S("global", "[-l]", "List what you may run."), S("path", "command", "The command to run as root.")],
  situations: [{ id: "ok", label: "fix has limited sudo rights", desc: "fix may manage ra-hub and run tcpdump, nothing else." }, { id: "none", label: "fix has no sudo rights", desc: "fix isn't in the sudoers file." }], situationQ: "What are fix's rights?",
  controls: [{ k: "c", q: "What do you want to run?", tech: "command", choices: [opt("-l", "-l", "List what you may run."), opt("restart", "systemctl restart ra-hub", "Restart RA Hub."), opt("shadow", "cat /etc/shadow", "Read the password hashes: not something a FIX user may do.")] }],
  defaults: { c: "-l" },
  safety: st => st.c === "restart" ? "caution" : "safe",
  build: st => [tok("sudo", "cmd", "Run as root."), tok(st.c === "-l" ? "-l" : st.c === "restart" ? "systemctl restart ra-hub" : "cat /etc/shadow", st.c === "-l" ? "global" : "path", st.c === "-l" ? "List allowed commands." : "The command to run as root.")],
  run: (st, sc) => {
    const pw = "[sudo] password for fix: ";
    if (sc === "none") return { out: pw + "\n" + (st.c === "-l" ? "Sorry, user fix may not run sudo on prod-fix01." : "fix is not in the sudoers file.  This incident will be reported."), meaning: "fix has <b>no sudo rights</b> at all, and the attempt is logged. Ask the system administrators." };
    if (st.c === "-l") return { out: pw + "\nMatching Defaults entries for fix on prod-fix01:\n    !visiblepw, always_set_home, env_reset, secure_path=/sbin\\:/bin\\:/usr/sbin\\:/usr/bin\n\nUser fix may run the following commands on prod-fix01:\n    (root) /usr/bin/systemctl start ra-hub, /usr/bin/systemctl stop ra-hub, /usr/bin/systemctl restart ra-hub\n    (root) /usr/sbin/tcpdump", meaning: "fix may start, stop and restart <b>ra-hub</b> and run <b>tcpdump</b> as root. Nothing else." };
    if (st.c === "restart") return { out: pw, meaning: "After your password, RA Hub restarts. It's in your allowed list, so sudo runs it." };
    return { out: pw + "\nSorry, user fix is not allowed to execute '/usr/bin/cat /etc/shadow' as root on prod-fix01.", meaning: "This command isn't in fix's allowed list. The refusal is logged." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "What may I run?",
    explain: `<p>Start with <code>sudo -l</code>: it lists your allowed commands. Use the exact paths and arguments shown there. The password is your own.</p>`,
    example: { cmd: "sudo systemctl status ra-hub", why: "Check RA Hub with root privileges." },
    exercise: { task: "Restart RA Hub with sudo.", hint: "systemctl restart ra-hub.", solution: { c: "restart" } },
    mcq: { q: "Which password does sudo ask for?", answer: 1, why: "Your own: sudo checks that you are you, then applies the sudoers rules.", options: ["root's", "Your own", "The service account's", "None"] } }],
});

/* ======================= archives ======================= */
const TAR_FILES = ["logs/", "logs/session.log", "logs/messages.log", "logs/event.log"];
const TAR_LONG = ["drwxr-xr-x fix/fix           0 2026-12-19 09:58 logs/", "-rw-r--r-- fix/fix     2516582 2026-12-19 09:55 logs/session.log", "-rw-r--r-- fix/fix    15728640 2026-12-19 09:58 logs/messages.log", "-rw-r--r-- fix/fix      122880 2026-12-19 09:30 logs/event.log"];
sysCommand({
  id: "tar", name: "tar", title: "Bundle files into an archive", level: "Beginner",
  summary: "tar packs a directory into one archive file (and with -z compresses it), lists an archive's contents, or extracts it.",
  outcomes: ["Create an archive (c)", "Compress with z", "List before extracting (t)", "Extract (x)"],
  how: `<p>tar's first letter says what to do: <b>c</b> create, <b>t</b> list, <b>x</b> extract. Add <b>z</b> for gzip (.tar.gz), <b>v</b> to list files as they're processed, and <b>f</b> followed by the archive name. So: <code>tar -czvf logs.tar.gz logs/</code> to create, <code>tar -tzvf</code> to look inside, <code>tar -xzvf</code> to extract.</p>`,
  syntax: [C("tar", "The command."), S("global", "-c|-t|-x [z] [v] f", "Create, list or extract; z gzip; v verbose; f archive file name."), S("path", "archive [files]", "The archive, then (for create) what to put in it.")],
  controls: [{ k: "m", q: "What do you want to do?", tech: "mode", choices: [opt("c", "c   create", "Pack logs/ into an archive."), opt("t", "t   list", "Show what's inside without extracting."), opt("x", "x   extract", "Unpack the archive into the current directory. Overwrites files with the same names.")] },
    tg("z", "z", "gzip compression (.tar.gz)", "Compress (or decompress) with gzip."), tg("v", "v", "Verbose", "List each file.")],
  defaults: { m: "c", z: true, v: true },
  safety: st => st.m === "t" ? "safe" : "caution",
  build: st => { const name = st.z ? "logs.tar.gz" : "logs.tar"; return [tok("tar", "cmd", "Tape archive."), tok("-" + st.m + (st.z ? "z" : "") + (st.v ? "v" : "") + "f", "global", [`<code>${st.m}</code>: ${{ c: "create", t: "list", x: "extract" }[st.m]}`, st.z ? "<code>z</code>: gzip" : "", st.v ? "<code>v</code>: verbose" : "", "<code>f</code>: the archive file name follows"].filter(Boolean).join("<br>")), tok(name, "path", "The archive file."), ...(st.m === "c" ? [tok("logs/", "path", "What to pack.")] : [])]; },
  run: st => {
    const name = st.z ? "logs.tar.gz" : "logs.tar";
    const out = st.m === "t" ? (st.v ? TAR_LONG : TAR_FILES).join("\n") : st.v ? TAR_FILES.join("\n") : "";
    return { out, meaning: { c: `Created <b>${name}</b>${st.z ? ", compressed (about 10% of the original size for logs)" : " (not compressed: add z)"}.`, t: "The archive's contents. Nothing was extracted. Always look before you extract.", x: `Extracted into ./logs/. Files with the same names were <b>overwritten</b>.` }[st.m] };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Create, list, extract",
    explain: `<table class="ref"><tr><td><code>tar -czvf logs.tar.gz logs/</code></td><td>create, compressed</td></tr><tr><td><code>tar -tzvf logs.tar.gz</code></td><td>list contents</td></tr><tr><td><code>tar -xzvf logs.tar.gz</code></td><td>extract</td></tr></table><p>Keep <b>f</b> last in the group, because the archive name must follow it.</p>`,
    example: { cmd: "tar -czvf logs.tar.gz logs/", why: "Pack and compress the logs to send them." },
    exercise: { task: "<b>List</b> the contents of the compressed archive, with details.", hint: "t, z and v.", solution: { m: "t", z: true, v: true } },
    mcq: { q: "In <code>tar -czvf</code>, why must f come last?", answer: 0, why: "f takes the next word as the archive file name.", options: ["The archive name must follow f", "f means 'fast'", "Order doesn't matter at all", "f must be last for z to work"] } }],
});

sysCommand({
  id: "gzip", name: "gzip", title: "Compress files", level: "Beginner",
  summary: "gzip compresses a file and replaces it with file.gz. Logs usually shrink by about 90%.",
  outcomes: ["Compress a file", "Keep the original with -k", "See the ratio with -v", "Never gzip the live log"],
  how: `<p><code>gzip session.log.old</code> replaces the file with <code>session.log.old.gz</code>. <code>-k</code> keeps the original, <code>-v</code> shows the saving. Don't gzip a log the engine is still writing to: logrotate does it safely.</p>`,
  syntax: [C("gzip", "The command."), S("global", "[-k] [-v] [-9]", "Keep the original, verbose, best compression."), S("path", "file", "The file.")],
  situations: [{ id: "ok", label: "No .gz file exists yet", desc: "Normal case." }, { id: "exists", label: "session.log.old.gz already exists", desc: "Someone compressed an earlier copy." }], situationQ: "What is on disk?",
  controls: [{ k: "f", q: "Which file?", tech: "file", choices: [opt("session.log.old", "session.log.old", "A 1.3 GB old log nobody writes to."), opt("session.log", "session.log", "Today's live log, still being written by the engine.")] },
    tg("k", "-k", "Keep the original", "Write file.gz and keep file."), tg("v", "-v", "Show the result", "Print the compression ratio."), tg("n9", "-9", "Best compression", "Slower, slightly smaller.")],
  defaults: { f: "session.log.old", k: false, v: true, n9: false },
  safety: "caution",
  build: st => [tok("gzip", "cmd", "Compress."), ...flagTok(st, [["k", "k", "keep the original"], ["v", "v", "verbose"], ["n9", "9", "best compression"]]), tok(st.f, "path", "The file.")],
  run: (st, sc) => {
    if (sc === "exists" && st.f === "session.log.old") return { out: "gzip: session.log.old.gz already exists; do you wish to overwrite (y or n)? ", meaning: "gzip stops before overwriting an existing .gz. Answer n and rename one of them." };
    const r = st.n9 ? "91.6%" : "91.2%", res = st.k ? `created ${st.f}.gz` : `replaced with ${st.f}.gz`;
    return { out: st.v ? `${st.f}:\t ${r} -- ${res}` : "", meaning: st.f === "session.log" ? "<b>Bad idea</b>: the engine still has session.log open and keeps writing to the old, now deleted file; new messages are lost until it reopens the log. Let logrotate handle the live log." : `${st.f}.gz is about 9% of the original size.${st.k ? " The original is kept." : " The original is gone, replaced by the .gz."}` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Compress old logs",
    explain: `<p><code>gzip -v session.log.old</code> frees about 90% of its space. Add <code>-k</code> if you need the original too. To read it later: <code>zcat</code>, <code>zgrep</code>, <code>zless</code>.</p>`,
    example: { cmd: "gzip -v session.log.old", why: "Compress the old log and show the saving." },
    exercise: { task: "Compress session.log.old, <b>keeping the original</b>, and show the result.", hint: "-k and -v.", solution: { f: "session.log.old", k: true, v: true } },
    mcq: { q: "Why not gzip the live session.log?", answer: 2, why: "The engine keeps writing to the open (now deleted) file.", options: ["gzip can't compress text", "It needs root", "The engine keeps writing to the old file and new data is lost", "It would be too slow"] } }],
});

sysCommand({
  id: "gunzip", name: "gunzip", title: "Decompress files", level: "Beginner",
  summary: "gunzip restores file.gz to file. -c writes to the screen instead, -t tests the archive, -k keeps the .gz.",
  outcomes: ["Decompress a .gz", "Keep the .gz with -k", "Test integrity with -t", "Decompress to the screen with -c"],
  how: `<p><code>gunzip session.log.1.gz</code> replaces it with <code>session.log.1</code>. If you only want to read it, <code>zcat</code> or <code>gunzip -c</code> leaves the file untouched. <code>-t</code> checks the file isn't corrupt, useful after a transfer.</p>`,
  syntax: [C("gunzip", "The command."), S("global", "[-k] [-c] [-t] [-v]", "Keep, to stdout, test, verbose."), S("path", "file.gz", "The compressed file.")],
  situations: [{ id: "ok", label: "The file is intact", desc: "A good .gz file." }, { id: "corrupt", label: "The file was cut short in transfer", desc: "An interrupted scp left a truncated file." }], situationQ: "What is the state of the file?",
  controls: [{ k: "a", q: "What do you want?", tech: "mode", mono: false, choices: [opt("", "Decompress (replace the .gz)", "Write session.log.1 and remove the .gz.", "(none)"), opt("-k", "-k   decompress, keep the .gz", "Write session.log.1 and keep the .gz."), opt("-c", "-c | head -2   to the screen", "Print the content; change nothing on disk."), opt("-t", "-t   test only", "Check the file; print nothing if it's fine.")] },
    tg("v", "-v", "Verbose", "Report what happened.")],
  defaults: { a: "", v: true },
  safety: st => st.a === "-c" || st.a === "-t" ? "safe" : "caution",
  build: st => [tok("gunzip", "cmd", "Decompress."), ...(st.a ? [tok(st.a, "global", { "-k": "Keep the .gz.", "-c": "Write to standard output.", "-t": "Test integrity." }[st.a])] : []), ...(st.v ? [tok("-v", "global", "Verbose.")] : []), tok("session.log.1.gz", "path", "Yesterday's compressed log."), ...(st.a === "-c" ? [tok("|", "op", "Pipe."), tok("head -2", "cmd", "First two lines.")] : [])],
  run: (st, sc) => {
    if (sc === "corrupt") return { out: "gzip: session.log.1.gz: unexpected end of file", meaning: "<b>unexpected end of file</b>: the archive is truncated (the transfer was interrupted). Copy it again and compare sizes or checksums (<code>sha256sum</code>)." };
    if (st.a === "-t") return { out: st.v ? "session.log.1.gz:\t OK" : "", meaning: "The archive is intact." + (st.v ? "" : " (Silence means OK.)") };
    if (st.a === "-c") return { out: YESTERDAY_LOG.slice(0, 2).join("\n"), meaning: "Printed to the screen, like zcat. The .gz on disk is unchanged." };
    return { out: st.v ? `session.log.1.gz:\t 90.8% -- ${st.a === "-k" ? "created" : "replaced with"} session.log.1` : "", meaning: st.a === "-k" ? "session.log.1 was created and the .gz kept." : "session.log.1.gz was replaced by session.log.1, about 10 times bigger." };
  },
  readState: { a: "-t", v: true },
  lessons: [{ id: "use", level: "Beginner", title: "Decompress safely",
    explain: `<p>To just read: <code>zcat</code> or <code>gunzip -c</code>. To check a transferred file: <code>gunzip -tv</code>. To unpack but keep the original: <code>gunzip -k</code>.</p>`,
    example: { cmd: "gunzip -tv session.log.1.gz", why: "Is the file intact after the transfer?" },
    exercise: { task: "Decompress session.log.1.gz but <b>keep the .gz</b>, reporting what happened.", hint: "-k and -v.", solution: { a: "-k", v: true } },
    mcq: { q: "gunzip says <i>unexpected end of file</i>. What happened?", answer: 3, why: "The .gz is incomplete, typically after an interrupted transfer.", options: ["It isn't a gzip file", "The disk is full", "It's already decompressed", "The file is truncated or corrupt"] } }],
});
})();
