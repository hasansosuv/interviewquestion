# Linux Theory

> **Interactive version:** open [linux-academy.html](../linux-academy.html) → Linux → *Theory*. There, every topic links both ways to the related commands, key terms show hover previews, and every question is also a flashcard in **Review** (spaced repetition). Press **⌘K / Ctrl K** to search everything.

---

## Networking

<details>
<summary><b>Routing basics</b>: how a Linux server decides where to send each packet</summary>

<dl><dd>
<br>

**Related commands:** [ip route](../RA-linux-networking.md) · ip addr · ip link · ping · traceroute

<details>
<summary><b>Q1. Who creates the routing table?</b></summary>

<dl><dd>

The **operating system** (Linux, Windows, macOS) maintains the routing table. It gets routes from several sources:

- **DHCP:** your Wi-Fi router hands out a default gateway and network settings.
- **VPN software:** OpenVPN adds routes when the VPN connects.
- **Network administrator:** configures static routes by hand (on a real server these show as `proto static`).
- **Operating system:** adds a route for every directly connected network automatically (shown as `proto kernel`).

Inspect it:

```
ip route
```
</dd></dl>
</details>

<details>
<summary><b>Q2. What does "where to send traffic" mean?</b></summary>

<dl><dd>

You type `www.facebook.com`. DNS first turns the name into an IP:

```
www.facebook.com → 157.240.x.x   (illustrative)
```

Now the computer asks: **which network path do I use to reach this IP?** It checks the routing table.

The table has no entries for Facebook, Google or YouTube. It holds rules for **destination IP ranges**:

| Route | Matches | Sent |
|---|---|---|
| A | Office subnet | via VPN |
| B | Everything else | via Wi-Fi gateway |

The OS picks the **most specific** matching route (the longest prefix).

> "Where" means **which next hop / interface** to use, not which website you visit.
</dd></dl>
</details>

<details>
<summary><b>Q3. What is a gateway?</b></summary>

<dl><dd>

A gateway is a device that **forwards traffic from one network to another**: the exit point from your current network.

```
Laptop 192.168.1.10 ──▶ Router 192.168.1.1 ──▶ Internet
                          (gateway)
```

To reach anything outside its own network, the laptop sends the packets to the router, and the router passes them on.

> On our FIX server: `default via 10.10.1.1 dev eth0`. **10.10.1.1** is the gateway that carries traffic to the counterparty.
</dd></dl>
</details>

<details>
<summary><b>Q4. Can we have multiple gateways?</b></summary>

<dl><dd>

**Yes.** A machine can have several gateways (next hops):

| Gateway | Purpose |
|---|---|
| `192.168.1.1` | Wi-Fi router |
| `10.8.0.1` | VPN gateway |

- **Default gateway:** used when no more specific route matches (`default via …`).
- **Specific route gateway:** used for one particular destination network (`10.0.0.0/16 via …`).

Many paths are fine, but normally there is **one preferred default route** per routing table. If it's missing, only local subnets can be reached.
</dd></dl>
</details>

<details>
<summary><b>Q5. What exactly is a subnet?</b></summary>

<dl><dd>

An office might own one large network:

```
10.0.0.0/16
```

The administrator divides it into smaller networks called **subnets**:

| Subnet | Purpose |
|---|---|
| `10.0.1.0/24` | Application servers |
| `10.0.2.0/24` | Database servers |
| `10.0.3.0/24` | LXC servers |

Each subnet is one IP range. **A subnet is a smaller network inside a larger IP network.** The division is logical, not necessarily physical.

> Ours is `10.10.1.0/28`: 16 addresses (.0–.15). The counterparty, 10.10.1.20, is outside it, so it's reached **via the gateway**.
</dd></dl>
</details>

<details>
<summary><b>Q6. Putting it together: the OpenVPN problem</b></summary>

<dl><dd>

Suppose the LXC server is `10.0.3.50`, office Wi-Fi is `192.168.1.0/24` and the VPN interface is `tun0`:

```
default via 192.168.1.1 dev wlan0
10.0.0.0/16 dev tun0
```

1. Internet traffic goes through the Wi-Fi router.
2. Traffic for `10.0.0.0/16` goes through the VPN.

For `10.0.3.50`, Linux picks the more specific `tun0` route.

> When office Wi-Fi and a mobile hotspot behave differently, compare their routing tables. The VPN can show **connected** while the route to the LXC network is **missing**. Check with `ip route get 10.0.3.50`.
</dd></dl>
</details>

<details>
<summary><b>Quick check</b></summary>

<dl><dd>

- **What does the `/28` in `10.10.1.0/28` mean?** The first 28 bits are the network part, leaving 4 bits for hosts: 16 addresses, 10.10.1.0 to 10.10.1.15.
- **How do you see which route Linux will use for one destination?** `ip route get 10.10.1.20` shows the gateway (`via`), the interface (`dev`) and the source IP (`src`).
- **`ip route` looks fine but the counterparty is still unreachable. Why?** `ip route` only shows what Linux *intends*. The gateway may not forward the packet, a firewall may drop it, or the far end may be down. Continue with `ping`, `traceroute` and `nc`.
</dd></dl>
</details>

</dd></dl>
</details>

---

## Services & processes

<details>
<summary><b>systemd</b>: the Linux system and service manager (PID 1)</summary>

<dl><dd>
<br>

**Related commands:** [systemctl](../RA-linux-commands.md) (manage services) · [journalctl](../RA-linux-commands.md) (view logs) · ps · kill · mount

<details>
<summary><b>What is systemd?</b></summary>

<dl><dd>

**systemd** is the Linux **system and service manager**. It is the first process Linux starts during boot, and it manages system startup, background services and their whole lifecycle.

**Use case:** start the **RA Hub** service automatically when the Linux server boots, and restart it if it crashes.

- `systemctl`: manage systemd services (start, stop, status, enable).
- `journalctl`: view the logs systemd collects.

> systemd is not just a service starter. It manages the **lifecycle, dependencies, startup ordering, scheduling and monitoring** of Linux system resources.
</dd></dl>
</details>

<details>
<summary><b>1. PID 1: why is systemd the first process?</b></summary>

<dl><dd>

When Linux boots, the kernel starts systemd as the **first userspace process**. It has **PID 1** and starts every other system process.

```
$ ps -p 1 -o pid,comm,args
  PID COMMAND         COMMAND
    1 systemd         /sbin/init splash
```

PID **1** is `systemd` (`/sbin/init` is a link to systemd on most distributions). Every service, RA Hub included, is a child or descendant of PID 1.

> If PID 1 dies, the kernel panics and the whole machine goes down. It's the one process you never kill.
</dd></dl>
</details>

<details>
<summary><b>2. Units: what does systemd manage?</b></summary>

<dl><dd>

A **unit** is a resource managed by systemd. The file extension tells you its type:

| Unit | Purpose | Example |
|---|---|---|
| `.service` | Manage services | `ra-hub.service`, `nginx.service` |
| `.timer` | Schedule tasks | `logrotate.timer` |
| `.socket` | Manage network or IPC sockets | `sshd.socket` |
| `.mount` | Manage mount points | `data.mount` for `/data` |
| `.target` | Group units for a particular system state | `multi-user.target` |
| `.path` | Monitor filesystem paths | Watch a drop folder for new files |

```
$ systemctl list-units --type=service --state=running
UNIT               LOAD   ACTIVE SUB     DESCRIPTION
cron.service       loaded active running Regular background program processing
ra-hub.service     loaded active running RA Hub FIX engine
sshd.service       loaded active running OpenSSH server daemon
```

> `systemctl status ra-hub` is short for `ra-hub.service`: systemd assumes `.service`.
</dd></dl>
</details>

<details>
<summary><b>3. Service lifecycle: start vs enable</b></summary>

<dl><dd>

```
systemctl start nginx      # start now
systemctl stop nginx       # stop now
systemctl restart nginx    # stop + start
systemctl status nginx     # is it running? recent logs
systemctl enable nginx     # start automatically at boot
systemctl disable nginx    # don't start at boot
```

| Command | Now | After reboot |
|---|---|---|
| `start` | ✅ running | ❌ not started |
| `enable` | ❌ unchanged | ✅ started |
| `enable --now` | ✅ running | ✅ started |

**Example: the classic mistake**

```
$ systemctl start ra-hub          # works today...
$ sudo reboot
$ systemctl status ra-hub
○ ra-hub.service - RA Hub FIX engine
     Loaded: loaded (/etc/systemd/system/ra-hub.service; disabled)
     Active: inactive (dead)
```

It was started but never **enabled**, so after the reboot nothing logs on to the counterparty. Fix: `systemctl enable --now ra-hub`.
</dd></dl>
</details>

<details>
<summary><b>4. Service configuration files (.service)</b></summary>

<dl><dd>

Example: `/etc/systemd/system/myapp.service`

```ini
[Unit]
Description=My Node Application
After=network.target

[Service]
Type=simple
User=rapid
WorkingDirectory=/opt/myapp
ExecStart=/usr/bin/node server.js
Restart=always

[Install]
WantedBy=multi-user.target
```

| Line | Meaning |
|---|---|
| `User=rapid` | Which user runs the application |
| `WorkingDirectory=/opt/myapp` | Where the application is located |
| `ExecStart=…` | Which command starts it |
| `Restart=always` | Restart it after a failure |
| `After=network.target` | Start only once networking is up |
| `WantedBy=multi-user.target` | What `enable` hooks it into: normal boot |

> After creating or editing a unit file, run `systemctl daemon-reload` so systemd re-reads it.
</dd></dl>
</details>

<details>
<summary><b>5. Service logs: journald and journalctl</b></summary>

<dl><dd>

systemd has its own logging system, **journald**. Everything a service prints to stdout or stderr is collected there:

```
journalctl -u myapp                 # all logs for the unit
journalctl -u myapp -f              # follow live (like tail -f)
journalctl -u myapp -n 100          # last 100 lines
journalctl -u myapp --since today   # today only
```

```
$ journalctl -u ra-hub -n 3
Dec 21 07:00:01 fix01 systemd[1]: Started ra-hub.service - RA Hub FIX engine.
Dec 21 07:00:04 fix01 ra-hub[1234]: Session CLIENT1 connecting to 10.10.1.20:9876
Dec 21 07:00:05 fix01 ra-hub[1234]: Logon (35=A) accepted
```

Lines from `systemd[1]` are PID 1 reporting what **it** did; lines from `ra-hub[1234]` are the application's own output.
</dd></dl>
</details>

<details>
<summary><b>6. Dependencies and startup order: After= vs Requires=</b></summary>

<dl><dd>

```ini
After=network.target
Requires=postgresql.service
```

| Directive | Controls | Meaning |
|---|---|---|
| `After=` | **Ordering** | "If both start, start me after it" |
| `Requires=` | **Dependency** | "Start it with me; if it fails or stops, stop me too" |

They are **not the same thing**. `Requires=` alone starts both **at the same time**. To wait for the database, use both:

```ini
Requires=postgresql.service
After=postgresql.service
```

> RA Hub stores sequence numbers in PostgreSQL. With only `Requires=`, RA Hub may start before the database is ready and fail its first connect.
</dd></dl>
</details>

<details>
<summary><b>7. systemd timers: scheduled tasks</b></summary>

<dl><dd>

Timers run tasks at scheduled intervals, **similar to cron**: scheduled backups, health checks, maintenance.

```
$ systemctl list-timers
NEXT                        LEFT     LAST                        PASSED  UNIT                   ACTIVATES
Mon 2026-12-21 23:00:00 UTC 3h left  Sun 2026-12-20 23:00:00 UTC 21h ago fix-logs-archive.timer fix-logs-archive.service
Tue 2026-12-22 00:00:00 UTC 4h left  Mon 2026-12-21 00:00:00 UTC 20h ago logrotate.timer        logrotate.service
```

**Example: archive FIX logs every night at 23:00**

```ini
# /etc/systemd/system/fix-logs-archive.timer
[Timer]
OnCalendar=*-*-* 23:00:00
Persistent=true

[Install]
WantedBy=timers.target
```

A timer **activates the service of the same name** (`fix-logs-archive.service`), which does the work. Enable the timer, not the service: `systemctl enable --now fix-logs-archive.timer`.

> Advantage over cron: every run is logged in the journal, and `Persistent=true` catches up on a run missed while the server was off.
</dd></dl>
</details>

<details>
<summary><b>Practical commands to remember</b></summary>

<dl><dd>

| Command | Purpose |
|---|---|
| `systemctl status nginx` | Check service status |
| `systemctl list-units --type=service` | List loaded services |
| `systemctl list-unit-files` | List installed unit files (and enabled/disabled) |
| `systemctl daemon-reload` | Reload unit configurations |
| `systemctl enable nginx` | Enable startup at boot |
| `systemctl restart nginx` | Restart service |
| `journalctl -u nginx -f` | Follow service logs |
| `systemctl list-timers` | List scheduled timers |
</dd></dl>
</details>

<details>
<summary><b>Worked example: run RA Hub as a systemd service</b></summary>

<dl><dd>

**Step 1: write the unit file**

```ini
# /etc/systemd/system/ra-hub.service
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
WantedBy=multi-user.target
```

**Step 2: load it, start it now and at every boot**

```
sudo systemctl daemon-reload
sudo systemctl enable --now ra-hub
```

**Step 3: check it**

```
$ systemctl status ra-hub
● ra-hub.service - RA Hub FIX engine
     Loaded: loaded (/etc/systemd/system/ra-hub.service; enabled)
     Active: active (running) since Mon 2026-12-21 07:00:01 UTC; 2h ago
   Main PID: 1234 (java)
$ journalctl -u ra-hub -f
```

**What happens when it crashes**

```
$ sudo kill -9 1234
$ journalctl -u ra-hub -n 3
fix01 systemd[1]: ra-hub.service: Main process exited, code=killed, status=9/KILL
fix01 systemd[1]: ra-hub.service: Scheduled restart job, restart counter is at 1.
fix01 systemd[1]: Started ra-hub.service - RA Hub FIX engine.
```

> `Restart=on-failure` brought it back after 10 seconds. A clean `systemctl stop ra-hub` is **not** a failure, so it stays stopped: that's how you take it down on purpose.
</dd></dl>
</details>

<details>
<summary><b>Quick check</b></summary>

<dl><dd>

- **`start` vs `enable`?** `start` runs it now; `enable` starts it at boot; `enable --now` does both.
- **Edited the unit file but nothing changed?** `sudo systemctl daemon-reload` then `sudo systemctl restart ra-hub`.
- **Follow RA Hub's logs live?** `journalctl -u ra-hub -f`.
- **`After=` vs `Requires=`?** `After=` only orders; `Requires=` pulls the unit in but starts both in parallel. Use both to wait for a dependency.
- **After a reboot RA Hub is `inactive (dead)` and `disabled`. Fix?** `systemctl enable --now ra-hub`.
- **Which process has PID 1?** systemd.
- **Which unit type runs a nightly cleanup?** `.timer`.
- **Where does a service's stdout/stderr go?** The journal (journald); read it with `journalctl -u <unit>`.
</dd></dl>
</details>

</dd></dl>
</details>
