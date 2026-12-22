/* FIX Protocol · Order Lifecycle Management: the order state machine.
   Data only: the scenarios are academy/courses/fix/order-state-changes.js (UI academy/osc.js); the diagram is academy/courses/fix/order-states.js (UI academy/order-sm.js). Markdown copy: theory/fix.md. */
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
      summary: "ExecType and OrdStatus, order status precedence, the transition matrix, the FIX scenarios message by message, and exchange workflows.",
      takeaway: "<ol><li>ExecType ([[tag:150|150]]) says why the Execution Report (<code>35=8</code>) was sent; OrdStatus ([[tag:39|39]]) says the order's status after that event.</li><li>LeavesQty ([[tag:151|151]]) = OrderQty ([[tag:38|38]]) − CumQty ([[tag:14|14]]) while the order can still execute; it is 0 once the order is Canceled, Done for Day, Expired or Rejected.</li><li>A cancel leaves executed quantity executed: CumQty is unchanged.</li><li>When an order is in more than one state, OrdStatus reports the one with the highest precedence. A fill while a cancel is pending is reported as ExecType Trade with OrdStatus Pending Cancel.</li><li>The transition matrix marks the transitions the scenarios illustrate. An empty cell does not mean the transition is not allowed.</li><li>Exchange workflows supersede the general ones: fewer messages, and the first report can already be Partially Filled, Filled or Canceled.</li><li>On exchanges, Filled and Canceled are terminal and pending states are avoided.</li><li>WorkingIndicator ([[tag:636|636]]) says whether a New order is working in the book.</li></ol>",
      blocks: [
        { t: "p", html: "<p>Every change to an order is reported in an Execution Report (<code>35=8</code>). The five views follow the FIX Trading Community's <i>Order State Changes</i> document: the fields that carry the state, the precedence rule, the transition matrix, the scenarios message by message, and the shorter workflows exchanges use.</p>" },
        { t: "orderstates" },
      ],
      check: [
        { type: "mcq", q: "Which message reports that an order moved from New to Partially Filled?", options: ["<code>35=D</code>", "<code>35=8</code>", "<code>35=F</code>", "<code>35=9</code>"], answer: 1, why: "Every state change is reported in an Execution Report (<code>35=8</code>)." },
        { type: "mcq", q: "A 100-share order has two fills of 40. What are CumQty (14) and LeavesQty (151)?", options: ["14=40, 151=60", "14=80, 151=20", "14=80, 151=100", "14=20, 151=80"], answer: 1, why: "CumQty adds up the fills (80); LeavesQty is what is still working (20)." },
        { type: "mcq", q: "A partially filled order (CumQty 40) is cancelled. What happens to CumQty and LeavesQty?", options: ["Both become 0", "CumQty stays 40, LeavesQty becomes 0", "CumQty becomes 0, LeavesQty stays 60", "Both are unchanged"], answer: 1, why: "A cancel does not undo executions; it removes what was still working." },
        { type: "mcq", q: "In the exchange state diagram, which of these is not a terminal state?", options: ["Filled", "Expired", "Done for Day", "Rejected"], answer: 2, why: "A good-till order that is Done for Day can be activated again at the start of the next day." },
        { type: "mcq", q: "An IOC order arrives and nothing can execute. Which state does the diagram end in?", options: ["New", "Suspended", "Canceled", "Rejected"], answer: 2, why: "Accepted with immediate expiry: the order ends in Canceled without ever resting as New." },
        { type: "mcq", q: "OrdStatus is New and WorkingIndicator is N. What does that mean?", options: ["The order was rejected", "The order is accepted but not yet working in the book", "The order is partially filled", "The order is working in the book"], answer: 1, why: "636=N: accepted (New) but not working yet, for example a stop order waiting for its trigger." },
        { type: "mcq", q: "An order is Partially Filled and its cancel request has been acknowledged. Another 1000 executes. What does the Execution Report say?", options: ["ExecType Trade, OrdStatus Partially Filled", "ExecType Trade, OrdStatus Pending Cancel", "ExecType Pending Cancel, OrdStatus Partially Filled", "ExecType Canceled, OrdStatus Canceled"], answer: 1, why: "ExecType reports the event (a trade). OrdStatus reports Pending Cancel because it has higher precedence than Partially Filled (B.1.b, time 6)." },
        { type: "mcq", q: "A cell in the transition matrix is empty. What does that tell you?", options: ["The transition is not allowed", "No scenario illustrates it; it is not necessarily forbidden", "Only exchanges use it", "The order is rejected"], answer: 1, why: "The source: absence of a scenario should not necessarily be interpreted as meaning that the state transition is not allowed." },
        { type: "mcq", q: "An exchange order executes in full the moment it hits the book. What can the first Execution Report be?", options: ["It must be ExecType New first", "ExecType Trade, OrdStatus Filled", "ExecType Pending New", "ExecType Restated"], answer: 1, why: "Exchange scenario A.1.c: the first report is ExecType Trade with OrdStatus Filled, without a separate New." },
      ] },
  ],
});
