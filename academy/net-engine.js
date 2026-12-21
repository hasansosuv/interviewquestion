/* Network command engine: a simulated FIX network with selectable incidents, and a factory
   (netCommand) that turns a data definition into a full Learn / Lab / Practice / Reference module. */

/* ======================= the simulated network ======================= */
const NETDEFS = {};   // id -> definition, filled by netCommand()
const NET = {
  me: "10.10.1.10", cp: "10.10.1.20", fqdn: "fix.counterparty.com", gw: "10.10.1.1", vpn: "192.168.1.1",
  host: "prod-fix01", port: 9876, docker: "172.17.0.1", admin: "10.10.5.5",
};

const SCENARIOS = [
  { id: "ok",            label: "Everything is working",                       desc: "A normal day: both FIX engines are up, and the network and firewalls allow the traffic." },
  { id: "remote-down",   label: "Counterparty's FIX engine is stopped",        desc: "Their server is up, but nothing is listening on their port 9876." },
  { id: "host-down",     label: "Counterparty's server is offline",            desc: "Their server is switched off or disconnected from the network." },
  { id: "net-fw",        label: "A network firewall drops FIX traffic",        desc: "A firewall or VPN between us silently drops TCP traffic. Ping (ICMP) still gets through." },
  { id: "no-route",      label: "Our server has no route to the counterparty", desc: "Our default route is missing, for example after a bad network change." },
  { id: "link-down",     label: "Our network link is down",                    desc: "eth0 has no carrier: a cable, switch port or virtual NIC problem." },
  { id: "dns-fail",      label: "Counterparty hostname doesn't resolve",       desc: "DNS has no record for fix.counterparty.com." },
  { id: "acc-down",      label: "Our FIX acceptor is not running",             desc: "Nothing is listening on our port 9876." },
  { id: "acc-local",     label: "Our acceptor listens on localhost only",      desc: "The acceptor is bound to 127.0.0.1, so other servers cannot reach it." },
  { id: "local-fw",      label: "Our server's firewall blocks port 9876",      desc: "The Linux firewall on our server has no rule allowing port 9876." },
  { id: "tls-chain",     label: "Counterparty certificate can't be verified",  desc: "Our trust store is missing the CA that signed their certificate." },
  { id: "cert-expired",  label: "Counterparty certificate has expired",        desc: "Their TLS certificate's expiry date has passed." },
  { id: "name-mismatch", label: "Certificate name doesn't match the hostname", desc: "Their certificate was issued for a different name." },
  { id: "cert-soon",     label: "Our client certificate expires in 2 weeks",   desc: "Still valid today, but renewal is due." },
];
const scenItems = ids => SCENARIOS.filter(s => !ids || ids.includes(s.id)).map(s => ({ value: s.id, label: s.label, desc: s.desc }));
const scenLabel = id => SCENARIOS.find(s => s.id === id).label;
/* a command can bring its own situations (def.situations); network commands use SCENARIOS */
const sitsOf = def => def.situations || SCENARIOS;
const sitItems = (def, ids) => sitsOf(def).filter(s => !ids || ids.includes(s.id)).map(s => ({ value: s.id, label: s.label, desc: s.desc }));
const sitLabel = (def, id) => (sitsOf(def).find(s => s.id === id) || { label: id }).label;
/* terminal text: the FIX field separator SOH (\x01) is shown as a dim ^A */
const termHtml = t => esc(t).replace(/\x01/g, '<span class="soh">^A</span>');

/* result of a TCP connection attempt from our server */
function tcpTo(host, port, sc) {
  port = Number(port);
  if (host === NET.fqdn && sc === "dns-fail") return "dns";
  if (host === NET.me || host === "127.0.0.1" || host === "localhost") {
    if (port === NET.port) {
      if (sc === "acc-down") return "refused";
      if (sc === "acc-local") return host === NET.me ? "refused" : "ok";
      return "ok";
    }
    return port === 22 ? "ok" : "refused";
  }
  if (sc === "link-down") return "nohost";
  if (sc === "no-route") return "unreach";
  if (sc === "host-down" || sc === "net-fw") return "timeout";
  if (port === NET.port) return sc === "remote-down" ? "refused" : "ok";
  return port === 22 ? "ok" : "refused";
}
/* result of a ping from our server */
function icmpTo(host, sc) {
  if (host === NET.fqdn && sc === "dns-fail") return "dns";
  if (host === NET.me || host === "127.0.0.1") return "ok";
  if (sc === "link-down") return "nohost";
  if (sc === "no-route" && host !== NET.gw) return "unreach";
  if (sc === "host-down" && host !== NET.gw) return "timeout";
  return "ok";
}
const ipOf = host => host === NET.fqdn ? NET.cp : host;

/* sockets on our server */
function sockets(sc) {
  const s = [
    { proto: "tcp", state: "LISTEN", local: "0.0.0.0:22", peer: "0.0.0.0:*", proc: "sshd", pid: 812, user: "root", rq: 0, sq: 128 },
    { proto: "udp", state: "UNCONN", local: "127.0.0.53%lo:53", peer: "0.0.0.0:*", proc: "systemd-resolve", pid: 640, user: "systemd-resolve", rq: 0, sq: 0 },
  ];
  if (sc !== "acc-down") s.push({ proto: "tcp", state: "LISTEN", local: (sc === "acc-local" ? "127.0.0.1" : "0.0.0.0") + ":9876", peer: "0.0.0.0:*", proc: "java", pid: 1234, user: "fix", rq: 0, sq: 50 });
  if (["ok", "dns-fail", "cert-soon", "tls-chain", "cert-expired", "name-mismatch"].includes(sc))
    s.push({ proto: "tcp", state: "ESTAB", local: `${NET.me}:9876`, peer: `${NET.cp}:50000`, proc: "java", pid: 1234, user: "fix", rq: 0, sq: 0 });
  if (sc !== "link-down") s.push({ proto: "tcp", state: "ESTAB", local: `${NET.me}:22`, peer: `${NET.admin}:61022`, proc: "sshd", pid: 2210, user: "root", rq: 0, sq: 36 });
  return s;
}

/* packets seen on our server when the counterparty tries to connect to our acceptor */
function inboundPackets(sc) {
  if (["net-fw", "host-down", "link-down", "no-route", "remote-down"].includes(sc)) return [];
  const IN = "in", OUT = "out";
  if (sc === "acc-down" || sc === "acc-local")
    return [{ t: "10:00:01.000100", d: IN, f: "S", seq: "seq 1847261", len: 0 }, { t: "10:00:01.000152", d: OUT, f: "R.", seq: "seq 0, ack 1847262", len: 0 },
            { t: "10:00:02.001200", d: IN, f: "S", seq: "seq 2210457", len: 0 }, { t: "10:00:02.001251", d: OUT, f: "R.", seq: "seq 0, ack 2210458", len: 0 }];
  if (sc === "local-fw")
    return [{ t: "10:00:01.000100", d: IN, f: "S", seq: "seq 1847261", len: 0 }, { t: "10:00:02.010300", d: IN, f: "S", seq: "seq 1847261", len: 0, retr: true },
            { t: "10:00:04.030100", d: IN, f: "S", seq: "seq 1847261", len: 0, retr: true }, { t: "10:00:08.070400", d: IN, f: "S", seq: "seq 1847261", len: 0, retr: true }];
  return [{ t: "10:00:01.000100", d: IN, f: "S", seq: "seq 1847261", len: 0 }, { t: "10:00:01.000160", d: OUT, f: "S.", seq: "seq 99120, ack 1847262", len: 0 },
          { t: "10:00:01.002210", d: IN, f: ".", seq: "ack 1", len: 0 }, { t: "10:00:01.004500", d: IN, f: "P.", seq: "seq 1:99, ack 1", len: 98, fix: "Logon" },
          { t: "10:00:01.006020", d: OUT, f: "P.", seq: "seq 1:99, ack 99", len: 98, fix: "Logon" }, { t: "10:00:01.008110", d: IN, f: ".", seq: "ack 99", len: 0 }];
}

/* ======================= builder ======================= */
function NetBuilder(el, def, init, opts = {}) {
  let st = clone(init);
  const left = h("div", { class: "card" }), cmdCard = h("div", { class: "card" }), partsCard = h("div", { class: "card" }), outCard = h("div", { class: "card" });
  el.innerHTML = "";
  el.append(h("div", { class: "grid" }, left, h("div", {}, cmdCard, partsCard, outCard)));
  const changed = () => opts.onChange && opts.onChange(clone(st));

  function draw() {
    left.innerHTML = "";
    left.append(h("h2", {}, "Build your command"));
    let n = 0;
    def.controls.forEach(c => {
      if (c.when && !c.when(st)) return;
      if (c.kind === "toggle") {
        const cb = h("input", { type: "checkbox" }); cb.checked = !!st[c.k];
        cb.onchange = () => { st[c.k] = cb.checked; changed(); draw(); };
        const lab = tipOn(h("label", { class: "toggle" }, cb, h("code", {}, c.flag), h("span", {}, c.label)), `<code>${esc(c.flag)}</code>: ${c.desc}`, "right");
        if (!left.querySelector(".toggles")) { left.append(h("div", { class: "q" }, `${++n}. ${def.toggleQ || "Which options do you want?"}`)); left.append(h("div", { class: "toggles" })); }
        left.querySelector(".toggles").append(lab);
      } else {
        left.append(h("div", { class: "q" }, `${++n}. ${c.q}`, c.tech ? h("small", {}, `(${c.tech})`) : null));
        left.append(dropdown(c.choices, st[c.k], v => { st[c.k] = v; changed(); draw(); }, { mono: c.mono !== false }));
      }
    });
    if ((opts.scenarios || []).length !== 1) left.append(h("div", { class: "scen" },
      h("div", { class: "q" }, def.situationQ || "What is happening on the network?", h("small", {}, "(simulation)")),
      dropdown(sitItems(def, opts.scenarios || null), st.sc, v => { st.sc = v; changed(); update(); }, { mono: false }),
      h("div", { class: "help" }, def.situationHelp || "Pick a situation to see how the output changes. On a real server you don't choose this: the output tells you.")));
    update();
  }

  function update() {
    const tokens = def.build(st), text = tokens.map(t => t.t).join(" ");
    const res = def.run(st, st.sc);
    const line = h("code", { class: "cmd-line" }), prompt = def.prompt ? def.prompt(st) : `fix@${NET.host}:~$`;
    tokens.forEach((x, i) => { line.append(tipOn(h("span", { class: "c-" + (x.cat || "test") }, x.t), x.plain)); if (i < tokens.length - 1) line.append(" "); });
    const copy = h("button", { class: "btn primary" }, "Copy"); copy.onclick = () => copyText(text, copy);
    const safety = typeof def.safety === "function" ? def.safety(st) : (def.safety || "safe");
    cmdCard.innerHTML = "";
    cmdCard.append(h("h2", {}, "Your command"), h("div", { class: "cmdbox" }, line, copy),
      h("div", { class: "cmd-meta" }, safetyBadge(safety), def.root && def.root(st) ? tipOn(h("span", { class: "badge" }, "needs sudo"), "Run with <code>sudo</code> (root privileges), or you will get a permission error or incomplete output.") : null,
        h("span", { class: "explain", style: "margin:0" }, def.say ? def.say(st) : "")));
    partsCard.innerHTML = "";
    partsCard.append(h("h2", {}, "Understand your command"),
      h("table", { class: "parts" }, tokens.map(x => h("tr", {}, h("td", {}, h("code", { class: "c-" + (x.cat || "test") }, x.t)), h("td", { html: x.plain })))));
    outCard.innerHTML = "";
    outCard.append(h("h2", {}, "Example results"),
      h("pre", { class: "term", html: `<span class="prompt">${esc(prompt)}</span> ${esc(text)}\n${res.out ? termHtml(res.out) : '<span class="dim">(no output)</span>'}` }),
      res.meaning ? h("div", { class: "meaning" }, h("b", {}, "What this tells you: "), h("span", { html: res.meaning })) : null,
      h("div", { class: "disclaimer" }, def.note ? def.note(st) : `Simulated: ${scenLabel(st.sc)}. Our server ${NET.host} = ${NET.me}, counterparty = ${NET.cp} (${NET.fqdn}), FIX port ${NET.port}.`));
  }
  draw();
  return { getState: () => clone(st), setState: s => { st = clone(s); draw(); } };
}

/* group scenarios by identical output: each group is one thing the output can tell you */
function outputGroups(def, st, ids) {
  const groups = [];
  (ids || def.scenarios).forEach(sc => {
    const r = def.run({ ...st, sc }, sc);
    const g = groups.find(x => x.out === r.out);
    if (g) g.sc.push(sc); else groups.push({ out: r.out, meaning: r.meaning, sc: [sc] });
  });
  return groups;
}
function autoMcq(def, st, groups, gi) {
  const strip0 = s => s.replace(/<[^>]+>/g, "");
  const seen = new Set([strip0(groups[gi].meaning)]);
  const others = groups.filter((g, i) => i !== gi && !seen.has(strip0(g.meaning)) && seen.add(strip0(g.meaning))).slice(0, 3);
  const opts = [groups[gi], ...others];
  const order = opts.map((g, i) => [i, (g.out.length * 7 + i * 13) % 11]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  const strip = s => s.replace(/<[^>]+>/g, "");
  return { q: "What does this output tell you?", options: order.map(i => strip(opts[i].meaning)), answer: order.indexOf(0), why: groups[gi].meaning };
}

/* ======================= module factory ======================= */
function netCommand(def) {
  const id = def.id;
  NETDEFS[id] = def;
  def.scenarios = def.scenarios || sitsOf(def).map(s => s.id);
  const base = def.scenarios[0];
  const defaults = { sc: base, ...def.defaults };
  const SL = sc => sitLabel(def, sc), builds = def.challenges || [];
  const readState = { ...defaults, ...(def.readState || {}) };
  const groups = def.autoRead === false ? [] : outputGroups(def, readState);
  // lessons: hand-written ones, then an automatic "Reading the output" lesson
  const lessons = [...def.lessons];
  if (groups.length > 1) {
    const gi = groups.findIndex(g => !g.sc.includes(base)) >= 0 ? groups.findIndex(g => !g.sc.includes(base)) : 0;
    lessons.push({ id: "read", level: "Beginner", title: "Reading the output", auto: true, preset: readState, mcqOut: groups[gi].out, mcq: autoMcq(def, readState, groups, gi) });
  }
  const challenges = groups.length > 1 ? groups.map((g, i) => ({ id: "g" + i, title: `Incident ${i + 1}`, level: g.sc.includes(base) ? "Beginner" : i % 2 ? "Intermediate" : "Advanced", g, mcq: autoMcq(def, readState, groups, i) })) : [];
  const cmdText = st => def.build(st).map(t => t.t).join(" ");

  function lessonBody(L) {
    if (L.auto && def.readExplain) return h("div", { class: "lesson-text", html: def.readExplain });
    if (!L.auto) return h("div", {}, h("div", { class: "lesson-text", html: L.explain }),
      L.example ? h("div", { class: "example" }, h("span", { class: "small" }, "Example"), h("code", { class: "ex-cmd" }, L.example.cmd), h("div", { class: "ex-why" }, L.example.why)) : null);
    return h("div", {}, h("div", { class: "lesson-text", html: `<p>The same command prints different things depending on what is happening ${def.situations ? "on the server" : "on the network"}. Learn to recognise each one. Here is <code>${esc(cmdText(readState))}</code> in different situations:</p>` }),
      h("div", { class: "outlist" }, groups.map(g => h("div", { class: "outitem" },
        h("div", { class: "small" }, g.sc.map(SL).join(" · ")),
        h("pre", { class: "term small-term", html: termHtml(g.out || "(no output)") }),
        h("div", { class: "ex-why", html: g.meaning })))));
  }

  function checkState(user, sol) {
    const wrong = Object.keys(sol).filter(k => k !== "sc" && (user[k] ?? false) !== sol[k]);
    if (!wrong.length) return { ok: true, html: `<b>Correct!</b> <code>${esc(cmdText(user))}</code>` };
    const names = wrong.map(k => { const c = def.controls.find(c => c.k === k); return c ? (c.kind === "toggle" ? `the <code>${esc(c.flag)}</code> option` : `"${esc(c.q)}"`) : k; });
    return { ok: false, html: `Not yet. Check ${names.join(" and ")}.` };
  }
  function taskBoxNet(ex, getState, onPass) {
    const fb = h("div", { class: "task-fb" });
    const show = (cls, html) => { fb.className = "task-fb " + cls; fb.innerHTML = html; };
    return h("div", {}, h("div", { class: "task-text", html: ex.task }),
      h("div", { class: "task-btns" },
        h("button", { class: "btn primary", onclick: () => { const r = checkState(getState(), ex.solution); show(r.ok ? "ok" : "bad", r.html); if (r.ok) onPass(); } }, "Check my command"),
        h("button", { class: "btn", onclick: () => show("hint", "<b>Hint:</b> " + ex.hint) }, "Hint"),
        h("button", { class: "btn", onclick: () => show("hint", `<b>Answer:</b> <code>${esc(cmdText({ ...defaults, ...ex.solution }))}</code>`) }, "Show answer")), fb);
  }

  function learn(c, sub) {
    const done = Progress.get(id, "lessons");
    const idx = Math.min(Math.max((parseInt(sub, 10) || 1) - 1, 0), lessons.length - 1);
    const L = lessons[idx];
    const count = () => Object.keys(Progress.get(id, "lessons")).length;
    const fill = h("div", { class: "bar-fill", style: `width:${count() / lessons.length * 100}%` });
    const countEl = h("span", { class: "muted" }, `${count()} / ${lessons.length} lessons complete`);
    const steps = lessons.map((l, i) => h("a", { class: "step" + (i === idx ? " cur" : "") + (done[l.id] ? " done" : ""), href: `#/${id}/learn/${i + 1}` }, h("span", { class: "step-n" }, done[l.id] ? "✓" : String(i + 1)), l.title));
    c.append(h("div", { class: "card" }, h("div", { class: "progress-top" }, h("b", {}, "Learning path"), countEl,
      h("button", { class: "link", onclick: () => { if (confirm(`Reset your ${def.name} progress?`)) { Progress.reset(id); route(); } } }, "Reset progress")),
      h("div", { class: "bar" }, fill), h("div", { class: "stepper" }, steps)));
    c.append(h("div", { class: "card" }, h("div", { class: "lesson-head" }, h("span", { class: "muted" }, `Lesson ${idx + 1} of ${lessons.length}`), levelBadge(L.level)),
      h("h2", { class: "lesson-title" }, L.title), lessonBody(L)));
    c.append(h("h3", { class: "section-h" }, "Try it"), h("p", { class: "section-p muted" }, "Change the options and the network situation, and watch the command and output update."));
    const bw = h("div"); c.append(bw);
    const b = NetBuilder(bw, def, { ...defaults, ...(L.preset || {}) }, { scenarios: def.scenarios });
    let taskOk = !L.exercise || !!done[L.id], quizOk = !!done[L.id];
    const status = h("div", { class: "lesson-status" });
    const refresh = () => {
      if (taskOk && quizOk) {
        if (!Progress.get(id, "lessons")[L.id]) { Progress.mark(id, "lessons", L.id); renderSidebar(id); }
        status.className = "lesson-status ok"; status.textContent = "Lesson complete.";
        steps[idx].classList.add("done"); steps[idx].firstChild.textContent = "✓";
        fill.style.width = `${count() / lessons.length * 100}%`; countEl.textContent = `${count()} / ${lessons.length} lessons complete`;
      } else status.textContent = "To complete this lesson: " + (L.exercise ? `${taskOk ? "✓" : "○"} solve the exercise   ` : "") + `${quizOk ? "✓" : "○"} answer the question`;
    };
    const quiz = h("div", { class: "card" }, h("h3", {}, "Check your understanding"),
      L.mcqOut != null ? h("pre", { class: "term small-term", html: termHtml(L.mcqOut || "(no output)") }) : null, mcqBox(L.mcq, () => { quizOk = true; refresh(); }));
    c.append(L.exercise ? h("div", { class: "grid2" }, h("div", { class: "card" }, h("h3", {}, "Your turn"), taskBoxNet(L.exercise, b.getState, () => { taskOk = true; refresh(); })), quiz) : quiz);
    c.append(status, h("div", { class: "lesson-nav" },
      idx > 0 ? h("a", { class: "btn", href: `#/${id}/learn/${idx}` }, `← ${lessons[idx - 1].title}`) : h("span"),
      idx < lessons.length - 1 ? h("a", { class: "btn", href: `#/${id}/learn/${idx + 2}` }, `Next: ${lessons[idx + 1].title} →`) : h("a", { class: "btn", href: `#/${id}/practice` }, "Go to Practice →")));
    refresh();
  }

  function lab(c) {
    c.append(h("div", { class: "card" }, h("h2", {}, `How ${def.name} works`), h("div", { class: "lesson-text", html: def.how }),
      h("span", { class: "small" }, "Command structure: hover over each part"), syntaxLine(def.syntax)));
    const bw = h("div"); c.append(bw);
    NetBuilder(bw, def, defaults, { scenarios: def.scenarios });
  }

  function practice(c, sub) {
    const solved = Progress.get(id, "challenges");
    const bi = sub && /^b\d+$/.test(sub) ? parseInt(sub.slice(1), 10) - 1 : -1;
    if (builds[bi]) {
      const B = builds[bi], bid = "b" + (bi + 1), next = builds[bi + 1];
      c.append(h("a", { class: "back", href: `#/${id}/practice` }, "← All challenges"));
      const card = h("div", { class: "card scenario" },
        h("div", { class: "lesson-head" }, h("span", { class: "muted" }, `Challenge ${bi + 1} of ${builds.length}`), levelBadge(B.level || "Beginner"), solved[bid] ? h("span", { class: "solved" }, "✓ Solved") : null),
        h("h2", { class: "lesson-title" }, B.title));
      c.append(card);
      const bw = h("div"); c.append(bw);
      const b = NetBuilder(bw, def, { ...defaults, ...(B.preset || {}) }, { scenarios: def.scenarios });
      card.append(taskBoxNet(B, b.getState, () => Progress.mark(id, "challenges", bid)));
      c.append(h("div", { class: "lesson-nav" }, h("span"), next ? h("a", { class: "btn", href: `#/${id}/practice/b${bi + 2}` }, "Next challenge →") : h("a", { class: "btn", href: `#/${id}/practice` }, "Back to all challenges")));
      return;
    }
    const ch = challenges.find(x => x.id === sub);
    if (ch) {
      const i = challenges.indexOf(ch), next = challenges[i + 1];
      c.append(h("a", { class: "back", href: `#/${id}/practice` }, "← All incidents"));
      c.append(h("div", { class: "card scenario" },
        h("div", { class: "lesson-head" }, h("span", { class: "muted" }, `Incident ${i + 1} of ${challenges.length}`), levelBadge(ch.level), solved[ch.id] ? h("span", { class: "solved" }, "✓ Solved") : null),
        h("h2", { class: "lesson-title" }, "Read the output and decide what is going on"),
        h("p", {}, def.incidentIntro || "A FIX session has a problem. You run:"),
        h("pre", { class: "term", html: `<span class="prompt">${esc(def.prompt ? def.prompt(readState) : `fix@${NET.host}:~$`)}</span> ${esc(cmdText(readState))}\n${termHtml(ch.g.out || "(no output)")}` }),
        h("div", { style: "margin-top:14px" }, mcqBox(ch.mcq, () => Progress.mark(id, "challenges", ch.id))),
        h("p", { class: "muted", style: "margin-top:12px;font-size:13px" }, "This output appears when: " + ch.g.sc.map(SL).join("; ") + ".")));
      c.lastChild.lastChild.style.display = "none";
      c.querySelector(".mcq").addEventListener("click", () => { if (c.querySelector(".mcq-opt.right")) c.lastChild.lastChild.style.display = ""; });
      c.append(h("div", { class: "lesson-nav" }, h("span"), next ? h("a", { class: "btn", href: `#/${id}/practice/${next.id}` }, "Next incident →") : h("a", { class: "btn", href: `#/${id}/practice` }, "Back to all incidents")));
      return;
    }
    if (builds.length) c.append(h("div", { class: "card" }, h("h2", {}, "Build-it challenges"),
      h("p", { class: "muted", style: "margin-top:0" }, `Build the command for each task. ${builds.filter((x, i) => solved["b" + (i + 1)]).length} / ${builds.length} solved.`),
      h("div", { class: "challenges" }, builds.map((x, i) => h("a", { class: "chal", href: `#/${id}/practice/b${i + 1}` },
        h("div", { class: "chal-top" }, levelBadge(x.level || "Beginner"), solved["b" + (i + 1)] ? h("span", { class: "solved" }, "✓ Solved") : null),
        h("div", { class: "chal-title" }, x.title), h("div", { class: "chal-text", html: x.task }))))));
    if (challenges.length) c.append(h("div", { class: "card" }, h("h2", {}, "Incidents: what does the output tell you?"),
      h("p", { class: "muted", style: "margin-top:0" }, `Each incident shows real-looking output from ${def.name}. Work out what it means. ${challenges.filter(x => solved[x.id]).length} / ${challenges.length} solved.`),
      h("div", { class: "challenges" }, challenges.map(x => h("a", { class: "chal", href: `#/${id}/practice/${x.id}` },
        h("div", { class: "chal-top" }, levelBadge(x.level), solved[x.id] ? h("span", { class: "solved" }, "✓ Solved") : null),
        h("div", { class: "chal-title" }, x.title), h("pre", { class: "term mini-term", html: termHtml((x.g.out || "(no output)").split("\n").slice(0, 3).join("\n")) }))))));
    c.append(h("div", { class: "card" }, h("h2", {}, "Quick quiz"), lessons.filter(l => !l.auto).map((l, i) => h("div", { class: "quiz-item" }, h("span", { class: "small" }, `${i + 1}. ${l.title}`), mcqBox(l.mcq)))));
    if (!def.situations) c.append(h("div", { class: "card" }, h("h2", {}, "Practise the full troubleshooting flow"),
      h("p", { class: "muted", style: "margin:0" }, "Use this command together with the others in the incident simulator: "), h("a", { href: "#/troubleshoot/lab" }, "Troubleshoot a FIX connection →")));
  }

  function reference(c) {
    c.append(h("div", { class: "card" }, h("h2", {}, "Command structure"), syntaxLine(def.syntax)));
    const rows = [];
    def.controls.forEach(ctl => {
      if (ctl.kind === "toggle") rows.push([ctl.flag, `<b>${esc(ctl.label)}</b><div class="muted">${ctl.desc}</div>`]);
      else ctl.choices.filter(ch => ch.ref !== false).forEach(ch => rows.push([ch.ref || ch.label, ch.desc || ""]));
    });
    c.append(h("div", { class: "card" }, h("h2", {}, "Options and values"),
      h("table", { class: "ref" }, h("tr", {}, h("th", {}, "Option / value"), h("th", {}, "What it does")), rows.map(([a, b]) => h("tr", {}, h("td", {}, a), h("td", { html: b }))))));
    if (def.refExamples) c.append(h("div", { class: "card" }, h("h2", {}, "Common commands"),
      h("table", { class: "ref" }, h("tr", {}, h("th", {}, "Command"), h("th", {}, "Use it to")), def.refExamples.map(([a, b]) => h("tr", {}, h("td", {}, a), h("td", { html: b }))))));
  }

  // optional "Real-world use" tab: def.useCases = { intro, sections: [{ title, html }], outro }
  function usecases(c, sub) {
    const U = Array.isArray(def.useCases) ? { sections: def.useCases } : def.useCases, secs = U.sections;
    c.append(h("div", { class: "card" }, h("h2", {}, `When would you use ${def.name}?`), h("div", { class: "lesson-text", html: U.intro || "" }),
      h("div", { class: "uc-toc" }, secs.map((s, i) => h("a", { href: `#/${id}/usecases/${i + 1}` }, h("b", {}, `${i + 1}.`), s.title || s.t)))));
    const cards = secs.map((s, i) => h("div", { class: "card", id: `uc-${i + 1}` }, h("h2", {}, `${i + 1}. ${s.title || s.t}`), h("div", { class: "lesson-text", html: ucHtml(s) })));
    c.append(...cards);
    if (U.outro) c.append(h("div", { class: "card" }, h("div", { class: "lesson-text", html: U.outro })));
    const n = parseInt(sub, 10);
    if (n >= 1 && n <= cards.length) setTimeout(() => { cards[n - 1].scrollIntoView({ block: "start" }); cards[n - 1].classList.add("uc-target"); setTimeout(() => cards[n - 1].classList.remove("uc-target"), 1500); }, 0);
  }

  const areas = { learn, lab, practice, reference };
  if (def.useCases) areas.usecases = usecases;
  registerCommand({ id, name: def.name, title: def.title, level: def.level || "Beginner", summary: def.summary, outcomes: def.outcomes, outcomeLinks: def.outcomeLinks, lessons, areas });
}

function syntaxLine(parts) {
  const syn = h("div", { class: "syntax" });
  parts.forEach((p, i) => { syn.append(tipOn(h("span", { class: `ph c-${p.cat}` }, p.text), p.desc)); if (i < parts.length - 1) syn.append(" "); });
  return syn;
}
const tok = (t, cat, plain) => ({ t, cat, plain });

/* ======================= incident simulator (multi-command) ======================= */
const TS_COMMANDS = [
  { cmd: "ip addr show eth0",               id: "ip-addr",   q: "Is our server's IP address right, and is the interface up?" },
  { cmd: "ss -ltnp | grep 9876",            id: "ss",        q: "Is our FIX acceptor listening on port 9876, and on which address?" },
  { cmd: "sudo lsof -i :9876",              id: "lsof",      q: "Which process owns port 9876?" },
  { cmd: "sudo iptables -L INPUT -n -v",    id: "iptables",  q: "Does our firewall allow port 9876?" },
  { cmd: "sudo tcpdump -i any -n -c 4 tcp port 9876", id: "tcpdump", q: "Are the counterparty's packets reaching us, and do we answer?" },
  { cmd: "ip route get 10.10.1.20",         id: "ip-route",  q: "How do we route to the counterparty?" },
  { cmd: "ping -c 3 10.10.1.20",            id: "ping",      q: "Is the counterparty reachable at all?" },
  { cmd: "nc -zv -w 3 10.10.1.20 9876",     id: "nc",        q: "Can we open a TCP connection to their FIX port?" },
  { cmd: "dig +short fix.counterparty.com", id: "dig",       q: "Does their hostname resolve?" },
  { cmd: "openssl s_client -brief -connect 10.10.1.20:9876 -verify_hostname fix.counterparty.com", id: "openssl-s_client", q: "Does the TLS handshake succeed?" },
];
const TS_CASES = [
  { title: "Counterparty can't connect to our acceptor (1)", sc: "acc-down", story: "A counterparty reports that it cannot establish a FIX connection to our acceptor at 10.10.1.10:9876." },
  { title: "Counterparty can't connect to our acceptor (2)", sc: "acc-local", story: "After last night's release, a counterparty cannot connect to our acceptor at 10.10.1.10:9876. Our FIX engine looks healthy." },
  { title: "Counterparty can't connect to our acceptor (3)", sc: "local-fw", story: "A counterparty says their connection attempts to 10.10.1.10:9876 time out. Our engine logs show nothing." },
  { title: "We can't log on to the counterparty (1)", sc: "net-fw", story: "Our initiator session to the counterparty (10.10.1.20:9876) keeps failing to connect. Ping works." },
  { title: "We can't log on to the counterparty (2)", sc: "remote-down", story: "Our initiator session to 10.10.1.20:9876 fails immediately on every retry." },
  { title: "We can't log on to the counterparty (3)", sc: "tls-chain", story: "TCP connects, but the session drops straight after connecting. The counterparty moved to a new certificate today." },
  { title: "Nothing works from our server", sc: "link-down", story: "Every FIX session on prod-fix01 dropped at the same moment." },
  { title: "Sessions using the hostname fail", sc: "dns-fail", story: "Sessions configured with fix.counterparty.com fail, but a test using the IP address works." },
];
function runTs(id, sc) {
  const m = NETDEFS[id], cmd = TS_COMMANDS.find(x => x.id === id).cmd;
  return m.run({ ...m.defaults, ...(m.tsState || {}), sc }, sc).out;
}
function troubleshootModule() {
  const answers = TS_CASES.map(c => c.sc);
  const caseMcq = (c) => {
    const pool = [...new Set([c.sc, ...answers.filter(a => a !== c.sc)])].slice(0, 5);
    const order = pool.map((p, i) => [p, (p.length * 5 + i * 3) % 7]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    return { q: "What is the root cause?", options: order.map(scenLabel), answer: order.indexOf(c.sc), why: SCENARIOS.find(s => s.id === c.sc).desc };
  };
  function sim(c, idx) {
    const C = TS_CASES[idx], solved = Progress.get("troubleshoot", "challenges");
    const log = h("pre", { class: "term", style: "min-height:180px" }, h("span", { class: "dim" }, "# Run commands from the list on the left. Their output appears here."));
    const ran = new Set();
    const counter = h("span", { class: "muted" }, "Commands run: 0");
    const list = h("div", { class: "tslist" }, TS_COMMANDS.map(t => {
      const b = h("button", { class: "tsbtn" }, h("code", {}, t.cmd), h("span", {}, t.q));
      b.onclick = () => {
        if (!ran.size) log.innerHTML = "";
        ran.add(t.id); b.classList.add("ran"); counter.textContent = `Commands run: ${ran.size}`;
        log.append(h("span", { class: "prompt" }, `fix@${NET.host}:~$ `), t.cmd + "\n" + (runTs(t.id, C.sc) || "(no output)") + "\n\n");
        log.scrollTop = log.scrollHeight;
      };
      return b;
    }));
    c.append(h("div", { class: "card scenario" },
      h("div", { class: "lesson-head" }, h("span", { class: "muted" }, `Case ${idx + 1} of ${TS_CASES.length}`), solved["case" + idx] ? h("span", { class: "solved" }, "✓ Solved") : null),
      h("h2", { class: "lesson-title" }, C.title), h("p", { style: "margin:0" }, C.story)));
    c.append(h("div", { class: "grid" },
      h("div", { class: "card" }, h("h2", {}, "1. Investigate"), h("p", { class: "muted", style: "margin-top:0" }, "Click a command to run it on the server. Run as many as you need, then decide."), list),
      h("div", {}, h("div", { class: "card" }, h("h2", {}, "Terminal"), log, h("div", { class: "disclaimer" }, counter)),
        h("div", { class: "card" }, h("h2", {}, "2. Diagnose"), mcqBox(caseMcq(C), () => Progress.mark("troubleshoot", "challenges", "case" + idx))))));
    c.append(h("div", { class: "lesson-nav" },
      idx > 0 ? h("a", { class: "btn", href: `#/troubleshoot/practice/${idx}` }, "← Previous case") : h("span"),
      idx < TS_CASES.length - 1 ? h("a", { class: "btn", href: `#/troubleshoot/practice/${idx + 2}` }, "Next case →") : h("span")));
  }
  const LESSON = { id: "flow", level: "Intermediate", title: "The troubleshooting flow" };
  registerCommand({
    id: "troubleshoot", name: "troubleshoot", title: "Troubleshoot a FIX connection", level: "Intermediate → Advanced",
    summary: "Put the networking commands together: investigate a broken FIX connection step by step and find the root cause.",
    outcomes: ["Work from the bottom layer up", "Pick the right command for each question", "Read outputs together", "Name the root cause"],
    lessons: [LESSON],
    areas: {
      learn: c => {
        const done = Progress.get("troubleshoot", "lessons");
        c.append(h("div", { class: "card" }, h("h2", { class: "lesson-title" }, LESSON.title), h("div", { class: "lesson-text", html: `
          <p>When a FIX session will not connect, check one layer at a time, from the bottom up. Each command answers one question:</p>
          <table class="ref"><tr><th>Question</th><th>Command</th></tr>
          <tr><td>Is our interface up with the right IP?</td><td><code>ip addr</code>, <code>ip link</code></td></tr>
          <tr><td>Do we have a route to them?</td><td><code>ip route get 10.10.1.20</code></td></tr>
          <tr><td>Does their hostname resolve?</td><td><code>dig</code>, <code>nslookup</code>, <code>host</code></td></tr>
          <tr><td>Is their server reachable?</td><td><code>ping</code>, <code>traceroute</code></td></tr>
          <tr><td>Is their FIX port open?</td><td><code>nc -zv</code>, <code>telnet</code></td></tr>
          <tr><td>Is our acceptor listening, and on which address?</td><td><code>ss -ltnp</code>, <code>lsof -i</code>, <code>fuser</code></td></tr>
          <tr><td>Does our firewall allow the port?</td><td><code>iptables</code>, <code>firewall-cmd</code>, <code>nft</code></td></tr>
          <tr><td>Are packets arriving, and do we reply?</td><td><code>tcpdump</code>, <code>tshark</code></td></tr>
          <tr><td>Does TLS work, and are certificates valid?</td><td><code>openssl s_client</code>, <code>openssl x509</code></td></tr></table>
          <p style="margin-top:12px"><b>How to read the results together</b></p>
          <table class="ref"><tr><th>What you observe</th><th>Where to look next</th></tr>
          <tr><td>Port not listening</td><td>FIX acceptor process or configuration</td></tr>
          <tr><td>Listening on 127.0.0.1 only</td><td>The acceptor's bind address in the configuration</td></tr>
          <tr><td>Port listening, no incoming packets</td><td>Network path, NAT, network firewall or the counterparty</td></tr>
          <tr><td>SYN received, no SYN-ACK</td><td>Our server's firewall</td></tr>
          <tr><td>SYN received, we answer with RST</td><td>Nothing listening on that address and port</td></tr>
          <tr><td>TCP works, TLS fails</td><td>Certificates, trust chain or TLS configuration</td></tr>
          <tr><td>TLS works, FIX Logon fails</td><td>FIX session settings (CompIDs, sequence numbers) or Logon validation</td></tr></table>` })));
        const ok = h("button", { class: "btn primary" }, done.flow ? "✓ Completed" : "Mark as read");
        ok.onclick = () => { Progress.mark("troubleshoot", "lessons", "flow"); ok.textContent = "✓ Completed"; renderSidebar("troubleshoot"); };
        c.append(h("div", { class: "lesson-nav" }, ok, h("a", { class: "btn", href: "#/troubleshoot/practice" }, "Solve the cases →")));
      },
      lab: c => { c.append(h("p", { class: "muted" }, "The simulator runs a mystery incident. Investigate with real commands, then name the root cause.")); sim(c, 0); },
      practice: (c, sub) => {
        if (sub) return sim(c, Math.min(Math.max(parseInt(sub, 10) - 1, 0), TS_CASES.length - 1));
        const solved = Progress.get("troubleshoot", "challenges");
        c.append(h("div", { class: "card" }, h("h2", {}, "Cases"), h("p", { class: "muted", style: "margin-top:0" }, `${Object.keys(solved).length} / ${TS_CASES.length} solved.`),
          h("div", { class: "challenges" }, TS_CASES.map((x, i) => h("a", { class: "chal", href: `#/troubleshoot/practice/${i + 1}` },
            h("div", { class: "chal-top" }, h("span", { class: "badge" }, `Case ${i + 1}`), solved["case" + i] ? h("span", { class: "solved" }, "✓ Solved") : null),
            h("div", { class: "chal-title" }, x.title), h("div", { class: "chal-text" }, x.story))))));
      },
      reference: c => c.append(h("div", { class: "card" }, h("h2", {}, "Quick reference: FIX troubleshooting"),
        h("table", { class: "ref" }, h("tr", {}, h("th", {}, "Problem"), h("th", {}, "Commands to run")),
          [["Counterparty cannot connect", "nc, ping, traceroute"], ["FIX acceptor port not listening", "ss, lsof, fuser"], ["Packets not reaching the server", "tcpdump, tshark"],
           ["Wrong server IP", "ip addr, hostname -I"], ["Routing issue", "ip route, traceroute"], ["DNS issue", "nslookup, dig, host"], ["Firewall blocking connection", "iptables, firewall-cmd, nft"],
           ["TLS handshake failure", "openssl s_client"], ["Certificate expiry", "openssl x509"], ["Identify established connections", "ss -tnp, netstat"]]
            .map(([a, b]) => h("tr", {}, h("td", { style: "font-family:inherit;font-weight:400" }, a), h("td", {}, b.split(", ").map((x, i) => [i ? ", " : "", h("code", {}, x)]))))))),
    },
  });
}
