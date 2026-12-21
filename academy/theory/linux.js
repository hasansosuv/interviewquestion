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
