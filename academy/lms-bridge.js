/* LMS bridge: lets the academy run as an interactive module inside Sosuv Academy (the LMS).
   Load it right after engine.js. It does nothing unless the page is framed AND opened with
   ?lms=1, so opening linux-academy.html directly behaves exactly as before.

   In LMS mode (protocol 1, see the LMS's documentation/INTERACTIVE_MODULES.md):
   - progress lives in memory, starts from the LMS's copy (lms:init) and every change is
     posted back (lms:state); the LMS saves it per learner on its server;
   - the academy starts only once lms:init arrives;
   - with ?module=<command> it shows that command only (no sidebar) and stays on it;
   - it reports activity (lms:activity), its height (lms:resize) and page changes
     (lms:navigate) so the LMS can count active time, size the frame and scroll to it;
   - "Reset progress" is hidden: completion in the LMS is permanent. */
(function () {
  const params = new URLSearchParams(location.search);
  if (params.get("lms") !== "1" || window.parent === window) return;

  const PROTOCOL = 1;
  const parentWin = window.parent;
  // The frame is sandboxed (opaque origin) and cannot know the LMS's origin; the LMS
  // checks that messages come from this frame's window, and only accepts the shapes below.
  const post = msg => parentWin.postMessage(msg, "*");
  const lockedModule = params.get("module");

  /* ---- progress: in memory, mirrored to the LMS ---- */
  let memory = {};
  Progress.load = () => clone(memory);
  Progress.save = d => { memory = clone(d); post({ type: "lms:state", state: clone(memory) }); };
  Progress.reset = () => { /* completion in the LMS is permanent */ };

  /* ---- page: one command, natural height, no reset buttons ---- */
  const style = document.createElement("style");
  style.textContent =
    "html, body { height: auto; }" +
    (lockedModule ? "#topbar, #rail, #sidebar { display: none; } body { display: block; }" : "") +
    ".lms-hidden { display: none !important; }";
  document.head.append(style);
  const hideResets = root => root.querySelectorAll("button.link").forEach(b => {
    if (b.textContent.trim() === "Reset progress") b.classList.add("lms-hidden");
  });

  /* ---- routing: stay on the locked command ---- */
  const engineRoute = route;
  route = function () {
    if (lockedModule && MODULES[lockedModule]) {
      const parts = location.hash.replace(/^#\/?/, "").split("/");
      if (parts[0] !== lockedModule) {
        const area = AREAS.some(a => a[0] === parts[1]) ? parts[1] : "learn";
        history.replaceState(null, "", `#/${lockedModule}/${area}`);
      }
    }
    engineRoute();
    post({ type: "lms:navigate" });
  };

  /* ---- start once the LMS has sent the learner's progress ---- */
  const engineStart = startAcademy;
  let initReceived = false, startRequested = false, started = false, ready = null;
  startAcademy = function () {
    startRequested = true;
    if (initReceived && !started) begin();
  };
  function begin() {
    started = true;
    if (lockedModule && MODULES[lockedModule] && !location.hash.startsWith(`#/${lockedModule}/`)) {
      history.replaceState(null, "", `#/${lockedModule}/learn`);
    }
    engineStart();
    watchSize();
  }
  window.addEventListener("message", event => {
    if (event.source !== parentWin) return;
    const msg = event.data;
    if (!msg || msg.type !== "lms:init" || msg.protocol !== PROTOCOL || initReceived) return;
    initReceived = true;
    clearInterval(ready);
    memory = msg.state && typeof msg.state === "object" ? clone(msg.state) : {};
    if (startRequested && !started) begin();
  });
  // Say hello until the LMS answers (its listener may attach after the frame loads).
  const hello = () => post({ type: "lms:ready", protocol: PROTOCOL });
  hello();
  ready = setInterval(hello, 1000);

  /* ---- activity: input inside a frame never reaches the LMS page ---- */
  let lastActivity = 0;
  const activity = () => {
    const now = Date.now();
    if (now - lastActivity < 10000) return;
    lastActivity = now;
    post({ type: "lms:activity" });
  };
  ["pointerdown", "keydown", "wheel", "input"].forEach(t =>
    window.addEventListener(t, activity, { capture: true, passive: true }));

  /* ---- height ---- */
  function watchSize() {
    let last = 0;
    const report = () => {
      hideResets(document);
      const height = Math.ceil(document.documentElement.scrollHeight);
      if (height !== last) { last = height; post({ type: "lms:resize", height }); }
    };
    if (typeof ResizeObserver === "function") new ResizeObserver(report).observe(document.body);
    new MutationObserver(report).observe(document.getElementById("main"), { childList: true, subtree: true });
    report();
  }
})();
