/* FIX Protocol · FIX Versions: The Basics (Beginner). Data only: lesson blocks rendered by academy/course-engine.js;
   the version diagrams and message fragments by academy/fixver.js. Markdown copy: theory/fix.md.
   Source: the user's revised beginner course, checked against FIX Trading Community publications (Supported Versions of
   the FIX Protocol, 18 March 2026; Transition from FIX 5.0 SP2 to FIX Latest; FIX Session Layer; FIXT 1.1). */

/* Version tags, kept in their own dictionary: the FIX 4.2 dictionary must not gain FIXT-only fields. */
tagDict("fixver", {
  8: { name: "BeginString", section: "Header", req: "Required", reqNote: "always the 1st field",
    short: "Identifies the session profile of the message.",
    def: "The first field of every message. Its value identifies the session profile: <code>FIX.4.2</code>, <code>FIX.4.4</code> (the FIX4 profile) or <code>FIXT.1.1</code> (the FIXT profile).",
    why: "The receiver must know which session rules apply before it reads the rest of the message.",
    example: "<code>8=FIXT.1.1</code>", values: { "FIX.4.2": "FIX 4.2 session profile", "FIX.4.4": "FIX4 session profile", "FIXT.1.1": "FIXT session profile" }, lesson: 4, related: [1137, 1128] },
  35: { name: "MsgType", section: "Header", req: "Required", reqNote: "always the 3rd field",
    short: "The type of message.", def: "Identifies the message type, for example <code>A</code> for Logon or <code>D</code> for New Order Single.",
    why: "The receiver needs the message type to know which fields to expect.", example: "<code>35=A</code>",
    values: { A: "Logon", D: "New Order Single" }, lesson: 5, related: [8] },
  1137: { name: "DefaultApplVerID", section: "Body", req: "Required", reqNote: "in the Logon of a FIXT session",
    short: "Default application version for the session.",
    def: "Sent in the Logon (<code>35=A</code>) of a FIXT session. It sets the application version used for the session's messages unless a message states its own with ApplVerID (1128).",
    why: "With FIXT the BeginString (8) no longer says which application version the business messages use.", example: "<code>1137=10</code>",
    values: { 4: "FIX 4.2", 6: "FIX 4.4", 9: "FIX 5.0 SP2", 10: "FIX Latest" }, lesson: 5, related: [1128, 8] },
  1128: { name: "ApplVerID", section: "Header", req: "Optional", reqNote: "in a message of a FIXT session",
    short: "Application version of this one message.",
    def: "States the application version of the individual message it is in. It overrides the session default (DefaultApplVerID 1137) for that message only; the session default does not change.",
    why: "A FIXT session can carry more than one application version when the counterparties agree to it.", example: "<code>1128=4</code>",
    values: { 4: "FIX 4.2", 6: "FIX 4.4", 9: "FIX 5.0 SP2", 10: "FIX Latest" }, lesson: 5, related: [1137] },
}, "fix-m4");

courseModule({
  id: "fix-m4", track: "fix", code: "Module 1", title: "Versions and Session Profiles", spec: "FIX 4.2 to FIX Latest", dict: "fixver",
  summary: "What FIX versions are, which are supported, what FIX Latest is, and how to read the version of a FIX connection.",
  lessons: [
    { id: "why-versions", title: "Why FIX Has Versions",
      summary: "Why the FIX standard evolves and why counterparties must agree on what they support.",
      takeaway: "<ol><li>FIX is an evolving industry standard.</li><li>Different versions provide different functionality.</li><li>Both counterparties must agree on supported functionality.</li><li>The FIX version alone does not guarantee that every feature in that specification is implemented.</li></ol>",
      blocks: [
        { t: "p", html: "<p>FIX is an industry standard used by financial systems to exchange trading information. As financial markets evolve, new requirements emerge:</p><ul><li>New order types and trading workflows.</li><li>Additional market data.</li><li>New message fields and values.</li><li>New business processes.</li></ul><p>FIX specifications evolve to support these requirements.</p><p>Different firms may use different FIX versions. Before connecting two systems, they must agree on which messages, fields and values they support.</p>" },
      ],
      check: [
        { type: "mcq", q: "Why are new FIX specifications introduced?", options: ["Every broker needs a different protocol.", "To support evolving financial-market requirements.", "To change SenderCompID."], answer: 1, why: "The standard evolves as markets need new order types, data, fields and processes." },
        { type: "mcq", q: "Does using the same FIX version guarantee that two firms support exactly the same functionality?", options: ["Yes.", "No, their supported functionality must also be agreed."], answer: 1, why: "A firm may implement only part of a specification, so the messages, fields and values are agreed per connection." },
      ] },

    { id: "common-versions", title: "Common FIX Versions",
      summary: "FIX 4.2, 4.4, 5.0, SP1 and SP2, Service Packs, and which versions are supported.",
      takeaway: "<ol><li>FIX 4.2 and FIX 4.4 are important legacy specifications.</li><li>FIX 5.0 has SP1 and SP2.</li><li>FIX 5.0 SP2 was the last traditional numbered release.</li><li>A version can remain in use even after official support ends.</li></ol>",
      blocks: [
        { t: "p", html: "<p>FIX has evolved through several major releases.</p><table class=\"fx-cmp\"><tr><th>Version</th><th>What to know</th></tr><tr><td>FIX 4.2</td><td>Widely encountered legacy version</td></tr><tr><td>FIX 4.4</td><td>Later legacy version, still supported</td></tr><tr><td>FIX 5.0</td><td>Introduced separation of session and application layers</td></tr><tr><td>FIX 5.0 SP1</td><td>First Service Pack</td></tr><tr><td>FIX 5.0 SP2</td><td>Second Service Pack; last traditional numbered release</td></tr></table>" },
        { t: "vertimeline" },
        { t: "h", text: "What does Service Pack mean?" },
        { t: "p", html: "<p>A Service Pack is an updated specification release within an existing FIX version family: FIX 5.0 → FIX 5.0 SP1 (Service Pack 1) → FIX 5.0 SP2 (Service Pack 2).</p>" },
        { t: "h", text: "Supported versus unsupported" },
        { t: "versupport", date: "18 March 2026",
          supported: ["FIX 4.2", "FIX 4.4", "FIX Latest"], unsupported: ["FIX 5.0 SP2", "other archived versions"],
          note: "Unsupported does not mean that existing implementations cannot continue to use the specification. It means the FIX Trading Community no longer maintains or corrects it." },
      ],
      check: [
        { type: "mcq", q: "What does SP2 mean?", options: ["Session Protocol 2", "Service Pack 2", "Specification Part 2"], answer: 1, why: "SP stands for Service Pack: FIX 5.0 SP2 is the second Service Pack of FIX 5.0." },
        { type: "mcq", q: "Which versions are currently supported by the FIX Trading Community?", options: ["FIX 4.2, FIX 4.4 and FIX Latest.", "FIX 5.0, SP1 and SP2.", "Only FIX Latest."], answer: 0, why: "According to the update of 18 March 2026, FIX 4.2, FIX 4.4 and FIX Latest are supported; FIX 5.0 SP2 is unsupported legacy." },
      ] },

    { id: "fix-latest", title: "Understanding FIX Latest",
      summary: "FIX Latest as the cumulative application specification, updated through Extension Packs.",
      takeaway: "<ol><li>FIX Latest is the successor to FIX 5.0 SP2.</li><li>Extension Packs introduce incremental changes.</li><li>FIX Latest is cumulative.</li><li>You do not manually combine previous Extension Packs to use the latest published specification.</li></ol>",
      blocks: [
        { t: "p", html: "<p>FIX Latest is the current cumulative FIX application specification.</p><p>Previously, new functionality was generally bundled into numbered releases and Service Packs. The standard later adopted Extension Packs (EPs), which introduce approved changes incrementally. Each new FIX Latest release includes the functionality of previous approved Extension Packs.</p><p>For example, EP260 introduced the <code class=\"plain\">FIXLatest</code> application version identifier, value <code class=\"plain\">10</code>, in [[tag:1128|ApplVerID (1128)]].</p>" },
        { t: "verlatest" },
      ],
      check: [
        { type: "mcq", q: "What updates FIX Latest?", options: ["Extension Packs.", "Heartbeat messages.", "Sequence Reset messages."], answer: 0, why: "Approved changes are added to FIX Latest through Extension Packs." },
        { type: "mcq", q: "What does cumulative mean here?", options: ["Only the newest Extension Pack is included.", "The published specification includes previous approved Extension Packs."], answer: 1, why: "Each published FIX Latest incorporates all previous approved Extension Packs." },
      ] },

    { id: "session-vs-app", title: "Session Version vs Application Version",
      summary: "The session layer and the application layer, and the FIX 4.2, FIX4 and FIXT session profiles.",
      takeaway: "<ol><li>Session Layer and Application Layer have different responsibilities.</li><li>FIXT 1.1 separates session and application version identification.</li><li>BeginString ([[tag:8|8]]) identifies the session profile.</li><li>Application version information is identified separately when using FIXT.</li></ol>",
      blocks: [
        { t: "p", html: "<p>A FIX connection involves two related but different concepts.</p>" },
        { t: "verlayers", layers: [
          { name: "Session Layer", q: "How?", sum: "How messages are exchanged and the FIX session operates.", items: ["Logon and Logout", "Message sequence numbers", "Heartbeats", "Resending messages"] },
          { name: "Application Layer", q: "What?", sum: "Which business messages, fields and values are used.", items: ["New Order Single", "Execution Report", "Order Cancel Request", "Market Data messages"] },
        ] },
        { t: "h", text: "Why was this separation introduced?" },
        { t: "p", html: "<p>Before FIX 5.0, the session and application versions were closely tied together. FIX 5.0 introduced a separate session protocol called FIXT 1.1, allowing the session protocol to remain stable while application specifications evolve independently.</p>" },
        { t: "h", text: "Session profiles: FIX 4.2, FIX4 and FIXT" },
        { t: "p", html: "<p>The FIX Trading Community defines these session profiles:</p><table class=\"fx-cmp\"><tr><th>Session profile</th><th>BeginString ([[tag:8|8]])</th><th>Application usage</th></tr><tr><td>FIX 4.2</td><td><code class=\"plain\">FIX.4.2</code></td><td>FIX 4.2 application</td></tr><tr><td>FIX4</td><td><code class=\"plain\">FIX.4.4</code></td><td>FIX Latest application</td></tr><tr><td>FIXT</td><td><code class=\"plain\">FIXT.1.1</code></td><td>Supports separate application version identification</td></tr></table>" },
        { t: "note", kind: "warn", html: "<p>FIX4 is a session profile compatible with the FIX 4.4 session layer. <code class=\"plain\">8=FIX.4.4</code> can identify the FIX4 session profile; it does not necessarily mean the application messages use the FIX 4.4 specification. The default application version for FIX4 is FIX Latest.</p>" },
      ],
      check: [
        { type: "mcq", q: "What does the Session Layer control?", options: ["Order price.", "Session communication and recovery.", "Order quantity."], answer: 1, why: "Logon, sequence numbers, heartbeats and resends are session-layer functions; prices and quantities are application data." },
        { type: "mcq", q: "What does FIXT 1.1 allow?", options: ["Session and application versions to be identified separately.", "Messages without headers.", "Removal of sequence numbers."], answer: 0, why: "FIXT 1.1 keeps the session protocol separate, so the application version is identified on its own." },
      ] },

    { id: "identify-version", title: "Identifying the FIX Version",
      summary: "Reading tags 8, 35, 1137 and 1128 to identify the session profile and the application version.",
      takeaway: "<ol><li>Start with tag [[tag:8|8]] to identify the session profile.</li><li>For FIXT, check tag [[tag:1137|1137]] for the default application version.</li><li>Check tag [[tag:1128|1128]] when an individual message specifies its application version.</li><li>Session version and application version are not always the same.</li></ol>",
      blocks: [
        { t: "p", html: "<p>The first thing to inspect in a FIX message is [[tag:8|BeginString (8)]]. It identifies the session profile. For FIXT sessions, inspect the application-version information as well.</p>" },
        { t: "verfrag", title: "Example 1 · FIX 4.2 session", fields: [[8, "FIX.4.2"], [35, "A"]], hl: [8],
          read: [[8, "FIX 4.2 session profile."], [35, "Logon message."]] },
        { t: "verfrag", title: "Example 2 · FIXT 1.1 with FIX Latest", fields: [[8, "FIXT.1.1"], [35, "A"], [1137, "10"]], hl: [8, 1137],
          read: [[8, "FIXT session profile."], [35, "Logon."], [1137, "FIX Latest is the default application version."]] },
        { t: "verfrag", title: "Example 3 · FIXT with an explicit message application version", fields: [[8, "FIXT.1.1"], [35, "D"], [1128, "4"]], hl: [8, 1128],
          read: [[8, "FIXT session profile."], [35, "New Order Single."], [1128, "This particular message uses the FIX 4.2 application version."]],
          after: "This is important because FIXT can carry multiple application versions over the same session, when agreed by counterparties." },
        { t: "h", text: "Important tags" },
        { t: "p", html: "<table class=\"fx-cmp\"><tr><th>Tag</th><th>Field</th><th>Meaning</th></tr><tr><td>[[tag:8|8]]</td><td>BeginString</td><td>Session profile</td></tr><tr><td>[[tag:35|35]]</td><td>MsgType</td><td>Message type</td></tr><tr><td>[[tag:1137|1137]]</td><td>DefaultApplVerID</td><td>Default application version for the session</td></tr><tr><td>[[tag:1128|1128]]</td><td>ApplVerID</td><td>Application version for an individual message</td></tr></table>" },
        { t: "note", kind: "tip", html: "<p><b>One important rule:</b> <code class=\"plain\">1128</code> overrides the session's default application version for that message only. It does not change the session default.</p>" },
      ],
      check: [
        { type: "mcq", q: "What does <code class=\"plain\">8=FIXT.1.1</code> identify?", options: ["FIX 5.0 SP2 application version.", "FIXT session profile.", "FIX Latest application version."], answer: 1, why: "BeginString identifies the session profile; with FIXT the application version is identified separately." },
        { type: "mcq", q: "What does <code class=\"plain\">1137=10</code> identify?", options: ["FIX Latest as the default application version.", "FIX 4.2.", "FIX 4.4."], answer: 0, why: "DefaultApplVerID (1137) value 10 is FIX Latest." },
        { type: "mcq", q: "What does <code class=\"plain\">1128=4</code> identify?", options: ["FIX Latest.", "FIX 4.2 application version.", "FIXT 1.1."], answer: 1, why: "ApplVerID (1128) value 4 is FIX 4.2, for that one message." },
      ] },
  ],
});
