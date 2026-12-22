/* FIX Protocol · Order Lifecycle Management: the order state machine.
   Data only: the diagram data is academy/courses/fix/order-states.js; the UI is academy/order-sm.js. Markdown copy: theory/fix.md. */
tagDict("fix42", {
  32: { name: "LastShares", section: "Body", req: "Conditional", reqNote: "in an Execution Report that reports a fill",
    short: "Quantity executed in this fill.", def: "The quantity bought or sold in the execution this report announces. Called LastQty from FIX 4.4.",
    why: "CumQty (14) is the running total; LastShares is just this fill.", example: "<code>32=40</code>", lesson: 1, related: [31, 14] },
  31: { name: "LastPx", section: "Body", req: "Conditional", reqNote: "in an Execution Report that reports a fill",
    short: "Price of this fill.", def: "The price of the execution this report announces.",
    why: "AvgPx (6) averages all fills; LastPx is the price of this one.", example: "<code>31=200.00</code>", lesson: 1, related: [32, 6] },
  636: { name: "WorkingIndicator", section: "Body", req: "Optional", reqNote: "not part of FIX 4.2; added in a later version",
    short: "Whether a New order is working in the order book.", def: "Applies only while OrdStatus (39) = New. <code>636=Y</code>: the order is working in the book; <code>636=N</code>: it is accepted but not working yet (for example a stop order).",
    why: "OrdStatus New alone does not say whether the order can trade yet.", example: "<code>636=N</code>",
    values: { Y: "Working", N: "Not working" }, lesson: 1, related: [39] },
}, "fix-m3");

courseModule({
  id: "fix-m3", track: "fix", code: "Module 1", title: "The Order State Machine", spec: "FIX 4.2", dict: "fix42",
  summary: "The states an order moves through and how each change is reported in an Execution Report.",
  lessons: [
    { id: "order-states", title: "Order State Machine",
      summary: "Order states, the events that move an order between them, and the Execution Report fields that report each change.",
      takeaway: "<ol><li>An order's state is reported by OrdStatus ([[tag:39|39]]); the event that changed it is reported by ExecType ([[tag:150|150]]).</li><li>Every state change is reported in the same message type, an Execution Report (<code>35=8</code>).</li><li>CumQty ([[tag:14|14]]) is the total executed; LeavesQty ([[tag:151|151]]) is what is still working. LeavesQty is 0 once the order is Filled, Canceled, Expired, Rejected or Done for Day.</li><li>Filled, Canceled, Expired and Rejected are terminal states.</li><li>A cancel leaves executed quantity executed: CumQty is unchanged.</li><li>IOC and FOK orders can end on entry, without ever resting in the book as New.</li><li>Some transitions (reinstatement, resuming a suspended order, start-of-day activation) are reported in venue-specific ways.</li><li>WorkingIndicator ([[tag:636|636]]) says whether a New order is working in the book.</li></ol>",
      blocks: [
        { t: "p", html: "<p>An order moves through a small set of states. Each change is reported to the client in an Execution Report (<code>35=8</code>): the state is in OrdStatus ([[tag:39|39]]) and the event in ExecType ([[tag:150|150]]). The diagram follows the FIX Protocol exchange state diagram; which transitions a venue supports, and some of the reporting details, are set by each venue.</p>" },
        { t: "ordersm" },
        { t: "h", text: "Reading a state change" },
        { t: "p", html: "<table class=\"fx-cmp\"><tr><th>Field</th><th>Says</th><th>After a 40-share fill of a 100-share order</th></tr><tr><td>OrdStatus ([[tag:39|39]])</td><td>The order's current status</td><td><code>39=1</code> Partially filled</td></tr><tr><td>ExecType ([[tag:150|150]])</td><td>The event this report announces</td><td><code>150=1</code> Partial fill</td></tr><tr><td>CumQty ([[tag:14|14]])</td><td>Total executed so far</td><td><code>14=40</code></td></tr><tr><td>LeavesQty ([[tag:151|151]])</td><td>Quantity still working</td><td><code>151=60</code></td></tr></table><p>The message type does not change with the transition: a fill, a cancel and a rejection all arrive as <code>35=8</code>. Read 150 and 39 together.</p>" },
        { t: "h", text: "WorkingIndicator (636)" },
        { t: "workingind" },
      ],
      check: [
        { type: "mcq", q: "Which message reports that an order moved from New to Partially Filled?", options: ["<code>35=D</code>", "<code>35=8</code>", "<code>35=F</code>", "<code>35=9</code>"], answer: 1, why: "Every state change is reported in an Execution Report (<code>35=8</code>)." },
        { type: "mcq", q: "A 100-share order has two fills of 40. What are CumQty (14) and LeavesQty (151)?", options: ["14=40, 151=60", "14=80, 151=20", "14=80, 151=100", "14=20, 151=80"], answer: 1, why: "CumQty adds up the fills (80); LeavesQty is what is still working (20)." },
        { type: "mcq", q: "A partially filled order (CumQty 40) is cancelled. What happens to CumQty and LeavesQty?", options: ["Both become 0", "CumQty stays 40, LeavesQty becomes 0", "CumQty becomes 0, LeavesQty stays 60", "Both are unchanged"], answer: 1, why: "A cancel does not undo executions; it removes what was still working." },
        { type: "mcq", q: "Which of these is not a terminal state?", options: ["Filled", "Expired", "Done for Day", "Rejected"], answer: 2, why: "A good-till order that is Done for Day can be activated again at the start of the next day." },
        { type: "mcq", q: "An IOC order arrives and nothing can execute. Which state does the diagram end in?", options: ["New", "Suspended", "Canceled", "Rejected"], answer: 2, why: "Accepted with immediate expiry: the order ends in Canceled without ever resting as New." },
        { type: "mcq", q: "OrdStatus is New and WorkingIndicator is N. What does that mean?", options: ["The order was rejected", "The order is accepted but not yet working in the book", "The order is partially filled", "The order is working in the book"], answer: 1, why: "636=N: accepted (New) but not working yet, for example a stop order waiting for its trigger." },
      ] },
  ],
});
