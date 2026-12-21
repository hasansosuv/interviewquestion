/* Linux theory topics. Format: see academy/theory-engine.js. Markdown copy: theory/linux.md. */

/* Routing basics. Each note is also the hover card for kw("<key>", ...) on the ip route pages. */
const ROUTING_NOTES = {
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
};

concept({ id: "routing-basics", track: "linux", category: "Networking", title: "Routing basics",
  summary: "How a Linux server decides where to send each packet: the routing table, gateways, subnets and VPN routes. The theory behind [[ip-route]].",
  qa: Object.entries(ROUTING_NOTES).map(([term, n]) => ({ q: n.title, a: n.body, term })),
  links: ["ip-route", "ip-addr", "ip-link", "ping", "traceroute"],
  cards: [
    { q: "What does the <code>/28</code> in <code>10.10.1.0/28</code> mean?", a: "<p>The first 28 bits are the network part, leaving 4 bits for hosts: <b>16 addresses</b>, 10.10.1.0 to 10.10.1.15.</p>" },
    { q: "How do you see which route Linux will use for one destination?", a: "<pre>ip route get 10.10.1.20</pre><p>It shows the gateway (<code>via</code>), the interface (<code>dev</code>) and the source IP (<code>src</code>). See [[ip-route]].</p>" },
    { q: "<code>ip route</code> looks fine but the counterparty is still unreachable. Why can that happen?", a: "<p><code>ip route</code> only shows what Linux <b>intends</b> to do. The gateway may not forward the packet, a firewall may drop it, or the far end may be down. Continue with [[ping]], [[traceroute]] and [[nc]].</p>" },
  ],
  quiz: [
    { q: "Two routes match 10.0.3.50: <code>default via 192.168.1.1</code> and <code>10.0.0.0/16 dev tun0</code>. Which one is used?", answer: 1, why: "The most specific match (longest prefix) wins: /16 is more specific than default (/0).",
      options: ["default via 192.168.1.1", "10.0.0.0/16 dev tun0", "Both, alternately", "Neither: it fails"] },
    { q: "Who maintains the routing table on a Linux server?", answer: 2, why: "The kernel keeps the table. DHCP, VPN software and admins add routes to it, and the kernel adds connected networks itself.",
      options: ["The default gateway", "The DNS server", "The operating system (kernel)", "The application"] },
    { q: "What is a gateway?", answer: 0, why: "A gateway forwards traffic from your network to other networks: the exit point.",
      options: ["A device that forwards traffic to other networks", "The server's own IP address", "A firewall rule", "A DNS record"] },
  ],
});

/* systemd. The theory behind systemctl and journalctl. */
concept({ id: "systemd", track: "linux", category: "Services & processes", title: "systemd",
  summary: "The Linux system and service manager: PID 1, the first process at boot. Starts, stops, restarts and logs services such as RA Hub. Driven with [[systemctl]], logs read with [[journalctl]].",
  links: ["systemctl", "journalctl", "ps", "kill", "mount"],
  qa: [
    { q: "What is systemd?", term: "systemd", a: `
      <p><b>systemd</b> is the Linux <b>system and service manager</b>. It is the first process Linux starts during boot, and it manages system startup, background services and their whole lifecycle.</p>
      <table><tr><th>Use case</th><td>Start the <b>RA Hub</b> service automatically when the Linux server boots, and restart it if it crashes.</td></tr></table>
      <h4>Related commands</h4>
      <ul><li>[[systemctl]]: manage systemd services (start, stop, status, enable).</li>
      <li>[[journalctl]]: view the logs systemd collects.</li></ul>
      <div class="note">systemd is not just a service starter. It manages the <b>lifecycle, dependencies, startup ordering, scheduling and monitoring</b> of Linux system resources.</div>` },
    { q: "1. PID 1: why is systemd the first process?", term: "pid1", a: `
      <p>When Linux boots, the kernel starts systemd as the <b>first userspace process</b>. It has <b>PID 1</b> and starts every other system process.</p>
      <h4>Example</h4>
      <pre>$ ps -p 1 -o pid,comm,args
  PID COMMAND         COMMAND
    1 systemd         /sbin/init splash</pre>
      <p>Read it: PID <b>1</b> is <code>systemd</code>. (<code>/sbin/init</code> is a link to systemd on most distributions.) Every service, RA Hub included, is a child or descendant of PID 1. See [[ps]].</p>
      <div class="note">If PID 1 dies, the kernel panics: the whole machine goes down. That's why it's the one process you never [[kill]].</div>` },
    { q: "2. Units: what does systemd manage?", term: "unit", a: `
      <p>A <b>unit</b> is a resource managed by systemd. The file extension tells you its type:</p>
      <table><tr><th>Unit</th><th>Purpose</th><th>Example</th></tr>
      <tr><td><code>.service</code></td><td>Manage services</td><td><code>ra-hub.service</code>, <code>nginx.service</code></td></tr>
      <tr><td><code>.timer</code></td><td>Schedule tasks</td><td><code>logrotate.timer</code></td></tr>
      <tr><td><code>.socket</code></td><td>Manage network or IPC sockets</td><td><code>sshd.socket</code></td></tr>
      <tr><td><code>.mount</code></td><td>Manage mount points</td><td><code>data.mount</code> for <code>/data</code> (see [[mount]])</td></tr>
      <tr><td><code>.target</code></td><td>Group units for a particular system state</td><td><code>multi-user.target</code></td></tr>
      <tr><td><code>.path</code></td><td>Monitor filesystem paths</td><td>Watch a drop folder for new files</td></tr></table>
      <h4>Example</h4>
      <pre>$ systemctl list-units --type=service --state=running
UNIT               LOAD   ACTIVE SUB     DESCRIPTION
cron.service       loaded active running Regular background program processing
ra-hub.service     loaded active running RA Hub FIX engine
sshd.service       loaded active running OpenSSH server daemon</pre>
      <div class="note">When you type <code>systemctl status ra-hub</code>, systemd assumes <code>.service</code>: it's short for <code>ra-hub.service</code>.</div>` },
    { q: "3. Service lifecycle: start vs enable", term: "enable", a: `
      <p>You control services with [[systemctl]]:</p>
      <pre>systemctl start nginx      # start now
systemctl stop nginx       # stop now
systemctl restart nginx    # stop + start
systemctl status nginx     # is it running? recent logs</pre>
      <p>Start automatically at boot, or stop doing so:</p>
      <pre>systemctl enable nginx
systemctl disable nginx</pre>
      <h4>Important distinction</h4>
      <table><tr><th>Command</th><th>Now</th><th>After reboot</th></tr>
      <tr><td><code>start</code></td><td>\u2705 running</td><td>\u274C not started</td></tr>
      <tr><td><code>enable</code></td><td>\u274C unchanged</td><td>\u2705 started</td></tr>
      <tr><td><code>enable --now</code></td><td>\u2705 running</td><td>\u2705 started</td></tr></table>
      <h4>Example: the classic mistake</h4>
      <pre>$ systemctl start ra-hub          # works today...
$ sudo reboot
$ systemctl status ra-hub
\u25CB ra-hub.service - RA Hub FIX engine
     Loaded: loaded (/etc/systemd/system/ra-hub.service; <mark>disabled</mark>)
     Active: <mark>inactive (dead)</mark></pre>
      <p>It was started but never <b>enabled</b>, so after the reboot nothing logs on to the counterparty. Fix: <code>systemctl enable --now ra-hub</code>.</p>` },
    { q: "4. Service configuration files (.service)", term: "unit-file", a: `
      <p>systemd uses <code>.service</code> files to define how an application should run. Example: <code>/etc/systemd/system/myapp.service</code></p>
      <pre>[Unit]
Description=My Node Application
After=network.target

[Service]
Type=simple
User=rapid
WorkingDirectory=/opt/myapp
ExecStart=/usr/bin/node server.js
Restart=always

[Install]
WantedBy=multi-user.target</pre>
      <p>This tells systemd:</p>
      <table><tr><th>Line</th><th>Meaning</th></tr>
      <tr><td><code>User=rapid</code></td><td>Which user runs the application</td></tr>
      <tr><td><code>WorkingDirectory=/opt/myapp</code></td><td>Where the application is located</td></tr>
      <tr><td><code>ExecStart=\u2026</code></td><td>Which command starts it</td></tr>
      <tr><td><code>Restart=always</code></td><td>Restart it after a failure</td></tr>
      <tr><td><code>After=network.target</code></td><td>Start only once networking is up</td></tr>
      <tr><td><code>WantedBy=multi-user.target</code></td><td>What <code>enable</code> hooks it into: normal boot</td></tr></table>
      <div class="note">After creating or editing a unit file, run <code>systemctl daemon-reload</code> so systemd re-reads it. Otherwise it keeps using the old version.</div>` },
    { q: "5. Service logs: journald and journalctl", term: "journald", a: `
      <p>systemd has its own logging system, <b>journald</b>. Everything a service prints to stdout or stderr is collected there, and you read it with [[journalctl]]:</p>
      <pre>journalctl -u myapp                 # all logs for the unit
journalctl -u myapp -f              # follow live (like tail -f)
journalctl -u myapp -n 100          # last 100 lines
journalctl -u myapp --since today   # today only</pre>
      <h4>Example</h4>
      <pre>$ journalctl -u ra-hub -n 3
Dec 21 07:00:01 fix01 systemd[1]: Started ra-hub.service - RA Hub FIX engine.
Dec 21 07:00:04 fix01 ra-hub[1234]: Session CLIENT1 connecting to 10.10.1.20:9876
Dec 21 07:00:05 fix01 ra-hub[1234]: Logon (35=A) accepted</pre>
      <p>Lines from <code>systemd[1]</code> are PID 1 reporting what <b>it</b> did; lines from <code>ra-hub[1234]</code> are the application's own output.</p>` },
    { q: "6. Dependencies and startup order: After= vs Requires=", term: "after-requires", a: `
      <p>Services can depend on other services:</p>
      <pre>After=network.target
Requires=postgresql.service</pre>
      <table><tr><th>Directive</th><th>Controls</th><th>Meaning</th></tr>
      <tr><td><code>After=</code></td><td><b>Ordering</b></td><td>"If both start, start me after it"</td></tr>
      <tr><td><code>Requires=</code></td><td><b>Dependency</b></td><td>"Start it with me; if it fails or stops, stop me too"</td></tr></table>
      <p>They are <b>not the same thing</b>. <code>Requires=</code> alone starts both <b>at the same time</b>. To wait for the database, you need both lines:</p>
      <pre>Requires=postgresql.service
After=postgresql.service</pre>
      <div class="note">Example: RA Hub stores sequence numbers in PostgreSQL. With only <code>Requires=</code>, RA Hub may start before the database is ready and fail its first connect.</div>` },
    { q: "7. systemd timers: scheduled tasks", term: "timer", a: `
      <p>Timers let systemd run tasks at scheduled intervals, <b>similar to cron</b>. They're useful for scheduled backups, health checks and maintenance tasks.</p>
      <pre>$ systemctl list-timers
NEXT                        LEFT     LAST                        PASSED  UNIT                ACTIVATES
Mon 2026-12-21 23:00:00 UTC 3h left  Sun 2026-12-20 23:00:00 UTC 21h ago fix-logs-archive.timer fix-logs-archive.service
Tue 2026-12-22 00:00:00 UTC 4h left  Mon 2026-12-21 00:00:00 UTC 20h ago logrotate.timer     logrotate.service</pre>
      <h4>Example: archive FIX logs every night at 23:00</h4>
      <pre># /etc/systemd/system/fix-logs-archive.timer
[Timer]
OnCalendar=*-*-* 23:00:00
Persistent=true

[Install]
WantedBy=timers.target</pre>
      <p>A timer <b>activates the service of the same name</b> (<code>fix-logs-archive.service</code>), which does the actual work. Enable the timer, not the service: <code>systemctl enable --now fix-logs-archive.timer</code>.</p>
      <div class="note">Advantage over cron: every run is logged in the journal (<code>journalctl -u fix-logs-archive</code>), and <code>Persistent=true</code> catches up on a run missed while the server was off.</div>` },
    { q: "Practical commands to remember", a: `
      <table><tr><th>Command</th><th>Purpose</th></tr>
      <tr><td><code>systemctl status nginx</code></td><td>Check service status</td></tr>
      <tr><td><code>systemctl list-units --type=service</code></td><td>List loaded services</td></tr>
      <tr><td><code>systemctl list-unit-files</code></td><td>List installed unit files (and enabled/disabled)</td></tr>
      <tr><td><code>systemctl daemon-reload</code></td><td>Reload unit configurations</td></tr>
      <tr><td><code>systemctl enable nginx</code></td><td>Enable startup at boot</td></tr>
      <tr><td><code>systemctl restart nginx</code></td><td>Restart service</td></tr>
      <tr><td><code>journalctl -u nginx -f</code></td><td>Follow service logs</td></tr>
      <tr><td><code>systemctl list-timers</code></td><td>List scheduled timers</td></tr></table>` },
    { q: "Worked example: run RA Hub as a systemd service", a: `
      <p>Putting all seven ideas together on our FIX server.</p>
      <h4>Step 1: write the unit file</h4>
      <pre># /etc/systemd/system/ra-hub.service
[Unit]
Description=RA Hub FIX engine
After=network-online.target postgresql.service
Wants=network-online.target
Requires=postgresql.service

[Service]
Type=simple
User=rapid
WorkingDirectory=/opt/ra-hub
ExecStart=/usr/bin/java -Xmx2g -jar /opt/ra-hub/ra-hub.jar
Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target</pre>
      <h4>Step 2: load it, start it now and at every boot</h4>
      <pre>sudo systemctl daemon-reload
sudo systemctl enable --now ra-hub</pre>
      <h4>Step 3: check it</h4>
      <pre>$ systemctl status ra-hub
\u25CF ra-hub.service - RA Hub FIX engine
     Loaded: loaded (/etc/systemd/system/ra-hub.service; <mark>enabled</mark>)
     Active: <mark>active (running)</mark> since Mon 2026-12-21 07:00:01 UTC; 2h ago
   Main PID: 1234 (java)
$ journalctl -u ra-hub -f</pre>
      <h4>What happens when it crashes</h4>
      <pre>$ sudo kill -9 1234
$ journalctl -u ra-hub -n 3
fix01 systemd[1]: ra-hub.service: Main process exited, code=killed, status=9/KILL
fix01 systemd[1]: ra-hub.service: Scheduled restart job, restart counter is at 1.
fix01 systemd[1]: Started ra-hub.service - RA Hub FIX engine.</pre>
      <div class="note"><code>Restart=on-failure</code> brought it back after 10 seconds. A clean <code>systemctl stop ra-hub</code> is <b>not</b> a failure, so it stays stopped: that's how you take it down on purpose.</div>` },
  ],
  cards: [
    { q: "What is the difference between <code>systemctl start</code> and <code>systemctl enable</code>?", a: "<p><b>start</b> runs it <b>now</b>. <b>enable</b> makes it start <b>at boot</b>. <code>enable --now</code> does both.</p>" },
    { q: "You edited <code>/etc/systemd/system/ra-hub.service</code> but nothing changed. What did you forget?", a: "<pre>sudo systemctl daemon-reload\nsudo systemctl restart ra-hub</pre><p>systemd keeps using the old unit until it re-reads the files.</p>" },
    { q: "How do you follow RA Hub's logs live?", a: "<pre>journalctl -u ra-hub -f</pre><p>See [[journalctl]].</p>" },
    { q: "Why is <code>After=</code> alone not a dependency, and <code>Requires=</code> alone not an ordering?", a: "<p><code>After=</code> only orders units that are both starting anyway. <code>Requires=</code> pulls the other unit in but starts both in parallel. To wait for a dependency, use both.</p>" },
  ],
  quiz: [
    { q: "RA Hub was running yesterday. After a reboot it's <code>inactive (dead)</code> and the unit shows <code>disabled</code>. Fix?", answer: 2, why: "It was started but never enabled. <code>enable --now</code> starts it now and at every future boot.",
      options: ["systemctl restart ra-hub", "systemctl daemon-reload", "systemctl enable --now ra-hub", "kill -HUP 1"] },
    { q: "Which process has PID 1 on a modern Linux server?", answer: 1, why: "The kernel starts systemd as the first userspace process.",
      options: ["The kernel", "systemd", "sshd", "bash"] },
    { q: "Which unit type would you use to run a cleanup script every night?", answer: 3, why: "A .timer activates a matching .service on a schedule, similar to cron.",
      options: [".socket", ".target", ".path", ".timer"] },
    { q: "Where does systemd store the stdout/stderr of a service?", answer: 0, why: "journald collects it; read it with journalctl -u &lt;unit&gt;.",
      options: ["In the journal (journald)", "In /etc/systemd/system", "In the .service file", "Nowhere: it's discarded"] },
  ],
});
