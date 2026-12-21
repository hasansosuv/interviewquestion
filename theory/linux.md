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
