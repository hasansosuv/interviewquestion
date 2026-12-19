# Networking Commands for a FIX Engineer – Practical Examples

The examples below use fictional values:

- Our FIX server IP: `10.10.1.10`
- Counterparty IP: `10.10.1.20`
- FIX port: `9876`
- FIX process: `quickfixj`

For each command, understand three things: **why you run it, what output you may get, and what that output tells you.**

<details>
<summary><b>1. Connectivity testing</b></summary>

<dl><dd>
<br>

<details>
<summary><b>1.1 <code>ping</code> – Check basic network reachability</b></summary>

<dl><dd>
<br>

**Use case:** A counterparty reports that they cannot connect to our FIX server. You want to check whether the server responds to ICMP packets.

```
ping 10.10.1.20
```

**Possible output 1: Successful response**

```
PING 10.10.1.20 (10.10.1.20): 56 data bytes
64 bytes from 10.10.1.20: icmp_seq=0 ttl=64 time=2.1 ms
64 bytes from 10.10.1.20: icmp_seq=1 ttl=64 time=2.3 ms
```

Meaning:

- Host is responding to ICMP.
- Round-trip time is approximately 2 ms.
- Basic network reachability is working.

**Possible output 2: Request timeout**

```
Request timeout for icmp_seq 0
Request timeout for icmp_seq 1
```

Meaning:

- No ICMP response received.
- The host may be unreachable, or ICMP may be blocked by a firewall.

**Possible output 3: Network unreachable**

```
ping: connect: Network is unreachable
```

Meaning:

- The local server does not have a usable route to the destination.

**Important:** Successful ping does not guarantee that the FIX TCP port is reachable. Ping uses ICMP, not TCP.

</dd></dl>

</details>

<details>
<summary><b>1.2 <code>nc</code> – Test TCP connectivity</b></summary>

<dl><dd>
<br>

**Use case:** Check whether the counterparty's FIX port is accepting TCP connections.

```
nc -zv 10.10.1.20 9876
```

**Possible output 1: Connection successful**

```
Connection to 10.10.1.20 9876 port [tcp/*] succeeded!
```

Meaning: TCP connection to the destination port succeeded.

**Possible output 2: Connection refused**

```
nc: connect to 10.10.1.20 port 9876 (tcp) failed: Connection refused
```

Meaning:

- Destination is reachable.
- Nothing is accepting connections on that port, or a firewall actively rejected the connection.

**Possible output 3: Timeout**

```
nc: connect to 10.10.1.20 port 9876 (tcp) timed out
```

Meaning:

- No connection response was received.
- Possible firewall filtering, routing issue or unreachable destination.

</dd></dl>

</details>

<details>
<summary><b>1.3 <code>telnet</code> – Test TCP connectivity</b></summary>

<dl><dd>
<br>

**Use case:** Test whether a remote FIX port is reachable.

```
telnet 10.10.1.20 9876
```

**Possible output 1: Connected**

```
Trying 10.10.1.20...
Connected to 10.10.1.20.
Escape character is '^]'.
```

Meaning: TCP connection was established.

**Possible output 2: Connection refused**

```
Trying 10.10.1.20...
telnet: Unable to connect to remote host: Connection refused
```

Meaning: The connection was actively refused.

**Possible output 3: Timeout**

```
Trying 10.10.1.20...
```

The command may remain waiting until it times out.

Meaning: The TCP connection has not been established.

Note: Telnet only tests TCP connectivity. It does not establish a FIX session or perform a TLS handshake.

</dd></dl>

</details>

<details>
<summary><b>1.4 <code>traceroute</code> – Identify the network path</b></summary>

<dl><dd>
<br>

**Use case:** Investigate where traffic may be getting blocked between our server and the counterparty.

```
traceroute 10.10.1.20
```

**Possible output:**

```
traceroute to 10.10.1.20
1  10.10.1.1       1.2 ms
2  192.168.1.1     5.4 ms
3  10.10.1.20      8.1 ms
```

Meaning:

- Hop 1: First router.
- Hop 2: Next router.
- Hop 3: Destination reached.

Another possible output:

```
1  10.10.1.1       1.2 ms
2  * * *
3  * * *
```

Meaning: Intermediate routers are not responding to traceroute probes. This does not necessarily mean traffic is blocked; routers may simply filter these probes.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>2. Check IP and network configuration</b></summary>

<dl><dd>
<br>

<details>
<summary><b>2.1 <code>ip addr</code> – Display IP addresses</b></summary>

<dl><dd>
<br>

**Use case:** Verify which IP address is assigned to our FIX server.

```
ip addr show
```

**Possible output:**

```
2: eth0:
    inet 10.10.1.10/24 brd 10.10.1.255 scope global eth0
    link/ether 00:16:3e:12:34:56
    state UP
```

Meaning:

- `eth0`: Network interface.
- `10.10.1.10`: Assigned IP address.
- `/24`: Network prefix.
- `UP`: Interface is operational.

Another possible output:

```
3: eth1:
    state DOWN
```

Meaning: The interface is down.

</dd></dl>

</details>

<details>
<summary><b>2.2 <code>ip route</code> – Display routing table</b></summary>

<dl><dd>
<br>

**Use case:** Check which gateway our server uses to reach the counterparty.

```
ip route
```

**Possible output:**

```
default via 10.10.1.1 dev eth0
10.10.1.0/24 dev eth0 proto kernel scope link
```

Meaning:

- `default via 10.10.1.1`: Default gateway.
- `dev eth0`: Traffic goes through interface `eth0`.
- `10.10.1.0/24`: Directly connected network.

Check the route to a specific counterparty:

```
ip route get 10.10.1.20
```

Example:

```
10.10.1.20 via 10.10.1.1 dev eth0 src 10.10.1.10
```

Meaning: Traffic will use gateway `10.10.1.1` and source IP `10.10.1.10`.

</dd></dl>

</details>

<details>
<summary><b>2.3 <code>ip link</code> – Check network interface status</b></summary>

<dl><dd>
<br>

**Use case:** Check whether the server's network interface is operational.

```
ip link show
```

**Possible output:**

```
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP>
```

Meaning: Interface is administratively up and has a working link.

Another output:

```
2: eth0: <BROADCAST,MULTICAST,UP,NO-CARRIER>
```

Meaning: Interface is administratively up but has no carrier/link.

</dd></dl>

</details>

<details>
<summary><b>2.4 <code>hostname -I</code> – Display server IPs</b></summary>

<dl><dd>
<br>

**Use case:** Quickly identify the server's assigned IP addresses.

```
hostname -I
```

Example:

```
10.10.1.10 172.17.0.1
```

Meaning: The server has multiple IP addresses, possibly including a container bridge address.

</dd></dl>

</details>

<details>
<summary><b>2.5 <code>ifconfig</code> – Legacy network configuration command</b></summary>

<dl><dd>
<br>

```
ifconfig
```

**Use case:** Check IP addresses and interface status on older Linux systems.

Example:

```
eth0:
    inet 10.10.1.10
    netmask 255.255.255.0
    UP BROADCAST RUNNING
```

It provides similar information to `ip addr` and `ip link`. Prefer the modern `ip` commands where available.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>3. Check listening ports and connections</b></summary>

<dl><dd>
<br>

<details>
<summary><b>3.1 <code>ss</code> – Inspect listening ports and TCP connections</b></summary>

<dl><dd>
<br>

**Use case:** Our FIX acceptor should listen on port `9876`. Verify that it is listening.

```
ss -ltnp
```

**Possible output 1: Port listening**

```
State   Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN  0      50     0.0.0.0:9876        0.0.0.0:*     users:(("java",pid=1234))
```

Meaning:

- `LISTEN`: Server is accepting TCP connection requests.
- `0.0.0.0:9876`: Listening on all IPv4 interfaces.
- `java`: Process owning the socket.
- `pid=1234`: Process ID.

**Possible output 2: Listening only on localhost**

```
LISTEN  0  50  127.0.0.1:9876  0.0.0.0:*
```

Meaning: Only local connections can reach this listener through the loopback interface. External clients cannot connect directly to this socket.

**Possible output 3: No output**

```
$
```

Meaning: No matching listening TCP socket was found.

Useful commands:

```
ss -tulnp
ss -tnp
ss -ltnp
ss -tn state established
```

- `-t`: TCP
- `-u`: UDP
- `-l`: Listening
- `-n`: Numeric addresses and ports
- `-p`: Process details

</dd></dl>

</details>

<details>
<summary><b>3.2 <code>netstat</code> – Display network connections</b></summary>

<dl><dd>
<br>

**Use case:** Check listening ports and established connections on older systems.

```
netstat -tulnp
```

Example:

```
Proto Local Address     State    PID/Program name
tcp   0.0.0.0:9876      LISTEN   1234/java
```

Meaning: Java is listening on TCP port `9876`.

Another example:

```
tcp   10.10.1.10:9876   10.10.1.20:50000 ESTABLISHED
```

Meaning: An established TCP connection exists between our FIX server and the counterparty.

`netstat` is largely replaced by `ss` on modern Linux systems.

</dd></dl>

</details>

<details>
<summary><b>3.3 <code>lsof</code> – Identify the process using a port</b></summary>

<dl><dd>
<br>

**Use case:** Find which process owns the FIX port.

```
lsof -i :9876
```

Example:

```
COMMAND  PID USER  FD TYPE DEVICE NODE NAME
java    1234 fix   50u IPv4 123456 TCP *:9876 (LISTEN)
```

Meaning:

- Process: `java`
- PID: `1234`
- User: `fix`
- Port: `9876`
- State: Listening

If there is no output, no matching socket was found (or permissions prevent visibility).

</dd></dl>

</details>

<details>
<summary><b>3.4 <code>fuser</code> – Identify processes using a port</b></summary>

<dl><dd>
<br>

**Use case:** Quickly find processes using a TCP port.

```
fuser -n tcp 9876
```

Example:

```
9876/tcp: 1234
```

Meaning: Process ID `1234` is using TCP port `9876`.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>4. Packet capture and network analysis</b></summary>

<dl><dd>
<br>

<details>
<summary><b>4.1 <code>tcpdump</code> – Capture network packets</b></summary>

<dl><dd>
<br>

**Use case:** The counterparty says it is connecting to our FIX server, but we are not seeing any connection.

```
tcpdump -i any tcp port 9876
```

**Possible output 1: Incoming connection**

```
IP 10.10.1.20.50000 > 10.10.1.10.9876: Flags [S]
```

Meaning: Counterparty is sending a TCP SYN packet to our FIX server.

**Possible output 2: Server responds**

```
IP 10.10.1.10.9876 > 10.10.1.20.50000: Flags [S.]
```

Meaning: Our server responds with SYN-ACK.

**Possible output 3: Connection established**

```
IP 10.10.1.20.50000 > 10.10.1.10.9876: Flags [.]
```

Meaning: The TCP three-way handshake has completed.

**Possible output 4: No packets**

```
listening on any, link-type LINUX_SLL2
```

No matching packets appear.

Meaning: No matching traffic was captured during the observation period. Check the interface, capture filter and network path.

Save captured packets:

```
tcpdump -i any tcp port 9876 -w fix-traffic.pcap
```

Read the capture:

```
tcpdump -r fix-traffic.pcap
```

</dd></dl>

</details>

<details>
<summary><b>4.2 <code>tshark</code> – Analyse packets from the terminal</b></summary>

<dl><dd>
<br>

**Use case:** Analyse FIX connectivity traffic without opening Wireshark's graphical interface.

```
tshark -i any -f "tcp port 9876"
```

Example output:

```
1  0.000000  10.10.1.20 → 10.10.1.10 TCP  SYN
2  0.001200  10.10.1.10 → 10.10.1.20 TCP  SYN, ACK
3  0.002100  10.10.1.20 → 10.10.1.10 TCP  ACK
```

Meaning: The TCP connection was successfully established.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>5. DNS and hostname resolution</b></summary>

<dl><dd>
<br>

<details>
<summary><b>5.1 <code>nslookup</code> – Resolve hostname to IP</b></summary>

<dl><dd>
<br>

**Use case:** A FIX session is configured with a counterparty hostname. Check which IP it resolves to.

```
nslookup fix.counterparty.com
```

**Possible output 1: Successful resolution**

```
Name:    fix.counterparty.com
Address: 10.10.1.20
```

Meaning: Hostname resolved to the IP address.

**Possible output 2: DNS failure**

```
** server can't find fix.counterparty.com: NXDOMAIN
```

Meaning: DNS does not have a record for that hostname.

</dd></dl>

</details>

<details>
<summary><b>5.2 <code>dig</code> – Query DNS records</b></summary>

<dl><dd>
<br>

**Use case:** Investigate DNS resolution in more detail.

```
dig fix.counterparty.com
```

Example:

```
;; ANSWER SECTION:
fix.counterparty.com. 300 IN A 10.10.1.20
```

Meaning:

- `A`: IPv4 DNS record.
- `10.10.1.20`: Resolved IP.
- `300`: TTL in seconds.

Another useful command:

```
dig fix.counterparty.com +short
```

Output:

```
10.10.1.20
```

</dd></dl>

</details>

<details>
<summary><b>5.3 <code>host</code> – Simple hostname lookup</b></summary>

<dl><dd>
<br>

```
host fix.counterparty.com
```

Example:

```
fix.counterparty.com has address 10.10.1.20
```

Meaning: The hostname resolved successfully.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>6. Firewall and port checks</b></summary>

<dl><dd>
<br>

<details>
<summary><b>6.1 <code>iptables</code> – Inspect firewall rules</b></summary>

<dl><dd>
<br>

**Use case:** Check whether the Linux firewall allows inbound FIX traffic.

```
iptables -L -n -v
```

Example:

```
Chain INPUT (policy ACCEPT)
 pkts bytes target prot opt in out source       destination
  100  8000 ACCEPT tcp  --  *  *  10.10.1.20   0.0.0.0/0 tcp dpt:9876
```

Meaning: A rule allows TCP traffic from `10.10.1.20` to destination port `9876`.

Another possible output:

```
Chain INPUT (policy DROP)
```

Meaning: Traffic not explicitly allowed by the applicable rules may be dropped.

</dd></dl>

</details>

<details>
<summary><b>6.2 <code>firewall-cmd</code> – Inspect firewalld configuration</b></summary>

<dl><dd>
<br>

**Use case:** Check active firewall configuration.

```
firewall-cmd --list-all
```

Example:

```
public (active)
  interfaces: eth0
  services: ssh
  ports: 9876/tcp
```

Meaning: TCP port `9876` is allowed in this active zone.

Another output:

```
ports:
```

Meaning: No additional ports are explicitly listed in that zone. A service or other firewall rule may still allow the port.

</dd></dl>

</details>

<details>
<summary><b>6.3 <code>nft</code> – Inspect nftables rules</b></summary>

<dl><dd>
<br>

**Use case:** Check firewall rules on systems using nftables.

```
nft list ruleset
```

Example:

```
tcp dport 9876 accept
```

Meaning: A rule accepts TCP traffic destined for port `9876`.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>7. TLS connectivity testing</b></summary>

<dl><dd>
<br>

<details>
<summary><b>7.1 <code>openssl s_client</code> – Test TLS handshake</b></summary>

<dl><dd>
<br>

**Use case:** Our FIX session uses TLS. Verify whether the TLS handshake succeeds.

```
openssl s_client -connect 10.10.1.20:9876
```

**Possible output 1: Successful TLS handshake**

```
CONNECTED(00000003)
Protocol  : TLSv1.2
Cipher    : ECDHE-RSA-AES256-GCM-SHA384
Verify return code: 0 (ok)
```

Meaning:

- TLS connection established.
- TLS 1.2 negotiated.
- Certificate verification succeeded.

**Possible output 2: Certificate verification failure**

```
Verify return code: 20 (unable to get local issuer certificate)
```

Meaning: The certificate chain could not be verified using the available trust certificates.

**Possible output 3: Connection refused**

```
connect:errno=111
```

Meaning: TCP connection was refused before TLS negotiation could complete.

**Possible output 4: Hostname mismatch**

This may appear when hostname verification is enabled:

```
hostname mismatch
```

Meaning: The certificate identity does not match the hostname being verified.

For hostname verification:

```
openssl s_client \
-connect 10.10.1.20:9876 \
-servername fix.counterparty.com \
-verify_hostname fix.counterparty.com
```

</dd></dl>

</details>

<details>
<summary><b>7.2 <code>openssl x509</code> – Inspect certificate details</b></summary>

<dl><dd>
<br>

**Use case:** Check certificate expiry and subject details.

```
openssl x509 -in client.crt -noout -dates -subject
```

Example:

```
notBefore=Dec 01 00:00:00 2026 GMT
notAfter=Dec 01 00:00:00 2027 GMT
subject=CN=FIX-CLIENT
```

Meaning:

- `notBefore`: Certificate validity start.
- `notAfter`: Certificate expiry.
- `subject`: Certificate identity.

Check whether a certificate is expired:

```
openssl x509 -in client.crt -checkend 2592000 -noout
```

Possible output:

```
Certificate will not expire
```

Or:

```
Certificate will expire
```

The command checks whether the certificate expires within the next 30 days.

</dd></dl>

</details>

<br>

</dd></dl>

</details>

<details>
<summary><b>8. Quick reference – FIX troubleshooting scenarios</b></summary>

<dl><dd>
<br>

| Problem                          | Commands to run                   |
| -------------------------------- | --------------------------------- |
| Counterparty cannot connect      | `nc`, `ping`, `traceroute`        |
| FIX acceptor port not listening  | `ss`, `lsof`, `fuser`             |
| Packets not reaching server      | `tcpdump`                         |
| Wrong server IP                  | `ip addr`, `hostname -I`          |
| Routing issue                    | `ip route`, `traceroute`          |
| DNS issue                        | `nslookup`, `dig`, `host`         |
| Firewall blocking connection     | `iptables`, `firewall-cmd`, `nft` |
| TLS handshake failure            | `openssl s_client`                |
| Certificate expiry               | `openssl x509`                    |
| Identify established connections | `ss -tnp`, `netstat`              |

</dd></dl>

</details>

<details>
<summary><b>9. A practical troubleshooting exercise</b></summary>

<dl><dd>
<br>

**Scenario:** A counterparty reports that it cannot establish a FIX connection to our acceptor at `10.10.1.10:9876`.

Run the following commands:

```
# 1. Verify server IP
ip addr

# 2. Check whether FIX port is listening
ss -ltnp | grep 9876

# 3. Identify the process
lsof -i :9876

# 4. Check firewall configuration
iptables -L -n -v

# 5. Capture incoming packets
tcpdump -i any tcp port 9876

# 6. Check routing
ip route get 10.10.1.20
```

**Interpretation:**

| Observation                         | Likely investigation area                           |
| ----------------------------------- | --------------------------------------------------- |
| Port not listening                  | FIX acceptor process or configuration               |
| Port listening, no incoming packets | Network path, NAT, firewall or counterparty         |
| SYN received, no SYN-ACK            | Server firewall or TCP listener                     |
| TCP handshake succeeds, TLS fails   | Certificates, trust chain or TLS configuration      |
| TLS succeeds, FIX Logon fails       | FIX session configuration or Logon-level validation |

> **Important:** These outputs are examples, not an exhaustive list. Actual output varies by Linux distribution, network configuration, firewall implementation and tool version. Also, a firewall may be running outside the Linux server, such as on a network firewall or VPN gateway.

</dd></dl>

</details>

<details>
<summary><b>10. Linux commands for FIX engineers</b></summary>

<dl><dd>
<br>

Examples use these values:

- FIX log: `/var/log/fix/session.log`
- Application log: `/var/log/ra-hub/application.log`
- FIX configuration: `/opt/fix/config/`
- Remote server: `10.10.1.20`

<details>
<summary><b>10.1 File and directory management</b></summary>

<dl><dd>
<br>

| Command   | Purpose                                  | Example                          |
| --------- | ---------------------------------------- | -------------------------------- |
| `ls -ltr` | List files, oldest first                 | `ls -ltr /var/log/fix/`          |
| `ls -lh`  | Show human-readable file sizes           | `ls -lh`                         |
| `pwd`     | Show current directory                   | `pwd`                            |
| `cd`      | Change directory                         | `cd /var/log/fix/`               |
| `mkdir`   | Create directory                         | `mkdir backup`                   |
| `cp`      | Copy files                               | `cp session.log session.log.bak` |
| `mv`      | Move or rename files                     | `mv old.log new.log`             |
| `rm`      | Delete files                             | `rm old.log`                     |
| `touch`   | Create an empty file or update timestamp | `touch test.log`                 |
| `file`    | Identify file type                       | `file session.log`               |

</dd></dl>

</details>

<details>
<summary><b>10.2 Finding files and directories</b></summary>

<dl><dd>
<br>

| Command   | Purpose                                  | Example                             |
| --------- | ---------------------------------------- | ----------------------------------- |
| `find`    | Find files by name                       | `find /var/log -name "session.log"` |
| `find`    | Find all FIX logs                        | `find /var/log -name "*.log"`       |
| `find`    | Find files modified in last 24 hours     | `find /var/log -mtime -1`           |
| `find`    | Find files modified in last hour         | `find /var/log/fix -type f -mmin -60` |
| `find`    | Find files larger than 1 GB              | `find /var/log -size +1G`           |
| `locate`  | Quickly search filenames                 | `locate session.log`                |
| `which`   | Find executable location                 | `which java`                        |
| `whereis` | Find binary, source and manual locations | `whereis java`                      |

</dd></dl>

</details>

<details>
<summary><b>10.3 Searching FIX logs using grep</b></summary>

<dl><dd>
<br>

This is one of the most important command groups for FIX engineers.

| Command   | Purpose                        | Example                                           |
| --------- | ------------------------------ | ------------------------------------------------- |
| `grep`    | Search for text                | `grep "Reject" session.log`                       |
| `grep -i` | Case-insensitive search        | `grep -i "reject" session.log`                    |
| `grep -n` | Show line numbers              | `grep -n "Logout" session.log`                    |
| `grep -v` | Exclude matching lines         | `grep -v "Heartbeat" session.log`                 |
| `grep -c` | Count matching lines           | `grep -c "35=8" session.log`                      |
| `grep -o` | Print only matched text        | `grep -o "35=[^\|]*" session.log`                 |
| `grep -E` | Search using multiple patterns | `grep -E "Reject\|Logout\|Disconnect" session.log` |
| `grep -r` | Search recursively             | `grep -r "SenderCompID" /opt/fix/`                |
| `grep -A` | Show lines after match         | `grep -A 5 "ERROR" application.log`               |
| `grep -B` | Show lines before match        | `grep -B 5 "ERROR" application.log`               |
| `grep -C` | Show context around match      | `grep -C 5 "ERROR" application.log`               |

**Practical FIX examples**

Count Execution Reports:

```
grep -c "35=8" session.log
```

Find Logout messages:

```
grep "35=5" session.log
```

Find rejected orders:

```
grep "39=8" session.log
```

Find messages for a particular counterparty:

```
grep "TargetCompID=ABC" session.log
```

Count occurrences of each FIX message type:

```
grep -o "35=[^|]*" session.log | sort | uniq -c
```

Count New Order Single (`35=D`) and Order Cancel Request (`35=F`) messages:

```
grep -c "35=D" session.log
grep -c "35=F" session.log
```

> **Note:** The examples assume the log contains readable FIX tags, uses `|` as the field separator and has one FIX message per line. Actual FIX logs often use the SOH delimiter, which requires a different search pattern.

</dd></dl>

</details>

<details>
<summary><b>10.4 Reading and monitoring logs</b></summary>

<dl><dd>
<br>

| Command   | Purpose                                   | Example                       |
| --------- | ----------------------------------------- | ----------------------------- |
| `cat`     | Display complete file                     | `cat session.log`             |
| `less`    | Read large files page by page             | `less session.log`            |
| `head`    | Show first lines                          | `head -20 session.log`        |
| `tail`    | Show last lines                           | `tail -50 session.log`        |
| `tail -f` | Monitor log continuously                  | `tail -f session.log`         |
| `tail -F` | Follow log even after rotation/recreation | `tail -F session.log`         |
| `zcat`    | Read compressed log files                 | `zcat session.log.gz`         |
| `zgrep`   | Search compressed logs                    | `zgrep "35=5" session.log.gz` |

**Check live FIX traffic:**

```
tail -f /var/log/fix/session.log
```

**Monitor only rejected orders:**

```
tail -f session.log | grep "39=8"
```

</dd></dl>

</details>

<details>
<summary><b>10.5 File transfer between servers</b></summary>

<dl><dd>
<br>

| Command  | Purpose                          | Example                                          |
| -------- | -------------------------------- | ------------------------------------------------ |
| `scp`    | Copy file to another server      | `scp session.log user@10.10.1.20:/tmp/`          |
| `scp`    | Download file from remote server | `scp user@10.10.1.20:/var/log/fix/session.log .` |
| `scp -r` | Copy directory recursively       | `scp -r config/ user@10.10.1.20:/tmp/`           |
| `rsync`  | Efficient file synchronisation   | `rsync -av session.log user@10.10.1.20:/tmp/`    |
| `sftp`   | Interactive file transfer        | `sftp user@10.10.1.20`                           |

Example: download a FIX log from another server to your current directory:

```
scp rapid@10.10.1.20:/var/log/fix/session.log .
```

</dd></dl>

</details>

<details>
<summary><b>10.6 Disk space and storage</b></summary>

<dl><dd>
<br>

| Command               | Purpose                       | Example                                |
| --------------------- | ----------------------------- | -------------------------------------- |
| `df -h`               | Check filesystem disk space   | `df -h`                                |
| `du -sh`              | Check directory size          | `du -sh /var/log/fix/`                 |
| `du -h --max-depth=1` | Check sizes of subdirectories | `du -h --max-depth=1 /var/log/`        |
| `ls -lh`              | Check individual file sizes   | `ls -lh`                               |
| `find`                | Find large files              | `find / -type f -size +1G 2>/dev/null` |
| `df -i`               | Check inode usage             | `df -i`                                |

Example: identify which log directory is consuming the most space:

```
du -h --max-depth=1 /var/log/
```

</dd></dl>

</details>

<details>
<summary><b>10.7 Process and service monitoring</b></summary>

<dl><dd>
<br>

| Command            | Purpose                      | Example                   |
| ------------------ | ---------------------------- | ------------------------- |
| `ps -ef`           | List running processes       | `ps -ef`                  |
| `ps aux`           | Detailed process information | `ps aux`                  |
| `top`              | Live CPU and memory usage    | `top`                     |
| `htop`             | Interactive process monitor  | `htop`                    |
| `pgrep`            | Find process by name         | `pgrep -af java`          |
| `kill`             | Send signal to process       | `kill 1234`               |
| `kill -9`          | Forcefully terminate process | `kill -9 1234`            |
| `systemctl status` | Check service status         | `systemctl status ra-hub` |
| `journalctl`       | Read systemd service logs    | `journalctl -u ra-hub`    |

</dd></dl>

</details>

<details>
<summary><b>10.8 Active connections and session checks</b></summary>

<dl><dd>
<br>

| Command                    | Purpose                          | Example                    |
| -------------------------- | -------------------------------- | -------------------------- |
| `ss -ltnp`                 | Show listening TCP ports         | `ss -ltnp`                 |
| `ss -tnp`                  | Show TCP connections             | `ss -tnp`                  |
| `ss -tn state established` | Show established TCP connections | `ss -tn state established` |
| `lsof -i :9876`            | Find process using a port        | `lsof -i :9876`            |
| `netstat -an`              | Display network connections      | `netstat -an`              |

Example: check whether a FIX connection is established on port 9876:

```
ss -tnp | grep 9876
```

Example: find which process is listening on the FIX port:

```
sudo ss -ltnp | grep 9876
```

</dd></dl>

</details>

<details>
<summary><b>10.9 System information and permissions</b></summary>

<dl><dd>
<br>

| Command       | Purpose                          | Example                         |
| ------------- | -------------------------------- | ------------------------------- |
| `hostname`    | Show server hostname             | `hostname`                      |
| `uptime`      | Show system uptime and load      | `uptime`                        |
| `free -h`     | Check memory usage               | `free -h`                       |
| `date`        | Check server date/time           | `date`                          |
| `timedatectl` | Check timezone and time sync     | `timedatectl`                   |
| `who`         | Show logged-in users             | `who`                           |
| `chmod`       | Change file permissions          | `chmod 640 session.log`         |
| `chown`       | Change file ownership            | `chown rapid:rapid session.log` |
| `sudo`        | Execute with elevated privileges | `sudo systemctl status ra-hub`  |

</dd></dl>

</details>

<details>
<summary><b>10.10 Text processing: awk, sed, cut, sort and uniq</b></summary>

<dl><dd>
<br>

These are especially useful when analysing large FIX logs.

| Command   | Purpose                        | Example                              |
| --------- | ------------------------------ | ------------------------------------ |
| `awk`     | Extract columns or fields      | `awk '{print $1}' session.log`       |
| `sed`     | Replace text                   | `sed 's/ERROR/WARNING/g' app.log`    |
| `cut`     | Extract delimited fields       | `cut -d'\|' -f1,2 session.log`       |
| `sort`    | Sort output                    | `sort messages.txt`                  |
| `uniq`    | Remove consecutive duplicates  | `sort messages.txt \| uniq`          |
| `uniq -c` | Count repeated values          | `sort messages.txt \| uniq -c`       |
| `wc -l`   | Count lines                    | `wc -l session.log`                  |
| `tr`      | Translate or remove characters | `tr -d '\r' < session.log`           |

</dd></dl>

</details>

<details>
<summary><b>10.11 Archive and compression commands</b></summary>

<dl><dd>
<br>

| Command     | Purpose                    | Example                       |
| ----------- | -------------------------- | ----------------------------- |
| `tar -cvf`  | Create archive             | `tar -cvf logs.tar logs/`     |
| `tar -xvf`  | Extract archive            | `tar -xvf logs.tar`           |
| `tar -czvf` | Create compressed archive  | `tar -czvf logs.tar.gz logs/` |
| `tar -xzvf` | Extract compressed archive | `tar -xzvf logs.tar.gz`       |
| `gzip`      | Compress file              | `gzip session.log`            |
| `gunzip`    | Decompress file            | `gunzip session.log.gz`       |

</dd></dl>

</details>

</dd></dl>

</details>
