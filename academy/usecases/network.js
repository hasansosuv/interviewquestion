/* Use cases: networking commands (ip route has its own, hand-written in commands/network.js). */

useCases("ping", [
  { t: "Is the counterparty's server reachable at all?", c: "ping -c 4 10.10.1.20", why: "Replies mean the network path works. Then test the FIX port itself with nc." },
  { t: "Is the network slow or lossy?", c: "ping -c 50 10.10.1.20", why: "The summary line shows packet loss and latency jitter. Both cause heartbeat timeouts." },
  { t: "No reply but the session works?", c: "nc -vz 10.10.1.20 9876", why: "Many firewalls block ICMP. A failed ping doesn't prove the host is down." } ]);

useCases("nc", [
  { t: "Is the FIX port open?", s: "Logon isn't going through and you need to know whether it's the network or the application.", c: "nc -vz 10.10.1.20 9876", o: "Connection to 10.10.1.20 9876 port [tcp/*] succeeded!", why: "If it connects, the network and firewall are fine, so look at the FIX level (CompIDs, sequence numbers)." },
  { t: "Refused vs timed out", c: "nc -vz -w 5 10.10.1.20 9876", why: "<b>Refused</b>: the host is up but nothing is listening (the engine is down). <b>Timed out</b>: a firewall is dropping packets, or there's no route." },
  { t: "Is our own acceptor listening?", c: "nc -vz localhost 9876", why: "Checks the local side before blaming the counterparty." } ]);

useCases("telnet", [
  { t: "Port test on an older server without nc", c: "telnet 10.10.1.20 9876", why: "\"Connected to ...\" means the port is open. Press <code>Ctrl+]</code>, then type <code>quit</code>." } ]);

useCases("traceroute", [
  { t: "Where does the path break?", s: "ping times out to the counterparty.", c: "traceroute -n 10.10.1.20", why: "The last hop that answers is where to point the network team." },
  { t: "Through the firewall, on the FIX port", c: "sudo traceroute -T -p 9876 10.10.1.20", why: "TCP traceroute follows the same path as the FIX traffic, past ICMP filters." } ]);

useCases("ip-addr", [
  { t: "Which IP are we connecting from?", s: "the counterparty whitelists our source IP.", c: "ip -br addr", why: "Confirm that the IP you gave them is actually on this server." },
  { t: "Did the IP move after a failover?", c: "ip addr show eth0", why: "A floating or virtual IP should be on the active node only." } ]);

useCases("ip-link", [
  { t: "Is the cable or NIC up?", c: "ip link show eth0", why: "<code>NO-CARRIER</code> or <code>state DOWN</code> means a physical or virtual link problem, below anything FIX-related." },
  { t: "Packet errors?", c: "ip -s link show eth0", why: "Rising RX/TX errors or drops point to a bad cable or switch port." } ]);

useCases("hostname", [
  { t: "Am I on the right server?", c: "hostname", why: "Check before any restart. prod-fix01 vs uat-fix01 matters." },
  { t: "All IPs at a glance", c: "hostname -I", why: "Quick list of every address on the box." } ]);

useCases("ifconfig", [
  { t: "On an older server without ip", c: "ifconfig eth0", why: "Same information as <code>ip addr</code>, including RX/TX errors." } ]);

useCases("ss", { sections: [
  { t: "Is our acceptor listening on the FIX port?", c: "ss -ltnp | grep 9876", why: "Shows the listening socket and the process that owns it." },
  { t: "Is the session's TCP connection established?", c: "ss -tnp state established '( dport = :9876 or sport = :9876 )'", why: "ESTAB means the connection is up. No entry means TCP is down, whatever the app says." },
  { t: "Is data backing up?", c: "ss -tn dst 10.10.1.20", why: "A growing <b>Send-Q</b> means the counterparty isn't reading: they're slow, or the network is congested." } ],
  takeaway: "<code>ss</code> is the bridge between \"the network works\" and \"the FIX session works\"." });

useCases("netstat", [
  { t: "Older server: what's listening?", c: "netstat -tlnp", why: "The legacy equivalent of <code>ss -ltnp</code>." } ]);

useCases("lsof", [
  { t: "Port already in use", s: "the engine fails with \"Address already in use\".", c: "sudo lsof -i :9876", why: "Shows which process (maybe an old instance) holds the port." },
  { t: "Which log file is the engine writing?", c: "lsof -p 1234 | grep log", why: "The files a process has open, so you can be sure you're reading the right log." },
  { t: "Disk full but du disagrees", c: "lsof +L1", why: "Deleted files still held open, so their space isn't freed." } ]);

useCases("fuser", [
  { t: "Who's using the port?", c: "sudo fuser -v 9876/tcp", why: "PIDs using the port, in one short line." } ]);

useCases("tcpdump", [
  { t: "Are packets actually leaving and arriving?", s: "the app says it sent Logon; the counterparty says they never got it.", c: "sudo tcpdump -i eth0 -nn host 10.10.1.20 and port 9876", why: "Proof on the wire: SYNs with no reply, resets, or data flowing." },
  { t: "Capture for the network team", c: "sudo tcpdump -i eth0 -w /tmp/fix.pcap port 9876", why: "Save the capture for Wireshark or tshark.", warn: "Captures can contain order data. Handle them like logs." } ]);

useCases("tshark", [
  { t: "Decode FIX messages from a capture", c: "tshark -r /tmp/fix.pcap -Y fix -T fields -e fix.MsgType", why: "Wireshark understands FIX, so you can list the message types on the wire." } ]);

useCases("nslookup", [
  { t: "Does the hostname resolve?", s: "the config uses fix.counterparty.com.", c: "nslookup fix.counterparty.com", why: "No answer, or the wrong IP, explains a failed connect." } ]);

useCases("dig", [
  { t: "Did the counterparty's IP change?", c: "dig +short fix.counterparty.com", why: "Compare with the IP your firewall rules and whitelists expect." },
  { t: "Is our DNS server the problem?", c: "dig @8.8.8.8 fix.counterparty.com", why: "Ask another resolver. Different answers point to our DNS." } ]);

useCases("host", [
  { t: "Quick reverse lookup", c: "host 10.10.1.20", why: "Which hostname is that IP from the log?" } ]);

useCases("iptables", [
  { t: "Is our firewall blocking the FIX port?", c: "sudo iptables -L -n -v | grep 9876", why: "A DROP or REJECT rule, with packet counters going up, means the block is local." } ]);

useCases("firewall-cmd", [
  { t: "Is the FIX port allowed (RHEL)?", c: "sudo firewall-cmd --list-all", why: "Check the ports and services allowed in the active zone." } ]);

useCases("nft", [
  { t: "Newer servers: show the firewall rules", c: "sudo nft list ruleset | grep -n 9876", why: "nftables is what replaces iptables." } ]);

useCases("openssl-s_client", [
  { t: "TLS handshake fails", s: "the session uses FIX over TLS and won't connect.", c: "openssl s_client -connect 10.10.1.20:9876 -servername fix.counterparty.com", why: "Shows the certificate chain and the exact handshake error." },
  { t: "Does our client certificate work?", c: "openssl s_client -connect 10.10.1.20:9876 -cert client.crt -key client.key", why: "Tests mutual TLS outside the engine." } ]);

useCases("openssl-x509", [
  { t: "When does the certificate expire?", c: "openssl x509 -in client.crt -noout -enddate", why: "An expired certificate is a classic Monday-morning outage." },
  { t: "Is it the right certificate?", c: "openssl x509 -in client.crt -noout -subject -issuer", why: "Check the subject and issuer against what the counterparty expects." } ]);
