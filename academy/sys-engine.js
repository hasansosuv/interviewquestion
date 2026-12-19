/* Shared data and helpers for the general Linux commands (RA-linux-commands.md):
   file contents of the simulated FIX server, processes, disks, time, and small helpers.
   Commands are defined with sysCommand(), a thin wrapper around netCommand(). */

/* ======================= file contents ======================= */
const SOH = "\x01";
const fixLog = txt => txt.trim().split("\n").map(l => l.trim().replace(/\^A/g, SOH));

/* /var/log/fix/session.log: the same dummy log as RA-linux-commands.md */
const SESSION_LOG = fixLog(`
2026-12-19 09:30:00 8=FIX.4.2^A9=70^A35=A^A34=1^A49=CLIENT1^A56=BROKER^A98=0^A108=30^A10=101^A
2026-12-19 09:30:05 8=FIX.4.2^A9=95^A35=D^A34=2^A49=CLIENT1^A56=BROKER^A11=ORD1^A55=AAPL^A54=1^A38=100^A44=150.25^A10=102^A
2026-12-19 09:30:05 8=FIX.4.2^A9=110^A35=8^A34=2^A49=BROKER^A56=CLIENT1^A11=ORD1^A37=EX1^A39=0^A55=AAPL^A54=1^A38=100^A10=103^A
2026-12-19 09:30:20 8=FIX.4.2^A9=95^A35=D^A34=3^A49=CLIENT1^A56=BROKER^A11=ORD2^A55=MSFT^A54=2^A38=200^A44=310.50^A10=104^A
2026-12-19 09:30:20 8=FIX.4.2^A9=120^A35=8^A34=3^A49=BROKER^A56=CLIENT1^A11=ORD2^A39=8^A55=MSFT^A58=Insufficient buying power^A10=105^A
2026-12-19 09:30:35 8=FIX.4.2^A9=60^A35=0^A34=4^A49=CLIENT1^A56=BROKER^A10=106^A
2026-12-19 09:30:50 8=FIX.4.2^A9=95^A35=D^A34=5^A49=CLIENT1^A56=BROKER^A11=ORD3^A55=AAPL^A54=1^A38=50^A44=150.30^A10=107^A
2026-12-19 09:30:50 8=FIX.4.2^A9=110^A35=8^A34=4^A49=BROKER^A56=CLIENT1^A11=ORD3^A37=EX2^A39=2^A55=AAPL^A54=1^A38=50^A10=108^A
2026-12-19 09:31:10 8=FIX.4.2^A9=60^A35=5^A34=6^A49=CLIENT1^A56=BROKER^A10=109^A`);

/* /var/log/fix/session.log.1.gz: yesterday's log (compressed) */
const YESTERDAY_LOG = fixLog(`
2026-12-18 09:30:00 8=FIX.4.2^A9=70^A35=A^A34=1^A49=CLIENT1^A56=BROKER^A98=0^A108=30^A10=091^A
2026-12-18 09:45:12 8=FIX.4.2^A9=95^A35=D^A34=2^A49=CLIENT1^A56=BROKER^A11=ORD7^A55=IBM^A54=1^A38=300^A44=141.10^A10=092^A
2026-12-18 09:45:12 8=FIX.4.2^A9=110^A35=8^A34=2^A49=BROKER^A56=CLIENT1^A11=ORD7^A37=EX9^A39=2^A55=IBM^A54=1^A38=300^A10=093^A
2026-12-18 10:02:40 8=FIX.4.2^A9=85^A35=3^A34=3^A49=BROKER^A56=CLIENT1^A45=3^A373=1^A58=Required tag missing^A10=094^A
2026-12-18 16:00:00 8=FIX.4.2^A9=60^A35=5^A34=4^A49=CLIENT1^A56=BROKER^A10=095^A
2026-12-18 16:00:01 8=FIX.4.2^A9=60^A35=5^A34=4^A49=BROKER^A56=CLIENT1^A10=096^A`);

/* /var/log/ra-hub/application.log */
const APP_LOG = `
2026-12-19 09:29:58 INFO  Starting RA Hub 4.2.1
2026-12-19 09:30:00 INFO  Session CLIENT1->BROKER: Logon sent
2026-12-19 09:30:01 INFO  Session CLIENT1->BROKER: Logon accepted, HeartBtInt=30
2026-12-19 09:30:05 INFO  Order ORD1 AAPL Buy 100 @ 150.25 sent
2026-12-19 09:30:05 INFO  Order ORD1 acknowledged (39=0)
2026-12-19 09:30:20 INFO  Order ORD2 MSFT Sell 200 @ 310.50 sent
2026-12-19 09:30:20 ERROR Order ORD2 rejected: Insufficient buying power
2026-12-19 09:30:20 WARN  Risk check: account ACC-7 is near its limit
2026-12-19 09:30:35 INFO  Heartbeat received
2026-12-19 09:30:50 INFO  Order ORD3 AAPL Buy 50 @ 150.30 sent
2026-12-19 09:30:50 INFO  Order ORD3 filled (39=2)
2026-12-19 09:31:10 WARN  Session CLIENT1->BROKER: Logout received
2026-12-19 09:31:10 ERROR Session CLIENT1->BROKER: Disconnected
2026-12-19 09:31:40 INFO  Reconnecting in 30 seconds`.trim().split("\n");

/* configuration files, for grep -r */
const CONFIG_FILES = {
  "/opt/fix/config/session.cfg": `[DEFAULT]
ConnectionType=initiator
HeartBtInt=30
FileStorePath=/opt/fix/store
[SESSION]
BeginString=FIX.4.2
SenderCompID=CLIENT1
TargetCompID=BROKER
SocketConnectHost=10.10.1.20
SocketConnectPort=9876`.split("\n"),
  "/opt/fix/config/session.cfg.bak": `[DEFAULT]
ConnectionType=initiator
HeartBtInt=30
[SESSION]
BeginString=FIX.4.2
SenderCompID=CLIENT1
TargetCompID=BROKER
SocketConnectHost=10.10.1.21
SocketConnectPort=9876`.split("\n"),
  "/opt/fix/config/client-ABC.cfg": `[DEFAULT]
ConnectionType=acceptor
[SESSION]
BeginString=FIX.4.4
SenderCompID=BROKER
TargetCompID=ABC
SocketAcceptPort=9876`.split("\n"),
};

/* files the text commands can read, by the name used on the command line (we work in /var/log/fix) */
const TEXT_FILES = {
  "session.log": SESSION_LOG,
  "/var/log/ra-hub/application.log": APP_LOG,
  "/opt/fix/config/session.cfg": CONFIG_FILES["/opt/fix/config/session.cfg"],
};
const bytesOf = lines => lines.reduce((n, l) => n + l.length + 1, 0);
const wordsOf = lines => lines.reduce((n, l) => n + l.split(/[\s]+/).filter(Boolean).length, 0);

/* ======================= grep (a real implementation over the files above) ======================= */
/* files: [{ name, lines }], o: { i, v, n, c, o, A, B, H } */
function grepRun(files, src, o) {
  const flags = o.i ? "i" : "", re = new RegExp(src, flags), reG = new RegExp(src, flags + "g");
  const out = [];
  files.forEach(f => {
    const pre = o.H ? f.name : "";
    const hit = f.lines.map(l => re.test(l) !== !!o.v);
    if (o.c) { out.push((pre ? pre + ":" : "") + hit.filter(Boolean).length); return; }
    if (o.o) {
      if (o.v) return;
      f.lines.forEach((l, i) => (l.match(reG) || []).forEach(m => out.push((pre ? pre + ":" : "") + (o.n ? (i + 1) + ":" : "") + m)));
      return;
    }
    const A = o.A || 0, B = o.B || 0, show = new Map();
    hit.forEach((x, i) => {
      if (!x) return;
      for (let j = Math.max(0, i - B); j <= Math.min(f.lines.length - 1, i + A); j++) if (!show.has(j) || j === i) show.set(j, j === i ? ":" : (show.get(j) || "-"));
    });
    let last = -2;
    [...show.keys()].sort((a, b) => a - b).forEach(j => {
      if ((A || B) && last >= 0 && j > last + 1) out.push("--");
      const sep = show.get(j);
      out.push((pre ? pre + sep : "") + (o.n ? (j + 1) + sep : "") + f.lines[j]);
      last = j;
    });
  });
  return out;
}

/* ======================= processes ======================= */
const PROC_SITS = [
  { id: "ok",      label: "Everything is running normally",   desc: "RA Hub (the FIX application, java PID 1234) is up and healthy." },
  { id: "down",    label: "RA Hub crashed",                   desc: "The ra-hub service failed: the java process exited with an error." },
  { id: "stopped", label: "RA Hub was stopped by an admin",   desc: "Someone ran systemctl stop ra-hub. Nothing is broken, it is just not running." },
  { id: "cpu",     label: "RA Hub is stuck at 100% CPU",      desc: "The java process is spinning on one CPU core and stopped answering heartbeats." },
  { id: "mem",     label: "The server is running out of memory", desc: "A runaway report script (PID 4410) is using most of the RAM." },
];
const RA_CMD = "java -Xmx4g -jar /opt/ra-hub/ra-hub.jar --config /opt/fix/config/session.cfg";
function procs(sc) {
  const P = [
    { user: "root",   pid: 1,    ppid: 0,    cpu: 0.0, mem: 0.1, vsz: 174620,  rss: 13820,   stat: "Ss",  start: "Dec17", time: "0:12", cmd: "/usr/lib/systemd/systemd --switched-root --system" },
    { user: "root",   pid: 640,  ppid: 1,    cpu: 0.0, mem: 0.1, vsz: 26812,   rss: 12100,   stat: "Ss",  start: "Dec17", time: "0:01", cmd: "/usr/lib/systemd/systemd-journald" },
    { user: "chrony", pid: 701,  ppid: 1,    cpu: 0.0, mem: 0.0, vsz: 84520,   rss: 3480,    stat: "S",   start: "Dec17", time: "0:02", cmd: "/usr/sbin/chronyd -F 2" },
    { user: "root",   pid: 812,  ppid: 1,    cpu: 0.0, mem: 0.0, vsz: 16100,   rss: 7600,    stat: "Ss",  start: "Dec17", time: "0:00", cmd: "sshd: /usr/sbin/sshd -D [listener]" },
    { user: "fix",    pid: 1234, ppid: 1,    cpu: 2.1, mem: 26.4,vsz: 6842120, rss: 4310220, stat: "Ssl", start: "09:29", time: "0:41", cmd: RA_CMD },
    { user: "root",   pid: 2210, ppid: 812,  cpu: 0.0, mem: 0.0, vsz: 18040,   rss: 10900,   stat: "Ss",  start: "09:12", time: "0:00", cmd: "sshd: fix [priv]" },
    { user: "fix",    pid: 2215, ppid: 2210, cpu: 0.0, mem: 0.0, vsz: 9440,    rss: 5300,    stat: "Ss",  start: "09:12", time: "0:00", cmd: "-bash" },
  ];
  if (sc === "down" || sc === "stopped") return P.filter(p => p.pid !== 1234);
  if (sc === "cpu") Object.assign(P[4], { cpu: 99.7, time: "29:52", stat: "Rsl" });
  if (sc === "mem") P.splice(6, 0, { user: "analyst", pid: 4410, ppid: 1, cpu: 38.2, mem: 71.3, vsz: 12904420, rss: 11640320, stat: "R", start: "09:41", time: "6:58", cmd: "python3 /tmp/eod-report.py --all-days" });
  return P;
}
const MEMINFO = {
  ok:  { total: 15.5, used: 6.1, free: 4.2, shared: 0.02, cache: 5.2, avail: 8.9, swapUsed: 0, swap: 4.0 },
  mem: { total: 15.5, used: 14.6, free: 0.21, shared: 0.02, cache: 0.64, avail: 0.38, swapUsed: 3.9, swap: 4.0 },
};
const memOf = sc => sc === "mem" ? MEMINFO.mem : MEMINFO.ok;
const LOAD = { ok: "0.21, 0.18, 0.15", cpu: "1.02, 1.01, 0.97", mem: "3.84, 2.90, 1.62" };
const loadOf = sc => LOAD[sc] || LOAD.ok;

/* ======================= disks ======================= */
const DISK_SITS = [
  { id: "ok",     label: "Disks are healthy",                    desc: "Plenty of free space and inodes everywhere." },
  { id: "full",   label: "/var is 100% full",                    desc: "Debug logging was left on: /var/log/fix/messages.log grew to 29 GB and filled /var." },
  { id: "inodes", label: "/var has run out of inodes",           desc: "Millions of tiny files in /var/log/fix/archive used up every inode, although there is free space." },
];

/* ======================= time ======================= */
const TIME_SITS = [
  { id: "ok",    label: "Clock is synchronised (NTP)", desc: "chronyd keeps the clock in sync with the time servers." },
  { id: "drift", label: "Clock is not synchronised",   desc: "chronyd was stopped, and the clock has drifted 2.4 seconds. FIX counterparties may reject messages with a SendingTime accuracy problem." },
];

/* ======================= helpers for command definitions ======================= */
const ONE_SIT = [{ id: "ok", label: "Normal", desc: "" }];
const tg = (k, flag, label, desc) => ({ k, kind: "toggle", flag, label, desc });
const opt = (value, label, desc, ref) => ({ value, label, desc, ref });
/* combine single-letter toggles into one token, e.g. -ltrh */
function flagTok(st, defs) {
  const on = defs.filter(([k]) => st[k]);
  if (!on.length) return [];
  return [tok("-" + on.map(d => d[1]).join(""), "global", on.map(d => `<code>-${d[1]}</code>: ${d[2]}`).join("<br>"))];
}
const sysNote = cwd => `Simulated FIX server ${NET.host}. You are logged in as user fix${cwd ? `, working in ${cwd}` : ""}. The invisible SOH field separator is shown as ^A.`;
function sysCommand(d) {
  const cwd = d.cwd === undefined ? "/var/log/fix" : d.cwd;
  netCommand({
    situations: ONE_SIT, situationQ: "What is happening on the server?",
    situationHelp: "Pick a situation to see how the output changes. On a real server you don't choose this: the output tells you.",
    incidentIntro: "Something is wrong on the FIX server. You run:",
    prompt: st => `fix@${NET.host}:${(d.cwdOf ? d.cwdOf(st) : cwd) || "~"}$`,
    note: st => sysNote(d.cwdOf ? d.cwdOf(st) : cwd),
    ...d,
  });
}
