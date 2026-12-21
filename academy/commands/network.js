/* The networking commands from RA-linux-networking.md, as data for netCommand().
   Each definition: controls (what the learner can choose), build (command tokens), run (output per scenario),
   lessons (hand-written; a "Reading the output" lesson and practice incidents are generated automatically). */
(() => {
const { me, cp, fqdn, gw, vpn } = NET;
const def = d => netCommand(d);
const toggle = (k, flag, label, desc) => ({ k, kind: "toggle", flag, label, desc });

const HOSTS = [
  { value: cp, label: "10.10.1.20   counterparty (IP)", desc: "The counterparty's FIX server, by IP address." },
  { value: fqdn, label: "fix.counterparty.com", desc: "The counterparty by hostname. Needs DNS to work." },
  { value: gw, label: "10.10.1.1   our gateway", desc: "Our default gateway: the first router on the way out." },
];
const TCP_HOSTS = [
  { value: cp, label: "10.10.1.20   counterparty (IP)", desc: "The counterparty's FIX server, by IP address." },
  { value: fqdn, label: "fix.counterparty.com", desc: "The counterparty by hostname. Needs DNS to work." },
  { value: me, label: "10.10.1.10   our own server", desc: "Our server's own address: tests our acceptor the way an outside client reaches it." },
  { value: "127.0.0.1", label: "127.0.0.1   localhost", desc: "Our server via the loopback interface: only reachable from the server itself." },
];
const PORTS = [
  { value: "9876", label: "9876   FIX", desc: "The FIX session port." },
  { value: "22", label: "22   SSH", desc: "SSH (remote login). Usually open." },
  { value: "443", label: "443   HTTPS", desc: "HTTPS. Nothing listens on it here." },
];
const SVC = { 22: "ssh", 443: "https", 53: "domain" };
const hostPlain = v => v === cp ? "The counterparty's server, by IP address." : v === fqdn ? "The counterparty's server, by hostname (looked up in DNS first)." : v === gw ? "Our default gateway." : v === me ? "Our own server's address." : "Our own server, through the loopback interface.";
const tcpMeaning = {
  ok: "The TCP connection succeeded: the server is reachable and something is listening on the port.",
  refused: "<b>Connection refused</b>: the server is reachable, but nothing is listening on that port (or a firewall actively rejected the connection).",
  timeout: "<b>Timed out</b>: no answer at all. A firewall may be silently dropping the traffic, the server may be down, or the route may be broken.",
  unreach: "<b>Network is unreachable</b>: our own server has no route to that network. Check <code>ip route</code>.",
  nohost: "<b>No route to host</b>: our server cannot reach the next hop. Check our interface with <code>ip link</code>.",
  dns: "The hostname could not be resolved to an IP address. This is a DNS problem: check with <code>dig</code> or <code>nslookup</code>.",
};
const W = 3; // seconds for -w

/* ------------------------------------------------ ping */
def({
  id: "ping", name: "ping", title: "Check basic network reachability", level: "Beginner",
  summary: "Send ICMP echo requests to see whether a server answers and how long the round trip takes.",
  outcomes: ["Test reachability", "Limit the number of pings", "Read replies, timeouts and errors", "Know why ping is not enough for FIX"],
  how: `<p>ping sends small ICMP packets and waits for replies. It answers one question: <b>can our server reach that server at all?</b> A successful ping does <b>not</b> mean the FIX port is open: ping uses ICMP, not TCP.</p>`,
  syntax: [{ cat: "cmd", text: "ping", desc: "The command." }, { cat: "global", text: "[-c count]", desc: "<code>-c N</code>: stop after N pings. Without it, Linux pings until you press Ctrl+C." }, { cat: "path", text: "destination", desc: "IP address or hostname to test." }],
  controls: [
    { k: "target", q: "Which server do you want to test?", tech: "destination", choices: HOSTS },
    { k: "count", q: "How many pings?", tech: "-c", mono: false, choices: [
      { value: "", label: "Keep going until Ctrl+C", desc: "No <code>-c</code>: Linux pings forever until you stop it.", ref: "(no -c)" },
      { value: "3", label: "-c 3", desc: "Send 3 pings, then stop and print a summary." },
      { value: "5", label: "-c 5", desc: "Send 5 pings, then stop." }] },
  ],
  defaults: { target: cp, count: "" },
  readState: { count: "3" }, tsState: { count: "3" },
  build: st => [tok("ping", "cmd", "Send ICMP echo requests."), ...(st.count ? [tok(`-c ${st.count}`, "global", `Stop after ${st.count} pings.`)] : []), tok(st.target, "path", hostPlain(st.target))],
  run: (st, sc) => {
    const r = icmpTo(st.target, sc), n = Number(st.count || 3), ip = ipOf(st.target), t = st.target;
    const head = `PING ${t} (${ip}) 56(84) bytes of data.`, stop = st.count ? "" : "^C\n", time = (n - 1) * 1001 + 2;
    if (r === "dns") return { out: `ping: ${t}: Name or service not known`, meaning: tcpMeaning.dns };
    if (r === "unreach") return { out: "ping: connect: Network is unreachable", meaning: tcpMeaning.unreach };
    if (r === "nohost") return { out: `${head}\n${[...Array(n)].map((_, i) => `From ${me} icmp_seq=${i + 1} Destination Host Unreachable`).join("\n")}\n${stop}\n--- ${t} ping statistics ---\n${n} packets transmitted, 0 received, +${n} errors, 100% packet loss, time ${time}ms`, meaning: "Our own server reports <b>Destination Host Unreachable</b>: it cannot reach the next hop. Check our interface and link with <code>ip link</code>." };
    if (r === "timeout") return { out: `${head}\n${stop}\n--- ${t} ping statistics ---\n${n} packets transmitted, 0 received, 100% packet loss, time ${time}ms`, meaning: "<b>No replies (100% packet loss)</b>. The server may be down, or a firewall may block ICMP. Test the FIX port with <code>nc</code> before concluding anything." };
    const ms = st.target === gw ? [0.412, 0.398, 0.405, 0.421, 0.390] : [2.11, 2.34, 2.02, 2.18, 2.41], ttl = st.target === gw ? 64 : 62;
    const from = st.target === fqdn ? `${fqdn} (${cp})` : ip;
    return { out: `${head}\n${ms.slice(0, n).map((m, i) => `64 bytes from ${from}: icmp_seq=${i + 1} ttl=${ttl} time=${m} ms`).join("\n")}\n${stop}\n--- ${t} ping statistics ---\n${n} packets transmitted, ${n} received, 0% packet loss, time ${time}ms\nrtt min/avg/max/mdev = ${Math.min(...ms.slice(0, n)).toFixed(3)}/${(ms.slice(0, n).reduce((a, b) => a + b) / n).toFixed(3)}/${Math.max(...ms.slice(0, n)).toFixed(3)}/0.120 ms`,
      meaning: "The server answers ping: basic reachability works, with a round trip of about " + (st.target === gw ? "0.4" : "2") + " ms. This does <b>not</b> prove the FIX port is open, because ping uses ICMP, not TCP." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Test reachability with ping",
    explain: `<p><b>When to use it:</b> a counterparty says they cannot connect, or your session drops. First check whether the other server is reachable at all.</p>
      <ul><li><code>ping 10.10.1.20</code>: ping until you press Ctrl+C.</li><li><code>ping -c 3 10.10.1.20</code>: send 3 pings and print a summary. Use this in scripts and runbooks.</li></ul>
      <p>Look at two things: whether replies come back (<i>packet loss</i>), and the round-trip <i>time</i>.</p>
      <p><b>Important:</b> many firewalls block ICMP, and a working ping says nothing about port 9876. Always follow up with <code>nc</code>.</p>`,
    example: { cmd: "ping -c 3 10.10.1.20", why: "Three pings to the counterparty, then a summary." },
    preset: { count: "3" },
    exercise: { task: "Ping the counterparty <b>by hostname</b>, exactly <b>5</b> times.", hint: "Choose fix.counterparty.com and -c 5.", solution: { target: fqdn, count: "5" } },
    mcq: { q: "Ping to the counterparty works, but the FIX session cannot connect. What does that tell you?", answer: 1, why: "Ping only proves ICMP reachability. Port 9876 can still be closed, or blocked by a firewall.",
      options: ["The FIX port must be open", "The server is reachable, but the FIX port may still be closed or blocked", "DNS is broken", "The certificate has expired"] } }],
});

/* ------------------------------------------------ nc */
def({
  id: "nc", name: "nc", title: "Test TCP connectivity to a port", level: "Beginner",
  summary: "netcat opens a TCP connection to a host and port: the quickest way to check whether a FIX port is reachable.",
  outcomes: ["Test a TCP port", "Use -z, -v and -w", "Tell refused from timed out", "Test your own acceptor"],
  how: `<p>nc (netcat) tries to open a TCP connection, exactly like a FIX engine would. With <code>-z</code> it connects and immediately disconnects, so it is a pure port test.</p>`,
  syntax: [{ cat: "cmd", text: "nc", desc: "The command (netcat)." }, { cat: "global", text: "[-z] [-v] [-w secs]", desc: "<code>-z</code> only test, send nothing. <code>-v</code> print the result. <code>-w</code> give up after N seconds." }, { cat: "path", text: "host port", desc: "Where to connect." }],
  toggleQ: "Which options do you want?",
  controls: [
    { k: "target", q: "Which server do you want to connect to?", tech: "host", choices: TCP_HOSTS },
    { k: "port", q: "Which port?", tech: "port", choices: PORTS },
    toggle("z", "-z", "Only test the port", "Zero-I/O mode: connect, then disconnect straight away without sending data."),
    toggle("v", "-v", "Print the result", "Verbose: print whether the connection succeeded or why it failed. Without it, nc prints nothing and you must check the exit code."),
    toggle("w", `-w ${W}`, `Give up after ${W} seconds`, "Timeout: without it, a connection that gets no answer can hang for about 2 minutes."),
  ],
  defaults: { target: cp, port: "9876", z: true, v: true, w: false },
  readState: { w: true },
  tsState: { w: true },
  build: st => {
    const fl = (st.z ? "z" : "") + (st.v ? "v" : "");
    return [tok("nc", "cmd", "netcat: open a TCP connection."),
      ...(fl ? [tok("-" + fl, "global", [st.z ? "<code>-z</code>: just test the port, send no data." : "", st.v ? "<code>-v</code>: print the result." : ""].filter(Boolean).join(" "))] : []),
      ...(st.w ? [tok(`-w ${W}`, "global", `Give up after ${W} seconds.`)] : []),
      tok(st.target, "path", hostPlain(st.target)), tok(st.port, "path", `Port ${st.port}${st.port === "9876" ? " (FIX)" : ""}.`)];
  },
  run: (st, sc) => {
    const r = tcpTo(st.target, st.port, sc), t = st.target, p = st.port;
    const exit = r === "ok" ? 0 : 1;
    if (r === "dns") return { out: `nc: getaddrinfo for host "${t}" port ${p}: Name or service not known`, meaning: tcpMeaning.dns };
    let out = "";
    if (st.v) out = r === "ok" ? `Connection to ${t} ${p} port [tcp/${SVC[p] || "*"}] succeeded!`
      : r === "refused" ? `nc: connect to ${t} port ${p} (tcp) failed: Connection refused`
      : r === "timeout" ? `${st.w ? "" : "(waits about 2 minutes…)\n"}nc: connect to ${t} port ${p} (tcp) timed out: Operation now in progress`
      : r === "unreach" ? `nc: connect to ${t} port ${p} (tcp) failed: Network is unreachable`
      : `nc: connect to ${t} port ${p} (tcp) failed: No route to host`;
    else if (r === "timeout" && !st.w) out = "(waits about 2 minutes…)";
    if (r === "ok" && !st.z) out += (out ? "\n" : "") + "(connected: nc now waits for you to type. Press Ctrl+C to quit.)\n^C";
    const quiet = st.v ? "" : ` Without <code>-v</code> nc prints nothing, so check the exit code with <code>echo $?</code>: it would be <b>${exit}</b> (${exit ? "failed" : "success"}).`;
    return { out, meaning: tcpMeaning[r] + quiet };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Test a TCP port",
    explain: `<p><b>When to use it:</b> to check whether the counterparty's FIX port, or your own acceptor, accepts TCP connections.</p>
      <ul><li><code>nc -zv 10.10.1.20 9876</code>: test the counterparty's FIX port and print the result.</li><li>Add <code>-w 3</code> so a blocked port fails after 3 seconds instead of hanging.</li></ul>
      <p>The three results you will see: <b>succeeded</b> (port open), <b>Connection refused</b> (host up, nothing listening) and <b>timed out</b> (no answer: firewall, routing or host down).</p>`,
    example: { cmd: "nc -zv -w 3 10.10.1.20 9876", why: "Test the FIX port, print the result, give up after 3 seconds." },
    preset: { w: true },
    exercise: { task: "Check whether <b>SSH (port 22)</b> is open on the counterparty's IP, printing the result, with a <b>3-second</b> timeout.", hint: "Port 22 and the -z, -v and -w options.", solution: { target: cp, port: "22", z: true, v: true, w: true } },
    mcq: { q: "nc prints <code>Connection refused</code>. What does it mean?", answer: 0, why: "Refused is an active answer: the host is up, but nothing accepts connections on that port (or a firewall sent a reject).",
      options: ["The host is reachable, but nothing is listening on that port", "A firewall silently dropped the packets", "The hostname doesn't exist", "The TLS certificate is invalid"] } }],
});

/* ------------------------------------------------ telnet */
def({
  id: "telnet", name: "telnet", title: "Test TCP connectivity (classic)", level: "Beginner",
  summary: "telnet opens a TCP connection to a host and port. It is often available where nc is not.",
  outcomes: ["Test a FIX port", "Read Connected, refused and timeout", "Exit a telnet session", "Know telnet's limits"],
  how: `<p>telnet connects to a host and port and shows whether the TCP connection was established. It does not speak FIX or TLS: it only proves the port accepts connections.</p>`,
  syntax: [{ cat: "cmd", text: "telnet", desc: "The command." }, { cat: "path", text: "host port", desc: "Where to connect." }],
  controls: [{ k: "target", q: "Which server do you want to connect to?", tech: "host", choices: TCP_HOSTS }, { k: "port", q: "Which port?", tech: "port", choices: PORTS }],
  defaults: { target: cp, port: "9876" },
  build: st => [tok("telnet", "cmd", "Open a TCP connection and show the result."), tok(st.target, "path", hostPlain(st.target)), tok(st.port, "path", `Port ${st.port}${st.port === "9876" ? " (FIX)" : ""}.`)],
  run: (st, sc) => {
    const r = tcpTo(st.target, st.port, sc), ip = ipOf(st.target);
    if (r === "dns") return { out: `telnet: could not resolve ${st.target}/${st.port}: Name or service not known`, meaning: tcpMeaning.dns };
    const head = `Trying ${ip}...`;
    if (r === "ok") return { out: `${head}\nConnected to ${st.target}.\nEscape character is '^]'.`, meaning: "<b>Connected</b>: the TCP connection works. telnet stays connected: press <code>Ctrl+]</code>, then type <code>quit</code> to leave. This proves TCP only, not TLS or a FIX Logon." };
    const msg = { refused: "Connection refused", timeout: "Connection timed out", unreach: "Network is unreachable", nohost: "No route to host" }[r];
    return { out: `${head}\n${r === "timeout" ? "(waits about 2 minutes…)\n" : ""}telnet: Unable to connect to remote host: ${msg}`, meaning: tcpMeaning[r] };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Test a port with telnet",
    explain: `<p><code>telnet 10.10.1.20 9876</code> tries to connect to the FIX port.</p>
      <ul><li><b>Connected to …</b>: the port is open. Leave with <code>Ctrl+]</code> then <code>quit</code>.</li><li><b>Connection refused</b>: host up, nothing listening.</li><li><b>Trying …</b> and nothing else: no answer yet. It will eventually time out.</li></ul>
      <p>telnet only tests TCP. It does not perform a TLS handshake or a FIX Logon.</p>`,
    example: { cmd: "telnet 10.10.1.20 9876", why: "Test the counterparty's FIX port." },
    exercise: { task: "Test <b>our own acceptor</b> from the server itself, through <b>localhost</b>.", hint: "127.0.0.1 and port 9876.", solution: { target: "127.0.0.1", port: "9876" } },
    mcq: { q: "telnet shows <code>Connected to 10.10.1.20</code>. Has the FIX session logged on?", answer: 2, why: "telnet only proves that TCP works. TLS and the FIX Logon (35=A) happen afterwards, in the FIX engine.",
      options: ["Yes, Connected means logged on", "Yes, if the port is 9876", "No: only the TCP connection is proven, not TLS or a FIX Logon", "No: telnet can't reach FIX ports"] } }],
});

/* ------------------------------------------------ traceroute */
const hopName = { [gw]: "gateway", [vpn]: "vpn-gw.example.local", [cp]: fqdn, [me]: NET.host };
def({
  id: "traceroute", name: "traceroute", title: "Identify the network path", level: "Intermediate",
  summary: "traceroute lists the routers (hops) between our server and a destination, to see where traffic stops.",
  outcomes: ["Trace the path to a counterparty", "Read hops and * * *", "Use TCP probes on the FIX port", "Know traceroute's limits"],
  how: `<p>traceroute sends probes with an increasing TTL. Each router on the way answers, so you see the path hop by hop. <code>* * *</code> means a hop did not answer, which is common and not always a problem.</p>`,
  syntax: [{ cat: "cmd", text: "traceroute", desc: "The command." }, { cat: "global", text: "[-n] [-T -p port]", desc: "<code>-n</code> don't look up names. <code>-T -p 9876</code> probe with TCP SYN to that port (needs sudo)." }, { cat: "path", text: "destination", desc: "Where to trace to." }],
  controls: [
    { k: "target", q: "Where do you want to trace to?", tech: "destination", choices: HOSTS },
    toggle("n", "-n", "Show IP addresses only", "Don't look up hostnames for each hop. Faster, and avoids DNS delays."),
    toggle("T", "-T -p 9876", "Use TCP probes to port 9876", "Send TCP SYN probes to the FIX port instead of UDP. Shows whether TCP to that port gets through. Needs sudo."),
  ],
  defaults: { target: cp, n: true, T: false },
  root: st => st.T,
  build: st => [tok(st.T ? "sudo traceroute" : "traceroute", "cmd", st.T ? "TCP probes need root, so the command runs with sudo." : "Trace the network path."),
    ...(st.n ? [tok("-n", "global", "Show IP addresses only; no hostname lookups.")] : []),
    ...(st.T ? [tok("-T -p 9876", "global", "Use TCP SYN probes to port 9876 (the FIX port).")] : []), tok(st.target, "path", hostPlain(st.target))],
  run: (st, sc) => {
    const t = st.target, ip = ipOf(t);
    if (t === fqdn && sc === "dns-fail") return { out: `${t}: Name or service not known\nCannot handle "host" cmdline arg \`${t}' on position 1 (argc ${st.n ? 2 : 1})`, meaning: tcpMeaning.dns };
    const head = `traceroute to ${t} (${ip}), 30 hops max, 60 byte packets`;
    if (sc === "no-route" && ip !== gw) return { out: `${head}\n 1  send: Network is unreachable`, meaning: tcpMeaning.unreach };
    const hop = (n, a, ms) => ` ${n}  ${st.n ? a : `${hopName[a]} (${a})`}  ${ms.map(m => m.toFixed(3) + " ms").join("  ")}`;
    if (sc === "link-down") return { out: `${head}\n 1  ${st.n ? me : `${NET.host} (${me})`}  3006.181 ms !H  3006.143 ms !H  3006.120 ms !H`, meaning: "<b>!H</b> (host unreachable) reported by our own server on the first hop: our network link is down. Check <code>ip link</code>." };
    const lines = [hop(1, gw, [1.204, 1.118, 1.301])];
    if (ip === gw) return { out: `${head}\n${lines[0]}`, meaning: "The gateway is one hop away and answers." };
    lines.push(hop(2, vpn, [5.412, 5.388, 5.502]));
    const blocked = sc === "host-down" || sc === "net-fw";
    if (blocked) return { out: `${head}\n${lines.join("\n")}\n 3  * * *\n 4  * * *\n 5  * * *\n(… continues to hop 30)`, meaning: "The path works up to hop 2 (the VPN gateway), then nothing answers. Traffic may be blocked after that point, or the destination may be down. Routers also often ignore probes, so confirm with <code>nc</code> or a TCP traceroute (<code>-T -p 9876</code>)." };
    lines.push(hop(3, cp, [8.104, 8.233, 8.051]));
    return { out: `${head}\n${lines.join("\n")}`, meaning: "Three hops: our gateway, the VPN gateway, then the counterparty. The full path works" + (st.T ? ", and TCP to port 9876 gets through." : ".") };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Trace the path",
    explain: `<p><b>When to use it:</b> the counterparty is unreachable and you want to see where traffic stops.</p>
      <ul><li>Each numbered line is a hop (router) with three round-trip times.</li><li><code>* * *</code>: that hop didn't answer. Routers often ignore traceroute, so this alone doesn't prove a block.</li><li><code>-n</code>: show IPs only (faster).</li><li><code>-T -p 9876</code>: probe with TCP to the FIX port, which travels like real FIX traffic and passes firewalls that allow it.</li></ul>`,
    example: { cmd: "traceroute -n 10.10.1.20", why: "The path to the counterparty, as IP addresses." },
    exercise: { task: "Trace the path to the counterparty's IP using <b>TCP probes to port 9876</b>, without hostname lookups.", hint: "Tick -n and -T -p 9876.", solution: { target: cp, n: true, T: true } },
    mcq: { q: "Hops 3 onwards show <code>* * *</code>. What can you conclude?", answer: 3, why: "Many routers don't answer traceroute probes. Confirm with nc or a TCP traceroute before blaming a firewall.",
      options: ["The counterparty is definitely down", "A firewall definitely blocks FIX", "Our gateway is broken", "Not much on its own: hops may simply ignore probes, so confirm with nc"] } }],
});

/* ------------------------------------------------ ip addr / ip link */
const IF = {
  lo: { n: 1, flags: "LOOPBACK,UP,LOWER_UP", mtu: 65536, q: "noqueue", state: "UNKNOWN", mac: "00:00:00:00:00:00", brd: "00:00:00:00:00:00", kind: "loopback", inet: "127.0.0.1/8 scope host lo", brief: "127.0.0.1/8" },
  eth0: { n: 2, flags: "BROADCAST,MULTICAST,UP,LOWER_UP", mtu: 1500, q: "fq_codel", state: "UP", mac: "00:16:3e:12:34:56", brd: "ff:ff:ff:ff:ff:ff", kind: "ether", inet: "10.10.1.10/28 brd 10.10.1.15 scope global eth0", brief: "10.10.1.10/28" },
  eth1: { n: 3, flags: "BROADCAST,MULTICAST", mtu: 1500, q: "noop", state: "DOWN", mac: "00:16:3e:65:43:21", brd: "ff:ff:ff:ff:ff:ff", kind: "ether", inet: null, brief: "" },
  docker0: { n: 4, flags: "NO-CARRIER,BROADCAST,MULTICAST,UP", mtu: 1500, q: "noqueue", state: "DOWN", mac: "02:42:ac:11:00:01", brd: "ff:ff:ff:ff:ff:ff", kind: "ether", inet: "172.17.0.1/16 brd 172.17.255.255 scope global docker0", brief: "172.17.0.1/16" },
};
const ifOf = (name, sc) => name === "eth0" && sc === "link-down" ? { ...IF.eth0, flags: "NO-CARRIER,BROADCAST,MULTICAST,UP", state: "DOWN" } : IF[name];
const DEV = [{ value: "", label: "All interfaces", desc: "Show every network interface.", ref: "(no dev)" }, { value: "eth0", label: "eth0 only", desc: "Only the main network interface.", ref: "dev eth0 / eth0" }];
const addrMeaning = (st, sc) => sc === "link-down"
  ? "<b>eth0 has NO-CARRIER and state DOWN</b>: it is enabled in software, but there is no physical or virtual link (cable, switch port or virtual NIC). All network traffic will fail."
  : "eth0 is <b>UP</b> with <b>LOWER_UP</b> (the link works) and has the address <b>10.10.1.10/28</b>." + (st.dev ? "" : " eth1 is a spare interface that is switched off (no UP flag). docker0 is a container bridge with no containers, so NO-CARRIER is normal there.");
def({
  id: "ip-addr", name: "ip addr", title: "Display IP addresses", level: "Beginner",
  summary: "Show which IP addresses are assigned to the server's network interfaces, and whether they are up.",
  outcomes: ["List IP addresses", "Read interface flags and state", "Use brief output", "Spot a link that is down"],
  how: `<p><code>ip addr</code> lists each network interface with its state and IP addresses. Use it to confirm the server has the IP the counterparty expects.</p>`,
  syntax: [{ cat: "cmd", text: "ip", desc: "The ip tool (iproute2)." }, { cat: "global", text: "[-br]", desc: "<code>-br</code>: brief, one line per interface." }, { cat: "test", text: "addr show", desc: "Show addresses (<code>ip a</code> is the short form)." }, { cat: "path", text: "[dev name]", desc: "Limit to one interface." }],
  controls: [{ k: "dev", q: "Which interfaces?", tech: "dev", mono: false, choices: DEV }, toggle("br", "-br", "Brief output", "One line per interface: name, state, addresses.")],
  defaults: { dev: "", br: false }, tsState: { dev: "eth0" },
  scenarios: ["ok", "link-down"],
  build: st => [tok("ip", "cmd", "The ip networking tool."), ...(st.br ? [tok("-br", "global", "Brief: one line per interface.")] : []), tok("addr show", "test", "Show interfaces and their IP addresses."), ...(st.dev ? [tok(st.dev, "path", "Only this interface.")] : [])],
  run: (st, sc) => {
    const names = st.dev ? [st.dev] : ["lo", "eth0", "eth1", "docker0"];
    const out = names.map(nm => { const i = ifOf(nm, sc);
      if (st.br) return `${nm.padEnd(17)}${i.state.padEnd(15)}${i.brief}`;
      return `${i.n}: ${nm}: <${i.flags}> mtu ${i.mtu} qdisc ${i.q} state ${i.state} group default qlen 1000\n    link/${i.kind} ${i.mac} brd ${i.brd}` + (i.inet ? `\n    inet ${i.inet}\n       valid_lft forever preferred_lft forever` : "");
    }).join("\n");
    return { out, meaning: addrMeaning(st, sc) };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Check the server's IP addresses",
    explain: `<p>Each interface block shows:</p><ul><li><b>Flags</b> in &lt;…&gt;: <code>UP</code> = enabled, <code>LOWER_UP</code> = the link (cable) works, <code>NO-CARRIER</code> = no link.</li><li><b>state</b>: UP or DOWN.</li><li><b>inet</b>: the IPv4 address and prefix, e.g. <code>10.10.1.10/28</code>.</li></ul><p>Use <code>-br</code> for a quick one-line-per-interface summary.</p>`,
    example: { cmd: "ip addr show", why: "All interfaces with their addresses." },
    exercise: { task: "Show a <b>brief</b> summary for <b>eth0 only</b>.", hint: "Choose eth0 only and tick -br.", solution: { dev: "eth0", br: true } },
    mcq: { q: "What does <code>inet 10.10.1.10/28</code> tell you?", answer: 0, why: "inet is the IPv4 address; /28 is the network prefix (16 addresses in this subnet).",
      options: ["The interface's IPv4 address is 10.10.1.10, with a /28 network prefix", "The server can reach 28 hosts", "The default gateway is 10.10.1.10", "Port 28 is open"] } }],
});
def({
  id: "ip-link", name: "ip link", title: "Check network interface status", level: "Beginner",
  summary: "Show whether each network interface is enabled and whether its link (cable or virtual NIC) is working.",
  outcomes: ["Check interface status", "Read UP, LOWER_UP and NO-CARRIER", "Use brief output"],
  how: `<p><code>ip link</code> shows the link layer: is the interface enabled, and does it have a working link? It does not show IP addresses (use <code>ip addr</code> for those).</p>`,
  syntax: [{ cat: "cmd", text: "ip", desc: "The ip tool." }, { cat: "global", text: "[-br]", desc: "Brief output." }, { cat: "test", text: "link show", desc: "Show link status." }, { cat: "path", text: "[dev name]", desc: "Limit to one interface." }],
  controls: [{ k: "dev", q: "Which interfaces?", tech: "dev", mono: false, choices: DEV }, toggle("br", "-br", "Brief output", "One line per interface: name, state, MAC address, flags.")],
  defaults: { dev: "", br: false }, scenarios: ["ok", "link-down"],
  build: st => [tok("ip", "cmd", "The ip networking tool."), ...(st.br ? [tok("-br", "global", "Brief output.")] : []), tok("link show", "test", "Show link status for interfaces."), ...(st.dev ? [tok(st.dev, "path", "Only this interface.")] : [])],
  run: (st, sc) => {
    const names = st.dev ? [st.dev] : ["lo", "eth0", "eth1", "docker0"];
    return { out: names.map(nm => { const i = ifOf(nm, sc);
      return st.br ? `${nm.padEnd(17)}${i.state.padEnd(15)}${i.mac} <${i.flags}>` : `${i.n}: ${nm}: <${i.flags}> mtu ${i.mtu} qdisc ${i.q} state ${i.state} mode DEFAULT group default qlen 1000\n    link/${i.kind} ${i.mac} brd ${i.brd}`; }).join("\n"),
      meaning: sc === "link-down" ? "<b>eth0: UP but NO-CARRIER, state DOWN</b>: enabled in software, but no physical or virtual link." : "eth0 is <b>UP,LOWER_UP</b>: enabled and the link works." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Is the link up?",
    explain: `<ul><li><code>UP</code>: the interface is enabled in software.</li><li><code>LOWER_UP</code>: the physical/virtual link works.</li><li><code>NO-CARRIER</code> with <code>state DOWN</code>: enabled, but no link. Check the cable, switch port or VM network.</li><li>No <code>UP</code> at all: the interface is switched off (<code>ip link set eth1 up</code> would enable it).</li></ul>`,
    example: { cmd: "ip link show", why: "Link status for every interface." },
    exercise: { task: "Show <b>eth0 only</b> in <b>brief</b> format.", hint: "eth0 only, tick -br.", solution: { dev: "eth0", br: true } },
    mcq: { q: "eth0 shows <code>&lt;BROADCAST,MULTICAST,UP,NO-CARRIER&gt;</code>. What does it mean?", answer: 1, why: "UP is the administrative setting; NO-CARRIER means there is no link underneath.",
      options: ["The interface is switched off", "It is enabled, but there is no physical or virtual link", "It works normally", "It has no IP address"] } }],
});

/* ------------------------------------------------ ip route */
defineTerms({
  "routing-table": { title: "Who creates the routing table?", body: `
    <p>The <b>operating system</b> (Linux, Windows, macOS) maintains the routing table. It gets routes from several sources:</p>
    <ul><li><b>DHCP:</b> your Wi-Fi router hands out a default gateway and network settings.</li>
    <li><b>VPN software:</b> OpenVPN adds routes when the VPN connects.</li>
    <li><b>Network administrator:</b> configures static routes by hand (on a real server these show as <code>proto static</code>).</li>
    <li><b>Operating system:</b> adds a route for every directly connected network automatically (shown as <code>proto kernel</code>).</li></ul>
    <h4>Inspect it</h4><pre>ip route</pre>` },
  "route-lookup": { title: "What does \u201Cwhere to send traffic\u201D mean?", body: `
    <p>You type <code>www.facebook.com</code>. DNS first turns the name into an IP:</p>
    <pre>www.facebook.com \u2192 157.240.x.x   (illustrative)</pre>
    <p>Now the computer asks: <b>which network path do I use to reach this IP?</b> It checks the routing table.</p>
    <p>The table has no entries for Facebook, Google or YouTube. It holds rules for <b>destination IP ranges</b>:</p>
    <table><tr><th>Route</th><th>Matches</th><th>Sent</th></tr><tr><td>A</td><td>Office subnet</td><td>via VPN</td></tr><tr><td>B</td><td>Everything else</td><td>via Wi-Fi gateway</td></tr></table>
    <p>The OS picks the <b>most specific</b> matching route (the longest prefix).</p>
    <div class="note">\u201CWhere\u201D means <b>which next hop / interface</b> to use, not which website you visit.</div>` },
  "gateway": { title: "What is a gateway?", body: `
    <p>A gateway is a device that <b>forwards traffic from one network to another</b>: the exit point from your current network.</p>
    <pre>Laptop 192.168.1.10 \u2500\u2500\u25B6 Router 192.168.1.1 \u2500\u2500\u25B6 Internet
                          (gateway)</pre>
    <p>To reach anything outside its own network, the laptop sends the packets to the router, and the router passes them on.</p>
    <div class="note">On our FIX server: <code>default via 10.10.1.1 dev eth0</code>. <b>10.10.1.1</b> is the gateway that carries traffic to the counterparty.</div>` },
  "default-route": { title: "Can we have multiple gateways?", body: `
    <p><b>Yes.</b> A machine can have several gateways (next hops):</p>
    <table><tr><th>Gateway</th><th>Purpose</th></tr><tr><td><code>192.168.1.1</code></td><td>Wi-Fi router</td></tr><tr><td><code>10.8.0.1</code></td><td>VPN gateway</td></tr></table>
    <ul><li><b>Default gateway:</b> used when no more specific route matches (<code>default via \u2026</code>).</li>
    <li><b>Specific route gateway:</b> used for one particular destination network (<code>10.0.0.0/16 via \u2026</code>).</li></ul>
    <p>Many paths are fine, but normally there is <b>one preferred default route</b> per routing table. If it's missing, only local subnets can be reached.</p>` },
  "subnet": { title: "What exactly is a subnet?", body: `
    <p>An office might own one large network:</p><pre>10.0.0.0/16</pre>
    <p>The administrator divides it into smaller networks called <b>subnets</b>:</p>
    <table><tr><th>Subnet</th><th>Purpose</th></tr><tr><td><code>10.0.1.0/24</code></td><td>Application servers</td></tr><tr><td><code>10.0.2.0/24</code></td><td>Database servers</td></tr><tr><td><code>10.0.3.0/24</code></td><td>LXC servers</td></tr></table>
    <p>Each subnet is one IP range. <b>A subnet is a smaller network inside a larger IP network</b>. The division is logical, not necessarily physical.</p>
    <div class="note">Ours is <code>10.10.1.0/28</code>: 16 addresses (.0\u2013.15). The counterparty, 10.10.1.20, is outside it, so it's reached <b>via the gateway</b>.</div>` },
  "vpn-route": { title: "Putting it together: the OpenVPN problem", body: `
    <p>Suppose the LXC server is <code>10.0.3.50</code>, office Wi-Fi is <code>192.168.1.0/24</code> and the VPN interface is <code>tun0</code>:</p>
    <pre>default via 192.168.1.1 dev wlan0
10.0.0.0/16 dev tun0</pre>
    <ol><li>Internet traffic goes through the Wi-Fi router.</li><li>Traffic for <code>10.0.0.0/16</code> goes through the VPN.</li></ol>
    <p>For <code>10.0.3.50</code>, Linux picks the more specific <code>tun0</code> route.</p>
    <div class="note">When office Wi-Fi and a mobile hotspot behave differently, compare their routing tables. The VPN can show <b>connected</b> while the route to the LXC network is <b>missing</b>. Check with <code>ip route get 10.0.3.50</code>.</div>` },
});
const ROUTE_KWS = `<div class="kw-row"><span class="kw-lbl">Key ideas (hover):</span>${kw("routing-table", "Routing table")}${kw("route-lookup", "Where traffic goes")}${kw("gateway", "Gateway")}${kw("default-route", "Multiple gateways")}${kw("subnet", "Subnet")}${kw("vpn-route", "VPN example")}</div>`;
def({
  id: "ip-route", name: "ip route", title: "Display the routing table", level: "Beginner",
  summary: "Show how the server routes traffic, and ask which route it would use to reach the counterparty.",
  outcomes: ["Read the routing table", "Find the default gateway", "Use ip route get", "Spot a missing route", "Troubleshoot a real server"],
  outcomeLinks: ["learn/1", "learn/2", "usecases/2", "usecases/3", "usecases/6"],
  useCases: (() => {
    const T = s => `<pre class="term">${s}</pre>`;
    const why = s => `<div class="verdict ok"><b>Why useful?</b> ${s}</div>`;
    const sc = s => `<div class="uc-scn"><b>Scenario:</b> ${s}</div>`;
    const go = (id, label) => `<a href="#/${id}/learn">${label}</a>`;
    return {
      intro: `<p>Think of a Linux server with <b>multiple network paths</b>: several interfaces, a VPN, more than one ${kw("gateway", "gateway")}. When you need to understand or control which path it uses, <code>ip route</code> is the tool. Here are practical situations.</p>`,
      sections: [
        { title: "Server cannot reach another server", html: `
          ${sc("two servers, <b>Server A</b> <code>10.40.80.10</code> and <b>Server B</b> <code>10.50.80.20</code>. From A you try:")}
          ${T("ping 10.50.80.20")}<p>It fails. First, check the routing table:</p>
          ${T("ip route")}<p>You might see:</p>${T("default via 10.40.80.1 dev eth0\n10.40.80.0/24 dev eth0")}
          <p>There is <b>no specific route</b> for <code>10.50.80.0/24</code>. Traffic to B can only use the ${kw("default-route", "default route")}. Check the actual routing decision:</p>
          ${T("ip route get 10.50.80.20")}<p>Now you can see which gateway and interface Linux intends to use.</p>
          ${why("You can find out whether Linux has a route towards the destination network, and which one it would pick.")}` },
        { title: "Server has multiple network interfaces", html: `
          ${sc("the server has two interfaces:")}
          <table class="rev"><tr><th>Interface</th><th>IP</th><th>Purpose</th></tr><tr><td><code>eth0</code></td><td>192.168.1.10</td><td>Internet</td></tr><tr><td><code>eth1</code></td><td>10.40.80.10</td><td>Internal network</td></tr></table>
          <p>Which interface does Linux use to reach a particular destination?</p>
          ${T("ip route get 10.40.80.23")}<p>Possible output:</p>${T("10.40.80.23 dev eth1 src 10.40.80.10")}
          <p>This tells you:</p><ul><li>Interface: <code>eth1</code></li><li>Source IP: <code>10.40.80.10</code></li><li>Destination: <code>10.40.80.23</code></li></ul>
          <p>There is no <code>via</code>, so the destination is in eth1's own ${kw("subnet", "subnet")} and is reached directly.</p>
          ${why("Troubleshooting servers with multiple NICs: internal networks versus external connectivity, and which source IP the other side will see (often what a counterparty whitelists).")}` },
        { title: "VPN connectivity issues", html: `
          ${sc("you connect to a VPN to reach a remote network, <code>10.100.0.0/16</code>. But this fails:")}
          ${T("ping 10.100.10.20")}<p>Check:</p>${T("ip route")}
          <p>You might discover that the route to <code>10.100.0.0/16</code> is <b>missing</b> (see the ${kw("vpn-route", "VPN example")}). You can add it:</p>
          ${T("sudo ip route add 10.100.0.0/16 via 192.168.1.1")}
          <p class="small"><code>192.168.1.1</code> is just an illustrative gateway. In a real VPN the correct next hop is often the VPN interface itself, e.g. <code>sudo ip route add 10.100.0.0/16 dev tun0</code>.</p>
          ${why("Identifying missing routes and correcting the network path.")}` },
        { title: "Wrong gateway configured", html: `
          ${sc("the server can talk to machines in its local network but <b>cannot reach the internet</b>.")}
          ${T("ip route")}<p>Output:</p>${T("default via 192.168.1.254 dev eth0")}
          <p>But the actual gateway should be <code>192.168.1.1</code>. Correct it temporarily:</p>
          ${T("sudo ip route replace default via 192.168.1.1")}
          <div class="verdict warn"><b>Temporary:</b> this changes the default route only until the network configuration is reapplied or the server restarts. Make the permanent fix in the network config. On a production FIX server, changing routes is a change-controlled action.</div>` },
        { title: "Most useful commands to remember", html: `
          <table class="rev"><tr><th>Command</th><th>Practical purpose</th></tr>
          <tr><td><code>ip route</code></td><td>See all routing rules</td></tr>
          <tr><td><code>ip route get IP</code></td><td>See the route Linux will select</td></tr>
          <tr><td><code>ip route show default</code></td><td>See the default gateway</td></tr>
          <tr><td><code>ip route add</code></td><td>Add a route <span class="small">(sudo)</span></td></tr>
          <tr><td><code>ip route del</code></td><td>Delete a route <span class="small">(sudo)</span></td></tr>
          <tr><td><code>ip route replace</code></td><td>Replace an existing route <span class="small">(sudo)</span></td></tr></table>
          <p class="small">The first three only read. The last three change routing and need root.</p>` },
        { title: "How to troubleshoot a real server", html: `
          ${sc("the <b>RA Hub</b> server cannot connect to a remote FIX counterparty at <code>203.0.113.10</code>, port <code>9876</code>. Work through this sequence, bottom layer up:")}
          <ol class="steps">
            <li><b>Check interface and IP</b>${T("ip addr")}</li>
            <li><b>Check routing table</b>${T("ip route")}</li>
            <li><b>Check the selected route</b>${T("ip route get 203.0.113.10")}</li>
            <li><b>Check reachability</b>${T("ping 203.0.113.10")}</li>
            <li><b>Discover intermediate hops</b>${T("traceroute 203.0.113.10")}</li>
            <li><b>Check actual TCP connectivity</b>${T("nc -vz 203.0.113.10 9876")}</li>
          </ol>
          <p class="small">Learn each step: ${go("ip-addr", "ip addr")} · ip route · ${go("ping", "ping")} · ${go("traceroute", "traceroute")} · ${go("nc", "nc")} · or practise it all in the ${`<a href="#/troubleshoot/lab">troubleshooting simulator</a>`}.</p>
          <div class="verdict warn"><b>One important distinction:</b> <code>ip route</code> tells you what Linux <b>intends</b> to do. It doesn't guarantee that the gateway forwards the packet or that the destination is reachable. That's what steps 4 to 6 check.</div>` },
      ],
      outro: `<p><b>The practical takeaway:</b> use <code>ip route</code> whenever you suspect a server is sending traffic through the <b>wrong network interface, gateway or network path</b>.</p>`,
    };
  })(),
  how: `<p>The ${kw("routing-table", "routing table")} decides ${kw("route-lookup", "where each packet goes")}. <code>ip route</code> lists it; <code>ip route get &lt;IP&gt;</code> asks the kernel exactly which route, ${kw("gateway", "gateway")}, interface and source IP it would use for one destination.</p>${ROUTE_KWS}`,
  syntax: [{ cat: "cmd", text: "ip route", desc: "Show the routing table." }, { cat: "test", text: "[get address]", desc: "Show the route used for one destination." }],
  controls: [{ k: "mode", q: "What do you want to see?", mono: false, choices: [{ value: "", label: "The whole routing table", desc: "<code>ip route</code>: every route.", ref: "ip route" }, { value: "get", label: "The route to one destination", desc: "<code>ip route get IP</code>: which gateway, interface and source IP would be used.", ref: "ip route get IP" }] },
    { k: "target", q: "Which destination?", when: st => st.mode === "get", choices: [{ value: cp, label: "10.10.1.20   counterparty", desc: "The counterparty's FIX server." }, { value: gw, label: "10.10.1.1   our gateway", desc: "Our gateway, on our own subnet." }, { value: "8.8.8.8", label: "8.8.8.8   internet", desc: "An internet address." }] }],
  defaults: { mode: "", target: cp }, tsState: { mode: "get" },
  scenarios: ["ok", "no-route", "link-down"],
  readExplain: (() => {
    const T = s => `<pre class="term">${s}</pre>`, M = s => `<mark>${s}</mark>`;
    const line = (n, cmd, items) => `<div class="line-card"><h4>Line ${n}</h4>${T(cmd)}<ul>${items.map(([k, v]) => `<li><code>${k}</code>: ${v}</li>`).join("")}</ul></div>`;
    return `<p>The <code>ip route</code> command shows <b>how this server sends network traffic</b> to other machines. Each line is one rule. Let's read it in three common situations.</p>
    <h3>1. Everything is working</h3>
    ${T(`default via 10.10.1.1 dev eth0\n10.10.1.0/28 dev eth0 src 10.10.1.10\n172.17.0.0/16 dev docker0 linkdown`)}
    ${line(1, "default via 10.10.1.1 dev eth0", [["default", `the ${kw("default-route", "default route")}, used when no more specific route matches`], ["via 10.10.1.1", `send the traffic to the ${kw("gateway", "gateway")} 10.10.1.1`], ["dev eth0", "go out through the eth0 network interface"]])}
    ${line(2, "10.10.1.0/28 dev eth0 src 10.10.1.10", [["10.10.1.0/28", `a network this server is <b>directly connected</b> to (our ${kw("subnet", "subnet")}: addresses .0 to .15)`], ["dev eth0", "use eth0 to talk to machines in this network"], ["src 10.10.1.10", "use this server's own IP address as the sender"]])}
    ${line(3, "172.17.0.0/16 dev docker0 linkdown", [["172.17.0.0/16", "Docker's internal network"], ["dev docker0", "the Docker network interface"], ["linkdown", "this interface is currently not active (normal when no containers run)"]])}
    <div class="verdict ok"><b>What does this tell us?</b> Everything is working. The server has a default gateway, can talk to its local network, and has a Docker network configured. The counterparty (10.10.1.20) is outside 10.10.1.0/28, so its traffic uses Line 1 and goes via 10.10.1.1.</div>
    <h3>2. No default route</h3>
    ${T(`10.10.1.0/28 dev eth0 src 10.10.1.10\n172.17.0.0/16 dev docker0 linkdown`)}
    <p><b>Notice something?</b> The first line from the previous example is missing:</p>${T(`default via 10.10.1.1 dev eth0`)}
    <p>The server has <b>no default gateway</b>. It can still:</p>
    <ul><li>talk to machines in its directly connected network (10.10.1.0/28);</li><li>talk to its Docker network, if active.</li></ul>
    <div class="verdict bad"><b>What does this tell us?</b> It cannot reach any other network. To connect to the counterparty at 10.10.1.20 (outside our subnet), it doesn't know which gateway to use, so you get <code>Network is unreachable</code>.</div>
    <h3>3. The network connection is down</h3>
    ${T(`default via 10.10.1.1 dev eth0 ${M("linkdown")}\n10.10.1.0/28 dev eth0 src 10.10.1.10 ${M("linkdown")}\n172.17.0.0/16 dev docker0 ${M("linkdown")}`)}
    <p><b>Notice</b> that every line now ends with <code>linkdown</code>, including the eth0 ones.</p>
    <div class="verdict warn"><b>What does this tell us?</b> The routes are configured, but eth0 is inactive, so the server can't use them. Typical causes: the network cable is unplugged, the switch port is down, or the virtual NIC is disconnected. Confirm with <code>ip link</code> (look for <code>NO-CARRIER</code>).</div>
    <h3>Quick revision</h3>
    <table class="rev"><tr><th>What you see</th><th>What it means</th></tr>
    <tr><td><code>default</code></td><td>The default route: used when nothing more specific matches</td></tr>
    <tr><td><code>via</code></td><td>The gateway to send traffic through</td></tr>
    <tr><td><code>dev</code></td><td>The network interface to use</td></tr>
    <tr><td><code>src</code></td><td>The source IP address (this server's own)</td></tr>
    <tr><td><code>linkdown</code></td><td>The network interface is inactive</td></tr>
    <tr><td>No <code>default</code> line</td><td>No default route: other networks are unreachable</td></tr></table>
    <p><b>Remember:</b></p>
    <ul><li>Default route missing → no path to other networks.</li><li><code>linkdown</code> on eth0 → the network interface is inactive.</li><li>Default route present and no <code>linkdown</code> on eth0 → the routing is usable.</li></ul>
    <p class="small">On a real server you'll often see extra words too, such as <code>proto kernel</code>, <code>proto static</code>, <code>scope link</code> or <code>metric 100</code>. They say where the route came from and how it is preferred. You can ignore them when troubleshooting. They're left out here to keep things simple.</p>`;
  })(),
  build: st => [tok("ip route", "cmd", "Work with the routing table."), ...(st.mode === "get" ? [tok("get", "test", "Ask which route would be used."), tok(st.target, "path", "The destination to look up.")] : [])],
  run: (st, sc) => {
    const ld = sc === "link-down" ? " linkdown" : "";
    if (st.mode === "get") {
      if (sc === "no-route" && st.target !== gw) return { out: "RTNETLINK answers: Network is unreachable",
        meaning: `<b>No route.</b> Linux has no ${kw("default-route", "default route")}, so it doesn't know which ${kw("gateway", "gateway")} to send ${st.target} to. The connection fails straight away.` };
      const down = sc === "link-down" ? `<br><b>But eth0 is down</b>: the route exists, yet packets can't leave the server.` : "";
      return { out: st.target === gw ? `${gw} dev eth0 src ${me}` : `${st.target} via ${gw} dev eth0 src ${me}`,
        meaning: st.target === gw
          ? `<b>${gw}</b> is in our own ${kw("subnet", "subnet")}, so it is reached <b>directly</b> (no <code>via</code>) through <b>eth0</b>, from our IP <b>${me}</b>.${down}`
          : `To reach <b>${st.target}</b>: send it <b>via ${gw}</b> (the ${kw("gateway", "gateway")}), out of <b>eth0</b>, from our IP <b>${me}</b>.${down}` };
    }
    const def0 = sc === "no-route" ? "" : `default via ${gw} dev eth0${ld}\n`;
    return { out: `${def0}10.10.1.0/28 dev eth0 src ${me}${ld}\n172.17.0.0/16 dev docker0 linkdown`,
      meaning: sc === "no-route" ? `<b>The <code>default</code> line is missing.</b> The server can still reach its own ${kw("subnet", "subnet")} (10.10.1.0/28), but it has no ${kw("gateway", "gateway")} for anything else, so the counterparty (10.10.1.20) is unreachable.`
        : sc === "link-down" ? `<b>Every eth0 line ends in <code>linkdown</code>.</b> The routes are configured, but the interface is down (for example the cable is unplugged), so nothing can be sent.`
        : `<b>Everything is working.</b> Line 1: the ${kw("default-route", "default route")}; anything not local goes via the ${kw("gateway", "gateway")} 10.10.1.1. Line 2: our local ${kw("subnet", "subnet")}, reached directly from our IP ${me}. Line 3: Docker's network, not in use (<code>linkdown</code> is normal there).` };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Read the routing table",
    explain: `<ul><li><code>default via 10.10.1.1 dev eth0</code>: the ${kw("default-route", "default")} ${kw("gateway", "gateway")}. Anything not local goes there.</li><li><code>10.10.1.0/28 dev eth0 src 10.10.1.10</code>: our own ${kw("subnet", "subnet")}, reached directly.</li><li><code>ip route get 10.10.1.20</code>: the exact route, interface and source IP for the counterparty (the ${kw("route-lookup", "most specific match")} wins). <code>Network is unreachable</code> means no route exists.</li><li>Routes come from DHCP, VPNs, admins and the kernel: see ${kw("routing-table", "who creates the routing table")} and the ${kw("vpn-route", "VPN example")}.</li></ul>${ROUTE_KWS}`,
    example: { cmd: "ip route get 10.10.1.20", why: "Which way traffic to the counterparty would go." },
    exercise: { task: "Ask the kernel which route it would use to reach the <b>counterparty</b>.", hint: "Choose 'The route to one destination', then 10.10.1.20.", solution: { mode: "get", target: cp } },
    mcq: { q: "In <code>default via 10.10.1.1 dev eth0</code>, what is 10.10.1.1?", answer: 2, why: "The default route sends all non-local traffic to that gateway.",
      options: ["Our server's IP", "The counterparty", "The default gateway", "The DNS server"] } }],
});

/* ------------------------------------------------ hostname */
def({
  id: "hostname", name: "hostname", title: "Show the server's name and IPs", level: "Beginner",
  summary: "Show the server's hostname, or quickly list all its IP addresses with -I.",
  outcomes: ["Show the hostname", "List all IPs with -I", "Know -i from -I"],
  how: `<p>Quick identity checks: which server am I on, and which IPs does it have?</p>`,
  syntax: [{ cat: "cmd", text: "hostname", desc: "The command." }, { cat: "global", text: "[-I | -i | -f]", desc: "<code>-I</code> all IPs, <code>-i</code> IP from name resolution, <code>-f</code> full name." }],
  controls: [{ k: "opt", q: "What do you want to see?", choices: [
    { value: "", label: "(no option)   the hostname", desc: "Print the short hostname.", ref: "hostname" },
    { value: "-I", label: "-I   all IP addresses", desc: "Capital I: every IP address configured on the interfaces (except loopback)." },
    { value: "-i", label: "-i   IP from name resolution", desc: "Small i: looks up the hostname, often in /etc/hosts. Can return 127.0.1.1, which is misleading." },
    { value: "-f", label: "-f   fully qualified name", desc: "The full domain name." }] }],
  defaults: { opt: "" }, scenarios: ["ok"],
  build: st => [tok("hostname", "cmd", "Show the server's name or addresses."), ...(st.opt ? [tok(st.opt, "global", { "-I": "List all IP addresses on the interfaces.", "-i": "Resolve the hostname to an IP.", "-f": "Show the fully qualified domain name." }[st.opt])] : [])],
  run: st => ({
    out: { "": NET.host, "-I": `${me} ${NET.docker} `, "-i": "127.0.1.1", "-f": `${NET.host}.example.local` }[st.opt],
    meaning: { "": "The server's short hostname.", "-I": `The server has two IPs: <b>${me}</b> (eth0) and ${NET.docker} (the Docker bridge).`, "-i": "<b>127.0.1.1</b> comes from /etc/hosts, not from the interfaces. Use <code>-I</code> to see the real addresses.", "-f": "The fully qualified domain name." }[st.opt],
  }),
  lessons: [{ id: "use", level: "Beginner", title: "Which server, which IPs?",
    explain: `<ul><li><code>hostname</code>: the server's name.</li><li><code>hostname -I</code>: all its IP addresses, on one line.</li><li>Careful: <code>hostname -i</code> (small i) resolves the name and often returns <code>127.0.1.1</code>.</li></ul>`,
    example: { cmd: "hostname -I", why: "All IPs on this server." },
    exercise: { task: "Show <b>all IP addresses</b> of this server.", hint: "Capital -I.", solution: { opt: "-I" } },
    mcq: { q: "<code>hostname -i</code> returns 127.0.1.1. Why?", answer: 1, why: "-i resolves the hostname (usually via /etc/hosts). -I lists the interfaces' real addresses.",
      options: ["The network is down", "-i resolves the hostname (e.g. from /etc/hosts); use -I for real interface IPs", "The server has no IP", "Docker changed the address"] } }],
});

/* ------------------------------------------------ ifconfig */
def({
  id: "ifconfig", name: "ifconfig", title: "Network interfaces (legacy)", level: "Beginner",
  summary: "The older command for interface addresses and status. Still common on older systems.",
  outcomes: ["Read ifconfig output", "Spot RUNNING", "See down interfaces with -a", "Know the modern replacement"],
  how: `<p>ifconfig comes from the old net-tools package. It shows similar information to <code>ip addr</code> and <code>ip link</code>. Prefer the <code>ip</code> commands where available.</p>`,
  syntax: [{ cat: "cmd", text: "ifconfig", desc: "The command." }, { cat: "global", text: "[-a]", desc: "Also show interfaces that are down." }, { cat: "path", text: "[interface]", desc: "One interface only." }],
  controls: [{ k: "dev", q: "Which interfaces?", mono: false, choices: DEV.map(d => ({ ...d, ref: d.value ? "eth0" : "(none)" })) }, toggle("a", "-a", "Include interfaces that are down", "Show every interface, including disabled ones like eth1.")],
  defaults: { dev: "", a: false }, scenarios: ["ok", "link-down"],
  build: st => [tok("ifconfig", "cmd", "Show network interfaces (legacy tool)."), ...(st.a ? [tok("-a", "global", "Include interfaces that are down.")] : []), ...(st.dev ? [tok(st.dev, "path", "Only this interface.")] : [])],
  run: (st, sc) => {
    const eth0 = `eth0: flags=${sc === "link-down" ? "4099<UP,BROADCAST,MULTICAST>" : "4163<UP,BROADCAST,RUNNING,MULTICAST>"}  mtu 1500\n        inet 10.10.1.10  netmask 255.255.255.240  broadcast 10.10.1.15\n        ether 00:16:3e:12:34:56  txqueuelen 1000  (Ethernet)\n        RX packets 1834521  bytes 932104455 (932.1 MB)\n        TX packets 1520984  bytes 410294831 (410.2 MB)`;
    const blocks = { docker0: "docker0: flags=4099<UP,BROADCAST,MULTICAST>  mtu 1500\n        inet 172.17.0.1  netmask 255.255.0.0  broadcast 172.17.255.255\n        ether 02:42:ac:11:00:01  txqueuelen 0  (Ethernet)", eth0, eth1: "eth1: flags=4098<BROADCAST,MULTICAST>  mtu 1500\n        ether 00:16:3e:65:43:21  txqueuelen 1000  (Ethernet)", lo: "lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n        loop  txqueuelen 1000  (Local Loopback)" };
    const names = st.dev ? [st.dev] : ["docker0", "eth0", ...(st.a ? ["eth1"] : []), "lo"];
    return { out: names.map(n => blocks[n]).join("\n\n"), meaning: (sc === "link-down" ? "eth0 is UP but <b>not RUNNING</b>: no link." : "eth0 is <b>UP</b> and <b>RUNNING</b> (link works), with 10.10.1.10 and netmask 255.255.255.240 (= /28).") + (st.dev || st.a ? "" : " Interfaces that are down (eth1) are hidden unless you add -a.") };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Read ifconfig",
    explain: `<ul><li><code>flags=…&lt;UP,…,RUNNING&gt;</code>: UP = enabled, RUNNING = link works.</li><li><code>inet</code> and <code>netmask</code>: address and mask (255.255.255.240 = /28).</li><li>Without <code>-a</code>, interfaces that are down are not shown.</li></ul><p>Modern equivalents: <code>ip addr</code> and <code>ip link</code>.</p>`,
    example: { cmd: "ifconfig eth0", why: "Address and status of eth0." },
    exercise: { task: "Show <b>every</b> interface, including ones that are down.", hint: "All interfaces, tick -a.", solution: { dev: "", a: true } },
    mcq: { q: "Which ifconfig flag tells you the link is actually working?", answer: 3, why: "UP is administrative. RUNNING means the link is up.", options: ["BROADCAST", "MULTICAST", "UP", "RUNNING"] } }],
});

/* ------------------------------------------------ ss / netstat / lsof / fuser */
function sockMeaning(rows, st, sc, empty) {
  if (!rows.length) return empty || "No matching sockets.";
  const m = [];
  const l = rows.find(r => r.state === "LISTEN" && r.local.endsWith(":9876"));
  if (l) m.push(l.local.startsWith("127.") ? "The FIX acceptor listens on <b>127.0.0.1:9876 only</b>: just local connections can reach it, so the counterparty cannot connect. Fix the bind address in the acceptor's configuration." : "The FIX acceptor (java, PID 1234) is <b>listening on 0.0.0.0:9876</b>: all IPv4 addresses, so other servers can connect.");
  if (rows.some(r => r.state === "ESTAB" && r.local.endsWith(":9876"))) m.push("There is an <b>established</b> FIX connection from the counterparty (10.10.1.20).");
  if (rows.some(r => r.local.endsWith(":22") || r.local.endsWith(":ssh"))) m.push("Port 22 is SSH.");
  if (!m.length) m.push("These are other services; nothing on port 9876 is shown.");
  if (st.l && !rows.some(r => r.local.includes("9876")) && sc === "acc-down") m.unshift("<b>Nothing listens on port 9876</b>: the FIX acceptor is not running (or uses another port).");
  return m.join(" ");
}
const viewRows = (st, sc) => sockets(sc).filter(r => {
  const protoOk = (!st.t && !st.u) || (st.t && r.proto === "tcp") || (st.u && r.proto === "udp");
  const listen = r.state === "LISTEN" || r.state === "UNCONN";
  const stateOk = st.a ? true : st.l ? listen : !listen;
  return protoOk && stateOk && (!st.est || r.state === "ESTAB");
});
const svcName = (addr, n) => { if (n) return addr; const i = addr.lastIndexOf(":"), p = addr.slice(i + 1); return SVC[p] ? addr.slice(0, i + 1) + SVC[p] : addr; };
const cols = rows => { const w = rows[0].map((_, i) => Math.max(...rows.map(r => String(r[i]).length))); return rows.map(r => r.map((c, i) => i === r.length - 1 ? c : String(c).padEnd(w[i] + 1)).join(" ").trimEnd()).join("\n"); };

def({
  id: "ss", name: "ss", title: "Inspect listening ports and connections", level: "Intermediate",
  summary: "ss shows which ports are listening and which connections are open, with the process behind each one.",
  outcomes: ["Check the acceptor is listening", "Read 0.0.0.0 vs 127.0.0.1", "See established sessions", "Combine -t -u -l -n -p"],
  how: `<p>ss (socket statistics) is the modern tool for open ports and connections. On a FIX acceptor, the first check is: <b>is anything listening on 9876, and on which address?</b></p>`,
  syntax: [{ cat: "cmd", text: "ss", desc: "The command." }, { cat: "global", text: "[-tulnpa]", desc: "<code>-t</code> TCP, <code>-u</code> UDP, <code>-l</code> listening only, <code>-a</code> all, <code>-n</code> numbers, <code>-p</code> processes." }, { cat: "test", text: "[state established]", desc: "Filter by connection state." }, { cat: "action", text: "[| grep 9876]", desc: "Keep only lines mentioning 9876." }],
  toggleQ: "Which sockets and details do you want?",
  controls: [
    toggle("t", "-t", "TCP", "Show TCP sockets (FIX runs over TCP)."), toggle("u", "-u", "UDP", "Show UDP sockets."),
    toggle("l", "-l", "Listening only", "Only sockets waiting for connections (servers)."), toggle("a", "-a", "All (listening + connected)", "Both listening sockets and connections."),
    toggle("n", "-n", "Numeric", "Show port numbers instead of service names (22 instead of ssh)."), toggle("p", "-p", "Process", "Show the process using each socket. Other users' processes need sudo."),
    { k: "filter", q: "Filter the output?", mono: false, choices: [{ value: "", label: "No filter", desc: "Show everything that matches the options.", ref: "(no filter)" }, { value: "est", label: "state established", desc: "<code>state established</code>: only open connections.", ref: "state established" }, { value: "grep", label: "| grep 9876", desc: "Pipe the output to grep to keep only lines with 9876. Note: this also removes the header line.", ref: "| grep 9876" }] },
  ],
  defaults: { t: true, u: false, l: true, a: false, n: true, p: true, filter: "" },
  readState: { filter: "grep" }, tsState: { filter: "grep" },
  build: st => {
    const fl = ["t", "u", "l", "a", "n", "p"].filter(k => st[k]).join("");
    return [tok("ss", "cmd", "Show sockets (open ports and connections)."), ...(fl ? [tok("-" + fl, "global", fl.split("").map(c => ({ t: "TCP", u: "UDP", l: "listening only", a: "all states", n: "numeric", p: "with processes" }[c])).join(", ") + ".")] : []),
      ...(st.filter === "est" ? [tok("state established", "test", "Only established connections.")] : []), ...(st.filter === "grep" ? [tok("| grep 9876", "action", "Keep only lines containing 9876 (the header disappears too).")] : [])];
  },
  run: (st, sc) => {
    const s = { ...st, est: st.filter === "est" };
    const rows = viewRows(s, sc), both = !(st.t ^ st.u), showState = !s.est;
    const head = [...(both ? ["Netid"] : []), ...(showState ? ["State"] : []), "Recv-Q", "Send-Q", "Local Address:Port", "Peer Address:Port", ...(st.p ? ["Process"] : [])];
    const body = rows.map(r => [...(both ? [r.proto] : []), ...(showState ? [r.state] : []), r.rq, r.sq, svcName(r.local, st.n), svcName(r.peer, st.n), ...(st.p ? [r.user === "fix" ? `users:(("${r.proc}",pid=${r.pid},fd=${r.proc === "java" ? 45 : 3}))` : ""] : [])]);
    let out = cols([head, ...body]);
    if (st.filter === "grep") out = out.split("\n").filter(x => x.includes("9876")).join("\n");
    const shown = st.filter === "grep" ? rows.filter(r => (r.local + r.peer).includes("9876")) : rows;
    let meaning = sockMeaning(shown, st, sc, st.filter === "grep" ? (st.l ? "<b>No output: nothing is listening on port 9876.</b> The FIX acceptor is not running, or is configured with a different port." : "No connections on port 9876.") : "No matching sockets.");
    if (st.p && rows.some(r => r.user !== "fix")) meaning += " Processes owned by other users (like sshd) appear blank without <code>sudo</code>.";
    return { out, meaning };
  },
  lessons: [
    { id: "listen", level: "Intermediate", title: "Is the acceptor listening?",
      explain: `<p><code>ss -ltnp</code> is the classic check: <b>l</b>istening, <b>t</b>CP, <b>n</b>umeric, with <b>p</b>rocesses.</p><ul><li><code>0.0.0.0:9876</code>: listening on all addresses, so other servers can connect.</li><li><code>127.0.0.1:9876</code>: localhost only. The counterparty can't reach it.</li><li>No line for 9876: nothing is listening.</li></ul><p>Add <code>| grep 9876</code> to see only the FIX port.</p>`,
      example: { cmd: "ss -ltnp | grep 9876", why: "Is anything listening on the FIX port?" }, preset: { filter: "grep" },
      exercise: { task: "Show only <b>established</b> TCP connections, with <b>numeric</b> ports and <b>process</b> names (no listening sockets).", hint: "-t -n -p, untick -l and -a, filter 'state established'.", solution: { t: true, u: false, l: false, a: false, n: true, p: true, filter: "est" } },
      mcq: { q: "<code>ss -ltnp</code> shows <code>127.0.0.1:9876</code>. Can the counterparty connect?", answer: 1, why: "127.0.0.1 is loopback: only processes on the same server can connect. The acceptor must bind to 0.0.0.0 or the server's IP.",
        options: ["Yes, the port is listening", "No: it only accepts connections from the server itself", "Only if they use TLS", "Only from the same subnet"] } }],
});

def({
  id: "netstat", name: "netstat", title: "Display network connections (legacy)", level: "Intermediate",
  summary: "The older command for listening ports and connections. Largely replaced by ss, but still common.",
  outcomes: ["Check listening ports", "See established connections", "Know the ss equivalents"],
  how: `<p>netstat (net-tools package) shows the same kind of information as ss. The flags are mostly the same: <code>netstat -tulnp</code> ≈ <code>ss -tulnp</code>.</p>`,
  syntax: [{ cat: "cmd", text: "netstat", desc: "The command." }, { cat: "global", text: "[-tulnpa]", desc: "Same letters as ss." }],
  toggleQ: "Which sockets and details do you want?",
  controls: [toggle("t", "-t", "TCP", "Show TCP."), toggle("u", "-u", "UDP", "Show UDP."), toggle("l", "-l", "Listening only", "Only listening sockets."), toggle("a", "-a", "All", "Listening and connected."), toggle("n", "-n", "Numeric", "Don't resolve hosts or service names."), toggle("p", "-p", "Process", "Show PID/program name.")],
  defaults: { t: true, u: true, l: true, a: false, n: true, p: true },
  build: st => { const fl = ["t", "u", "l", "a", "n", "p"].filter(k => st[k]).join(""); return [tok("netstat", "cmd", "Show network connections (legacy)."), ...(fl ? [tok("-" + fl, "global", "Options: " + fl.split("").map(c => ({ t: "TCP", u: "UDP", l: "listening", a: "all", n: "numeric", p: "process" }[c])).join(", ") + ".")] : [])]; },
  run: (st, sc) => {
    const rows = viewRows(st, sc);
    const name = a => { if (st.n) return a.replace("%lo", ""); return svcName(a.replace("%lo", "").replace(cp, fqdn).replace(me + ":", NET.host + ":"), false); };
    const title = st.a ? "Active Internet connections (servers and established)" : st.l ? "Active Internet connections (only servers)" : "Active Internet connections (w/o servers)";
    const head = ["Proto", "Recv-Q", "Send-Q", "Local Address", "Foreign Address", "State", ...(st.p ? ["PID/Program name"] : [])];
    const body = rows.map(r => [r.proto, r.rq, r.sq, name(r.local), name(r.peer), r.proto === "udp" ? "" : r.state === "ESTAB" ? "ESTABLISHED" : r.state, ...(st.p ? [r.user === "fix" ? `${r.pid}/${r.proc}` : "-"] : [])]);
    return { out: `${title}\n${cols([head, ...body])}`, meaning: sockMeaning(rows, st, sc) + (st.p ? " A '-' under PID/Program name means another user's process: use sudo to see it." : "") };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "netstat basics",
    explain: `<ul><li><code>netstat -tulnp</code>: listening TCP and UDP ports with programs.</li><li><code>netstat -tanp</code>: all TCP connections, including established ones.</li><li>Modern equivalent: <code>ss</code>. netstat may not be installed on new systems.</li></ul>`,
    example: { cmd: "netstat -tulnp", why: "Listening TCP/UDP ports and their programs." },
    exercise: { task: "List <b>all TCP</b> sockets (listening and established) <b>numerically</b>, without process names.", hint: "-t -a -n only.", solution: { t: true, u: false, l: false, a: true, n: true, p: false } },
    mcq: { q: "Which modern command replaces netstat?", answer: 0, why: "ss, from the iproute2 package, replaces netstat.", options: ["ss", "ip addr", "lsof", "nmap"] } }],
});

def({
  id: "lsof", name: "lsof", title: "Identify the process using a port", level: "Intermediate",
  summary: "lsof lists open files, including network sockets: use it to find which process owns a port.",
  outcomes: ["Find the process on a port", "Read lsof output", "Know when you need sudo"],
  how: `<p>In Linux, network sockets are files. <code>lsof -i :9876</code> lists every process with a socket on port 9876.</p>`,
  syntax: [{ cat: "cmd", text: "[sudo] lsof", desc: "The command. Without sudo you only see your own processes." }, { cat: "global", text: "[-n] [-P]", desc: "<code>-n</code> no hostname lookup, <code>-P</code> no port-name lookup." }, { cat: "test", text: "-i :port", desc: "Network sockets on this port." }],
  controls: [{ k: "port", q: "Which port?", choices: PORTS.slice(0, 2) }, toggle("sudo", "sudo", "Run as root", "See every user's processes. Without sudo you only see your own (we are user fix)."), toggle("n", "-n", "No hostname lookups", "Show IP addresses instead of names."), toggle("P", "-P", "No port names", "Show 22 instead of ssh.")],
  defaults: { port: "9876", sudo: true, n: false, P: false }, tsState: { sudo: true },
  root: st => st.sudo,
  build: st => [tok(st.sudo ? "sudo lsof" : "lsof", "cmd", st.sudo ? "List open files as root, so every user's processes are visible." : "List open files (your own processes only)."), ...(st.n ? [tok("-n", "global", "No hostname lookups.")] : []), ...(st.P ? [tok("-P", "global", "No port-name lookups.")] : []), tok(`-i :${st.port}`, "test", `Network sockets on port ${st.port}.`)],
  run: (st, sc) => {
    const rows = sockets(sc).filter(r => r.proto === "tcp" && r.local.endsWith(":" + st.port) && (st.sudo || r.user === "fix"));
    const nm = a => { let [h, p] = [a.slice(0, a.lastIndexOf(":")), a.slice(a.lastIndexOf(":") + 1)]; if (h === "0.0.0.0") h = "*"; else if (!st.n) h = h === me ? NET.host : h === cp ? fqdn : h === "127.0.0.1" ? "localhost" : h === NET.admin ? "admin-pc" : h; return `${h}:${!st.P && SVC[p] ? SVC[p] : p}`; };
    if (!rows.length) return { out: "", meaning: st.sudo || st.port === "9876" ? `<b>No output</b>: no process has a socket on port ${st.port}.` + (st.port === "9876" ? " The FIX acceptor is not running." : "") : "<b>No output</b>: sshd runs as root, and without <code>sudo</code> lsof only shows your own processes." };
    const out = cols([["COMMAND", "PID", "USER", "FD", "TYPE", "DEVICE", "SIZE/OFF", "NODE", "NAME"], ...rows.map((r, i) => [r.proc, r.pid, r.user, (r.proc === "java" ? 45 + i * 7 : 3 + i) + "u", "IPv4", 3812345 + i * 654, "0t0", "TCP", r.state === "LISTEN" ? `${nm(r.local)} (LISTEN)` : `${nm(r.local)}->${nm(r.peer)} (ESTABLISHED)`])]);
    const l = rows.find(r => r.state === "LISTEN");
    return { out, meaning: l ? `<b>${l.proc}</b> (PID ${l.pid}, user ${l.user}) is listening on port ${st.port}` + (l.local.startsWith("127.") ? " <b>on localhost only</b>, so outside clients can't connect." : ".") + (rows.length > 1 ? " Other lines are established connections." : "") : "Only established connections." };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Who owns the port?",
    explain: `<p><code>sudo lsof -i :9876</code> shows the COMMAND, PID and USER of every process with a socket on port 9876. <code>(LISTEN)</code> marks the acceptor; <code>-&gt;</code> lines are connections.</p><p>Without <code>sudo</code> you only see your own processes, so an empty result can just mean "not yours".</p>`,
    example: { cmd: "sudo lsof -i :9876", why: "Which process listens on the FIX port?" },
    exercise: { task: "Find which process uses <b>SSH port 22</b>. It runs as root, so make sure you can see it.", hint: "Port 22 and tick sudo.", solution: { port: "22", sudo: true } },
    mcq: { q: "<code>lsof -i :9876</code> (without sudo) prints nothing. What are the possible reasons?", answer: 2, why: "Either no process uses the port, or it belongs to another user and lsof can't see it without root.",
      options: ["The port is definitely free", "lsof is broken", "Nothing uses the port, or it belongs to another user and you didn't use sudo", "The firewall blocks lsof"] } }],
});

def({
  id: "fuser", name: "fuser", title: "Identify processes using a port", level: "Intermediate",
  summary: "fuser prints the process IDs using a port. Quick, but its -k option kills them.",
  outcomes: ["Get the PID on a port", "Use verbose output", "Know that -k kills processes"],
  how: `<p><code>fuser -n tcp 9876</code> prints the PIDs of processes using TCP port 9876. Add <code>-v</code> for user and command names.</p>`,
  syntax: [{ cat: "cmd", text: "fuser", desc: "The command." }, { cat: "global", text: "[-v] [-k]", desc: "<code>-v</code> verbose. <code>-k</code> <b>kills</b> the processes." }, { cat: "test", text: "-n tcp port", desc: "Look up a TCP port." }],
  controls: [{ k: "port", q: "Which port?", choices: PORTS.slice(0, 2) }, toggle("v", "-v", "Verbose", "Show user, PID, access and command."), toggle("k", "-k", "Kill the processes", "Send SIGKILL to every process using the port. Destructive!")],
  defaults: { port: "9876", v: false, k: false },
  safety: st => st.k ? "destructive" : "safe",
  build: st => [tok("fuser", "cmd", "Show processes using a file or port."), ...(st.v ? [tok("-v", "global", "Verbose output.")] : []), ...(st.k ? [tok("-k", "action", "<b>Kill</b> every process using the port (SIGKILL).")] : []), tok(`-n tcp ${st.port}`, "test", `TCP port ${st.port}.`)],
  run: (st, sc) => {
    const pids = [...new Set(sockets(sc).filter(r => r.proto === "tcp" && r.local.endsWith(":" + st.port) && r.user === "fix").map(r => r.pid))];
    if (!pids.length) return { out: "", meaning: st.port === "22" ? "<b>No output</b>: sshd belongs to root, so fuser can't see it without sudo." : "<b>No output</b>: no process uses this port. The FIX acceptor is not running." };
    const out = st.v ? `                     USER        PID ACCESS COMMAND\n${st.port}/tcp:`.padEnd(21) + `           fix        ${pids[0]} F.... java` : `${st.port}/tcp:`.padEnd(21) + pids.map(p => " " + p).join("");
    return { out, meaning: st.k ? `<b>Process ${pids[0]} (the FIX engine) was killed.</b> All FIX sessions on it just dropped. Never use -k on a production FIX server unless you mean it.` : `Process <b>${pids[0]}</b>${st.v ? " (java, user fix)" : ""} is using TCP port ${st.port}.` };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "PIDs on a port",
    explain: `<ul><li><code>fuser -n tcp 9876</code>: just the PID(s).</li><li><code>-v</code>: user, PID and command.</li><li><code>-k</code>: <b>kills</b> the processes. <span class="badge safety-destructive">Destructive</span> on a FIX server this drops every session.</li></ul>`,
    example: { cmd: "fuser -n tcp 9876", why: "Which PID uses the FIX port?" },
    exercise: { task: "Show <b>verbose</b> details of the process using port <b>9876</b> (without killing it!).", hint: "Port 9876, tick -v only.", solution: { port: "9876", v: true, k: false } },
    mcq: { q: "What does <code>fuser -k -n tcp 9876</code> do?", answer: 3, why: "-k sends SIGKILL to every process using the port.", options: ["Shows the PIDs", "Closes the port in the firewall", "Restarts the FIX engine", "Kills every process using port 9876"] } }],
});

/* ------------------------------------------------ tcpdump / tshark */
const pktMeaning = (pk, filter) => {
  if (filter === "port 22") return "This is SSH traffic: your own login session to the server.";
  if (!pk.length) return "<b>No packets arrived.</b> The counterparty's connection attempts are not reaching this server. Look at the network path, NAT, a network firewall, or the counterparty itself.";
  if (pk.some(p => p.f === "R.")) return "A <b>SYN</b> arrives and our server answers with <b>RST</b> (Flags [R.]): nothing is listening on that address and port. Check the acceptor with <code>ss -ltnp</code>.";
  if (pk.some(p => p.retr)) return "A <b>SYN</b> arrives and is <b>retransmitted</b>, but we never answer with SYN-ACK: our server's firewall is dropping it. Check <code>iptables</code>.";
  return "A full TCP handshake (<b>[S]</b>, <b>[S.]</b>, <b>[.]</b>), then FIX data in both directions (<b>[P.]</b>). Connectivity works.";
};
const sshPackets = sc => sc === "link-down" ? [] : [0, 1, 2].map(i => ({ t: `10:00:00.5${12 + i}301`, d: i % 2 ? "in" : "out", f: i % 2 ? "." : "P.", seq: i % 2 ? `ack ${37 * (i + 1)}` : `seq ${1 + 36 * i}:${37 + 36 * i}, ack 1`, len: i % 2 ? 0 : 36, ssh: true }));
def({
  id: "tcpdump", name: "tcpdump", title: "Capture network packets", level: "Advanced",
  summary: "tcpdump shows the packets arriving at and leaving the server: the final word on whether traffic gets through.",
  outcomes: ["Capture FIX port traffic", "Read TCP flags", "Spot RST and missing SYN-ACK", "Save a capture to a file"],
  how: `<p>tcpdump captures packets on an interface. When "they say they're connecting but we see nothing", tcpdump tells you whether their packets reach your server, and what your server answers.</p>`,
  syntax: [{ cat: "cmd", text: "sudo tcpdump", desc: "Needs root." }, { cat: "global", text: "-i iface [-n] [-c N] [-w file]", desc: "<code>-i any</code> all interfaces, <code>-n</code> no name lookups, <code>-c</code> stop after N packets, <code>-w</code> write to a file." }, { cat: "test", text: "filter", desc: "Capture filter, e.g. <code>tcp port 9876</code>." }],
  controls: [
    { k: "iface", q: "Which interface?", tech: "-i", choices: [{ value: "any", label: "any", desc: "All interfaces. Lines are prefixed with the interface and direction (In/Out)." }, { value: "eth0", label: "eth0", desc: "Only the main interface." }] },
    { k: "filter", q: "Which traffic?", tech: "capture filter", choices: [{ value: "tcp port 9876", label: "tcp port 9876", desc: "The FIX port only." }, { value: "host 10.10.1.20", label: "host 10.10.1.20", desc: "Everything to or from the counterparty." }, { value: "port 22", label: "port 22", desc: "SSH: your own session (noise you usually want to exclude)." }] },
    { k: "count", q: "When should it stop?", tech: "-c", mono: false, choices: [{ value: "", label: "When I press Ctrl+C", desc: "Capture until you stop it.", ref: "(no -c)" }, { value: "4", label: "-c 4", desc: "Stop after 4 packets." }, { value: "10", label: "-c 10", desc: "Stop after 10 packets." }] },
    toggle("n", "-n", "No name lookups", "Show IP addresses and port numbers. Recommended: faster and clearer."),
    toggle("w", "-w fix-traffic.pcap", "Save to a file", "Write packets to a file for Wireshark instead of printing them."),
  ],
  defaults: { iface: "any", filter: "tcp port 9876", count: "", n: true, w: false },
  tsState: { count: "4" },
  scenarios: ["ok", "acc-down", "acc-local", "local-fw", "net-fw", "remote-down", "link-down"],
  root: () => true,
  build: st => [tok("sudo tcpdump", "cmd", "Capture packets (needs root)."), tok(`-i ${st.iface}`, "global", st.iface === "any" ? "On all interfaces." : "On eth0 only."), ...(st.n ? [tok("-n", "global", "No name lookups.")] : []), ...(st.count ? [tok(`-c ${st.count}`, "global", `Stop after ${st.count} packets.`)] : []), ...(st.w ? [tok("-w fix-traffic.pcap", "action", "Write packets to fix-traffic.pcap instead of printing them.")] : []), tok(st.filter, "test", "Capture filter: " + { "tcp port 9876": "the FIX port.", "host 10.10.1.20": "everything to/from the counterparty.", "port 22": "SSH traffic." }[st.filter])],
  run: (st, sc) => {
    let pk = st.filter === "port 22" ? sshPackets(sc) : inboundPackets(sc);
    if (st.count) pk = pk.slice(0, Number(st.count));
    const lt = st.iface === "any" ? "LINUX_SLL2 (Linux cooked v2)" : "EN10MB (Ethernet)";
    const listen = `listening on ${st.iface}, link-type ${lt}, snapshot length 262144 bytes`;
    const nm = (ip, port) => st.n ? `${ip}.${port}` : `${ip === me ? NET.host : ip === cp ? fqdn : ip === NET.admin ? "admin-pc" : ip}.${!st.n && SVC[port] ? SVC[port] : port}`;
    const line = p => {
      const [rip, rport] = p.ssh ? [NET.admin, 61022] : [cp, 50000], [lport] = p.ssh ? [22] : [9876];
      const [src, dst] = p.d === "in" ? [nm(rip, rport), nm(me, lport)] : [nm(me, lport), nm(rip, rport)];
      return `${p.t} ${st.iface === "any" ? `eth0  ${p.d === "in" ? "In " : "Out"} ` : ""}IP ${src} > ${dst}: Flags [${p.f}], ${p.seq}, win ${p.f === "R." ? 0 : 64240}, length ${p.len}`;
    };
    const trailer = n => `${n} packets captured\n${n} packets received by filter\n0 packets dropped by kernel`;
    const wait = !pk.length || (st.count && pk.length < Number(st.count));
    if (st.w) return { out: `tcpdump: ${listen}\n${wait ? "(waiting… press Ctrl+C)\n" : ""}${!st.count || wait ? "^C" : ""}${trailer(pk.length)}`, meaning: `${pk.length} packets were written to fix-traffic.pcap. Open it with Wireshark or <code>tcpdump -r fix-traffic.pcap</code>. ` + pktMeaning(pk, st.filter) };
    return { out: `tcpdump: verbose output suppressed, use -v[v]... for full protocol decode\n${listen}\n${pk.map(line).join("\n")}${pk.length ? "\n" : ""}${wait ? "(waiting… nothing more arrives)\n^C" : !st.count ? "^C" : ""}${trailer(pk.length)}`, meaning: pktMeaning(pk, st.filter) };
  },
  lessons: [{ id: "use", level: "Advanced", title: "Watch the handshake",
    explain: `<p><code>sudo tcpdump -i any -n tcp port 9876</code> shows every packet on the FIX port. Read the <b>Flags</b>:</p><ul><li><code>[S]</code> SYN: "I want to connect".</li><li><code>[S.]</code> SYN-ACK: "OK". <code>[.]</code> ACK: "connected".</li><li><code>[P.]</code> data (here, FIX messages).</li><li><code>[R.]</code> RST: "no one here", typically nothing listening.</li></ul><p>No packets at all means their traffic isn't reaching you. SYNs with no answer means your firewall is dropping them.</p>`,
    example: { cmd: "sudo tcpdump -i any -n tcp port 9876", why: "Watch connection attempts on the FIX port." },
    exercise: { task: "Capture <b>10</b> packets on <b>tcp port 9876</b> on all interfaces, without name lookups, and <b>save</b> them to a file.", hint: "-i any, tcp port 9876, -c 10, tick -n and -w.", solution: { iface: "any", filter: "tcp port 9876", count: "10", n: true, w: true } },
    mcq: { q: "What do <code>[S]</code>, <code>[S.]</code>, <code>[.]</code> mean, in that order?", answer: 0, why: "That is the TCP three-way handshake.", options: ["SYN, SYN-ACK, ACK: the TCP handshake", "Start, Send, End", "Session, Sequence, Acknowledge in FIX", "Three retransmissions"] } }],
});

def({
  id: "tshark", name: "tshark", title: "Analyse packets from the terminal", level: "Advanced",
  summary: "tshark is Wireshark for the terminal: it captures packets and decodes protocols, including FIX.",
  outcomes: ["Capture with a filter", "Read tshark's summary lines", "Show only FIX messages"],
  how: `<p>tshark captures like tcpdump, but decodes protocols like Wireshark. It knows FIX, so it can show <code>Logon</code>, <code>Heartbeat</code> and other messages by name.</p>`,
  syntax: [{ cat: "cmd", text: "sudo tshark", desc: "Needs root." }, { cat: "global", text: "-i iface [-c N]", desc: "Interface and packet count." }, { cat: "test", text: "-f \"capture filter\" [-Y display filter]", desc: "<code>-f</code> what to capture; <code>-Y</code> what to show (e.g. <code>fix</code>)." }],
  controls: [
    { k: "filter", q: "Which traffic?", tech: "-f", choices: [{ value: "tcp port 9876", label: "tcp port 9876", desc: "The FIX port." }, { value: "host 10.10.1.20", label: "host 10.10.1.20", desc: "Everything to/from the counterparty." }] },
    { k: "count", q: "When should it stop?", tech: "-c", mono: false, choices: [{ value: "", label: "When I press Ctrl+C", desc: "Capture until stopped.", ref: "(no -c)" }, { value: "6", label: "-c 6", desc: "Stop after 6 packets." }] },
    toggle("Y", "-Y fix", "Show only FIX messages", "Display filter: hide TCP handshakes and show only decoded FIX messages."),
  ],
  defaults: { filter: "tcp port 9876", count: "", Y: false },
  scenarios: ["ok", "acc-down", "local-fw", "net-fw"],
  root: () => true,
  build: st => [tok("sudo tshark", "cmd", "Capture and decode packets (needs root)."), tok("-i any", "global", "All interfaces."), ...(st.count ? [tok(`-c ${st.count}`, "global", `Stop after ${st.count} packets.`)] : []), tok(`-f "${st.filter}"`, "test", "Capture filter."), ...(st.Y ? [tok("-Y fix", "test", "Display only packets decoded as FIX.")] : [])],
  run: (st, sc) => {
    let pk = inboundPackets(sc); if (st.count) pk = pk.slice(0, Number(st.count));
    const t0 = pk.length ? Number(pk[0].t.slice(6)) : 0;
    const flag = { S: "[SYN]", "S.": "[SYN, ACK]", ".": "[ACK]", "R.": "[RST, ACK]", "P.": "[PSH, ACK]" };
    let lines = pk.map((p, i) => {
      const [s, d, sp, dp] = p.d === "in" ? [cp, me, 50000, 9876] : [me, cp, 9876, 50000];
      const time = (Number(p.t.slice(6)) - t0).toFixed(9);
      const info = p.fix ? `FIX ${66 + p.len} ${p.fix}` : `TCP ${p.f === "S" || p.f === "S." ? 76 : 68} ${p.retr ? "[TCP Retransmission] " : ""}${sp} → ${dp} ${flag[p.f]} Seq=${p.f === "S" ? 0 : 1}${p.f !== "S" ? " Ack=1" : ""} Win=${p.f === "R." ? 0 : 64240} Len=${p.len}`;
      return { fix: !!p.fix, txt: `${String(i + 1).padStart(5)} ${time.padStart(12)}   ${s} → ${d}   ${info}` };
    });
    if (st.Y) lines = lines.filter(l => l.fix);
    const wait = !pk.length || !st.count;
    return { out: `Capturing on 'any'\n${lines.map(l => l.txt).join("\n")}${lines.length ? "\n" : ""}${wait ? "^C" : ""}${pk.length} packet${pk.length === 1 ? "" : "s"} captured`, meaning: (st.Y && pk.length && !lines.length ? "The -Y fix filter hides everything: no FIX messages were exchanged. " : "") + pktMeaning(pk, st.filter) };
  },
  lessons: [{ id: "use", level: "Advanced", title: "Decode FIX traffic",
    explain: `<p>Each line: number, seconds since the first packet, source → destination, protocol, length, and a summary. tshark decodes FIX, so data packets show as <code>FIX … Logon</code>.</p><ul><li><code>-f "tcp port 9876"</code>: what to capture.</li><li><code>-Y fix</code>: show only FIX messages.</li></ul>`,
    example: { cmd: 'sudo tshark -i any -f "tcp port 9876"', why: "Capture and decode the FIX port." },
    exercise: { task: "Capture the FIX port and show <b>only FIX messages</b>.", hint: "tcp port 9876 and tick -Y fix.", solution: { filter: "tcp port 9876", Y: true } },
    mcq: { q: "What is the difference between <code>-f</code> and <code>-Y</code>?", answer: 1, why: "-f is the capture filter (what is recorded); -Y is the display filter (what is shown).", options: ["None", "-f decides what is captured; -Y decides what is displayed", "-f is for files, -Y for interfaces", "-Y writes to a file"] } }],
});

/* ------------------------------------------------ DNS: nslookup / dig / host */
const dnsState = (name, server, sc) => name !== fqdn ? (sc === "link-down" || sc === "no-route" ? (server ? "timeout" : "servfail") : "ptr")
  : sc === "dns-fail" ? "nx" : (sc === "link-down" || sc === "no-route") ? (server ? "timeout" : "servfail") : "ok";
const NAMES = [{ value: fqdn, label: "fix.counterparty.com", desc: "Forward lookup: hostname → IP." }, { value: cp, label: "10.10.1.20   (reverse lookup)", desc: "Reverse lookup: IP → hostname." }];
const SERVERS = [{ value: "", label: "Default resolver", desc: "The server's configured resolver (127.0.0.53, systemd-resolved).", ref: "(default)" }, { value: "8.8.8.8", label: "8.8.8.8   Google DNS", desc: "Ask a specific public DNS server directly." }];
const dnsMeaning = { ok: "The hostname resolves to <b>10.10.1.20</b>.", ptr: "The reverse lookup works: 10.10.1.20 belongs to fix.counterparty.com.", nx: "<b>NXDOMAIN</b>: DNS says this name does not exist. Check the spelling, or ask the counterparty / DNS team.", servfail: "<b>SERVFAIL</b>: the local resolver could not get an answer from upstream DNS servers, usually because the network is down.", timeout: "<b>No DNS server could be reached</b>: the network path to the DNS server is broken." };
def({
  id: "nslookup", name: "nslookup", title: "Resolve a hostname to an IP", level: "Beginner",
  summary: "Look up which IP address a hostname resolves to, or the reverse.",
  outcomes: ["Resolve a hostname", "Do a reverse lookup", "Ask a specific DNS server", "Read NXDOMAIN"],
  how: `<p>If a FIX session is configured with a hostname, DNS must turn it into an IP first. nslookup shows the answer, and which DNS server gave it.</p>`,
  syntax: [{ cat: "cmd", text: "nslookup", desc: "The command." }, { cat: "path", text: "name", desc: "Hostname (or IP for reverse)." }, { cat: "global", text: "[server]", desc: "Optional DNS server to ask." }],
  controls: [{ k: "name", q: "What do you want to look up?", choices: NAMES }, { k: "server", q: "Which DNS server?", mono: false, choices: SERVERS }],
  defaults: { name: fqdn, server: "" }, scenarios: ["ok", "dns-fail", "link-down"],
  build: st => [tok("nslookup", "cmd", "Query DNS."), tok(st.name, "path", st.name === fqdn ? "The hostname to resolve." : "The IP to reverse-resolve."), ...(st.server ? [tok(st.server, "global", "Ask this DNS server instead of the default one.")] : [])],
  run: (st, sc) => {
    const s = dnsState(st.name, st.server, sc), srv = st.server || "127.0.0.53";
    if (s === "timeout") return { out: ";; connection timed out; no servers could be reached", meaning: dnsMeaning.timeout };
    const head = `Server:\t\t${srv}\nAddress:\t${srv}#53\n\n`;
    if (s === "nx" || s === "servfail") return { out: `${head}** server can't find ${st.name}: ${s === "nx" ? "NXDOMAIN" : "SERVFAIL"}`, meaning: dnsMeaning[s] };
    if (s === "ptr") return { out: `20.1.10.10.in-addr.arpa\tname = ${fqdn}.\n\nAuthoritative answers can be found from:`, meaning: dnsMeaning.ptr };
    return { out: `${head}Non-authoritative answer:\nName:\t${fqdn}\nAddress: ${cp}`, meaning: dnsMeaning.ok + " <i>Non-authoritative</i> just means the answer came from a cache, which is normal." };
  },
  lessons: [{ id: "use", level: "Beginner", title: "Look up a hostname",
    explain: `<ul><li><code>nslookup fix.counterparty.com</code>: which IP does it resolve to?</li><li><code>nslookup fix.counterparty.com 8.8.8.8</code>: ask a specific DNS server.</li><li><code>** server can't find …: NXDOMAIN</code>: the name does not exist.</li></ul>`,
    example: { cmd: "nslookup fix.counterparty.com", why: "Which IP does the counterparty's hostname resolve to?" },
    exercise: { task: "Look up the counterparty's hostname using <b>Google's DNS server 8.8.8.8</b>.", hint: "fix.counterparty.com and 8.8.8.8.", solution: { name: fqdn, server: "8.8.8.8" } },
    mcq: { q: "nslookup says <code>NXDOMAIN</code>. What does it mean?", answer: 2, why: "NXDOMAIN = non-existent domain: DNS has no record for that name.", options: ["The DNS server is down", "The IP address is wrong", "The name does not exist in DNS", "The FIX port is closed"] } }],
});
def({
  id: "dig", name: "dig", title: "Query DNS records", level: "Intermediate",
  summary: "dig gives detailed DNS answers: status, records, TTL and which server answered.",
  outcomes: ["Query a record", "Use +short", "Read status and the ANSWER section", "Understand TTL"],
  how: `<p>dig is the DNS engineer's tool. The most useful parts are the <b>status</b> (NOERROR, NXDOMAIN, SERVFAIL) and the <b>ANSWER SECTION</b>.</p>`,
  syntax: [{ cat: "cmd", text: "dig", desc: "The command." }, { cat: "global", text: "[@server]", desc: "Ask a specific DNS server." }, { cat: "path", text: "name", desc: "What to look up." }, { cat: "test", text: "[+short]", desc: "Print only the answer." }],
  controls: [{ k: "name", q: "What do you want to look up?", choices: [NAMES[0]] }, { k: "server", q: "Which DNS server?", mono: false, choices: SERVERS.map(s => ({ ...s, ref: s.value ? "@8.8.8.8" : "(default)" })) }, toggle("short", "+short", "Short answer only", "Print just the IP address(es). Prints nothing if there is no answer.")],
  defaults: { name: fqdn, server: "", short: false }, readState: { short: false }, tsState: { short: true },
  scenarios: ["ok", "dns-fail", "link-down"],
  build: st => [tok("dig", "cmd", "Query DNS in detail."), ...(st.server ? [tok("@" + st.server, "global", "Ask this DNS server.")] : []), tok(st.name, "path", "The name to look up."), ...(st.short ? [tok("+short", "test", "Print only the answer.")] : [])],
  run: (st, sc) => {
    const s = dnsState(st.name, st.server, sc), srv = st.server || "127.0.0.53";
    if (s === "timeout") return { out: `;; communications error to ${srv}#53: timed out\n;; communications error to ${srv}#53: timed out\n;; communications error to ${srv}#53: timed out\n\n; <<>> DiG 9.18.28 <<>> ${st.server ? "@" + st.server + " " : ""}${st.name}${st.short ? " +short" : ""}\n;; global options: +cmd\n;; no servers could be reached`, meaning: dnsMeaning.timeout };
    if (st.short) return { out: s === "ok" ? cp : "", meaning: s === "ok" ? dnsMeaning.ok : `<b>No output</b>: there is no answer. +short hides the reason; run without +short to see the status (here ${s === "nx" ? "NXDOMAIN" : "SERVFAIL"}).` };
    const status = { ok: "NOERROR", nx: "NXDOMAIN", servfail: "SERVFAIL" }[s];
    const ans = s === "ok" ? `\n;; ANSWER SECTION:\n${fqdn}.\t300\tIN\tA\t${cp}\n` : s === "nx" ? `\n;; AUTHORITY SECTION:\ncounterparty.com.\t900\tIN\tSOA\tns1.counterparty.com. hostmaster.counterparty.com. 2026121901 7200 3600 1209600 900\n` : "";
    return { out: `; <<>> DiG 9.18.28 <<>> ${st.server ? "@" + st.server + " " : ""}${st.name}\n;; global options: +cmd\n;; Got answer:\n;; ->>HEADER<<- opcode: QUERY, status: ${status}, id: 41237\n;; flags: qr rd ra; QUERY: 1, ANSWER: ${s === "ok" ? 1 : 0}, AUTHORITY: ${s === "nx" ? 1 : 0}, ADDITIONAL: 1\n\n;; QUESTION SECTION:\n;${st.name}.\t\tIN\tA\n${ans}\n;; Query time: ${s === "servfail" ? 4012 : 12} msec\n;; SERVER: ${srv}#53(${srv}) (UDP)\n;; WHEN: Sat Dec 19 10:00:00 UTC 2026\n;; MSG SIZE  rcvd: ${s === "ok" ? 65 : 49}`,
      meaning: { ok: "<b>status: NOERROR</b> and the ANSWER SECTION gives <b>10.10.1.20</b>. 300 is the TTL: the answer can be cached for 300 seconds.", nx: dnsMeaning.nx + " The AUTHORITY SECTION shows which zone answered.", servfail: dnsMeaning.servfail }[s] };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Read a dig answer",
    explain: `<ul><li><code>status:</code> NOERROR (found), NXDOMAIN (doesn't exist), SERVFAIL (resolver failed).</li><li><code>ANSWER SECTION</code>: name, TTL in seconds, class, type (A = IPv4) and the address.</li><li><code>+short</code>: only the IP. Handy in scripts.</li><li><code>@8.8.8.8</code>: ask a specific server.</li></ul>`,
    example: { cmd: "dig fix.counterparty.com", why: "Full DNS answer for the counterparty." },
    exercise: { task: "Print <b>only the IP address</b> for fix.counterparty.com.", hint: "Tick +short.", solution: { name: fqdn, short: true } },
    mcq: { q: "In <code>fix.counterparty.com. 300 IN A 10.10.1.20</code>, what is 300?", answer: 1, why: "The TTL: how many seconds the answer may be cached.", options: ["The port", "The TTL in seconds", "The record ID", "The query time"] } }],
});
def({
  id: "host", name: "host", title: "Simple hostname lookup", level: "Beginner",
  summary: "host gives a one-line DNS answer: the quickest way to check a name or an IP.",
  outcomes: ["Resolve a name in one line", "Reverse-resolve an IP", "Read not found errors"],
  how: `<p><code>host</code> is the simplest DNS lookup: one line in, one line out.</p>`,
  syntax: [{ cat: "cmd", text: "host", desc: "The command." }, { cat: "path", text: "name-or-IP", desc: "A hostname, or an IP for a reverse lookup." }],
  controls: [{ k: "name", q: "What do you want to look up?", choices: NAMES }],
  defaults: { name: fqdn }, scenarios: ["ok", "dns-fail", "link-down"],
  build: st => [tok("host", "cmd", "Simple DNS lookup."), tok(st.name, "path", st.name === fqdn ? "Hostname → IP." : "IP → hostname (reverse lookup).")],
  run: (st, sc) => {
    const s = dnsState(st.name, "", sc);
    if (s === "ptr") return { out: `20.1.10.10.in-addr.arpa domain name pointer ${fqdn}.`, meaning: dnsMeaning.ptr };
    if (s === "ok") return { out: `${fqdn} has address ${cp}`, meaning: dnsMeaning.ok };
    if (s === "servfail" && st.name === cp) return { out: `Host 20.1.10.10.in-addr.arpa not found: 2(SERVFAIL)`, meaning: dnsMeaning.servfail };
    return { out: `Host ${st.name} not found: ${s === "nx" ? "3(NXDOMAIN)" : "2(SERVFAIL)"}`, meaning: dnsMeaning[s] };
  },
  lessons: [{ id: "use", level: "Beginner", title: "One-line lookups",
    explain: `<ul><li><code>host fix.counterparty.com</code> → <i>has address 10.10.1.20</i>.</li><li><code>host 10.10.1.20</code> → reverse lookup: <i>domain name pointer …</i></li><li><code>not found: 3(NXDOMAIN)</code>: the name doesn't exist. <code>2(SERVFAIL)</code>: the resolver failed.</li></ul>`,
    example: { cmd: "host fix.counterparty.com", why: "Quick forward lookup." },
    exercise: { task: "Do a <b>reverse lookup</b> of the counterparty's IP.", hint: "Choose 10.10.1.20.", solution: { name: cp } },
    mcq: { q: "<code>host 10.10.1.20</code> does what?", answer: 0, why: "Given an IP, host does a reverse (PTR) lookup.", options: ["A reverse lookup: finds the hostname for the IP", "Pings the IP", "Opens port 20", "Shows the route"] } }],
});

/* ------------------------------------------------ firewalls */
const fwRules = sc => [
  { pk: 120, by: "9600", tg: "ACCEPT", pr: "all", in: "lo", src: "0.0.0.0/0", ex: "" },
  { pk: "1834K", by: "930M", tg: "ACCEPT", pr: "all", in: "*", src: "0.0.0.0/0", ex: "ctstate RELATED,ESTABLISHED" },
  { pk: 210, by: "12600", tg: "ACCEPT", pr: "tcp", in: "*", src: "10.10.5.0/24", ex: "tcp dpt:22" },
  ...(sc === "local-fw" ? [] : [{ pk: 45, by: "2700", tg: "ACCEPT", pr: "tcp", in: "*", src: cp, ex: "tcp dpt:9876" }]),
];
def({
  id: "iptables", name: "iptables", title: "Inspect firewall rules", level: "Advanced",
  summary: "List the server's iptables firewall rules to see whether FIX traffic is allowed in.",
  outcomes: ["List the INPUT chain", "Read policy and rules", "Use -n, -v and --line-numbers", "Spot a missing allow rule"],
  how: `<p>iptables rules are checked top to bottom. The first matching rule decides; if none matches, the chain's <b>policy</b> applies. Listing rules with <code>-L</code> is read-only.</p>`,
  syntax: [{ cat: "cmd", text: "sudo iptables", desc: "Needs root." }, { cat: "test", text: "-L [chain]", desc: "List rules (read-only)." }, { cat: "global", text: "[-n] [-v] [--line-numbers]", desc: "Numeric, verbose (counters and interfaces), rule numbers." }],
  controls: [{ k: "chain", q: "Which rules?", choices: [{ value: "INPUT", label: "INPUT", desc: "Traffic coming in to this server. This is where FIX acceptor rules live." }, { value: "", label: "All chains", desc: "INPUT, FORWARD and OUTPUT.", ref: "(all chains)" }] },
    toggle("n", "-n", "Numeric", "Show IPs and ports as numbers (no DNS lookups; much faster)."), toggle("v", "-v", "Verbose", "Show packet/byte counters and interfaces. Without it, a rule limited to the 'lo' interface looks like 'accept everything'."), toggle("ln", "--line-numbers", "Rule numbers", "Number each rule.")],
  defaults: { chain: "INPUT", n: true, v: true, ln: false }, tsState: { chain: "INPUT", n: true, v: true },
  scenarios: ["ok", "local-fw"],
  root: () => true,
  build: st => [tok("sudo iptables", "cmd", "Work with iptables firewall rules (needs root)."), tok(`-L${st.chain ? " " + st.chain : ""}`, "test", st.chain ? "List the INPUT chain (incoming traffic). Read-only." : "List all chains. Read-only."), ...(st.n ? [tok("-n", "global", "Numeric output.")] : []), ...(st.v ? [tok("-v", "global", "Verbose: counters and interfaces.")] : []), ...(st.ln ? [tok("--line-numbers", "global", "Number each rule.")] : [])],
  run: (st, sc) => {
    const rules = fwRules(sc), nm = s => st.n ? s : s === "0.0.0.0/0" ? "anywhere" : s === cp ? fqdn : s;
    const ex = e => st.n ? e : e.replace("dpt:22", "dpt:ssh");
    const pol = sc === "local-fw" ? "384 packets, 23040 bytes" : "12 packets, 720 bytes";
    const head = [...(st.ln ? ["num"] : []), ...(st.v ? ["pkts", "bytes"] : []), "target", "prot", "opt", ...(st.v ? ["in", "out"] : []), "source", "destination", ""];
    const row = (r, i) => [...(st.ln ? [i + 1] : []), ...(st.v ? [r.pk, r.by] : []), r.tg, r.pr, "--", ...(st.v ? [r.in, "*"] : []), nm(r.src), nm("0.0.0.0/0"), ex(r.ex)];
    const input = `Chain INPUT (policy DROP${st.v ? " " + pol : ""})\n${cols([head, ...rules.map(row)])}`;
    const other = st.chain ? "" : `\n\nChain FORWARD (policy DROP${st.v ? " 0 packets, 0 bytes" : ""})\n${cols([head])}\n\nChain OUTPUT (policy ACCEPT${st.v ? " 1520K packets, 410M bytes" : ""})\n${cols([head])}`;
    const has = sc !== "local-fw";
    return { out: input + other, meaning: `The INPUT <b>policy is DROP</b>: anything not explicitly accepted is dropped. ` + (has ? "There <b>is</b> a rule accepting TCP port 9876 from the counterparty (10.10.1.20), so FIX traffic is allowed." : "<b>There is no rule for port 9876</b>, so the counterparty's FIX connections are silently dropped. That is why they time out.") + (st.v ? "" : " Note: without -v the first rule looks like 'accept everything'; -v shows it only applies to the loopback interface (lo).") };
  },
  lessons: [{ id: "use", level: "Advanced", title: "Read the INPUT chain",
    explain: `<p><code>sudo iptables -L INPUT -n -v</code> lists incoming-traffic rules.</p><ul><li><b>policy DROP</b>: anything not accepted by a rule is dropped.</li><li>Each rule: target (ACCEPT/DROP), protocol, source, and extras like <code>tcp dpt:9876</code> (destination port 9876).</li><li>Always use <code>-v</code>: without it you can't see that a rule only applies to one interface.</li></ul><p><code>-L</code> only lists. Commands like <code>-A</code>, <code>-D</code> and <code>-F</code> change rules: be very careful with those.</p>`,
    example: { cmd: "sudo iptables -L INPUT -n -v", why: "Incoming rules, numeric, with counters." },
    exercise: { task: "List <b>only the INPUT chain</b>, numerically, with counters <b>and</b> rule numbers.", hint: "INPUT, and tick -n, -v and --line-numbers.", solution: { chain: "INPUT", n: true, v: true, ln: true } },
    mcq: { q: "The INPUT chain has <code>policy DROP</code> and no rule mentioning port 9876. What happens to the counterparty's connection?", answer: 1, why: "No rule accepts it, so the policy applies: the SYN is silently dropped and the client times out.", options: ["It is accepted", "It is silently dropped, so the client times out", "It is refused with RST", "It is redirected"] } }],
});
def({
  id: "firewall-cmd", name: "firewall-cmd", title: "Inspect firewalld configuration", level: "Intermediate",
  summary: "On RHEL-family servers, firewalld manages the firewall. firewall-cmd shows which ports and services are open.",
  outcomes: ["List the active zone", "Check open ports", "Check allowed services"],
  how: `<p>firewalld groups rules into <b>zones</b>. Each interface belongs to a zone, and each zone lists allowed <b>services</b> and <b>ports</b>.</p>`,
  syntax: [{ cat: "cmd", text: "sudo firewall-cmd", desc: "Needs root." }, { cat: "test", text: "--list-all | --list-ports | …", desc: "What to show." }],
  controls: [{ k: "act", q: "What do you want to see?", choices: [{ value: "--list-all", label: "--list-all", desc: "Everything about the default zone." }, { value: "--list-ports", label: "--list-ports", desc: "Only explicitly opened ports." }, { value: "--list-services", label: "--list-services", desc: "Only allowed services (like ssh)." }, { value: "--get-active-zones", label: "--get-active-zones", desc: "Which zones are active, and for which interfaces." }] }],
  defaults: { act: "--list-all" }, scenarios: ["ok", "local-fw"], root: () => true,
  build: st => [tok("sudo firewall-cmd", "cmd", "Query firewalld (needs root)."), tok(st.act, "test", { "--list-all": "Show the full configuration of the default zone.", "--list-ports": "Show open ports.", "--list-services": "Show allowed services.", "--get-active-zones": "Show active zones." }[st.act])],
  run: (st, sc) => {
    const ports = sc === "local-fw" ? "" : "9876/tcp";
    const out = { "--list-all": `public (active)\n  target: default\n  icmp-block-inversion: no\n  interfaces: eth0\n  sources: \n  services: dhcpv6-client ssh\n  ports: ${ports}\n  protocols: \n  forward: yes\n  masquerade: no\n  forward-ports: \n  source-ports: \n  icmp-blocks: \n  rich rules: `, "--list-ports": ports, "--list-services": "dhcpv6-client ssh", "--get-active-zones": "public\n  interfaces: eth0" }[st.act];
    const m = st.act === "--list-services" ? "ssh and dhcpv6-client are allowed. FIX is not a named service, so look at ports." : st.act === "--get-active-zones" ? "eth0 belongs to the <b>public</b> zone, so the public zone's rules apply to FIX traffic." : sc === "local-fw" ? "<b>No ports are open</b> in the public zone, and no service covers 9876, so FIX connections are blocked. (A rich rule could still allow it, but here there is none.)" : "<b>9876/tcp is open</b> in the public zone: FIX traffic is allowed.";
    return { out, meaning: m };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "Is the FIX port open in firewalld?",
    explain: `<ul><li><code>firewall-cmd --list-all</code>: zone, interfaces, services and ports.</li><li><code>ports: 9876/tcp</code>: the FIX port is open.</li><li>An empty <code>ports:</code> line doesn't always mean blocked: a service or rich rule might still allow it.</li></ul>`,
    example: { cmd: "sudo firewall-cmd --list-all", why: "The whole active zone." },
    exercise: { task: "Show <b>only the open ports</b>.", hint: "--list-ports.", solution: { act: "--list-ports" } },
    mcq: { q: "<code>ports:</code> is empty. Is port 9876 definitely blocked?", answer: 2, why: "A service definition or a rich rule can also allow traffic.", options: ["Yes, always", "Only for UDP", "Not necessarily: a service or rich rule could still allow it", "No, firewalld allows all by default"] } }],
});
def({
  id: "nft", name: "nft", title: "Inspect nftables rules", level: "Advanced",
  summary: "nftables is the modern Linux firewall. nft list shows the rules in a readable, nested format.",
  outcomes: ["List the ruleset", "Read chains, hooks and policy", "Spot the FIX accept rule"],
  how: `<p>nftables organises rules into <b>tables</b> and <b>chains</b>. The <code>input</code> chain with <code>hook input</code> handles incoming traffic.</p>`,
  syntax: [{ cat: "cmd", text: "sudo nft", desc: "Needs root." }, { cat: "test", text: "list ruleset | list table … | list chain …", desc: "What to show." }],
  controls: [{ k: "what", q: "What do you want to list?", choices: [{ value: "list ruleset", label: "list ruleset", desc: "Everything." }, { value: "list table inet filter", label: "list table inet filter", desc: "One table." }, { value: "list chain inet filter input", label: "list chain inet filter input", desc: "Only the input chain." }] }],
  defaults: { what: "list ruleset" }, scenarios: ["ok", "local-fw"], root: () => true,
  build: st => [tok("sudo nft", "cmd", "Work with nftables (needs root)."), tok(st.what, "test", "Show " + st.what.replace("list ", "") + ". Read-only.")],
  run: (st, sc) => {
    const input = `\tchain input {\n\t\ttype filter hook input priority filter; policy drop;\n\t\tiif "lo" accept\n\t\tct state established,related accept\n\t\tip saddr 10.10.5.0/24 tcp dport 22 accept\n${sc === "local-fw" ? "" : `\t\tip saddr ${cp} tcp dport 9876 accept\n`}\t}`;
    const rest = `\n\n\tchain forward {\n\t\ttype filter hook forward priority filter; policy drop;\n\t}\n\n\tchain output {\n\t\ttype filter hook output priority filter; policy accept;\n\t}`;
    return { out: `table inet filter {\n${input}${st.what.includes("chain") ? "" : rest}\n}`, meaning: "The input chain's <b>policy is drop</b>. " + (sc === "local-fw" ? "<b>No rule accepts tcp dport 9876</b>, so FIX connections are dropped." : "<code>ip saddr 10.10.1.20 tcp dport 9876 accept</code> allows the counterparty's FIX traffic.") };
  },
  lessons: [{ id: "use", level: "Advanced", title: "Read an nftables ruleset",
    explain: `<ul><li><code>type filter hook input … policy drop;</code>: this chain filters incoming traffic, and drops anything not accepted.</li><li><code>tcp dport 9876 accept</code>: accept traffic to the FIX port.</li><li><code>ip saddr 10.10.1.20</code>: only from that source.</li></ul>`,
    example: { cmd: "sudo nft list ruleset", why: "Every table and chain." },
    exercise: { task: "List <b>only the input chain</b> of the inet filter table.", hint: "list chain inet filter input.", solution: { what: "list chain inet filter input" } },
    mcq: { q: "What does <code>policy drop;</code> in the input chain mean?", answer: 0, why: "Packets that no rule accepts are dropped.", options: ["Anything not accepted by a rule is dropped", "All traffic is dropped", "Only port 22 is dropped", "Outgoing traffic is dropped"] } }],
});

/* ------------------------------------------------ TLS */
const CA = "C = GB, O = Example Trust CA, CN = Example Trust Issuing CA";
const cpCert = sc => ({ cn: sc === "name-mismatch" ? "fix-old.counterparty.com" : fqdn, nb: sc === "cert-expired" ? "Dec  1 00:00:00 2025 GMT" : "Jun 10 00:00:00 2026 GMT", na: sc === "cert-expired" ? "Dec  1 00:00:00 2026 GMT" : "Jun 10 23:59:59 2027 GMT" });
const ERRNO = { refused: [111, "Connection refused"], timeout: [110, "Connection timed out"], unreach: [101, "Network is unreachable"], nohost: [113, "No route to host"] };
def({
  id: "openssl-s_client", name: "openssl s_client", title: "Test a TLS handshake", level: "Advanced",
  summary: "Connect to a TLS port and see the certificate chain and verification result: the go-to check when TCP works but the FIX session doesn't.",
  outcomes: ["Test a TLS connection", "Read Verify return code", "Check the hostname", "Use brief output"],
  how: `<p>Many FIX sessions use TLS. <code>openssl s_client</code> performs the TLS handshake and reports whether the certificate can be trusted. It keeps going even if verification fails, so always read the <b>Verify return code</b>.</p>`,
  syntax: [{ cat: "cmd", text: "openssl s_client", desc: "OpenSSL's TLS test client." }, { cat: "path", text: "-connect host:port", desc: "Where to connect." }, { cat: "global", text: "[-servername] [-verify_hostname] [-brief]", desc: "SNI name, hostname check, short output." }, { cat: "action", text: "[< /dev/null]", desc: "Close straight after the handshake." }],
  controls: [
    { k: "target", q: "Where do you want to connect?", choices: [{ value: cp, label: "10.10.1.20:9876", desc: "By IP." }, { value: fqdn, label: "fix.counterparty.com:9876", desc: "By hostname." }] },
    toggle("sni", "-servername fix.counterparty.com", "Send the server name (SNI)", "Tell the server which hostname you want, so it can present the right certificate. Needed when connecting by IP to a server that hosts several names."),
    toggle("vh", "-verify_hostname fix.counterparty.com", "Check the certificate's name", "Verify the certificate was issued for this hostname. Without it, a certificate for a different name still shows 'ok'."),
    toggle("brief", "-brief", "Short output", "Print a short summary instead of the full chain and session details."),
    toggle("nul", "< /dev/null", "Close after the handshake", "Without it, s_client waits for you to type (press Ctrl+C to quit)."),
  ],
  defaults: { target: cp, sni: false, vh: false, brief: false, nul: true },
  tsState: { brief: true, vh: true },
  scenarios: ["ok", "tls-chain", "cert-expired", "name-mismatch", "remote-down", "net-fw", "dns-fail"],
  build: st => [tok("openssl s_client", "cmd", "OpenSSL's TLS test client."), ...(st.brief ? [tok("-brief", "global", "Short output.")] : []), tok(`-connect ${st.target}:9876`, "path", `Connect to ${st.target} on port 9876.`), ...(st.sni ? [tok(`-servername ${fqdn}`, "global", "Send SNI: ask for the certificate of this hostname.")] : []), ...(st.vh ? [tok(`-verify_hostname ${fqdn}`, "global", "Check that the certificate was issued for this name.")] : []), ...(st.nul ? [tok("< /dev/null", "action", "Give it no input, so it closes straight after the handshake.")] : [])],
  run: (st, sc) => {
    const r = tcpTo(st.target, 9876, sc);
    if (r === "dns") return { out: `40C7F1A2B37F0000:error:10000080:BIO routines:BIO_lookup_ex:system lib:../crypto/bio/bio_addr.c:738:Name or service not known`, meaning: tcpMeaning.dns };
    if (r !== "ok") { const [no, txt] = ERRNO[r]; return { out: `${r === "timeout" ? "(waits about 2 minutes…)\n" : ""}40C7F1A2B37F0000:error:8000006F:system library:BIO_connect:${txt}:../crypto/bio/bio_sock2.c:114:calling connect()\n40C7F1A2B37F0000:error:10000067:BIO routines:BIO_connect:connect error:../crypto/bio/bio_sock2.c:116:\nconnect:errno=${no}`, meaning: `The TCP connection failed before TLS could start (<b>errno=${no}, ${txt}</b>). ` + tcpMeaning[r] }; }
    const c = cpCert(sc);
    const err = sc === "tls-chain" ? [20, "unable to get local issuer certificate", 1] : sc === "cert-expired" ? [10, "certificate has expired", 0] : sc === "name-mismatch" && st.vh ? [62, "hostname mismatch", 0] : null;
    const code = err ? `${err[0]} (${err[1]})` : "0 (ok)";
    const meaning = !err ? (sc === "name-mismatch" ? `Verification says <b>ok</b>, but the certificate is for <b>${c.cn}</b>, not fix.counterparty.com. Without <code>-verify_hostname</code> OpenSSL doesn't check the name. Add it to catch this.` : "<b>Verify return code: 0 (ok)</b>: the handshake worked and the certificate is trusted. If the FIX session still fails, look at the FIX Logon (CompIDs, sequence numbers).")
      : { 20: "<b>Verify return code: 20</b>: our trust store doesn't have the CA that issued the certificate chain. Add the counterparty's CA certificate to the trust store.", 10: `<b>Verify return code: 10 (certificate has expired)</b>: their certificate expired on ${c.na}. The counterparty must renew it.`, 62: `<b>Verify return code: 62 (hostname mismatch)</b>: the certificate was issued for ${c.cn}, not fix.counterparty.com.` }[err[0]];
    const wait = st.nul ? "DONE" : "(waiting for input… press Ctrl+C)\n^C";
    if (st.brief) return { out: `${err ? `verify error:num=${err[0]}:${err[1]}\n` : ""}CONNECTION ESTABLISHED\nProtocol version: TLSv1.2\nCiphersuite: ECDHE-RSA-AES256-GCM-SHA384\nPeer certificate: CN = ${c.cn}\nHash used: SHA256\nSignature type: RSA-PSS\nVerification${err ? " error: " + err[1] : ": OK"}\nServer Temp Key: X25519, 253 bits\n${wait}`, meaning };
    const chain = err && err[2] === 1 ? `depth=1 ${CA}\nverify error:num=20:unable to get local issuer certificate\nverify return:1\ndepth=0 CN = ${c.cn}\nverify return:1` : `depth=1 ${CA}\nverify return:1\ndepth=0 CN = ${c.cn}\n${err ? `verify error:num=${err[0]}:${err[1]}\n${err[0] === 10 ? `notAfter=${c.na}\n` : ""}` : ""}verify return:1`;
    return { out: `CONNECTED(00000003)\n${chain}\n---\nCertificate chain\n 0 s:CN = ${c.cn}\n   i:${CA}\n   a:PKEY: rsaEncryption, 2048 (bit); sigalg: RSA-SHA256\n   v:NotBefore: ${c.nb}; NotAfter: ${c.na}\n 1 s:${CA}\n   i:C = GB, O = Example Trust CA, CN = Example Trust Root CA\n---\nServer certificate\n-----BEGIN CERTIFICATE-----\nMIIDdzCCAl+gAwIBAgIUQk3x…(shortened)…\n-----END CERTIFICATE-----\nsubject=CN = ${c.cn}\nissuer=${CA}\n---\nNew, TLSv1.2, Cipher is ECDHE-RSA-AES256-GCM-SHA384\n---\nSSL-Session:\n    Protocol  : TLSv1.2\n    Cipher    : ECDHE-RSA-AES256-GCM-SHA384\n    Verify return code: ${code}\n---\n${wait}`, meaning };
  },
  lessons: [{ id: "use", level: "Advanced", title: "Test the TLS handshake",
    explain: `<p><code>openssl s_client -connect 10.10.1.20:9876 &lt; /dev/null</code> performs the TLS handshake and closes.</p><ul><li><code>CONNECTED(…)</code>: TCP worked.</li><li><code>Verify return code: 0 (ok)</code>: certificate trusted.</li><li><code>20</code>: missing CA in our trust store. <code>10</code>: certificate expired. <code>62</code>: hostname mismatch (needs <code>-verify_hostname</code>).</li><li><code>connect:errno=111</code>: TCP refused before TLS started.</li></ul><p>s_client continues even when verification fails, so always read the return code, not just "CONNECTED".</p>`,
    example: { cmd: "openssl s_client -connect 10.10.1.20:9876 < /dev/null", why: "Handshake with the counterparty, then close." },
    exercise: { task: "Connect to <b>fix.counterparty.com:9876</b>, make OpenSSL <b>check the certificate's hostname</b>, with <b>short output</b>, closing after the handshake.", hint: "Hostname target; tick -verify_hostname, -brief and < /dev/null.", solution: { target: fqdn, vh: true, brief: true, nul: true } },
    mcq: { q: "<code>Verify return code: 20 (unable to get local issuer certificate)</code> means…", answer: 1, why: "We don't have the CA that issued their certificate in our trust store.", options: ["Their certificate has expired", "Our trust store doesn't contain the CA that issued their certificate", "The port is closed", "The hostname is wrong"] } }],
});
def({
  id: "openssl-x509", name: "openssl x509", title: "Inspect certificate details", level: "Intermediate",
  summary: "Read a certificate file: who it's for, who issued it, and when it expires.",
  outcomes: ["Show expiry dates", "Show subject and issuer", "Check expiry within 30 days", "Use -noout"],
  how: `<p><code>openssl x509</code> reads a certificate file (PEM). Use it to check expiry dates before they cause an outage, and to confirm which name a certificate is for.</p>`,
  syntax: [{ cat: "cmd", text: "openssl x509", desc: "OpenSSL's certificate tool." }, { cat: "path", text: "-in file", desc: "The certificate file." }, { cat: "global", text: "[-noout] [-dates] [-subject] [-issuer]", desc: "What to print." }, { cat: "test", text: "[-checkend secs]", desc: "Will it expire within this many seconds?" }],
  controls: [
    { k: "file", q: "Which certificate?", choices: [{ value: "client.crt", label: "client.crt   our client cert", desc: "The certificate we present to the counterparty." }, { value: "counterparty.crt", label: "counterparty.crt", desc: "A saved copy of the counterparty's certificate." }] },
    toggle("noout", "-noout", "Don't print the certificate itself", "Hide the encoded PEM block, so you only see the fields you asked for."),
    toggle("dates", "-dates", "Validity dates", "notBefore and notAfter (the expiry date)."),
    toggle("subject", "-subject", "Subject", "Who the certificate is for (CN = name)."),
    toggle("issuer", "-issuer", "Issuer", "Which CA issued it."),
    toggle("checkend", "-checkend 2592000", "Expires within 30 days?", "2,592,000 seconds = 30 days. Prints 'will expire' or 'will not expire' (exit code 1 or 0)."),
  ],
  defaults: { file: "client.crt", noout: true, dates: true, subject: true, issuer: false, checkend: false },
  readState: { checkend: true }, scenarios: ["ok", "cert-soon", "cert-expired", "name-mismatch"],
  build: st => [tok("openssl x509", "cmd", "Read a certificate."), tok(`-in ${st.file}`, "path", `The certificate file ${st.file}.`), ...["noout", "dates", "subject", "issuer"].filter(k => st[k]).map(k => tok("-" + k, "global", { noout: "Don't print the PEM block.", dates: "Print the validity dates.", subject: "Print who it's for.", issuer: "Print who issued it." }[k])), ...(st.checkend ? [tok("-checkend 2592000", "test", "Will it expire in the next 30 days?")] : [])],
  run: (st, sc) => {
    const ours = st.file === "client.crt";
    const c = ours ? { cn: "FIX-CLIENT", nb: sc === "cert-soon" ? "Jan  2 00:00:00 2026 GMT" : "Dec  1 00:00:00 2026 GMT", na: sc === "cert-soon" ? "Jan  2 23:59:59 2027 GMT" : "Dec  1 00:00:00 2027 GMT" } : cpCert(sc);
    const expired = !ours && sc === "cert-expired", soon = ours && sc === "cert-soon";
    const lines = [];
    if (st.subject) lines.push(`subject=CN = ${c.cn}`);
    if (st.issuer) lines.push(`issuer=${CA}`);
    if (st.dates) lines.push(`notBefore=${c.nb}`, `notAfter=${c.na}`);
    if (!st.noout) lines.push("-----BEGIN CERTIFICATE-----\nMIIDdzCCAl+gAwIBAgIUQk3xYv2…(shortened)…\n-----END CERTIFICATE-----");
    if (st.checkend) lines.push(expired || soon ? "Certificate will expire" : "Certificate will not expire");
    const m = [];
    if (st.dates || st.checkend) m.push(expired ? `<b>This certificate expired on ${c.na}</b> (today is Dec 19 2026). TLS connections using it will fail.` : soon ? `<b>Expires on ${c.na}: in 2 weeks.</b> Renew it now.` : `Valid until ${c.na}.`);
    if (st.subject) m.push(`It was issued for <b>${c.cn}</b>.` + (c.cn !== fqdn && !ours ? " That does not match fix.counterparty.com." : ""));
    if (!st.noout) m.push("The block between BEGIN and END CERTIFICATE is the encoded certificate. Add -noout to hide it.");
    return { out: lines.join("\n"), meaning: m.join(" ") || "Choose what to print (-dates, -subject, -issuer) or untick -noout." };
  },
  lessons: [{ id: "use", level: "Intermediate", title: "When does it expire?",
    explain: `<ul><li><code>openssl x509 -in client.crt -noout -dates -subject</code>: expiry dates and name, without the encoded certificate.</li><li><code>-checkend 2592000</code>: does it expire in the next 30 days? Great for monitoring scripts.</li></ul><p>Keep a certificate inventory with expiry dates so renewals never become incidents.</p>`,
    example: { cmd: "openssl x509 -in client.crt -noout -dates -subject", why: "Our certificate's name and validity." },
    exercise: { task: "Check whether <b>our client certificate</b> expires <b>within 30 days</b>, without printing the certificate itself.", hint: "client.crt, tick -noout and -checkend.", solution: { file: "client.crt", noout: true, checkend: true } },
    mcq: { q: "What does <code>-checkend 2592000</code> check?", answer: 2, why: "2,592,000 seconds is 30 days.", options: ["That the certificate is valid today", "That it was issued in the last 30 days", "Whether it expires within the next 30 days", "Whether the CA is trusted"] } }],
});

troubleshootModule();
})();
