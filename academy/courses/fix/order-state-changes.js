/* FIX Order State Changes: data only (no UI). Rendered by academy/osc.js (block { t: "orderstates" }).
   Source: FIX Trading Community, "FIX Application Layer – Order State Changes", FIX Latest, EP284, November 2023
   (CC BY-ND 4.0). Precedence table (chapter 2), transition matrix (3.2), scenarios (chapter 3) and exchange
   scenarios (4.3) are transcribed as published, including the source's own values. Row format, one row per line:
   cols separated by "|" (data only, not FIX wire format); a row starting with "~" is an alternative outcome
   (shown in italics in the source). Default cols: t recv sent exec ord oq cq lv lq c. */
const OSC = {
  source: "FIX Trading Community, Order State Changes (FIX Latest, EP284, November 2023), CC BY-ND 4.0",
  /* Chapter 1 and 2 wording, verbatim. */
  intro: {
    exec: "ExecType(150) conveys the reason for the ExecutionReport(35=8) message to have been sent.",
    ord: "OrdStatus(39) conveys the current status of an order, i.e. after the event causing the message to be sent.",
    multi: "An order can be in more than one state since the owner was last informed.",
    precedence: "If an order simultaneously exists in more than one order state, the value with highest precedence is the value that is reported in OrdStatus(39).",
    exchange: "The key difference is the reduced verbosity of workflows, i.e. less messages are used to convey the same amount of information on an order.",
  },
  qtyFields: [[38, "OrderQty", "total executable quantity"], [14, "CumQty", "executed quantity"], [32, "LastQty", "quantity of last execution"], [151, "LeavesQty", "quantity remaining for execution"]],
  /* The worked example used in Fundamentals and Precedence: a trade while a cancel is pending. */
  example: { ref: "B.1.b", time: "6" },
  /* OrdStatus (39) and ExecType (150) codes for the names used in the tables. */
  ordCode: { "Pending Cancel": "6", "Pending Replace": "E", "Done for Day": "3", "Calculated": "B", "Filled": "2", "Stopped": "7", "Suspended": "9", "Canceled": "4", "Expired": "C", "Partially Filled": "1", "New": "0", "Rejected": "8", "Pending New": "A", "Accepted for bidding": "D" },
  execCode: { "New": "0", "Done for Day": "3", "Canceled": "4", "Replaced": "5", "Pending Cancel": "6", "Stopped": "7", "Rejected": "8", "Suspended": "9", "Pending New": "A", "Calculated": "B", "Expired": "C", "Restated": "D", "Pending Replace": "E", "Trade": "F", "Trade Correct": "G", "Trade Cancel": "H", "Order Status": "I", "Triggered by (Trading System)": "L" },
  msgType: [["New Order", "D", "New Order Single"], ["Cancel Request", "F", "Order Cancel Request"], ["Replace Request", "G", "Order Cancel/Replace Request"], ["Status Request", "H", "Order Status Request"], ["Cancel Reject", "9", "Order Cancel Reject"], ["Execution", "8", "Execution Report"]],
  cols: { t: "Time", recv: "Message received", sent: "Message sent", exec: "ExecType", ord: "OrdStatus", oq: "OrderQty", cq: "CumQty", lv: "LeavesQty", lq: "LastQty",
    px: "Price", coq: "CashOrderQty", avg: "AvgPx", lpx: "LastPx", eid: "ExecID (ExecRefID)", doq: "Day OrderQty", dcq: "Day CumQty", c: "Comment" },

  /* Chapter 2: highest to lowest precedence. */
  precedence: [
    [11, "Pending Cancel", "Order with a pending cancel request, used to confirm receipt of an OrderCancelRequest(35=F) message. DOES NOT INDICATE THAT THE ORDER HAS BEEN CANCELED."],
    [10, "Pending Replace", "Order with a pending replacement request, used to confirm receipt of an OrderCancelReplaceRequest(35=G) message. DOES NOT INDICATE THAT THE ORDER HAS BEEN REPLACED."],
    [9, "Done for Day", "Order not, or partially, filled; no further executions forthcoming for the trading day"],
    [8, "Calculated", "Order has been completed for the day (either filled or done for day). Commission or currency settlement details have been calculated and reported in this execution message"],
    [7, "Filled", "Order completely filled, no remaining quantity"],
    [6, "Stopped", "Order has been stopped at the exchange. Used when guaranteeing or protecting a price and quantity"],
    [5, "Suspended", "Order has been placed in suspended state at the request of the client."],
    [4, "Canceled", "Canceled order with or without executions"],
    [4, "Expired", "Order has been canceled in broker's system due to TimeInForce(59) instructions. The only exceptions are Fill or Kill and Immediate or Cancel orders that have Canceled as terminal order state."],
    [3, "Partially Filled", "Outstanding order with executions and remaining quantity"],
    [2, "New", "Outstanding order with no executions"],
    [2, "Rejected", "Order has been rejected by sell-side (broker, exchange, ECN). NOTE: An order can be rejected subsequent to order acknowledgment, i.e. an order can pass from New to Rejected status."],
    [2, "Pending New", "Order has been received by sell-side's (broker, exchange, ECN) system but not yet accepted for execution. An execution message with this status will only be sent in response to a OrderStatusRequest(35=H) message."],
    [1, "Accepted for bidding", "Order has been received and is being evaluated for pricing. It is anticipated that this status will only be used with the BidType(394) = 2 (Disclosed style) List Order Trading model."],
  ],
  precedenceNote: "The matrix on page 10 of the source labels Partially Filled (4) and Canceled (5) with different numbers from this chapter 2 table (3 and 4). This lesson uses the chapter 2 table.",

  /* 3.2: row = current OrdStatus, marks = next OrdStatus values illustrated by the chapter 3 scenarios. */
  matrix: {
    cols: ["New", "Partially Filled", "Filled", "Done for Day", "Pending Cancel", "Pending Replace", "Canceled", "Rejected", "Stopped"],
    rows: {
      "Pending New": ["New", "Rejected"],
      "New": ["New", "Partially Filled", "Filled", "Done for Day", "Pending Cancel", "Pending Replace", "Rejected", "Stopped"],
      "Partially Filled": ["Partially Filled", "Filled", "Done for Day", "Pending Cancel", "Pending Replace", "Canceled"],
      "Filled": ["Partially Filled", "Filled", "Pending Replace"],
      "Done for Day": ["Partially Filled"],
      "Pending Cancel": ["New", "Partially Filled", "Filled", "Pending Cancel", "Canceled"],
      "Pending Replace": ["New", "Partially Filled", "Filled", "Pending Replace", "Canceled"],
      "Canceled": [], "Rejected": [], "Stopped": ["Partially Filled"],
    },
    caveat: "Absence of a scenario should not necessarily be interpreted as meaning that the state transition is not allowed.",
  },
  groups: [
    { id: "A", title: "Vanilla", desc: "Order executions (aka Vanilla)", scen: [
      { ref: "A.1.a", title: "Filled order", sum: "An order is acknowledged and filled in three executions.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sales person
2||Execution(X)|New|New|10000|0|10000|0|
~3||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by trader/exchange
3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution of 2000
4||Execution(X)|Trade|Partially Filled|10000|3000|7000|1000|Execution of 1000
5||Execution(X)|Trade|Filled|10000|10000|0|7000|Execution of 7000` },
      { ref: "A.1.b", title: "Part-filled day order, done for day", sum: "A day order part-fills, then is reported Done for Day.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution of 2000
4||Execution(X)|Trade|Partially Filled|10000|3000|7000|1000|Execution of 1000
5||Execution(X)|Done for Day|Done for Day|10000|3000|0|0|Assuming day order. See other examples which cover GT orders` },
    ] },
    { id: "B", title: "Cancel", desc: "Order cancellations", scen: [
      { ref: "B.1.a", title: "Cancel request issued for a zero-filled order", sum: "The client cancels an order before anything executes.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected
2||Execution(X)|New|New|10000|0|10000|0|
3|Cancel Request(Y,X)||||10000||||
~4||Cancel Reject(Y,X)||New|||||If rejected by salesperson
4||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|0|10000|0|Acknowledge the cancel request
~5||Cancel Reject(Y,X)||New|||||If rejected by trader/exchange
5||Execution(Y,X)|Canceled|Canceled|10000|0|0|0|Confirm that order has been canceled` },
      { ref: "B.1.b", title: "Cancel request issued for a part-filled order – executions occur whilst cancel request is active", sum: "Executions continue while the cancel is pending; the rest is then canceled.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution for 2000
4|Cancel Request(Y,X)||||10000||||
4||Execution(X)|Trade|Partially Filled|10000|5000|5000|3000|Execution for 3000. This execution passes the cancel request on the connection
~5||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected
5||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|5000|5000|0|'Pending cancel' order status takes precedence over 'partially filled' order status
6||Execution(X)|Trade|Pending Cancel|10000|6000|4000|1000|Execution for 1000 whilst order is pending cancel – 'pending cancel' order status takes precedence over 'partially filled' order status.
~7||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected
7||Execution(Y,X)|Canceled|Canceled|10000|6000|0|0|'Canceled' order status takes precedence over 'partially filled' order status` },
      { ref: "B.1.c", title: "Cancel request issued for an order that becomes filled before cancel request can be accepted", sum: "The order fills while the cancel is pending, so the cancel is rejected.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution for 2000
4|Cancel Request(Y,X)||||10000||||
4||Execution(X)|Trade|Partially Filled|10000|5000|5000|3000|Execution for 3000. This execution passes the cancel request on the connection
~5||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected
5||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|5000|5000|0|'Pending cancel' order status takes precedence over 'partially filled' order status
6||Execution(X)|Trade|Pending Cancel|10000|10000|0|5000|Execution for 5000 whilst order is pending cancel. 'Pending cancel' order status takes precedence over 'filled' order status
7||Cancel Reject(Y,X)||Filled|||||Cancel request rejected – CxlRejectReason = 0 (too late to cancel)` },
      { ref: "B.1.d", title: "Cancel request issued for an order that has not yet been acknowledged", sum: "The client cancels before the order is acknowledged.", rows: `
1|New Order(X)||||10000||||
2|Cancel Request(Y,X)||||10000||||Order sender immediately wishes to cancel the order
3||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|0|10000|0|OrigClOrd set to X even though X has not yet been 'accepted'.
4||Execution(X)|New|New|10000|0|10000|0|Order accepted before cancel request is processed.
5||Execution(Y,X)|Canceled|Canceled|10000|0|0|0|Order canceled.
6|New Order(A)||||5000||||
7|Cancel Request(B,A)||||5000||||Order sender immediately wishes to cancel the order
8||Execution(B,A)|Pending Cancel|Pending Cancel|5000|0|5000|0|OrigClOrd set to A even though A has not yet been 'accepted'.
9||Execution(B,A)|Canceled|Canceled|5000|0|0|0|Order canceled before it is accepted. Note OrigClOrdID set to A even though A has not yet been accepted` },
      { ref: "B.1.e", title: "Cancel request issued for an order that has not yet been acknowledged – the acknowledgment and the cancel request 'cross'", sum: "The acknowledgment and the cancel request cross on the connection.", rows: `
1|New Order(X)||||10000||||
2|Cancel Request(Y,X)||||10000||||Order sender immediately wishes to cancel the order
2||Execution(X)|New|New|10000|0|10000|0|This message crosses the cancel request
3||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|0|10000|0|
4||Execution(Y,X)|Canceled|Canceled|10000|0|0|0|Order canceled.` },
      { ref: "B.1.f", title: "Cancel request issued for an unknown order", sum: "A cancel request refers to an order the sell-side does not know.", rows: `
1|Cancel Request(Y,X)||||10000||||
2||Cancel Reject(Y,X)||Rejected|||||Cancel request rejected with reject reason of "Unknown Order", OrdStatus is "Rejected" and OrderID is "NONE"`,
        note: "It is important to note that rejecting a cancel request for an unknown OrigClOrdID(41) does not cause the sell-side to consume the OrigClOrdID(41) used in the OrderCancelReplaceRequest(35=G)." },
    ] },
    { id: "C", title: "Cancel/Replace quantity changes", desc: "Order modifications", scen: [
      { ref: "C.1.a", sub: "Replace to increase quantity", title: "Zero-filled order, cancel/replace request issued to increase order qty", sum: "A replace request raises the quantity of an unfilled order.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|Replace Request(Y,X)||||11000||||Request to increase order qty to 11000
~4||Cancel Reject(Y,X)||New|||||If request is rejected by salesperson
4||Execution(Y,X)|Pending Replace|Pending Replace|10000|0|10000|0|Acknowledge the Replace request
~5||Cancel Reject(Y,X)||New|||||If rejected by trader/exchange
5||Execution(Y,X)|Replaced|New|11000|0|11000|0|Confirm order has been replaced
6||Execution(Y)|Trade|Partially Filled|11000|1000|10000|1000|Execution for 1000. Use Y as the new ClOrdID.
7||Execution(Y)|Trade|Partially Filled|11000|3000|8000|2000|Execution for 2000` },
      { ref: "C.1.b", sub: "Replace to increase quantity", title: "Part-filled order, followed by cancel/replace request to increase order qty, execution occurs whilst order is pending replace", sum: "A fill arrives while a quantity increase is pending.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||12000||||Request increase in order quantity to 12000
~5||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected
5||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|'Pending replace' order status takes precedence over 'partially filled' order status
6||Execution(X)|Trade|Pending Replace|10000|1100|8900|100|Execution for 100 before cancel/replace request is dealt with
~7||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected
7||Execution(Y,X)|Replaced|Partially Filled|12000|1100|10900|0|Confirm replace has been accepted
8||Execution(Y)|Trade|Filled|12000|12000|0|10900|Execution for 10900` },
      { ref: "C.1.c", sub: "Replace to increase quantity", title: "Filled order, followed by cancel/replace request to increase order quantity", sum: "A filled order is reopened by increasing its quantity.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Filled|10000|10000|0|10000|Execution for 10000
4|Replace Request(Y,X)||||12000||||Request increase in order quantity to 12000
~5||Cancel Reject(Y,X)||Filled|||||If request is rejected
5||Execution(Y,X)|Pending Replace|Pending Replace|10000|10000|0|0|'Pending replace' order status takes precedence over 'partially filled' order status
~6||Cancel Reject(Y,X)||Filled|||||If request is rejected
6||Execution(Y,X)|Replaced|Partially Filled|12000|10000|2000|0|Confirm order has been replaced
7||Execution(Y)|Trade|Filled|12000|12000|0|2000|Execution for 2000` },
      { ref: "C.2.a", sub: "Replace not for quantity change", title: "Cancel/replace request (not for quantity change) is rejected as a fill has occurred", sum: "A price amendment is rejected because the order filled first.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||10000||||Assume in this scenario that client does not wish to increase qty (e.g. client wants to amend limit price)
4||Execution(X)|Trade|Filled|10000|10000|0|9000|Execution for 9000 – the replace request message and this execution report pass each other on the connection
5||Cancel Reject(Y,X)||Filled|||||CxlRejectReason = 0 (too late to cancel)` },
      { ref: "C.3.a", sub: "Replace to decrease quantity", title: "Cancel/replace request sent whilst execution is being reported – the requested order qty exceeds the cum qty. Order is replaced then filled", sum: "A decrease is accepted because the new quantity exceeds CumQty.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request a decrease order quantity to 8000 (leaving 7000 open)
4||Execution(X)|Trade|Partially Filled|10000|1500|8500|500|Execution for 500 sent. Replace request and this execution report pass each other on the connection
~5||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected by salesperson
5||Execution(Y,X)|Pending Replace|Pending Replace|10000|1500|8500|0|'Pending replace' order status takes precedence over 'partially filled' order status
6||Execution(X)|Trade|Pending Replace|10000|1600|8400|100|Execution for 100 occurs before cancel/replace request is accepted
~7||Cancel Reject(Y,X)||Partially Filled|||||If request is rejected by trader/exchange
7||Execution(Y,X)|Replaced|Partially Filled|8000|1600|6400|0|Replace is accepted as requested order qty exceeds cum qty
8||Execution(Y)|Trade|Filled|8000|8000|0|6400|Execution for 6400.` },
      { ref: "C.3.b", sub: "Replace to decrease quantity", title: "Cancel/replace request sent whilst execution is being reported – the requested order qty equals the cum qty – order qty is amended to cum qty", sum: "The new quantity equals CumQty, so the replaced order is Filled.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|Replace Request(Y,X)||||7000||||Client wishes to amend order qty to 7000
3||Execution(X)|Trade|Partially Filled|10000|7000|3000|7000|Execution for 7000 - the replace message and this execution report pass each other on the connection
4||Execution(Y,X)|Replaced|Filled|7000|7000|0|0|The replace request is interpreted as requiring the balance of the order to be canceled – the 'filled' order status takes precedence over 'canceled'.` },
      { ref: "C.3.c", sub: "Replace to decrease quantity", title: "Cancel/replace request sent whilst execution is being reported – the requested order qty is below cum qty – order qty is amended to cum qty", sum: "The new quantity is below CumQty, so OrderQty is set to CumQty.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|Replace Request(Y,X)||||7000||||Client wishes to amend order qty to 7000
3||Execution(X)|Trade|Partially Filled|10000|8000|2000|8000|Execution for 8000 - the replace message and this execution report pass each other on the connection
4||Execution(Y,X)|Replaced|Filled|8000|8000|0|0|The replace request is interpreted as requiring the balance of the order to be canceled – the 'filled' order status takes precedence over 'canceled'.` },
    ] },
    { id: "D", title: "Cancel/Replace sequencing and chaining", desc: "Order sequencing and chaining", scen: [
      { ref: "D.1.a", sub: "Sequencing", title: "One cancel/replace request is issued which is accepted – another one is issued which is also accepted", sum: "Two replace requests, one after the other, are both accepted.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|'Pending replace' order status takes precedence over 'partially filled' order status
6||Execution(X)|Trade|Pending Replace|10000|1500|8500|500|Execution for 500
7||Execution(Y,X)|Replaced|Partially Filled|8000|1500|6500|0|
8||Execution(Y)|Trade|Partially Filled|8000|3500|4500|2000|Execution for 2000
9|Replace Request(Z,Y)||||6000||||Request decrease in order quantity to 6000, leaving 2500 open
10||Execution(Z,Y)|Pending Replace|Pending Replace|8000|3500|4500|0|
11||Execution(Y)|Trade|Pending Replace|8000|4000|4000|500|Execution for 500
12||Execution(Z,Y)|Replaced|Partially Filled|6000|4000|2000|0|
13||Execution(Z)|Trade|Filled|6000|6000|0|2000|Execution for 2000` },
      { ref: "D.1.b", sub: "Sequencing", title: "One cancel/replace request is issued which is rejected before order becomes pending replace – then another one is issued which is accepted", sum: "The first replace is rejected at once; the second is accepted.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5||Cancel Reject(Y,X)||Partially Filled|||||Request is rejected
6||Execution(X)|Trade|Partially Filled|10000|1500|8500|500|Execution for 500
7||Execution(X)|Trade|Partially Filled|10000|3500|6500|2000|Execution for 2000
8|Replace Request(Z,X)||||6000||||Request decrease in order quantity to 6000, leaving 2500 open. Note that OrigClOrdID = X , as this is the last non rejected ClOrdID
9||Execution(Z,X)|Pending Replace|Pending Replace|10000|3500|6500|0|Note that OrigClOrdID = X
10||Execution(Z,X)|Replaced|Partially Filled|6000|3500|2500|0|Note that OrigClOrdID = X
11||Execution(Z)|Trade|Partially Filled|6000|5000|1000|1500|Execution for 1500` },
      { ref: "D.1.c", sub: "Sequencing", title: "One cancel/replace request is issued which is rejected after it is in pending replace – then another one is issued which is accepted", sum: "The first replace is rejected after Pending Replace; the second is accepted.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|
6||Execution(X)|Trade|Pending Replace|10000|1500|8500|500|Execution for 500. 'Pending replace' order status takes precedence over 'partially filled' order status
7||Cancel Reject(Y,X)||Partially Filled|||||Request is rejected (e.g. by trader/exchange)
8||Execution(X)|Trade|Partially Filled|10000|3500|6500|2000|Execution for 2000
9|Replace Request(Z,X)||||6000||||Request decrease in order quantity to 6000, leaving 2500 open. Note that OrigClOrdID = X as this is the last non rejected ClOrdID
10||Execution(Z,X)|Pending Replace|Pending Replace|10000|3500|6500|0|
~11||Cancel Reject(Z,X)||Partially Filled|||||If request is rejected (e.g. by trader/exchange)
11||Execution(Z,X)|Replaced|Partially Filled|6000|3500|2500|0|
12||Execution(Z)|Trade|Partially Filled|6000|5000|1000|1500|Execution for 1500` },
      { ref: "D.2.a", sub: "Chaining", title: "One cancel/replace request is issued followed immediately by another – broker processes sequentially", sum: "Two replace requests in a row; the broker handles them one at a time.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5|Replace Request(Z,Y)||||7000||||Request decrease in order quantity to 7000, leaving 6000 open. Note OrigClOrdID set to last non rejected ClOrdID i.e. Y (on an 'optimistic' basis)
6||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|Broker processes Replace (Y,X) first
7||Execution(Y,X)|Replaced|Partially Filled|8000|1000|7000|0|Broker processes Replace (Y,X) first
8||Execution(Z,Y)|Pending Replace|Pending Replace|8000|1000|7000|0|Broker then processes Replace (Z,Y). Note OrigClOrdID set to last accepted ClOrdID i.e. Y
9||Execution(Z,Y)|Replaced|Partially Filled|7000|1000|6000|0|Broker then processes Replace (Z,Y)
10||Execution(Z)|Trade|Filled|7000|7000|0|6000|Execution for 6000` },
      { ref: "D.2.b", sub: "Chaining", title: "One cancel/replace request is issued followed immediately by another – broker processes pending replaces before replaces", sum: "Two replace requests in a row; both are acknowledged before either is replaced.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5|Replace Request(Z,Y)||||7000||||Request decrease in order quantity to 7000, leaving 6000 open. Note OrigClOrdID set to last non rejected ClOrdID i.e. Y
6||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|Broker processes Replace (Y,X) first
7||Execution(Z,X)|Pending Replace|Pending Replace|8000|1000|7000|0|Broker then processes Replace (Z,Y). Note OrigClOrdID set to last accepted ClOrdID i.e. X
8||Execution(Y,X)|Replaced|Pending Replace|8000|1000|7000|0|Broker processes Replace (Y,X) first Note OrigClOrdID set to last accepted ClOrdID i.e. X. OrdStatus of Pending Replace takes precedence over Partially Filled
9||Execution(Z,Y)|Replaced|Partially Filled|7000|1000|6000|0|Broker then processes Replace (Z,Y) Note OrigClOrdID set to last accepted ClOrdID i.e. Y
10||Execution(Z)|Trade|Filled|7000|7000|0|6000|Execution for 6000` },
      { ref: "D.2.c", sub: "Chaining", title: "One cancel/replace request is issued followed immediately by another – both are rejected", sum: "Two replace requests in a row; both are rejected.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5|Replace Request(Z,Y)||||7000||||Request decrease in order quantity to 7000, leaving 6000 open. Note OrigClOrdID set to last non rejected ClOrdID i.e. Y
6||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|Broker processes Replace (Y,X) first
7||Cancel Reject(Y,X)||Partially Filled|||||Broker rejects first replace request Note OrigClOrdID set to last accepted ClOrdID i.e. X
8||Execution(Z,X)|Pending Replace|Pending Replace|10000|1000|9000|0|Broker then processes Replace (Z,Y). Note OrigClOrdID set to last accepted ClOrdID i.e. X
9||Cancel Reject(Z,X)||Partially Filled|||||Broker then rejects second replace request Note OrigClOrdID set to last accepted ClOrdID i.e. X
10||Execution(X)|Trade|Partially Filled|10000|7000|3000|6000|Execution for 6000` },
      { ref: "D.2.d", sub: "Chaining", title: "One cancel/replace request is issued followed immediately by another – broker rejects the second as order is pending replace", sum: "The second replace is rejected because the first is still pending.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Replace Request(Y,X)||||8000||||Request decrease in order quantity to 8000, leaving 7000 open
5|Replace Request(Z,Y)||||7000||||Request decrease in order quantity to 7000, leaving 6000 open Note OrigClOrdID set to last non rejected ClOrdID i.e. Y
6||Execution(Y,X)|Pending Replace|Pending Replace|10000|1000|9000|0|
7||Cancel Reject(Z,X)||Pending Replace|||||Rejected because broker does not support processing of order cancel replace request whilst order is pending cancel. CxlRejReason = 'Order already in pending cancel or pending replace status' OrigClOrdID set to last accepted ClOrdID i.e. X
8||Execution(Y,X)|Replaced|Partially Filled|8000|1000|7000|0|
9||Execution(Y)|Trade|Partially Filled|8000|3000|5000|2000|Execution for 2000`,
        note: "This matrix illustrates the case where the broker/order receiver does not support multiple outstanding order cancel or order cancel/replace requests." },
    ] },
    { id: "E", title: "Unsolicited/Reinstatement", desc: "Order restatements", scen: [
      { ref: "E.1.a", title: "Telephoned order", sum: "An order phoned to the broker is reported electronically.", rows: `
1|||||||||Order for 10000 phoned to broker
2||Execution|New|New|10000|0|0|0|Confirm that the broker has accepted the order – note that broker does not need to capture a ClOrdID
3||Execution|Trade|Partially Filled|10000|2000|8000|2000|Execution of 2000
4||Execution|Trade|Partially Filled|10000|3000|7000|1000|Execution of 1000
5||Execution|Trade|Filled|10000|10000|0|7000|Execution of 7000` },
      { ref: "E.1.b", title: "Unsolicited cancel of a part-filled order", sum: "The broker cancels a part-filled order after a verbal agreement.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|||||||||Broker verbally agrees to cancel order
5||Execution(X)|Canceled|Canceled|10000|1000|0|0|Broker signifies that order has been canceled - ExecRestatementReason = Verbal change`,
        note: "This scenario might occur if the buy-side has not implemented order cancel requests or alternatively there is an electronic communication problem at the point that the buy-side wishes to send a cancel request." },
      { ref: "E.1.c", title: "Unsolicited replacement of a part-filled order", sum: "The broker restates the order quantity after a verbal agreement.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|||||||||Broker verbally agrees to increase order quantity to 11000
4||Execution(X)|Restated|New|11000|0|11000|0|Broker signifies that order has been replaced ExecRestatementReason = Verbal
5||Execution(X)|Trade|Partially Filled|11000|1000|10000|1000|Execution for 1000
6|||||||||Broker verbally agrees to increase order quantity to 12000
7||Execution(X)|Restated|Partially Filled|12000|1000|11000|0|Broker signifies that order has been replaced ExecRestatementReason = Verbal change`,
        note: "This scenario might occur if the buy-side has not implemented order cancel/replace requests or alternatively there is an electronic communication problem at the point that the buy-side wishes to send a cancel replace request." },
      { ref: "E.1.d", title: "Unsolicited reduction of order quantity by sell side (e.g. for US ECNs to communicate Nasdaq SelectNet declines)", sum: "The sell-side reduces the order quantity on its own.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Restated|New|9000|0|9000|0|ExecRestatementReason="Partial Decline of OrderQty"
4||Execution(X)|Trade|Filled|9000|9000|0|9000|` },
      { ref: "E.1.e", title: "Unsolicited cancel of a 'cancel if not best' order", sum: "A 'cancel if not best' order is canceled when the market moves.", cols: "t recv sent exec ord oq px cq lv lq c", rows: `
1|New Order(X)||||10000|56||||ExecInst = Z ( Cancel if Not Best)
~2||Execution(X)|Rejected|Rejected|10000|56|0|0|0|If order is rejected by sell-side (broker, exchange, ECN) (e.g. if the order book is at 56.1-57.1 prior to this order)
2||Execution(X)|New|New|10000|56|0|10000|0|Order accepted as order book was 55.9-56.9 prior to this order. Order book is now 56.0-56.9
3||Execution(X)|Canceled|Canceled|10000|56|0|0|0|Order book moves to 56.1-57.0. Order is no longer best bid/offer so is canceled with ExecRestatementReason ="Canceled, Not Best"` },
      { ref: "E.1.f", title: "Order is sent to exchange, held waiting for activation and then activated", sum: "A stop order waits off the book, is activated, then fills.", rows: `
1|New Order(X)||||10000||||Entry of a stop (OrdType = 3), stop limit (OrdType = 4), At the Close (TimeInForce = 7), etc, order. E.g. an order that is held off the book waiting for activation subject to specified conditions.
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by trader / exchange
2||Execution(X)|New|New|10000|0|10000|0|Trader / exchange acknowledge receipt of order but does not enter it into the book at activation conditions are not met (WorkingIndicator = N). Note that if the conditions are met on entry, this WorkingIndicator is not sent.
3||Execution(X)|Triggered by (Trading System)|New|10000|0|10000|0|Activation conditions are reached. Trader / exchange acknowledge that order is put on book (WorkingIndicator = Y). Note that this message can be implicit in situations where there is an immediate fill or partial fill (as any state other than New / Pending New means the order has been added to the book and is working).
4||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution of 2000
5||Execution(X)|Trade|Filled|10000|10000|0|8000|Execution of 8000` },
    ] },
    { id: "F", title: "Order Reject", desc: "Order rejections", scen: [
      { ref: "F.1.a", title: "Order rejected due to duplicate ClOrdID", sum: "A second order reuses a ClOrdID and is rejected.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|New Order(X)||||15000||||Order submitted with the same order id.
5||Execution(X)|Rejected|Partially Filled|10000|1000|9000|0|OrdRejReason = duplicate order. Note combining a reject of the order for 15000 with a status on the first order for 10000 (which is partially filled)` },
      { ref: "F.1.b", title: "PossResend and duplicate ClOrdID", sum: "A possible resend gets a status reply; a true duplicate is rejected.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3|New Order(X)||||10000||||PossResend=Y
4||Execution(X)|Order Status|New|10000|0|10000||Because order X has already been received, confirm back the current state of the order. Last Qty not required when ExecType = Order Status
5|New Order(X)||||20000||||PossResend=N or not set
6||Execution(X)|Rejected|New|10000|0|10000||OrdRejReason = duplicate order. Note combining a reject of the second order for 20000 with a status on the first order for 10000.
7|New Order(Y)||||15000||||PossResend=Y
8||Execution(Y)|New|New|15000|0|15000|0|Because order Y has not been received before, confirm back as a new order.` },
      { ref: "F.1.c", title: "Order rejected because the order has already been verbally submitted", sum: "An electronic order arrives after the same order was placed by phone.", rows: `
1|New Order(X)||||10000||||Order for 10000 sent electronically
2|||||||||Order passed verbally as there is communication problem and order does not arrive. The verbally passed order starts getting executed
3||Execution(X)|Rejected|Rejected|10000|0|0|0|Order finally arrives and is detected as a duplicate of a verbal order and is therefore rejected. OrdRejReason = duplicate of a verbal order`,
        note: "Note that the sell-side may employ a number of mechanisms to detect that the electronic order is potentially a duplicate of a verbally passed order, e.g.: checking the possdup flag on the order message header; checking the incoming order details against other orders from the same client (e.g. side, quantity); looking at the transact time on the order as a guide to 'staleness'." },
    ] },
    { id: "G", title: "Status", desc: "Order status information", scen: [
      { ref: "G.1.a", title: "Order status request rejected for unknown order", sum: "A status request for an unknown order is rejected.", rows: `
1|New Order(X)||||10000||||
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4|Status Request(Y)||||||||
5||Execution(Y)|Order Status|Rejected|0|0|0||OrdRejReason = unknown order. LastQty not required when ExecType=Order Status` },
      { ref: "G.1.b", title: "Transmitting a CMS-style \"Nothing Done\" in response to a status request", sum: "A status request is answered with 'Nothing Done'.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|Status Request(X)||||||||
4||Execution(X)|Order Status|New|10000|0|10000|0|Text="Nothing Done"` },
      { ref: "G.1.c", title: "Order sent, immediately followed by a status request. Subsequent status requests sent during life of order", sum: "Status requests are answered throughout the order's life.", rows: `
1|New Order(X)||||10000||||
2|Status Request(X)||||||||
3||Execution(X)|Order Status|Pending New|10000|0|10000||Sent in response to status request. LastQty not required when ExecType=Order Status
~4||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected
4||Execution(X)|New|New|10000|0|10000|0|
5|Status Request(X)||||||||
6||Execution(X)|Order Status|New|10000|0|10000||Sent in response to status request.
7||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution for 2000
8|Status Request(X)||||||||
9||Execution(X)|Order Status|Partially Filled|10000|2000|8000||Sent in response to status request
10||Execution(X)|Trade|Filled|10000|10000|0|8000|Execution for 8000
11|Status Request(X)||||||||
12||Execution(X)|Order Status|Filled|10000|10000|0||Sent in response to status request
13|Replace Request(Y,X)||||12000||||Request to increase order qty
14||Execution(Y,X)|Pending Replace|Pending Replace|10000|10000|0|0|
15||Execution(Y,X)|Replaced|Partially Filled|12000|10000|2000|0|
16|Status Request(X)||||||||
17||Execution(Y,X)|Order Status|Partially Filled|12000|10000|2000||Sent in response to status request. Note reference to X to allow tie back of execution report to status request
18|Status Request(Y)||||||||
19||Execution(Y)|Order Status|Partially Filled|12000|10000|2000||Sent in response to status request` },
    ] },
    { id: "H", title: "GT", desc: "Multi-day orders (GTC)", scen: [
      { ref: "H.1.a", title: "GTC order partially filled, restated (renewed) and partially filled the following day", sum: "A GTC order is restated the next morning and fills further.", cols: "t recv sent exec ord oq cq lv lq doq dcq c", rows: `
Day 1,1|New Order(X)||||10000||||||
Day 1,2||Execution(X)|New|New|10000|0|10000|0|||
Day 1,3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|||Execution for 2000
Day 1,4||Execution(X)|Done for Day|Done for Day|10000|2000|8000|0|||Optional at end of trading day
Day 2,1||Execution(X)|Restated|Partially Filled|10000|2000|8000|0|8000|0|ExecRestatementReason = GTC renewal/restatement (no change) – optionally sent the following morning
Day 2,2||Execution(X)|Trade|Partially Filled|10000|3000|7000|1000|8000|1000|Execution for 1000` },
      { ref: "H.1.b", title: "GTC order with partial fill, a 2:1 stock split then a partial fill and fill the following day", sum: "A 2:1 stock split doubles a GTC order's quantities overnight.", cols: "t recv sent exec ord oq cq lv lq doq dcq c", rows: `
Day 1,1|New Order(X)||||10000||||||
Day 1,2||Execution(X)|New|New|10000|0|10000|0|||
Day 1,3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|||Execution for 2000 @ 50
Day 1,4||Execution(X)|Done for Day|Done for Day|10000|2000|8000|0|||Optional at end of trading day
Day 2,1||Execution(X)|Restated|Partially Filled|20000|4000|16000|0|16000|0|Sent the following morning after the split ExecRestatementReason = GTC corporate action. AvgPx=25, DayAvgPx=0
Day 2,2||Execution(X)|Trade|Partially Filled|20000|9000|11000|5000|16000|5000|Execution for 5000
Day 2,3||Execution(X)|Trade|Filled|20000|20000|0|11000|16000|16000|Execution for 11000` },
      { ref: "H.1.c", title: "GTC order partially filled, restated (renewed) and canceled the following day", sum: "A GTC order is restated, then canceled the next day.", cols: "t recv sent exec ord oq cq lv lq doq dcq c", rows: `
Day 1,1|New Order(X)||||10000||||||
Day 1,2||Execution(X)|New|New|10000|0|10000|0|||
Day 1,3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|||Execution for 2000
Day 1,4||Execution(X)|Done for Day|Done for Day|10000|2000|8000|0|||Optional at end of trading day
Day 2,1||Execution(X)|Restated|Partially Filled|10000|2000|8000|0|8000|0|ExecRestatementReason = GTC renewal/restatement (no change) – optionally sent the following morning
Day 2,2|Cancel Request(Y,X)||||10000||||||
~Day 2,3||Cancel Reject(Y,X)||Partially Filled|||||||If rejected by salesperson
Day 2,3||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|2000|8000|0|8000|0|
~Day 2,4||Cancel Reject(Y,X)||Partially Filled|||||||If rejected by trader/exchange
Day 2,4||Execution(Y,X)|Canceled|Canceled|10000|2000|0|0|8000|0|` },
      { ref: "H.1.d", title: "GTC order partially filled, restated (renewed) followed by replace request to increase quantity", sum: "A GTC order is restated, then its quantity is increased.", cols: "t recv sent exec ord oq cq lv lq doq dcq c", rows: `
Day 1,1|New Order(X)||||10000||||||
Day 1,2||Execution(X)|New|New|10000|0|10000|0|||
Day 1,3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|||Execution for 2000
Day 1,4||Execution(X)|Done for Day|Done for Day|10000|2000|8000|0|||Optional at end of trading day
Day 2,1||Execution(X)|Restated|Partially Filled|10000|2000|8000|0|8000|0|ExecRestatementReason = GTC renewal/restatement (no change) – optionally sent the following morning
Day 2,2|Replace Request(Y,X)||||15000||||||Increasing qty
~Day 2,3||Cancel Reject(Y,X)||Partially Filled|||||||If rejected by salesperson
Day 2,3||Execution(Y,X)|Pending Replace|Pending Replace|10000|2000|8000|0|8000|0|
Day 2,4||Execution(X)|Trade|Pending Replace|10000|3000|7000|1000|8000|1000|Execution for 1000
~Day 2,5||Cancel Reject(Y,X)||Partially Filled|||||||If rejected by trader/exchange
Day 2,5||Execution(Y,X)|Replaced|Partially Filled|15000|3000|12000|0|13000|1000|` },
    ] },
    { id: "I", title: "TimeInForce", desc: "Non-resting orders (IOC, FOK)", scen: [
      { ref: "I.1.a", title: "Fill or Kill order cannot be filled", sum: "A Fill or Kill order cannot be filled and is canceled.", rows: `
1|New Order(X)||||10000||||Order is FOK
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Canceled|Canceled|10000|0|0|0|If order cannot be immediately filled` },
      { ref: "I.1.b", title: "Immediate or Cancel order that cannot be immediately hit", sum: "An Immediate or Cancel order part-fills; the rest is canceled.", rows: `
1|New Order(X)||||10000||||Order is IOC
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4||Execution(X)|Canceled|Canceled|10000|1000|0|0|If order cannot be immediately hit` },
    ] },
    { id: "J", title: "Execution Cancels/Corrects", desc: "Execution corrections and cancellations", scen: [
      { ref: "J.1.a", title: "Filled order, followed by correction and cancellation of executions", sum: "Executions on a filled order are canceled and corrected.", cols: "t recv sent exec ord oq cq lv avg lq lpx eid c", rows: `
1|New Order(X)||||10000|||||||
~2||Execution(X)|Rejected|Rejected|10000|0|0||0||A|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|0||B|
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|100|1000|100|C|Execution for 1000 @ 100
4||Execution(X)|Trade|Filled|10000|10000|0|109|9000|110|D|Execution for 9000 @ 110
5||Execution(X)|Trade Cancel|Partially Filled|10000|9000|1000|110|0|0|E (C)|Cancel execution for 1000.
6||Execution(X)|Trade Correct|Partially Filled|10000|9000|1000|100|9000|100|F (D)|Correct price on execution for 9000 to 100.
7||Execution(X)|Trade|Filled|10000|10000|0|102|1000|120|G|Execution for 1000 @ 120
8||Execution(X)|Trade Correct|Filled|10000|10000|0|120|9000|120|H (F)|Correct price on execution for 9000 to 120
9|Replace Request(Y,X)||||12000|||||||Request to increase order qty
10||Execution(Y,X)|Pending Replace|Pending Replace|10000|10000|0|120|0|0|I|
11||Execution(Y,X)|Replaced|Partially Filled|12000|10000|2000|120|0|0|J|
12||Execution(Y)|Trade Correct|Partially Filled|12000|10500|1500|120|9500|120|K (H)|Correct execution of 9000 @ 120 to 9500 @ 120` },
      { ref: "J.1.b", title: "A canceled order followed by a busted execution and a new execution", sum: "An execution on a canceled order is busted and replaced.", cols: "t recv sent exec ord oq cq lv lq eid c", rows: `
1|New Order(X)||||10000|||||
2||Execution(X)|New|New|10000|0|10000|0|A|
3||Execution(X)|Trade|Partially Filled|10000|5000|5000|5000|B|LastPx=50
4|Cancel Request(Y,X)||||10000|||||
5||Execution(Y,X)|Pending Cancel|Pending Cancel|10000|5000|5000|0|C|
6||Execution(Y,X)|Canceled|Canceled|10000|5000|0|0|D|
7||Execution(X)|Trade Cancel|Canceled|10000|0|0|0|E (B)|Cancel of the execution. 'Canceled' order status takes precedence over 'New'
8||Execution(X)|Trade|Canceled|10000|4000|0|4000|F|Fill for 4000. LastPx=51` },
      { ref: "J.1.c", title: "GTC order partially filled, restated (renewed) and partially filled the following day, with corrections of quantity on both executions", sum: "Quantities on two days' executions of a GTC order are corrected.", cols: "t recv sent exec ord oq cq lv lq doq dcq eid c", rows: `
Day 1,1|New Order(X)||||10000|||||||
Day 1,2||Execution(X)|New|New|10000|0|10000|0|||A|
Day 1,3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|||B|Execution for 2000
Day 1,4||Execution(X)|Done for Day|Done for Day|10000|2000|8000|0|||C|Optional at end of trading day
Day 2,1||Execution(X)|Restated|Partially Filled|10000|2000|8000|0|8000|0|D|ExecRestatementReason = GTC renewal/restatement (no change) – optionally sent the following morning
Day 2,2||Execution(X)|Trade|Partially Filled|10000|3000|7000|1000|8000|1000|E|Execution for 1000
Day 2,3||Execution(X)|Trade Correct|Partially Filled|10000|2500|7500|1500|8500|1000|F (B)|Correct quantity on previous day's execution from 2000 to 1500
Day 2,4||Execution(X)|Trade Correct|Partially Filled|10000|2000|8000|500|8500|500|G (E)|Correct quantity on today's execution from 1000 to 500` },
      { ref: "J.1.d", title: "Part-filled order Done for day followed by trade correction and bust", sum: "An execution on a Done for Day order is corrected, then busted.", cols: "t recv sent exec ord oq cq lv lq eid c", rows: `
1|New Order(X)||||10000|||||
2||Execution(X)|New|New|10000|0|10000|0|A|
3||Execution(X)|Trade|Partially Filled|10000|5000|5000|5000|B|LastPx=50
4||Execution(X)|Done for Day|Done for Day|10000|5000|0|0|C|Done for day message sent
5||Execution(X)|Trade Correct|Done for Day|10000|4000|0|4000|D (B)|Correct quantity on execution to 4000. LastPx = 50
6||Execution(X)|Trade Cancel|Done for Day|10000|0|0|0|E (D)|Done for Day OrdStatus takes precedence` },
    ] },
    { id: "K", title: "Trading Halt", desc: "Trading halts", scen: [
      { ref: "K.1.a", title: "Trading Halt – Reinstate", sum: "The order survives a trading halt and fills afterwards.", rows: `
1|New Order(X)||||10000||||ExecInst set to reinstate on trading halt
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|||||||||Trading halt established
4|||||||||Trading halt lifted
5||Execution(X)|Trade|Filled|10000|10000|0|10000|` },
      { ref: "K.1.b", title: "Trading Halt – Cancel", sum: "The order is canceled because of a trading halt.", rows: `
1|New Order(X)||||10000||||ExecInst set to cancel on trading halt
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|
3|||||||||Trading halt established
4||Execution|Canceled|Canceled|10000|0|0|0|Order canceled due to trading halt. ExecRestatementReason = Canceled due to trading halt` },
    ] },
    { id: "L", title: "Miscellaneous", desc: "Miscellaneous", scen: [
      { ref: "L.1.a", title: "Transmitting a guarantee of execution prior to execution (Stopped/Guarantee)", sum: "The sell-side guarantees a price before executing (Stopped).", cols: "t recv sent exec ord oq cq lv lq lpx c", rows: `
1|New Order(X)||||10000|||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0||If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0||
3||Execution(X)|Stopped|Stopped|10000|0|10000|1000|50.10|Text="You are guaranteed to buy 1000 at 50.10"; This is similar to the concept of a 'protected' trade. Not actually reporting a trade, so ExecType = Stopped
4||Execution(X)|Trade|Stopped|10000|1000|9000|1000|50.00|Executed price is better than guaranteed` },
      { ref: "L.1.b", title: "Use of CashOrderQty", sum: "An order for a cash amount is converted into a quantity.", cols: "t recv sent exec ord oq coq cq lv lq lpx c", rows: `
1|New Order(X)|||||10000|||||Currency=EUR. A buy order to invest 10,000 EUR.
~2||Execution(X)|Rejected|Rejected||10000|0|0|0||If order is rejected
2||Execution(X)|New|New|500|10000|0|500|0||Assuming product has a unit price of 20 EUR at time of order receipt
3||Execution(X)|Trade|Partially Filled|500|10000|200|300|200|20.1|Execution of 200 @20.1 (i.e. does not have to be at the 'conversion price' of 20)
4||Execution(X)|Trade|Filled|500|10000|500|0|300|20.2|Execution of 300 @20.2 (i.e. does not have to be at the 'conversion price' of 20)` },
    ] },
  ],

  /* Chapter 4: exchanges and centralized marketplaces. These supersede the general scenarios with the same ref. */
  exchangeIntro: "These cases supplement the general matrices and supersede the general ones when implementing the FIX Protocol for exchanges and centralized marketplaces. General scenarios not mentioned here apply to the exchange environment too.",
  exchangeRules: [
    "Filled and Canceled are considered to be terminal states of an order, i.e. a state transition from Filled or Canceled to Partially Filled or Pending Replace should be avoided.",
    "Pending order states requiring additional messages should be avoided in the interest of performance.",
    "The initial OrdStatus may not be New: the order might have been executed immediately, so it can also be Partially Filled or Filled. It can even be Canceled for Fill or Kill and Immediate or Cancel orders that could not be executed immediately.",
    "Message flows with explicit messages to convey the order state New are equally possible.",
  ],
  exchange: [
    { id: "A", title: "Vanilla", scen: [
      { ref: "A.1.a", title: "Filled order after order rests on book", sum: "The order rests on the book, then fills in three executions.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by salesperson
2||Execution(X)|New|New|10000|0|10000|0|
~3||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by trader/exchange
3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution of 2000
4||Execution(X)|Trade|Partially Filled|10000|3000|7000|1000|Execution of 1000
5||Execution(X)|Trade|Filled|10000|10000|0|7000|Execution of 7000` },
      { ref: "A.1.b", title: "Part-filled day order after order rests on book, done for day", sum: "The order rests on the book, part-fills, then is Done for Day.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by the exchange
2||Execution(X)|New|New|10000|0|10000|0|
3||Execution(X)|Trade|Partially Filled|10000|2000|8000|2000|Execution of 2000
4||Execution(X)|Trade|Partially Filled|10000|3000|7000|1000|Execution of 1000
5||Execution(X)|Done for Day|Done for Day|10000|3000|0|0|Assuming day order. See other examples which cover GT orders` },
      { ref: "A.1.c", title: "Order filled upon hitting the book", sum: "The first report is already Filled: no New is sent.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by the exchange
2||Execution(X)|Trade|Filled|10000|10000|0|10000|Immediate execution of 10000` },
      { ref: "A.1.d", title: "Order partially filled upon hitting the book", sum: "The first report is already Partially Filled.", rows: `
1|New Order(X)||||10000||||
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by the exchange
2||Execution(X)|Trade|Partially Filled|10000|7000|3000|7000|Immediate execution of 7000` },
    ] },
    { id: "I", title: "TimeInForce", scen: [
      { ref: "I.1.a", title: "Fill or Kill order that cannot be filled", sum: "Order X shows separate messages; order Y shows the bundled form.", rows: `
1|New Order(X)||||10000||||Order is FOK
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker,the exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|If messages are not bundled
3||Execution(X)|Canceled|Canceled|10000|0|0|0|If order cannot be immediately filled
4|New Order(Y)||||10000||||Order is FOK
~5||Execution(Y)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
6||Execution(Y)|Canceled|Canceled|10000|0|0|0|If message bundling is being used and order cannot be immediately filled` },
      { ref: "I.1.b", title: "Immediate or Cancel order that cannot immediately be hit completely", sum: "Order X shows separate messages; order Y shows the bundled form.", rows: `
1|New Order(X)||||10000||||Order is IOC
~2||Execution(X)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
2||Execution(X)|New|New|10000|0|10000|0|If messages are not bundled
3||Execution(X)|Trade|Partially Filled|10000|1000|9000|1000|Execution for 1000
4||Execution(X)|Canceled|Canceled|10000|1000|0|0|If order cannot be immediately hit completely
5|New Order(Y)||||10000||||Order is IOC
~6||Execution(Y)|Rejected|Rejected|10000|0|0|0|If order is rejected by sell-side (broker, exchange, ECN)
6||Execution(Y)|Trade|Canceled|10000|1000|9000|1000|If message bundling is being used and execution of 1000 occurs immediately upon hitting the book` },
    ] },
  ],
};
