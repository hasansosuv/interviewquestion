/* FIX Protocol courses: each groups modules (academy/courses/fix/m<N>-*.js). Rendered by academy/course-engine.js:
   cards on the FIX overview (#/@fix), a course page (#/course/<id>), and the course headings in the sidebar.
   A course with soon: true is shown as "Coming soon" and has no page yet. */
courseGroup({ id: "fix-fundamentals", track: "fix", title: "FIX Fundamentals", spec: "FIX 4.2",
  summary: "What FIX is, how a message is built and read, the session messages, and the main business messages.",
  modules: ["fix-m1", "fix-m2"] });
courseGroup({ id: "fix-lifecycle", track: "fix", title: "Order Lifecycle Management", spec: "FIX 4.2",
  summary: "The order state machine: how orders move between states and how each change is reported in Execution Reports.",
  modules: ["fix-m3"] });
courseGroup({ id: "fix-versions", track: "fix", title: "FIX Versions: The Basics", spec: "Beginner",
  summary: "What FIX versions are, which are supported, what FIX Latest is, and how to read the version of a FIX connection.",
  modules: ["fix-m4"] });
courseGroup({ id: "fix-sessions", track: "fix", title: "Session Management", soon: true,
  summary: "Logon, sequence numbers, message recovery and gap fills in depth." });
courseGroup({ id: "fix-engines", track: "fix", title: "FIX Engines and Routing", soon: true,
  summary: "QuickFIX/J, repeating groups, and routing through third parties." });
