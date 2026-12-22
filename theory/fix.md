# FIX Protocol (FIX 4.2)

Markdown copy of the FIX Protocol track in the [Tech Academy](../linux-academy.html). It is generated from the course data in `academy/courses/fix/`, so it matches the platform; only the interactive parts (clickable fields, exercises, progress) are missing.

In messages, `^A` marks the SOH delimiter (ASCII `0x01`). BodyLength (9) and CheckSum (10) are the real calculated values for each example.

- [Module 1: FIX Message Structure and Tags](#module-1-fix-message-structure-and-tags)
- [Module 2: Additional Message Types](#module-2-additional-message-types)
- [Module 1: The Order State Machine](#module-1-the-order-state-machine)
- [Tag reference](#tag-reference)

---

## Module 1: FIX Message Structure and Tags

How a FIX message is built and read, and the administrative messages that run a session.

**By the end you can:**

- Explain what a FIX message is.
- Identify the header, body and trailer.
- Explain the structure of a tag: number, name, value.
- Recognise the SOH delimiter.
- Identify the important standard header fields.
- Identify the standard trailer fields.
- Distinguish required, optional and conditionally required fields.
- Explain the purpose of MsgType (35).
- Distinguish administrative and application messages.
- Explain the seven administrative messages: Logon, Heartbeat, Test Request, Resend Request, Reject, Sequence Reset, Logout.

**Lessons:**

1. [What is FIX Protocol?](#module-1-lesson-1-what-is-fix-protocol)
2. [FIX Message Structure](#module-1-lesson-2-fix-message-structure)
3. [Required and Optional Fields](#module-1-lesson-3-required-and-optional-fields)
4. [Introduction to Message Types](#module-1-lesson-4-introduction-to-message-types)
5. [Administrative FIX Messages](#module-1-lesson-5-administrative-fix-messages)
6. [Common Order Management Messages](#module-1-lesson-6-common-order-management-messages)

### Module 1 lesson 1: What is FIX Protocol?

*FIX is the messaging protocol trading firms use to exchange orders, executions and market data electronically.*

<p><b>FIX</b> (Financial Information eXchange) is a messaging protocol used by financial institutions (Investment banks, Brokers and dealers, Asset managers, Hedge funds, Stock exchanges, Electronic trading platforms) to exchange trading information (Orders, Order acknowledgements, Executions, Market data, Quotes, Trade confirmations) electronically.</p>

#### Example: Placing an Order

<p>A client wants to buy 100 shares of Apple (AAPL) through a broker.</p>

**1. Client sends a New Order Single (CLIENT1 → BROKER1)**

```text
8=FIX.4.2^A9=124^A35=D^A49=CLIENT1^A56=BROKER1^A34=2^A52=20261222-10:00:00.000^A11=ORD-1001^A21=1^A55=AAPL^A54=1^A60=20261222-10:00:00.000^A38=100^A40=1^A10=132^A
```

**2. Broker responds with an Execution Report (BROKER1 → CLIENT1)**

```text
8=FIX.4.2^A9=147^A35=8^A49=BROKER1^A56=CLIENT1^A34=2^A52=20261222-10:00:01.000^A37=BRK-9001^A17=EXEC-9001^A20=0^A150=0^A39=0^A11=ORD-1001^A55=AAPL^A54=1^A38=100^A151=100^A14=0^A6=0^A10=239^A
```

#### What happened?

<p>The broker acknowledged the order. The order is accepted and currently open; it has not been executed yet.</p><table><tr><th>Message</th><th>Tag 35</th><th>Meaning</th></tr><tr><td>New Order Single</td><td><code>35=D</code></td><td>Client submits an order</td></tr><tr><td>Execution Report</td><td><code>35=8</code></td><td>Broker reports order status</td></tr></table><p>Complete illustrative FIX 4.2 messages with calculated BodyLength (9) and CheckSum (10).</p>

#### Key takeaways

<ul><li>FIX provides a standard way for different trading systems to exchange messages, even when those systems are built by different companies.</li></ul>

<details><summary>Knowledge check (2)</summary>

- What is FIX?<br>**Answer:** A messaging protocol for exchanging trading information electronically. FIX defines the messages trading systems exchange.
- In the example, what does the broker's Execution Report tell the client?<br>**Answer:** The order is accepted and open; nothing has executed yet. <code>39=0</code> (New), <code>14=0</code> filled and <code>151=100</code> still open.

</details>

### Module 1 lesson 2: FIX Message Structure

*Header, body and trailer: what each section does, its fields, and how fields are delimited.*

<p>Every FIX message has three sections: <b>Header</b>, <b>Body</b> and <b>Trailer</b>. Each section has a specific responsibility.</p>

#### Header

*Identifies, routes and controls the message.*

<p>The Header identifies the message and provides information required to route and process it.</p><table><tr><th>Tag</th><th>Field</th><th>Purpose</th><th>Required</th></tr><tr><td>8</td><td>BeginString</td><td>FIX protocol version</td><td><span>Required</span></td></tr><tr><td>9</td><td>BodyLength</td><td>Length of the message body</td><td><span>Required</span></td></tr><tr><td>35</td><td>MsgType</td><td>Type of FIX message</td><td><span>Required</span></td></tr><tr><td>49</td><td>SenderCompID</td><td>Sending system</td><td><span>Required</span></td></tr><tr><td>56</td><td>TargetCompID</td><td>Receiving system</td><td><span>Required</span></td></tr><tr><td>34</td><td>MsgSeqNum</td><td>Message sequence number</td><td><span>Required</span></td></tr><tr><td>52</td><td>SendingTime</td><td>Time the message was sent</td><td><span>Required</span></td></tr></table><p><b>Important rules:</b></p><ul><li>Tags 8, 9 and 35 must appear first, in that order.</li><li>The remaining standard header fields follow the applicable FIX ordering rules.</li><li>Additional optional header fields may also be present.</li></ul>

#### Body

*Carries the business content (e.g. order, execution).*

<p>The Body contains the actual information being communicated. Its fields depend on the message type identified by Tag 35. For example:</p><p><b>New Order Single</b> (<code>35=D</code>)</p><table><tr><th>Tag</th><th>Field</th><th>Example value</th><th>Required</th></tr><tr><td>11</td><td>ClOrdID</td><td><code>ORD-1001</code></td><td><span>Required</span></td></tr><tr><td>55</td><td>Symbol</td><td><code>AAPL</code></td><td><span>Required</span></td></tr><tr><td>54</td><td>Side</td><td><code>1</code> (Buy)</td><td><span>Required</span></td></tr><tr><td>38</td><td>OrderQty</td><td><code>100</code></td><td><span>Conditional</span> unless CashOrderQty is used</td></tr><tr><td>40</td><td>OrdType</td><td><code>2</code> (Limit)</td><td><span>Required</span></td></tr><tr><td>44</td><td>Price</td><td><code>200.00</code></td><td><span>Conditional</span> for limit orders</td></tr></table><p><b>Execution Report</b> (<code>35=8</code>)</p><table><tr><th>Tag</th><th>Field</th><th>Example value</th><th>Required</th></tr><tr><td>37</td><td>OrderID</td><td><code>BRK-9001</code></td><td><span>Required</span></td></tr><tr><td>11</td><td>ClOrdID</td><td><code>ORD-1001</code></td><td><span>Conditional</span> when the order had one</td></tr><tr><td>17</td><td>ExecID</td><td><code>EXEC-9001</code></td><td><span>Required</span></td></tr><tr><td>150</td><td>ExecType</td><td><code>0</code> (New)</td><td><span>Required</span></td></tr><tr><td>39</td><td>OrdStatus</td><td><code>0</code> (New)</td><td><span>Required</span></td></tr><tr><td>55</td><td>Symbol</td><td><code>AAPL</code></td><td><span>Required</span></td></tr><tr><td>54</td><td>Side</td><td><code>1</code> (Buy)</td><td><span>Required</span></td></tr><tr><td>38</td><td>OrderQty</td><td><code>100</code></td><td><span>Conditional</span></td></tr></table><p>The Body is not fixed. Different message types have different field definitions and requirements: <i>Required</i> above means required in that message type (<a href="#module-1-lesson-3-required-and-optional-fields">Lesson 3: Required and Optional Fields</a>).</p>

#### Trailer

*Marks the end and provides message integrity (checksum).*

<p>The Trailer marks the end of the message and contains the checksum.</p><table><tr><th>Tag</th><th>Field</th><th>Purpose</th><th>Required</th></tr><tr><td>93</td><td>SignatureLength</td><td>Length of the signature, when present</td><td><span>Conditional</span> with 89</td></tr><tr><td>89</td><td>Signature</td><td>Signature data, when present</td><td><span>Optional</span></td></tr><tr><td>10</td><td>CheckSum</td><td>Message integrity check</td><td><span>Required</span></td></tr></table><p><b>Important rules:</b></p><ul><li>Tag 10 is mandatory.</li><li>Tag 10 must always be the last field.</li><li>Tags 93 and 89 are optional and used when message signing is implemented.</li></ul>

**New Order Single (35=D) · Buy 100 shares of AAPL at 200.00 (Limit)**

```text
8=FIX.4.2^A9=100^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A11=ORD-1001^A55=AAPL^A54=1^A38=100^A40=2^A44=200.00^A10=006^A
```

<sub>BodyLength (9) and CheckSum (10) are calculated for this exact message.</sub>

**Reading the message:**

- **Header**: Identifies the FIX version, message type, sender, receiver, sequence number and sending time.
- **Body**: Describes an order to buy 100 shares of AAPL with a limit price of 200.00.
- **Trailer**: Contains the checksum.

<div><b>Delimiter (SOH)</b><span>FIX uses the SOH (Start of Header) control character, ASCII <code>0x01</code>, to separate fields. The pipe character is only a readable substitute in documentation; it is not the actual FIX delimiter.</span><span><span>SOH (0x01)</span><span>Terminal: ^A</span><span>Docs: |</span></span></div>

<details><summary>Technical note: Seeing SOH on a Linux server</summary>

<p><code>cat -v fix.log</code> shows SOH as <code>^A</code> (see `cat`). To read a log with pipes instead: <code>tr '\001' '|' &lt; fix.log | less</code> (see `tr` and `less`). Search for <code>35=D</code>, not <code>|35=D|</code>: the file has no pipes.</p>

</details>

#### Key takeaways

<ul><li>Header → Body → Trailer, always in that order.</li><li><code>8</code>, <code>9</code>, <code>35</code> come first; CheckSum (<code>10</code>) is always last.</li><li>The body depends on <code>35</code>; header and trailer are standard.</li><li>SOH (<code>0x01</code>) separates fields; <code>^A</code> and <code>|</code> are only how it is displayed.</li></ul>

<details><summary>Knowledge check (5)</summary>

- Which three fields must start every FIX message, in order?<br>**Answer:** 8, 9, 35. BeginString (8), BodyLength (9), MsgType (35), always in that order.
- Which tag must always be the last field in a FIX message?<br>**Answer:** 10 CheckSum. CheckSum (10) is mandatory and always last.
- Click the field that identifies <b>who sent</b> the message. (message: New Order Single (35=D) · illustrative)<br>**Answer:** tag 49. SenderCompID (49): CLIENT1 sent this order.
- What separates the fields of a FIX message?<br>**Answer:** SOH, ASCII 0x01. SOH (0x01) is the delimiter; <code>|</code> and <code>^A</code> are only how logs display it.
- This message has <b>three</b> structural mistakes. Click the fields that are wrong, then press Check. (Ignore the BodyLength and CheckSum values themselves.)

</details>

### Module 1 lesson 3: Required and Optional Fields

*How message definitions mark each field: required, optional or conditionally required, and what happens when a required field is missing.*

<p>Every FIX message definition lists its fields and says, for each, whether it must be present. In the FIX 4.2 specification this is the <b>Req'd</b> column (<code>Y</code> or <code>N</code>), plus conditions written in the field's comment.</p>

<div><div><b>Required</b><p>Must be present. Without it the message does not satisfy its definition.</p><p>New Order Single: Symbol (55), Side (54)</p></div><div><b>Optional</b><p>May be included when relevant; otherwise left out.</p><p>New Order Single: Text (58)</p></div><div><b>Conditionally required</b><p>Becomes mandatory when a stated condition is met.</p><p>New Order Single: Price (44) for limit orders; OrderQty (38) unless CashOrderQty is used</p></div></div>

> **FIX 4.2 specification:** Requirements are <b>message-specific</b>: each message definition sets its own. A field required in one message may be optional, or not used at all, in another. Symbol (55) is required in a New Order Single, while a Logon doesn't use it at all. The trailer has its own example: SignatureLength (93) is required only when a Signature (89) is present (<a href="#module-1-lesson-2-fix-message-structure">Lesson 2: FIX Message Structure</a>).

#### What if a required field is missing?

<p>The receiver answers with a <code>35=3</code> Reject and <code>373=1</code> (Required tag missing).</p>

*Exercise in the academy: Classify each field <b>as it appears in a FIX 4.2 New Order Single</b>, or in the trailer for 93.*

#### Key takeaways

<ul><li>Each field is required, optional or conditionally required, and this is set per message type.</li><li>A missing required field is answered with a Reject (<code>35=3</code>, <code>373=1</code>).</li></ul>

<details><summary>Knowledge check (3)</summary>

- A field is optional in an Execution Report. Is it therefore optional in every message?<br>**Answer:** No, requirements are defined per message type. Each message definition sets its own requirements, so the same field can be required in one message and optional in another.
- What does "conditionally required" mean?<br>**Answer:** Required when a condition in the message definition is met. For example Price is required when the order is a limit order.
- A New Order Single arrives without Symbol (55). What happens?<br>**Answer:** The receiver rejects the message. A missing required field means the message cannot be processed as intended, so it is rejected.

</details>

### Module 1 lesson 4: Introduction to Message Types

*What MsgType (35) tells the receiver, and the difference between administrative and application messages.*

<p>MsgType (35) identifies the type of message being sent. It tells the receiving system <b>how to interpret the message</b>, and therefore which body fields to expect.</p>

#### Two broad categories

<div><a href="#/m/fix-m1/5"><b>Administrative messages</b><span>Run the FIX session.</span><span><code>A</code> Logon · <code>0</code> Heartbeat · <code>1</code> Test Request · <code>2</code> Resend Request · <code>3</code> Reject · <code>4</code> Sequence Reset · <code>5</code> Logout</span><span>Lesson 5 →</span></a><a href="#/m/fix-m1/6"><b>Application messages</b><span>Carry business information.</span><span><code>D</code> New Order Single · <code>8</code> Execution Report · <code>F</code> Order Cancel Request · <code>G</code> Order Cancel/Replace Request · <code>9</code> Order Cancel Reject</span><span>Lesson 6 →</span></a></div>

<details><summary>Technical note: On the server: find messages by type</summary>

<p>Because every message carries <code>35=</code>, it is the quickest way to filter a log with `grep`: <code>grep -c "35=A" fix.log</code> counts logons, <code>grep "35=8" fix.log</code> lists execution reports.</p>

</details>

#### Key takeaways

<ul><li><code>35</code> tells the receiver how to read the body.</li><li>Administrative messages run the session; application messages carry business information.</li></ul>

<details><summary>Knowledge check (4)</summary>

- Which tag identifies the message type?<br>**Answer:** 35. MsgType (35).
- What does <code>35=D</code> mean in FIX 4.2?<br>**Answer:** New Order Single. D is New Order Single.
- Is an Execution Report (<code>35=8</code>) an administrative or an application message?<br>**Answer:** Application. It reports on an order: business information, so application level.
- Match each MsgType value with its message.<br>**Answer:** `A` → Logon, `0` → Heartbeat, `5` → Logout, `D` → New Order Single, `8` → Execution Report.

</details>

### Module 1 lesson 5: Administrative FIX Messages

*The seven FIX 4.2 messages that run a session: Logon, Heartbeat, Test Request, Resend Request, Reject, Sequence Reset and Logout.*

<p>Administrative messages manage the FIX session between two connected systems. They establish the session, monitor communication, recover missing messages and terminate the session.</p><p>FIX 4.2 defines seven core administrative message types.</p>

#### The seven administrative messages

<table><tr><th>Tag 35</th><th>Message</th><th>Purpose</th></tr><tr><td><code>A</code></td><td>Logon</td><td>Establish a FIX session</td></tr><tr><td><code>0</code></td><td>Heartbeat</td><td>Monitor connection health</td></tr><tr><td><code>1</code></td><td>Test Request</td><td>Check whether the counterparty is responsive</td></tr><tr><td><code>2</code></td><td>Resend Request</td><td>Request missing messages</td></tr><tr><td><code>3</code></td><td>Reject</td><td>Report a session-level message error</td></tr><tr><td><code>4</code></td><td>Sequence Reset</td><td>Advance or reset sequence numbering</td></tr><tr><td><code>5</code></td><td>Logout</td><td>Terminate a FIX session</td></tr></table>

<details><summary>1. Logon (35=A)</summary>

**Definition:** Establishes a FIX session. The initiating system sends Logon to begin communication.

| Tag | Field | Purpose |
|---|---|---|
| 98 | EncryptMethod | Encryption method |
| 108 | HeartBtInt | Heartbeat interval in seconds |

```text
35=A | 98=0 | 108=30
```
The system requests a session with a 30-second heartbeat interval.

</details>

<details><summary>2. Heartbeat (35=0)</summary>

**Definition:** Indicates that the FIX connection is still active. A Heartbeat is normally sent when no other messages have been sent during the agreed heartbeat interval.

| Tag | Field | Purpose |
|---|---|---|
| 112 | TestReqID | Matches a Heartbeat to a Test Request |

**Routine Heartbeat:**

```text
35=0
```

**Response to Test Request:**

```text
35=0 | 112=TEST-001
```

</details>

<details><summary>3. Test Request (35=1)</summary>

**Definition:** Requests the counterparty to send a Heartbeat to confirm that it is responsive.

| Tag | Field | Purpose |
|---|---|---|
| 112 | TestReqID | Identifier that must be returned in the response |

```text
35=1 | 112=TEST-001
```
The counterparty should respond with a Heartbeat containing the same TestReqID.

</details>

<details><summary>4. Resend Request (35=2)</summary>

**Definition:** Requests retransmission of messages that are missing from the FIX session.

| Tag | Field | Purpose |
|---|---|---|
| 7 | BeginSeqNo | First sequence number requested |
| 16 | EndSeqNo | Last sequence number requested |

```text
35=2 | 7=7 | 16=9
```
Requests messages with sequence numbers 7 through 9.

An EndSeqNo of <code>0</code> means the request continues indefinitely.

</details>

<details><summary>5. Reject (35=3)</summary>

**Definition:** Reports a session-level problem with a received FIX message.

| Tag | Field | Purpose |
|---|---|---|
| 45 | RefSeqNum | Sequence number of the rejected message |
| 371 | RefTagID | Tag associated with the error |
| 372 | RefMsgType | Type of rejected message |
| 373 | SessionRejectReason | Reason for rejection |
| 58 | Text | Additional explanation |

```text
35=3 | 45=12 | 371=55 | 372=D | 373=1 | 58=Required field missing
```
This reports a session-level rejection of message sequence 12, which was a New Order Single. Tag 55 was identified as the field associated with the error.

A session-level Reject is different from a business-level order rejection.

</details>

<details><summary>6. Sequence Reset (35=4)</summary>

**Definition:** Changes the receiving system's expected incoming sequence number. It supports two modes:<ul><li><b>Gap Fill:</b> Skips messages that will not be retransmitted during recovery.</li><li><b>Reset:</b> Resets sequence numbering during exceptional recovery.</li></ul>

| Tag | Field | Purpose |
|---|---|---|
| 123 | GapFillFlag | Indicates whether this is a Gap Fill |
| 36 | NewSeqNo | New expected sequence number |

**Gap Fill:**

```text
35=4 | 123=Y | 36=10
```
The receiver advances its expected sequence number to 10.

</details>

<details><summary>7. Logout (35=5)</summary>

**Definition:** Initiates or confirms termination of a FIX session. Either side can initiate Logout.

| Tag | Field | Purpose |
|---|---|---|
| 58 | Text | Optional explanation |

```text
35=5 | 58=Session closing
```
The counterparty normally responds with a Logout before the connection is closed.

</details>

<sub>Examples show message-specific fields only; <code>|</code> stands for the SOH delimiter. They are not complete wire-format FIX messages: the FIX engine adds the standard header and trailer, sequence number, BodyLength and CheckSum.</sub>

#### Key takeaways

<ol><li>Administrative messages manage the FIX session, not trading orders.</li><li>Logon establishes the session; Logout terminates it.</li><li>Heartbeat monitors communication; Test Request checks responsiveness.</li><li>Resend Request requests missing messages.</li><li>Sequence Reset supports sequence-number recovery.</li><li>Reject reports session-level message errors.</li><li>Tag 35 identifies which administrative message is being sent.</li></ol>

<details><summary>Knowledge check (7)</summary>

- Which message establishes a FIX session?<br>**Answer:** Logon. Logon (<code>35=A</code>) is the first message of a session.
- A system has not received any messages within the expected interval and wants to check whether its counterparty is responsive. Which message should it send?<br>**Answer:** Test Request. A Test Request (<code>35=1</code>) asks the counterparty for a Heartbeat.
- Which tag identifies the first sequence number requested in a Resend Request?<br>**Answer:** 7. Tag 7 is BeginSeqNo; 16 is EndSeqNo.
- A system receives a message with an invalid required field and reports a session-level error. Which message does it use?<br>**Answer:** Reject. Reject (<code>35=3</code>) reports session-level message errors.
- What does <code>123=Y</code> indicate in a Sequence Reset message?<br>**Answer:** Gap Fill. GapFillFlag (123) = Y: skip messages that will not be retransmitted.
- A Heartbeat contains <code>112=TEST-001</code>. What does this indicate?<br>**Answer:** It is associated with a Test Request carrying the same identifier.. A Heartbeat answering a Test Request returns its TestReqID (112).
- Which message is used to terminate a FIX session?<br>**Answer:** Logout. Logout (<code>35=5</code>); the counterparty normally answers with its own Logout.

</details>

### Module 1 lesson 6: Common Order Management Messages

*The five messages that submit orders, report on them, and request and answer changes: D, 8, F, G and 9.*

<p>These messages are used to submit orders, receive order updates, and request changes to existing orders. The five messages below form the foundation of FIX order management.</p>

<table><tr><th>Tag 35</th><th>Message</th><th>Purpose</th><th>Direction</th></tr><tr><td><code>D</code></td><td>New Order Single</td><td>Submit a new order</td><td>Client → Broker</td></tr><tr><td><code>8</code></td><td>Execution Report</td><td>Report order status or execution</td><td>Broker → Client</td></tr><tr><td><code>F</code></td><td>Order Cancel Request</td><td>Request cancellation</td><td>Client → Broker</td></tr><tr><td><code>G</code></td><td>Order Cancel/Replace Request</td><td>Request modification</td><td>Client → Broker</td></tr><tr><td><code>9</code></td><td>Order Cancel Reject</td><td>Reject a cancel or replace request</td><td>Broker → Client</td></tr></table>

<details><summary>1. New Order Single (35=D)</summary>

**Definition:** Used by a client to submit a new order to a broker or trading venue.

**Practical situation:** A client wants to buy 100 shares of Apple at a limit price of $200.

| Tag | Field | Purpose |
|---|---|---|
| 11 | ClOrdID | Client-assigned order identifier |
| 21 | HandlInst | Instructions for handling the order |
| 55 | Symbol | Instrument being traded |
| 54 | Side | Buy or Sell |
| 60 | TransactTime | Time the order was created |
| 38 | OrderQty | Order quantity |
| 40 | OrdType | Type of order |
| 44 | Price | Limit price, when applicable |

```text
35=D | 11=ORD-1001 | 21=1 | 55=AAPL | 54=1 | 60=20261223-09:30:00 | 38=100 | 40=2 | 44=200.00
```
<ul><li>Client order ID: ORD-1001</li><li>Instrument: AAPL</li><li>Side: Buy</li><li>Quantity: 100</li><li>Order type: Limit</li><li>Limit price: $200</li></ul>

The client has submitted a request. This does not mean the order has been accepted or executed.

</details>

<details><summary>2. Execution Report (35=8)</summary>

**Definition:** Sent by a broker or trading venue to report an order's status or execution. An Execution Report can be sent multiple times throughout an order's lifecycle. Examples include:<ul><li>Order acknowledged.</li><li>Order partially filled.</li><li>Order completely filled.</li><li>Order cancelled.</li><li>Order rejected.</li></ul>

| Tag | Field | Purpose |
|---|---|---|
| 37 | OrderID | Broker-assigned order identifier |
| 17 | ExecID | Execution report identifier |
| 11 | ClOrdID | Client order identifier |
| 150 | ExecType | Type of execution event |
| 39 | OrdStatus | Current order status |
| 55 | Symbol | Instrument |
| 54 | Side | Buy or Sell |
| 38 | OrderQty | Original order quantity |
| 14 | CumQty | Total quantity executed |
| 151 | LeavesQty | Remaining quantity |
| 6 | AvgPx | Average execution price |

**Order acknowledged:**

```text
35=8 | 37=BRK-9001 | 17=EXEC-001 | 20=0 | 150=0 | 39=0 | 11=ORD-1001 | 55=AAPL | 54=1 | 38=100 | 14=0 | 151=100 | 6=0
```
The broker has acknowledged the order. No shares have been executed yet.<ul><li>Order quantity: 100</li><li>Cumulative executed quantity: 0</li><li>Remaining quantity: 100</li><li>Order status: New</li></ul>

<b>Important distinction:</b> ExecType describes the event being reported; OrdStatus describes the current order status.

</details>

<details><summary>3. Order Cancel Request (35=F)</summary>

**Definition:** Sent by a client to request cancellation of an existing order. It identifies the original order and the cancellation request.

| Tag | Field | Purpose |
|---|---|---|
| 41 | OrigClOrdID | Client order ID of the original order |
| 11 | ClOrdID | New identifier for the cancellation request |
| 21 | HandlInst | Handling instructions |
| 55 | Symbol | Instrument |
| 54 | Side | Buy or Sell |
| 60 | TransactTime | Time of cancellation request |
| 38 | OrderQty | Order quantity |

```text
35=F | 41=ORD-1001 | 11=CXL-1001 | 21=1 | 55=AAPL | 54=1 | 60=20261223-09:35:00 | 38=100
```
The client is requesting cancellation of its original order <code>ORD-1001</code>.

The cancellation request is not itself confirmation that the order has been cancelled. The broker reports the result through an Execution Report or Order Cancel Reject.

</details>

<details><summary>4. Order Cancel/Replace Request (35=G)</summary>

**Definition:** Sent by a client to request a change to an existing order. It can be used to modify details such as order quantity, price or other permitted order parameters.

| Tag | Field | Purpose |
|---|---|---|
| 41 | OrigClOrdID | Identifier of the existing order |
| 11 | ClOrdID | New identifier for the modification request |
| 21 | HandlInst | Handling instructions |
| 55 | Symbol | Instrument |
| 54 | Side | Buy or Sell |
| 60 | TransactTime | Time of request |
| 38 | OrderQty | Requested order quantity |
| 40 | OrdType | Requested order type |
| 44 | Price | Requested limit price, when applicable |

```text
35=G | 41=ORD-1001 | 11=REP-1001 | 21=1 | 55=AAPL | 54=1 | 60=20261223-09:40:00 | 38=150 | 40=2 | 44=198.00
```
The client requests that its existing order be changed:<ul><li>Original order quantity: 100</li><li>Requested new quantity: 150</li><li>Requested limit price: $198</li></ul>

The request must be accepted before the modification takes effect.

</details>

<details><summary>5. Order Cancel Reject (35=9)</summary>

**Definition:** Sent by a broker or trading venue when an Order Cancel Request or Order Cancel/Replace Request cannot be accepted.

| Tag | Field | Purpose |
|---|---|---|
| 37 | OrderID | Broker-assigned order identifier |
| 11 | ClOrdID | Identifier of the request |
| 41 | OrigClOrdID | Original client order identifier |
| 39 | OrdStatus | Current order status |
| 434 | CxlRejResponseTo | Identifies the rejected request type |
| 102 | CxlRejReason | Reason for rejection |
| 58 | Text | Additional explanation |

```text
35=9 | 37=BRK-9001 | 11=CXL-1001 | 41=ORD-1001 | 39=2 | 434=1 | 102=0 | 58=Order already filled
```
The broker rejected the cancellation request because the order had already been filled.

The original order remains filled. A cancel request does not reverse an execution.

</details>

<sub>Examples show illustrative message-specific fields, not complete wire-format messages; <code>|</code> stands for the SOH delimiter. Standard FIX header and trailer fields are added by the FIX engine. Field requirements and conditional rules must be checked against the applicable FIX 4.2 message definition.</sub>

#### Order workflow

```text
Client  ⇄  Broker
Submit:
  ──▶ 35=D         New Order Single
  ◀── 35=8         Execution Report: acknowledged, then fills
Cancel:
  ──▶ 35=F         Order Cancel Request
  ◀── 35=8 / 35=9  Execution Report (cancelled) or Order Cancel Reject
Modify:
  ──▶ 35=G         Order Cancel/Replace Request
  ◀── 35=8 / 35=9  Execution Report (replaced) or Order Cancel Reject
```

#### Key takeaways

<ol><li><code>35=D</code> submits a new order.</li><li><code>35=8</code> reports order status and execution events.</li><li><code>35=F</code> requests cancellation of an existing order.</li><li><code>35=G</code> requests modification of an existing order.</li><li><code>35=9</code> reports rejection of a cancellation or modification request.</li><li><code>ClOrdID</code> identifies a client request; <code>OrigClOrdID</code> references the previous client order request.</li><li>Submitting a request does not guarantee that the requested action has been accepted.</li></ol>

<details><summary>Knowledge check (6)</summary>

- A client wants to submit a new order to buy 100 shares of AAPL. Which message should it send?<br>**Answer:** <code>35=D</code>. New Order Single (<code>35=D</code>).
- What is the difference between ExecType (150) and OrdStatus (39)?<br>**Answer:** ExecType describes the reported event; OrdStatus describes the current order status.. 150 is the event in this report; 39 is where the order stands now.
- Which tag references the original client order in an Order Cancel Request?<br>**Answer:** 41. OrigClOrdID (41); 11 is the new ID of the cancel request itself.
- A client wants to increase an existing order's quantity and change its price. Which message should it use?<br>**Answer:** Order Cancel/Replace Request. Order Cancel/Replace Request (<code>35=G</code>).
- A broker receives a cancellation request, but the original order has already been filled. Which message can it send to report that the cancellation request was rejected?<br>**Answer:** <code>35=9</code>. Order Cancel Reject (<code>35=9</code>).
- Does sending an Order Cancel Request mean that the order is cancelled?<br>**Answer:** No, the broker must report the result.. The broker answers with an Execution Report (cancelled) or an Order Cancel Reject.

</details>

### Module 1 practice: read a message

A second order arrives. Click each field and say what it tells the receiver. Every field you interpret correctly turns green.

**New Order Single (35=D) · practice**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=7^A52=20261222-09:15:30^A55=MSFT^A54=2^A38=250^A10=004^A
```

<details><summary>Field by field</summary>

- `8=FIX.4.2`: BeginString. Identifies the FIX protocol version of the message. (FIX.4.2 = FIX version 4.2)
- `9=73`: BodyLength. Specifies the length of the message body.
- `35=D`: MsgType. Identifies the message type, so the receiver knows how to interpret it. (D = New Order Single)
- `49=CLIENT1`: SenderCompID. Identifies the firm sending the message.
- `56=BROKER1`: TargetCompID. Identifies the firm the message is intended for.
- `34=7`: MsgSeqNum. The message's sequence number in the session.
- `52=20261222-09:15:30`: SendingTime. When the message was sent (UTC).
- `55=MSFT`: Symbol. The ticker symbol of the instrument.
- `54=2`: Side. The side of the order: buy or sell. (2 = Sell)
- `38=250`: OrderQty. The quantity ordered.
- `10=004`: CheckSum. A three-digit checksum; always the last field of the message.

</details>

---

## Module 2: Additional Message Types

Optional: specialised business messages for trading interest, quotes and market data. Not part of the core path.

**By the end you can:**

- Identify common application message types.
- Explain who sends each message and why.
- Follow the basic message flow between trading participants.
- Read simple application-level FIX messages.
- Distinguish a trading interest, a quote, an order and market data.

**Lessons:**

1. [Application Messages: The Business Layer](#module-2-lesson-1-application-messages-the-business-layer)
2. [Advertisement (35=7)](#module-2-lesson-2-advertisement-357)
3. [Indication of Interest (35=6)](#module-2-lesson-3-indication-of-interest-356)
4. [News (35=B)](#module-2-lesson-4-news-35b)
5. [Quote Request (35=R)](#module-2-lesson-5-quote-request-35r)
6. [Quote (35=S)](#module-2-lesson-6-quote-35s)
7. [Market Data: The Basic Idea](#module-2-lesson-7-market-data-the-basic-idea)
8. [Market Data Request (35=V)](#module-2-lesson-8-market-data-request-35v)
9. [Market Data Snapshot / Full Refresh (35=W)](#module-2-lesson-9-market-data-snapshot-full-refresh-35w)
10. [Market Data Incremental Refresh (35=X)](#module-2-lesson-10-market-data-incremental-refresh-35x)
11. [Full Refresh vs Incremental Refresh](#module-2-lesson-11-full-refresh-vs-incremental-refresh)
12. [Market Data Request Reject (35=Y)](#module-2-lesson-12-market-data-request-reject-35y)
13. [Putting the Workflows Together](#module-2-lesson-13-putting-the-workflows-together)
14. [Module Review and Knowledge Check](#module-2-lesson-14-module-review-and-knowledge-check)

### Module 2 lesson 1: Application Messages: The Business Layer

*FIX has a session layer and an application layer. Application messages carry business information: requests, announcements, quotes, market data, orders.*

<p>Session-level messages keep the connection running (<a href="#module-1-lesson-5-administrative-fix-messages">Module 1</a>). <b>Application messages</b> carry the business: FIX uses a different message type for each business activity.</p>

#### The messages in this module

<table><tr><th>Business purpose</th><th>Message</th><th>MsgType</th><th>Lesson</th></tr><tr><td>Announce a completed transaction</td><td>Advertisement</td><td><code>7</code></td><td><a href="#module-2-lesson-2-advertisement-357">2</a></td></tr><tr><td>Communicate trading interest</td><td>Indication of Interest (IOI)</td><td><code>6</code></td><td><a href="#module-2-lesson-3-indication-of-interest-356">3</a></td></tr><tr><td>Send general information</td><td>News</td><td><code>B</code></td><td><a href="#module-2-lesson-4-news-35b">4</a></td></tr><tr><td>Request a price</td><td>Quote Request</td><td><code>R</code></td><td><a href="#module-2-lesson-5-quote-request-35r">5</a></td></tr><tr><td>Provide a price</td><td>Quote</td><td><code>S</code></td><td><a href="#module-2-lesson-6-quote-35s">6</a></td></tr><tr><td>Subscribe to market data</td><td>Market Data Request</td><td><code>V</code></td><td><a href="#module-2-lesson-8-market-data-request-35v">8</a></td></tr><tr><td>Send a full market data view</td><td>Snapshot / Full Refresh</td><td><code>W</code></td><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">9</a></td></tr><tr><td>Send individual market data changes</td><td>Incremental Refresh</td><td><code>X</code></td><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">10</a></td></tr><tr><td>Reject a market data request</td><td>Market Data Request Reject</td><td><code>Y</code></td><td><a href="#module-2-lesson-12-market-data-request-reject-35y">12</a></td></tr></table>

> **Careful:** None of these is an order or an execution: those come in <a href="#module-1-lesson-6-common-order-management-messages">Common Order Management Messages</a>.

<details><summary>More detail: Who exchanges application messages?</summary>

<table><tr><th>Participant</th><th>Role</th></tr><tr><td><b>Buy-side institution</b></td><td>Investment manager, asset manager or institutional investor.</td></tr><tr><td><b>Broker / Dealer</b></td><td>Executes trades, provides quotes and communicates trading opportunities.</td></tr><tr><td><b>Exchange</b></td><td>Operates a marketplace and can distribute market information.</td></tr><tr><td><b>ECN</b></td><td>Electronic marketplace connecting trading participants.</td></tr><tr><td><b>Market maker</b></td><td>Provides buying and selling prices.</td></tr><tr><td><b>Market data vendor</b></td><td>Distributes market information to subscribers.</td></tr></table><p>Not every participant exchanges every message type: it depends on the business relationship.</p>

</details>

<details><summary>Technical note: About the examples</summary>

<ul><li>BodyLength (9) and CheckSum (10) in every example are the real calculated values.</li><li>Participant IDs and values are illustrative; requirements follow the FIX 4.2 message definitions.</li></ul>

</details>

#### Key takeaways

<ul><li>Application messages carry business information; administrative messages only run the session.</li></ul>

<details><summary>Knowledge check (2)</summary>

- What do application messages carry?<br>**Answer:** Business information. Session control is the job of administrative messages.
- Do all application messages represent orders or executions?<br>**Answer:** No: each type has its own business purpose. IOIs, quotes, news and market data are all application messages, and none of them is an order.

</details>

### Module 2 lesson 2: Advertisement (35=7)

*An Advertisement announces a completed transaction. It is not an order and does not execute a trade. New, Cancel or Replace.*

<p>An <b>Advertisement</b> announces a <b>completed transaction</b>. It executes nothing. AdvTransType (5) sets the operation:</p><table><tr><th>Operation</th><th>AdvTransType</th><th>Meaning</th></tr><tr><td>New</td><td><code>N</code></td><td>Announce a transaction.</td></tr><tr><td>Cancel</td><td><code>C</code></td><td>Cancel a previously announced advertisement.</td></tr><tr><td>Replace</td><td><code>R</code></td><td>Replace a previous advertisement.</td></tr></table>

> **Tip:** <b>Who exchanges it:</b> Broker / Dealer → other trading participants.

#### Example: a completed transaction of 5,000 AAPL

**Advertisement (35=7) · New**

```text
8=FIX.4.2^A9=88^A35=7^A49=BROKER1^A56=CLIENT1^A34=101^A52=20261222-08:00:00^A2=ADV001^A5=N^A55=AAPL^A4=B^A53=5000^A10=213^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>2</td><td>AdvId</td><td>Yes</td><td>ADV001</td></tr><tr><td>5</td><td>AdvTransType</td><td>Yes</td><td>N = New</td></tr><tr><td>3</td><td>AdvRefID</td><td>For Cancel / Replace</td><td>–</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td><td>AAPL</td></tr><tr><td>4</td><td>AdvSide</td><td>Yes</td><td>B = Buy</td></tr><tr><td>53</td><td>Shares</td><td>Yes</td><td>5000</td></tr></table>

<details><summary>Example: Cancelling ADV001</summary>

<p>The Cancel has its own AdvId (ADV002) and points at the original with <code>3=ADV001</code>. A Replace (<code>5=R</code>) works the same way.</p>

</details>

**Advertisement (35=7) · Cancel**

```text
8=FIX.4.2^A9=97^A35=7^A49=BROKER1^A56=CLIENT1^A34=110^A52=20261222-08:10:00^A2=ADV002^A5=C^A3=ADV001^A55=AAPL^A4=B^A53=5000^A10=169^A
```

#### Key takeaways

<ul><li>An Advertisement (<code>35=7</code>) announces a completed transaction.</li><li>It is not an order and executes nothing.</li></ul>

<details><summary>Knowledge check (3)</summary>

- What does an Advertisement communicate?<br>**Answer:** A completed transaction. It announces a transaction that has already happened; it executes nothing.
- Click the field that identifies the advertisement being cancelled. (message: Advertisement (35=7) · Cancel)<br>**Answer:** tag 3. AdvRefID (3) points back at ADV001.
- Which MsgType is an Advertisement?<br>**Answer:** 7. <code>35=7</code>. (<code>6</code> is an IOI.)

</details>

### Module 2 lesson 3: Indication of Interest (35=6)

*An IOI says a participant is interested in buying or selling a security. It is an expression of interest: not an order, not a completed transaction.*

<p>An <b>Indication of Interest</b> (IOI) says a participant wants to buy or sell a security, for its own account or for a client. Like an Advertisement it can be New, Cancel or Replace (IOITransType (28)).</p>

> **Careful:** Interest only: <b>not an order</b> and <b>not a completed transaction</b>.

> **Tip:** <b>Who exchanges it:</b> Broker / Dealer → institutional investor. The investor may follow up through a separate trading workflow.

#### Example: interest in buying 10,000 AAPL

**Indication of Interest (35=6)**

```text
8=FIX.4.2^A9=92^A35=6^A49=BROKER1^A56=CLIENT1^A34=102^A52=20261222-08:01:00^A23=IOI001^A28=N^A55=AAPL^A54=1^A27=10000^A10=144^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>23</td><td>IOIid</td><td>Yes</td><td>IOI001</td></tr><tr><td>28</td><td>IOITransType</td><td>Yes</td><td>N = New</td></tr><tr><td>26</td><td>IOIRefID</td><td>For Cancel / Replace</td><td>–</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td><td>AAPL</td></tr><tr><td>54</td><td>Side</td><td>Yes</td><td>1 = Buy (IOIs also allow 7 = Undisclosed)</td></tr><tr><td>27</td><td>IOIShares</td><td>Yes</td><td>10000</td></tr></table>

#### Key takeaways

<ul><li>An IOI (<code>35=6</code>) expresses interest in buying or selling.</li><li>It is neither an order nor a completed trade.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Is an IOI an order?<br>**Answer:** No, it communicates trading interest. An expression of interest, not a commitment to execute.
- Click the field that gives the direction of interest. (message: Indication of Interest (35=6))<br>**Answer:** tag 54. Side (54): <code>1</code> means Buy.
- In an IOI, what does <code>54=7</code> mean?<br>**Answer:** Undisclosed. <code>7</code> is Undisclosed: the side isn't revealed.

</details>

### Module 2 lesson 4: News (35=B)

*General information between trading participants: a headline and one or more lines of text. Either side can send it.*

<p><b>News</b> carries general information: a headline and one or more lines of text.</p>

> **Tip:** <b>Who exchanges it:</b> either side of the connection.

#### Example

**News (35=B)**

```text
8=FIX.4.2^A9=147^A35=B^A49=BROKER1^A56=CLIENT1^A34=103^A52=20261222-08:02:00^A148=Apple announces quarterly results^A33=1^A58=Company announces quarterly financial results^A10=193^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>148</td><td>Headline</td><td>Yes</td><td>the headline</td></tr><tr><td>33</td><td>LinesOfText</td><td>Yes</td><td>1 Text field follows</td></tr><tr><td>58</td><td>Text</td><td>Yes, once per line</td><td>the news text</td></tr></table>

> **FIX 4.2 specification:** Urgency (61), OrigTime (42) and NoRelatedSym (146) are optional in a News message.

<details><summary>More detail: Two lines of text</summary>

<p><code>33=2</code> <code>58=First line</code> <code>58=Second line</code>. A count followed by that many entries is a repeating group (Repeating groups (later module)).</p>

</details>

#### Key takeaways

<ul><li>News (<code>35=B</code>) is a headline plus one or more lines of text.</li><li>Either side can send it.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Who can send a News message?<br>**Answer:** Either side of the FIX connection. News can flow in either direction.
- Click the field that holds the headline. (message: News (35=B))<br>**Answer:** tag 148. Headline (148).
- What does <code>33=1</code> tell the receiver?<br>**Answer:** One text entry (58) follows. LinesOfText (33) counts the Text (58) entries.

</details>

### Module 2 lesson 5: Quote Request (35=R)

*Asks another participant to provide a price for one or more instruments, for example before deciding whether to trade.*

<p>A <b>Quote Request</b> asks for a price on one or more instruments, typically before deciding whether to trade.</p>

> **Tip:** <b>Who exchanges it:</b> Buy-side participant → broker / dealer. The broker answers with a <a href="#module-2-lesson-6-quote-35s">Quote</a>.

#### Example: a quote for AAPL

**Quote Request (35=R)**

```text
8=FIX.4.2^A9=79^A35=R^A49=CLIENT1^A56=BROKER1^A34=104^A52=20261222-08:03:00^A131=QR001^A146=1^A55=AAPL^A10=075^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>131</td><td>QuoteReqID</td><td>Yes</td><td>QR001</td></tr><tr><td>146</td><td>NoRelatedSym</td><td>Yes</td><td>1 instrument follows</td></tr><tr><td>55</td><td>Symbol</td><td>Yes, starts each instrument</td><td>AAPL</td></tr></table>

> **Careful:** It does <b>not</b> place an order.

#### Key takeaways

<ul><li>A Quote Request (<code>35=R</code>) asks for a price before deciding to trade.</li></ul>

<details><summary>Knowledge check (3)</summary>

- An institution wants a price from a broker. Which message does it send?<br>**Answer:** Quote Request. Quote Request (<code>35=R</code>); the broker answers with a Quote (<code>35=S</code>).
- Click the field that identifies the request. (message: Quote Request (35=R))<br>**Answer:** tag 131. QuoteReqID (131).
- What does <code>146=1</code> mean here?<br>**Answer:** One instrument follows. NoRelatedSym (146) counts the instruments; each starts with Symbol (55).

</details>

### Module 2 lesson 6: Quote (35=S)

*Communicates a price. Either the answer to a Quote Request (carrying its QuoteReqID) or unsolicited (no QuoteReqID).*

<p>A <b>Quote</b> gives a price. It either answers a <a href="#module-2-lesson-5-quote-request-35r">Quote Request</a>, echoing its QuoteReqID, or is <b>unsolicited</b>, without one.</p>

> **Tip:** <b>Who exchanges it:</b> Broker / Dealer → buy-side institution.

#### Example: the answer to QR001

**Quote (35=S) · answers QR001**

```text
8=FIX.4.2^A9=126^A35=S^A49=BROKER1^A56=CLIENT1^A34=105^A52=20261222-08:03:05^A131=QR001^A117=QUOTE001^A55=AAPL^A132=189.95^A133=190.05^A134=5000^A135=5000^A10=178^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>117</td><td>QuoteID</td><td>Yes</td><td>QUOTE001</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td><td>AAPL</td></tr><tr><td>131</td><td>QuoteReqID</td><td>When answering a request</td><td>QR001</td></tr><tr><td>132</td><td>BidPx</td><td>No</td><td>189.95</td></tr><tr><td>133</td><td>OfferPx</td><td>No</td><td>190.05</td></tr><tr><td>134</td><td>BidSize</td><td>No</td><td>5000</td></tr><tr><td>135</td><td>OfferSize</td><td>No</td><td>5000</td></tr></table>

#### Workflow

```text
Institution  ⇄  Broker
  ──▶ 35=R         Quote Request · QuoteReqID QR001
  ◀── 35=S         Quote · QuoteReqID QR001 · QuoteID QUOTE001
```

<p>Neither message is an order: if the price suits, the institution sends a New Order Single (<a href="#module-1-lesson-6-common-order-management-messages">Module 1, Lesson 6: Common Order Management Messages</a>).</p>

#### Key takeaways

<ul><li>A Quote (<code>35=S</code>) gives a price.</li><li>Answering a Quote Request it carries the same QuoteReqID; without one it is unsolicited.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Which field connects a Quote to its original Quote Request?<br>**Answer:** QuoteReqID. QuoteReqID (131) is echoed in the Quote; QuoteID (117) identifies the quote itself.
- Click the field that identifies <b>the quote itself</b>. (message: Quote (35=S) · answers QR001)<br>**Answer:** tag 117. QuoteID (117).
- Can a Quote be sent without a preceding Quote Request?<br>**Answer:** Yes, as an unsolicited quote. An unsolicited quote simply has no QuoteReqID.

</details>

### Module 2 lesson 7: Market Data: The Basic Idea

*What market data is, and the four messages that request it, deliver it (full or incremental) and reject the request.*

<p><b>Market data</b> is information about the market for a financial instrument. It may include:</p><ul><li>bid prices and quantities,</li><li>offer prices and quantities,</li><li>trade prices and quantities,</li><li>opening, closing, high, low and settlement prices,</li><li>index values and volume information.</li></ul><p>Four messages handle it:</p>

<table><tr><th>Message</th><th>MsgType</th><th>Purpose</th><th>Lesson</th></tr><tr><td>Market Data Request</td><td><code>V</code></td><td>Request market data</td><td><a href="#module-2-lesson-8-market-data-request-35v">8</a></td></tr><tr><td>Snapshot / Full Refresh</td><td><code>W</code></td><td>Send a complete view</td><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">9</a></td></tr><tr><td>Incremental Refresh</td><td><code>X</code></td><td>Send individual changes</td><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">10</a></td></tr><tr><td>Market Data Request Reject</td><td><code>Y</code></td><td>Reject the request</td><td><a href="#module-2-lesson-12-market-data-request-reject-35y">12</a></td></tr></table>

#### Key takeaways

<ul><li><code>V</code> requests market data, <code>W</code> sends the full view, <code>X</code> sends changes, <code>Y</code> rejects the request.</li></ul>

<details><summary>Knowledge check (1)</summary>

- Match each market data MsgType with its purpose.<br>**Answer:** `V` → Request market data, `W` → Send a complete view, `X` → Send individual changes, `Y` → Reject the request.

</details>

### Module 2 lesson 8: Market Data Request (35=V)

*Asks a provider for market data: a snapshot or a subscription, a depth, the entry types, for one or more instruments.*

<p>A <b>Market Data Request</b> says which instruments, which entry types (bids, offers, trades…), what depth, and whether you want a one-off snapshot or a subscription. The provider may not support everything asked for (<a href="#module-2-lesson-12-market-data-request-reject-35y">Request Reject</a>).</p>

> **Tip:** <b>Who exchanges it:</b> Subscriber (institution or broker) → market data provider.

#### Example: an ongoing AAPL subscription

**Market Data Request (35=V) · subscription**

```text
8=FIX.4.2^A9=122^A35=V^A49=CLIENT1^A56=MARKETDATA1^A34=106^A52=20261222-08:04:00^A262=MDREQ001^A263=1^A264=1^A265=0^A267=2^A269=0^A269=1^A146=1^A55=AAPL^A10=185^A
```

<sub>Illustrative: check MarketDepth and MDEntryType values against the FIX 4.2 dictionary and the agreed implementation.</sub>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>262</td><td>MDReqID</td><td>Yes</td><td>MDREQ001</td></tr><tr><td>263</td><td>SubscriptionRequestType</td><td>Yes</td><td>1 = subscribe (0 snapshot · 2 unsubscribe)</td></tr><tr><td>264</td><td>MarketDepth</td><td>Yes</td><td>1 = top of book (0 = full book)</td></tr><tr><td>265</td><td>MDUpdateType</td><td>When subscribing</td><td>0 = full refresh, W (1 = incremental, X)</td></tr><tr><td>267</td><td>NoMDEntryTypes</td><td>Yes</td><td>2 entry types follow</td></tr><tr><td>269</td><td>MDEntryType</td><td>Yes</td><td>0 = bid, 1 = offer</td></tr><tr><td>146</td><td>NoRelatedSym</td><td>Yes</td><td>1 instrument follows</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td><td>AAPL</td></tr></table>

#### Key takeaways

<ul><li>A Market Data Request (<code>35=V</code>) says snapshot or subscription, the depth, the entry types and the instruments.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Click the field that identifies the request. (message: Market Data Request (35=V) · subscription)<br>**Answer:** tag 262. MDReqID (262); every response and reject echoes it.
- Which SubscriptionRequestType value starts a subscription?<br>**Answer:** 1. <code>263=1</code> Snapshot + Updates. <code>0</code> is a one-off snapshot; <code>2</code> unsubscribes.
- When is MDUpdateType (265) required?<br>**Answer:** For Snapshot + Updates (263=1). It says how the updates arrive: full refresh or incremental.

</details>

### Module 2 lesson 9: Market Data Snapshot / Full Refresh (35=W)

*Sends a complete market data view for one instrument. With Full Refresh, every update resends the whole requested view.*

<p>The <b>complete market data view for one instrument</b>, usually answering a <a href="#module-2-lesson-8-market-data-request-35v">Market Data Request</a>.</p>

#### What does Full Refresh mean?

<p>Every update resends the whole view: if the bid changes, you get the bid and the offer again.</p>

> **Tip:** <b>Who exchanges it:</b> Market data provider → subscriber.

#### Example: the current AAPL bid and offer

**Market Data Snapshot / Full Refresh (35=W)**

```text
8=FIX.4.2^A9=136^A35=W^A49=MARKETDATA1^A56=CLIENT1^A34=107^A52=20261222-08:04:01^A262=MDREQ001^A55=AAPL^A268=2^A269=0^A270=189.95^A271=500^A269=1^A270=190.05^A271=400^A10=138^A
```

<table><tr><th>Entry</th><th>Type</th><th>Price</th><th>Size</th></tr><tr><td>1</td><td>Bid (<code>269=0</code>)</td><td>189.95</td><td>500</td></tr><tr><td>2</td><td>Offer (<code>269=1</code>)</td><td>190.05</td><td>400</td></tr></table>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>262</td><td>MDReqID</td><td>When answering a request</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td></tr><tr><td>268</td><td>NoMDEntries</td><td>Yes</td></tr><tr><td>269</td><td>MDEntryType</td><td>Yes, starts each entry</td></tr><tr><td>270</td><td>MDEntryPx</td><td>Yes</td></tr><tr><td>271</td><td>MDEntrySize</td><td>For bid, offer and trade</td></tr></table>

#### Key takeaways

<ul><li>A Full Refresh (<code>35=W</code>) sends the complete view for one instrument; every update resends all of it.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Which message sends a complete market data view?<br>**Answer:** W. Snapshot / Full Refresh (<code>35=W</code>).
- Click the field that says how many market data entries follow. (message: Market Data Snapshot / Full Refresh (35=W))<br>**Answer:** tag 268. NoMDEntries (268): <code>268=2</code>, so two entries follow, each starting with MDEntryType (269).
- Can a W message cover several instruments?<br>**Answer:** No, one instrument per message. In FIX 4.2 a Snapshot / Full Refresh refers to one instrument.

</details>

### Module 2 lesson 10: Market Data Incremental Refresh (35=X)

*Sends individual changes instead of the full view: New, Change or Delete an entry.*

<p><b>Incremental Refresh</b> sends only what changed, so a busy market doesn't mean resending the whole view.</p>

#### The three update actions: MDUpdateAction (279)

<table><tr><th>Value</th><th>Action</th><th>Meaning</th></tr><tr><td><code>0</code></td><td>New</td><td>Add a market data entry.</td></tr><tr><td><code>1</code></td><td>Change</td><td>Modify an existing entry.</td></tr><tr><td><code>2</code></td><td>Delete</td><td>Remove an existing entry.</td></tr></table>

> **Tip:** <b>Who exchanges it:</b> Market data provider → subscriber.

#### Example A: New bid entry

**Incremental Refresh (35=X) · A: New bid**

```text
8=FIX.4.2^A9=128^A35=X^A49=MARKETDATA1^A56=CLIENT1^A34=108^A52=20261222-08:04:02^A262=MDREQ001^A268=1^A279=0^A269=0^A55=AAPL^A278=BID001^A270=189.95^A271=500^A10=092^A
```

#### Example B: Change an existing entry

<p>BID001's quantity changes from 500 to 700: only the changed field is sent, with the action and the entry ID.</p>

**Incremental Refresh (35=X) · B: Change BID001**

```text
8=FIX.4.2^A9=103^A35=X^A49=MARKETDATA1^A56=CLIENT1^A34=109^A52=20261222-08:04:03^A262=MDREQ001^A268=1^A279=1^A278=BID001^A271=700^A10=112^A
```

#### Example C: Delete an existing entry

**Incremental Refresh (35=X) · C: Delete BID001**

```text
8=FIX.4.2^A9=95^A35=X^A49=MARKETDATA1^A56=CLIENT1^A34=110^A52=20261222-08:04:04^A262=MDREQ001^A268=1^A279=2^A278=BID001^A10=213^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Purpose</th></tr><tr><td>268</td><td>NoMDEntries</td><td>Number of entries.</td></tr><tr><td>279</td><td>MDUpdateAction</td><td>Starts each entry.</td></tr><tr><td>269</td><td>MDEntryType</td><td>Entry type; conditional for New.</td></tr><tr><td>278</td><td>MDEntryID</td><td>Identifies an entry.</td></tr><tr><td>280</td><td>MDEntryRefID</td><td>Refers to an earlier entry.</td></tr><tr><td>55</td><td>Symbol</td><td>Identifies the instrument.</td></tr><tr><td>270</td><td>MDEntryPx</td><td>Entry price.</td></tr><tr><td>271</td><td>MDEntrySize</td><td>Entry size.</td></tr></table>

> **FIX 4.2 specification:** Which fields are required depends on the action.

#### Key takeaways

<ul><li>An Incremental Refresh (<code>35=X</code>) sends only changes.</li><li>Each entry is New, Change or Delete (<code>279</code>), identified by MDEntryID (<code>278</code>).</li></ul>

<details><summary>Knowledge check (3)</summary>

- A bid quantity changes but the price stays the same. Which message can send only the changed quantity?<br>**Answer:** Incremental Refresh. Incremental Refresh (<code>35=X</code>) with <code>279=1</code> Change, as in Example B.
- Click the field that says this update is a <b>Change</b>. (message: Incremental Refresh (35=X) · B: Change BID001)<br>**Answer:** tag 279. MDUpdateAction (279): <code>0</code> New, <code>1</code> Change, <code>2</code> Delete.
- Click the field that says <b>which entry</b> to delete. (message: Incremental Refresh (35=X) · C: Delete BID001)<br>**Answer:** tag 278. MDEntryID (278) identifies BID001.

</details>

### Module 2 lesson 11: Full Refresh vs Incremental Refresh

*One of the most important distinctions in market data distribution: resend the whole view, or send only what changed.*

<table><tr><th>Aspect</th><th>Full Refresh (<code>W</code>)</th><th>Incremental Refresh (<code>X</code>)</th></tr><tr><td>Main purpose</td><td>Send the complete requested view</td><td>Send individual changes</td></tr><tr><td>New entry</td><td>Included in the full view</td><td>Explicit New action</td></tr><tr><td>Changed entry</td><td>Complete view is resent</td><td>Only changed fields may be sent</td></tr><tr><td>Deleted entry</td><td>Reflected in the new full view</td><td>Explicit Delete action</td></tr><tr><td>Receiver responsibility</td><td>Replace its view from the full data</td><td>Maintain entries and apply changes</td></tr><tr><td>Message size</td><td>Can be larger</td><td>Often more efficient</td></tr></table>

#### Visual example: the bid quantity changes from 500 to 700

<div><div><b>Initial view</b><pre>AAPL
Bid           Offer
189.95 (500)  190.05 (400)</pre></div><div><b>Full Refresh (W)</b><p>The complete view again:</p><pre>Bid           Offer
189.95 (700)  190.05 (400)</pre></div><div><b>Incremental Refresh (X)</b><p>Only the change:</p><pre>Change BID001
New quantity = 700</pre></div></div>

#### Key takeaways

<ul><li>Full Refresh resends everything: simple, but heavy.</li><li>Incremental sends only what changed: efficient, but every update must be applied.</li></ul>

<details><summary>Knowledge check (3)</summary>

- With Full Refresh, what does the provider send when one entry changes?<br>**Answer:** The complete requested view for the instrument. That is what "full refresh" means.
- Which approach makes the receiver maintain entries and apply changes?<br>**Answer:** Incremental Refresh (X). The receiver must keep the current state of each entry to apply New, Change and Delete actions.
- A provider has a 500-level book and one bid changes. Which update sends less data?<br>**Answer:** Incremental Refresh (X). Incremental refresh sends only the changed entry.

</details>

### Module 2 lesson 12: Market Data Request Reject (35=Y)

*Sent when a provider cannot honor a Market Data Request for business or technical reasons.*

<p>Sent when a provider can't honor a <a href="#module-2-lesson-8-market-data-request-35v">Market Data Request</a>. Common limits:</p><ul><li>request size,</li><li>whether only top-of-book or the entire book is supported,</li><li>whether Full or Incremental updates are supported.</li></ul>

> **Tip:** <b>Who exchanges it:</b> Market data provider → subscriber.

#### Example: depth not supported

**Market Data Request Reject (35=Y)**

```text
8=FIX.4.2^A9=112^A35=Y^A49=MARKETDATA1^A56=CLIENT1^A34=111^A52=20261222-08:04:05^A262=MDREQ001^A58=Requested market depth not supported^A10=075^A
```

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th><th>In the example</th></tr><tr><td>262</td><td>MDReqID</td><td>Yes</td><td>MDREQ001, the rejected request</td></tr><tr><td>281</td><td>MDReqRejReason</td><td>No</td><td>– (281=5, Unsupported MarketDepth, would fit)</td></tr><tr><td>58</td><td>Text</td><td>No</td><td>the reason, in words</td></tr></table>

> **Careful:** Not a session-level Reject (<code>35=3</code>): the request was valid FIX, it just can't be served.

#### Key takeaways

<ul><li>A Market Data Request Reject (<code>35=Y</code>) says the provider cannot honor the request.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Which message tells a subscriber its market data request cannot be supported?<br>**Answer:** Y. Market Data Request Reject (<code>35=Y</code>).
- Click the field that identifies the original request. (message: Market Data Request Reject (35=Y))<br>**Answer:** tag 262. MDReqID (262) echoes MDREQ001.
- Is MDReqRejReason (281) mandatory?<br>**Answer:** No. Only MDReqID (262) is required; 281 and Text (58) are optional.

</details>

### Module 2 lesson 13: Putting the Workflows Together

*The market data workflow end to end (V, then W and X, or Y), the quote workflow, and how interest, quotes, orders and market data differ.*

#### Market data workflow

```text
Subscriber  ⇄  Market data provider
  ──▶ 35=V         Market Data Request
  ◀── 35=W         Snapshot / Full Refresh
  ◀── 35=X         Incremental Refresh
  ◀── 35=X         Incremental Refresh
  ◀── 35=X         Incremental Refresh
```

<p>If the provider cannot support the request, it sends instead:</p>

```text
Subscriber  ⇄  Market data provider
  ──▶ 35=V         Market Data Request
  ◀── 35=Y         Market Data Request Reject
```

#### Quote workflow

```text
Institution  ⇄  Broker
  ──▶ 35=R         Quote Request
  ◀── 35=S         Quote
  ──▶ 35=D         New Order Single, in an order workflow
```

#### Interest, announcement, price or order?

<table><tr><th>Message</th><th>Says</th><th>Commitment?</th></tr><tr><td>IOI (<code>6</code>)</td><td>"I am interested in trading this."</td><td>No</td></tr><tr><td>Advertisement (<code>7</code>)</td><td>"This trade has happened."</td><td>No: it reports the past</td></tr><tr><td>Quote (<code>S</code>)</td><td>"These are my prices and sizes."</td><td>A price, not a trade</td></tr><tr><td>Market data (<code>W</code>/<code>X</code>)</td><td>"This is the market."</td><td>No</td></tr><tr><td>New Order Single (<code>D</code>)</td><td>"Buy or sell this for me."</td><td>Yes: an instruction to trade</td></tr></table>

<details><summary>Technical note: On the server: follow a workflow in the logs</summary>

<p>Follow one conversation through a FIX log with `grep` on its ID: <code>grep "131=QR001" fix.log</code> shows the Quote Request and the Quote that answers it; <code>grep "262=MDREQ001" fix.log</code> shows the whole market data conversation.</p>

</details>

#### Key takeaways

<ul><li>Market data: <code>V</code>, then <code>W</code> and <code>X</code>, or <code>Y</code>.</li><li>Quotes: <code>R</code>, then <code>S</code>.</li></ul>

<details><summary>Knowledge check (2)</summary>

- Match each MsgType with its message.<br>**Answer:** `7` → Advertisement, `6` → Indication of Interest, `B` → News, `R` → Quote Request, `S` → Quote, `V` → Market Data Request, `W` → Snapshot / Full Refresh, `X` → Incremental Refresh, `Y` → Market Data Request Reject.
- Which of these is an instruction to trade?<br>**Answer:** New Order Single (D). Only the order commits; IOIs express interest, advertisements report the past and quotes offer prices.

</details>

### Module 2 lesson 14: Module Review and Knowledge Check

*The module's six-question knowledge check, a one-line summary of every message, and what comes next.*

> **Tip:** Then read a real quote in the practice exercise, or look up any tag or MsgType with FIX lookup in the top bar (press <code>/</code>).

#### Key takeaways

<table><tr><th>Message</th><th>Purpose</th></tr><tr><td><a href="#module-2-lesson-2-advertisement-357">Advertisement</a> (<code>7</code>)</td><td>Announces a completed transaction.</td></tr><tr><td><a href="#module-2-lesson-3-indication-of-interest-356">IOI</a> (<code>6</code>)</td><td>Communicates trading interest.</td></tr><tr><td><a href="#module-2-lesson-4-news-35b">News</a> (<code>B</code>)</td><td>Distributes general information.</td></tr><tr><td><a href="#module-2-lesson-5-quote-request-35r">Quote Request</a> (<code>R</code>)</td><td>Requests a price.</td></tr><tr><td><a href="#module-2-lesson-6-quote-35s">Quote</a> (<code>S</code>)</td><td>Provides a price.</td></tr><tr><td><a href="#module-2-lesson-8-market-data-request-35v">Market Data Request</a> (<code>V</code>)</td><td>Requests market information.</td></tr><tr><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">Snapshot / Full Refresh</a> (<code>W</code>)</td><td>Sends a complete market data view.</td></tr><tr><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">Incremental Refresh</a> (<code>X</code>)</td><td>Sends individual market data changes.</td></tr><tr><td><a href="#module-2-lesson-12-market-data-request-reject-35y">Market Data Request Reject</a> (<code>Y</code>)</td><td>Rejects an unsupported request.</td></tr></table>

<details><summary>Knowledge check (6)</summary>

- Which FIX message communicates trading interest but is not itself an order?<br>**Answer:** Indication of Interest. Indication of Interest (<code>35=6</code>).
- An institution requests a price from a broker. Which message should it send?<br>**Answer:** Quote Request. Quote Request (<code>R</code>).
- Which field connects a Quote response to its original Quote Request?<br>**Answer:** QuoteReqID. QuoteReqID (<code>131</code>).
- Which message sends a complete market data view?<br>**Answer:** W. Snapshot / Full Refresh (<code>W</code>).
- A bid quantity changes, but the price remains the same. Which message can communicate only the changed quantity?<br>**Answer:** Incremental Refresh. Incremental Refresh (<code>X</code>).
- Which message tells a subscriber that its market data request cannot be supported?<br>**Answer:** Y. Market Data Request Reject (<code>Y</code>).

</details>

### Module 2 practice: read a message

A quote arrives from your broker. Click each field and say what it tells you. Header fields are from <a href="#module-1-lesson-2-fix-message-structure">Module 1</a>.

**Quote (35=S) · practice**

```text
8=FIX.4.2^A9=123^A35=S^A49=BROKER1^A56=CLIENT1^A34=212^A52=20261222-10:30:00^A131=QR077^A117=Q7781^A55=MSFT^A132=411.20^A133=411.35^A134=2000^A135=1500^A10=185^A
```

<details><summary>Field by field</summary>

- `8=FIX.4.2`: BeginString. Identifies the FIX protocol version of the message. (FIX.4.2 = FIX version 4.2)
- `9=123`: BodyLength. Specifies the length of the message body.
- `35=S`: MsgType. Identifies the message type, so the receiver knows how to interpret it. (S = Quote)
- `49=BROKER1`: SenderCompID. Identifies the firm sending the message.
- `56=CLIENT1`: TargetCompID. Identifies the firm the message is intended for.
- `34=212`: MsgSeqNum. The message's sequence number in the session.
- `52=20261222-10:30:00`: SendingTime. When the message was sent (UTC).
- `131=QR077`: QuoteReqID. Identifier of a Quote Request.
- `117=Q7781`: QuoteID. Unique identifier of a quote.
- `55=MSFT`: Symbol. The ticker symbol of the instrument.
- `132=411.20`: BidPx. Bid price: what the quoting party will pay.
- `133=411.35`: OfferPx. Offer price: what the quoting party will sell at.
- `134=2000`: BidSize. Quantity available at the bid.
- `135=1500`: OfferSize. Quantity available at the offer.
- `10=185`: CheckSum. A three-digit checksum; always the last field of the message.

</details>

---

## Module 1: The Order State Machine

The states an order moves through and how each change is reported in an Execution Report.

**Lessons:**

1. [Order State Machine](#module-1-lesson-1-order-state-machine)

### Module 1 lesson 1: Order State Machine

*Order states, the events that move an order between them, and the Execution Report fields that report each change.*

<p>An order moves through a small set of states. Each change is reported to the client in an Execution Report (<code>35=8</code>): the state is in OrdStatus (39) and the event in ExecType (150). The diagram follows the FIX Protocol exchange state diagram; which transitions a venue supports, and some of the reporting details, are set by each venue.</p>

*Interactive in the academy: state diagram (select states and transitions), simulator and scenario walkthroughs. Source: FIX Protocol Ltd, Order State Change Diagrams for Exchanges.*

| State | OrdStatus (39) | Meaning | Quantities |
|---|---|---|---|
| New | `39=0` | The order has been accepted and is in the book (or accepted and waiting to be activated). Nothing has been executed. | CumQty (14) = 0 · LeavesQty (151) = OrderQty (38) |
| Rejected | `39=8` | The venue refused the order, either on entry or after accepting it. Terminal: the order no longer exists in the book. | LeavesQty (151) = 0. Shown in parentheses in the source diagram. |
| Expired | `39=C` | The order reached the end of its validity (its time in force) before it was completely filled. Terminal. | LeavesQty (151) = 0 · CumQty (14) keeps any quantity already executed |
| Filled | `39=2` | The whole order quantity has been executed. Terminal. | CumQty (14) = OrderQty (38) · LeavesQty (151) = 0 |
| Canceled | `39=4` | The order was removed from the book before it was completely filled: at the client's request, by the venue, or immediately on entry (IOC, FOK). Terminal. | LeavesQty (151) = 0 · CumQty (14) keeps any quantity already executed |
| Suspended | `39=9` | The order stays in the book but cannot execute until it is resumed, for example during a trading halt. | CumQty (14) and LeavesQty (151) are unchanged |
| Partially Filled | `39=1` | Part of the order has been executed; the rest is still working. | 0 < CumQty (14) < OrderQty (38) · LeavesQty (151) = OrderQty − CumQty |
| Done for Day | `39=3` | The order will not execute again today. A good-till (GT) order is stored overnight and can be activated again at the start of the next trading day. | LeavesQty (151) = 0 while done for day |

| From | To | Event | ExecType (150) | Notes |
|---|---|---|---|---|
| Order entry | Rejected | Reject on entry | `150=8` | The venue refuses the order as soon as it arrives, for example because a field is invalid. The order never enters the book. |
| Order entry | New | Accept order | `150=0` | The venue accepts the order. It enters the book, or waits to be activated (see WorkingIndicator below). |
| Order entry | Filled | Accept order with immediate complete fill | `150=2` (4.2) / `150=F` (4.4+) | The order executes in full as it arrives, so it never rests in the book as New. The source notes that message flows with an explicit New first are equally possible. |
| Order entry | Canceled | Accept order with immediate expiry (FOK, IOC) | `150=4` | An IOC or FOK order that cannot execute is accepted and cancelled immediately; it never rests in the book. The diagram ends this path in Canceled. |
| Order entry | Partially Filled | Accept order with immediate partial fill | `150=1` (4.2) / `150=F` (4.4+) | Part of the order executes as it arrives; the rest stays in the book as Partially Filled. |
| New | Rejected | Reject of accepted order | `150=8` | The venue rejects an order it had already accepted. |
| New | Expired | Expiry | `150=C` | The order's validity ends with nothing executed. |
| New | Filled | Full execution | `150=2` (4.2) / `150=F` (4.4+) | The whole quantity executes in one go. |
| New | Canceled | Cancel from book | `150=4` | The order is removed from the book before any execution. When the client asked for it, the request was an Order Cancel Request (35=F); a venue can also cancel on its own. |
| New | New | Reinstatement | venue-specific | The order is reinstated and stays New. How it is reported is venue-specific. |
| New | Suspended | (not labelled) | `150=9` | The order is suspended: it stays in the book but cannot execute. The source diagram does not label this transition. |
| Suspended | New | (not labelled) | venue-specific | The suspension ends and the order is New again. FIX has no dedicated ExecType for resuming; the reporting is venue-specific. |
| New | Partially Filled | Partial execution | `150=1` (4.2) / `150=F` (4.4+) | Part of the quantity executes; the rest keeps working. |
| New | Done for Day | “Overnight” store (GT orders) | `150=3` | At the end of the trading day a good-till order is stored overnight. |
| Done for Day | New | Start of day activation (GT orders) | venue-specific | At the start of the next trading day the stored order is activated again. The reporting is venue-specific. |
| Suspended | Partially Filled | (not labelled) | venue-specific | The suspension ends and the order is Partially Filled again. The reporting is venue-specific. |
| Partially Filled | Suspended | (not labelled) | `150=9` | A partially filled order is suspended. The source diagram does not label this transition. |
| Partially Filled | Expired | Expiry | `150=C` | The order's validity ends with part of it executed. CumQty (14) keeps the executed quantity. |
| Partially Filled | Filled | Full execution | `150=2` (4.2) / `150=F` (4.4+) | The remaining quantity executes. |
| Partially Filled | Canceled | Cancel from book | `150=4` | The rest of the order is removed from the book. The executed part stays executed: CumQty (14) is unchanged and LeavesQty (151) becomes 0. |
| Partially Filled | Partially Filled | Partial execution or reinstatement | `150=1` (4.2) / `150=F` (4.4+) | Another part of the quantity executes (150=1), or the order is reinstated (venue-specific). Either way it stays Partially Filled. |
| Partially Filled | Done for Day | “Overnight” store (GT orders) | `150=3` | At the end of the trading day the rest of a good-till order is stored overnight. |
| Done for Day | Partially Filled | Start of day activation (GT orders) | venue-specific | At the start of the next trading day the stored order is activated again, still partially filled. The reporting is venue-specific. |
| Done for Day | Canceled | Cancel, e.g. due to corporate action | `150=4` | A stored good-till order is cancelled before it is activated again, for example because of a corporate action. |

**Scenarios:** New → Filled; New → Partially Filled → Filled; New → Partially Filled → Canceled; New → Rejected (An order can also be rejected on entry, before it is ever New.); IOC or FOK: nothing executable (IOC (Immediate or Cancel) executes what it can at once and cancels the rest; FOK (Fill or Kill) executes completely or not at all. Here nothing can execute, so the order is cancelled on entry.); FOK: fully executable (A FOK order that can execute completely is filled on entry. How a venue reports an IOC that is only partly executed is venue-specific.).

#### Reading a state change

<table><tr><th>Field</th><th>Says</th><th>After a 40-share fill of a 100-share order</th></tr><tr><td>OrdStatus (39)</td><td>The order's current status</td><td><code>39=1</code> Partially filled</td></tr><tr><td>ExecType (150)</td><td>The event this report announces</td><td><code>150=1</code> Partial fill</td></tr><tr><td>CumQty (14)</td><td>Total executed so far</td><td><code>14=40</code></td></tr><tr><td>LeavesQty (151)</td><td>Quantity still working</td><td><code>151=60</code></td></tr></table><p>The message type does not change with the transition: a fill, a cancel and a rejection all arrive as <code>35=8</code>. Read 150 and 39 together.</p>

#### WorkingIndicator (636)

| WorkingIndicator (636) | Meaning |
|---|---|
| No | WorkingIndicator 636=N: the order is accepted (OrdStatus = New) but is not working in the order book yet, for example a stop order waiting for its trigger. |
| Yes (or unspecified) | WorkingIndicator 636=Y, or the tag is absent: the order is New and working in the order book. |

- **Accept order but do not enter into book (e.g. stop order):** The order is accepted (39=0) with 636=N: it does not enter the book yet.
- **Accept order and enter into book:** The order is accepted (39=0) and enters the book straight away: 636=Y, or the tag is left out.
- **Order is moved to book without fill:** The order enters the book with nothing executed: still OrdStatus New, now working (636=Y).
- **Order is activated (OrdStatus not = New):** The order is activated and its OrdStatus changes (for example it executes), so it leaves this New-only diagram.

#### Key takeaways

<ol><li>An order's state is reported by OrdStatus (39); the event that changed it is reported by ExecType (150).</li><li>Every state change is reported in the same message type, an Execution Report (<code>35=8</code>).</li><li>CumQty (14) is the total executed; LeavesQty (151) is what is still working. LeavesQty is 0 once the order is Filled, Canceled, Expired, Rejected or Done for Day.</li><li>Filled, Canceled, Expired and Rejected are terminal states.</li><li>A cancel leaves executed quantity executed: CumQty is unchanged.</li><li>IOC and FOK orders can end on entry, without ever resting in the book as New.</li><li>Some transitions (reinstatement, resuming a suspended order, start-of-day activation) are reported in venue-specific ways.</li><li>WorkingIndicator (636) says whether a New order is working in the book.</li></ol>

<details><summary>Knowledge check (6)</summary>

- Which message reports that an order moved from New to Partially Filled?<br>**Answer:** <code>35=8</code>. Every state change is reported in an Execution Report (<code>35=8</code>).
- A 100-share order has two fills of 40. What are CumQty (14) and LeavesQty (151)?<br>**Answer:** 14=80, 151=20. CumQty adds up the fills (80); LeavesQty is what is still working (20).
- A partially filled order (CumQty 40) is cancelled. What happens to CumQty and LeavesQty?<br>**Answer:** CumQty stays 40, LeavesQty becomes 0. A cancel does not undo executions; it removes what was still working.
- Which of these is not a terminal state?<br>**Answer:** Done for Day. A good-till order that is Done for Day can be activated again at the start of the next day.
- An IOC order arrives and nothing can execute. Which state does the diagram end in?<br>**Answer:** Canceled. Accepted with immediate expiry: the order ends in Canceled without ever resting as New.
- OrdStatus is New and WorkingIndicator is N. What does that mean?<br>**Answer:** The order is accepted but not yet working in the book. 636=N: accepted (New) but not working yet, for example a stop order waiting for its trigger.

</details>

---

## Tag reference

| Tag | Field | Section | Requirement | Meaning | Introduced |
|---|---|---|---|---|---|
| 2 | AdvId | Body | Required (in an Advertisement) | Unique identifier of an advertisement. | Module 2, lesson 2 |
| 3 | AdvRefID | Body | Conditionally required (for Cancel and Replace advertisements) | The AdvId of the advertisement being cancelled or replaced. | Module 2, lesson 2 |
| 4 | AdvSide | Body | Required (in an Advertisement) | The side of the advertised transaction. Values: `B` Buy, `S` Sell, `X` Cross, `T` Trade | Module 2, lesson 2 |
| 5 | AdvTransType | Body | Required (in an Advertisement) | New, Cancel or Replace for an advertisement. Values: `N` New, `C` Cancel, `R` Replace | Module 2, lesson 2 |
| 6 | AvgPx | Body | Required (in an Execution Report) | Average price of the fills so far. | Module 1, lesson 1 |
| 7 | BeginSeqNo | Body | Required (in a Resend Request) | First sequence number requested in a Resend Request. | Module 1, lesson 5 |
| 8 | BeginString | Header | Required (always the 1st field) | Identifies the FIX protocol version of the message. Values: `FIX.4.2` FIX version 4.2 | Module 1, lesson 2 |
| 9 | BodyLength | Header | Required (always the 2nd field) | Specifies the length of the message body. | Module 1, lesson 2 |
| 10 | CheckSum | Trailer | Required (always the last field) | A three-digit checksum; always the last field of the message. | Module 1, lesson 2 |
| 11 | ClOrdID | Body | Required (in a New Order Single) | The client's own ID for the order. | Module 1, lesson 1 |
| 14 | CumQty | Body | Required (in an Execution Report) | Total quantity filled so far. | Module 1, lesson 1 |
| 16 | EndSeqNo | Body | Required (in a Resend Request) | Last sequence number requested; 0 means infinity. Values: `0` Infinity: all messages from BeginSeqNo onward | Module 1, lesson 5 |
| 17 | ExecID | Body | Required (in an Execution Report) | Unique ID of this execution report. | Module 1, lesson 1 |
| 20 | ExecTransType | Body | Required (in a FIX 4.2 Execution Report) | New report, or a cancel/correction of an earlier one. Values: `0` New, `1` Cancel, `2` Correct, `3` Status | Module 1, lesson 1 |
| 21 | HandlInst | Body | Required (in a FIX 4.2 New Order Single) | How the broker may handle the order. Values: `1` Automated execution, no broker intervention, `2` Automated execution, broker intervention OK, `3` Manual order | Module 1, lesson 1 |
| 23 | IOIid | Body | Required (in an IOI) | Unique identifier of an Indication of Interest. | Module 2, lesson 3 |
| 26 | IOIRefID | Body | Conditionally required (for Cancel and Replace IOIs) | The IOIid of the IOI being cancelled or replaced. | Module 2, lesson 3 |
| 27 | IOIShares | Body | Required (in an IOI) | The quantity of the indicated interest. Values: `S` Small, `M` Medium, `L` Large | Module 2, lesson 3 |
| 28 | IOITransType | Body | Required (in an IOI) | New, Cancel or Replace for an IOI. Values: `N` New, `C` Cancel, `R` Replace | Module 2, lesson 3 |
| 31 | LastPx | Body | Conditional (in an Execution Report that reports a fill) | Price of this fill. | Module 1, lesson 1 |
| 32 | LastShares | Body | Conditional (in an Execution Report that reports a fill) | Quantity executed in this fill. | Module 1, lesson 1 |
| 33 | LinesOfText | Body | Required (in a News message) | The number of Text (58) lines that follow. | Module 2, lesson 4 |
| 34 | MsgSeqNum | Header | Required | The message's sequence number in the session. | Module 1, lesson 2 |
| 35 | MsgType | Header | Required (always the 3rd field) | Identifies the message type, so the receiver knows how to interpret it. Values: `0` Heartbeat, `1` Test Request, `2` Resend Request, `3` Reject, `4` Sequence Reset, `5` Logout, `6` Indication of Interest, `7` Advertisement, `8` Execution Report, `9` Order Cancel Reject, `A` Logon, `D` New Order Single, `F` Order Cancel Request, `G` Order Cancel/Replace Request, `B` News, `R` Quote Request, `S` Quote, `V` Market Data Request, `W` Market Data Snapshot / Full Refresh, `X` Market Data Incremental Refresh, `Y` Market Data Request Reject | Module 1, lesson 4 |
| 36 | NewSeqNo | Body | Required (in a Sequence Reset) | The sequence number the receiver should expect next. | Module 1, lesson 5 |
| 37 | OrderID | Body | Required (in an Execution Report) | The broker's ID for the order. | Module 1, lesson 1 |
| 38 | OrderQty | Body | Conditionally required (in a New Order Single, either OrderQty or CashOrderQty (152) must be present) | The quantity ordered. | Module 1, lesson 2 |
| 39 | OrdStatus | Body | Required (in an Execution Report) | The order's current status. Values: `0` New, `1` Partially filled, `2` Filled, `4` Canceled, `5` Replaced, `8` Rejected | Module 1, lesson 1 |
| 40 | OrdType | Body | Required (in a New Order Single) | The order type: market, limit, stop… Values: `1` Market, `2` Limit, `3` Stop, `4` Stop limit | Module 1, lesson 1 |
| 41 | OrigClOrdID | Body | Required (in a cancel or cancel/replace request) | ClOrdID of the order being cancelled or replaced. | Module 1, lesson 6 |
| 42 | OrigTime | Body | Optional (in a News message) | When the news item was originally created (UTC). | Module 2, lesson 4 |
| 43 | PossDupFlag | Header | Conditionally required (when a message is retransmitted) | Y = this message may be a duplicate (it is being resent). Values: `Y` Possible duplicate, `N` Original transmission | Module 1, lesson 5 |
| 44 | Price | Body | Conditionally required (in a New Order Single, required for limit orders (OrdType 40=2)) | The price per unit (for a limit order). | Module 1, lesson 3 |
| 45 | RefSeqNum | Body | Required (in a Reject) | MsgSeqNum of the message being rejected. | Module 1, lesson 5 |
| 49 | SenderCompID | Header | Required | Identifies the firm sending the message. | Module 1, lesson 2 |
| 52 | SendingTime | Header | Required | When the message was sent (UTC). | Module 1, lesson 2 |
| 53 | Shares | Body | Required (in an Advertisement) | The number of shares advertised. | Module 2, lesson 2 |
| 54 | Side | Body | Required (in a New Order Single) | The side of the order: buy or sell. Values: `1` Buy, `2` Sell, `7` Undisclosed (valid for IOIs) | Module 1, lesson 2 |
| 55 | Symbol | Body | Required (in a New Order Single) | The ticker symbol of the instrument. | Module 1, lesson 2 |
| 56 | TargetCompID | Header | Required | Identifies the firm the message is intended for. | Module 1, lesson 2 |
| 58 | Text | Body | Optional | Free-format text. | Module 1, lesson 3 |
| 60 | TransactTime | Body | Required (in a New Order Single) | When the order was created (UTC). | Module 1, lesson 1 |
| 61 | Urgency | Body | Optional (in a News message) | The urgency of a News message. Values: `0` Normal, `1` Flash, `2` Background | Module 2, lesson 4 |
| 89 | Signature | Trailer | Optional | An electronic signature of the message. | Module 1, lesson 2 |
| 93 | SignatureLength | Trailer | Optional (required when a Signature (89) is included) | The length of the signature, when one is included. | Module 1, lesson 2 |
| 98 | EncryptMethod | Body | Required (in a Logon) | Logon body field: the encryption method (0 = none). Values: `0` None | Module 1, lesson 5 |
| 102 | CxlRejReason | Body | Optional (in an Order Cancel Reject) | Why the cancel or replace request was rejected. Values: `0` Too late to cancel, `1` Unknown order, `2` Broker option, `3` Order already in Pending Cancel or Pending Replace status | Module 1, lesson 6 |
| 108 | HeartBtInt | Body | Required (in a Logon) | Logon body field: the heartbeat interval in seconds. | Module 1, lesson 5 |
| 112 | TestReqID | Body | Required (in a Test Request; in a Heartbeat only when it answers a Test Request) | Matches a Heartbeat to the Test Request that triggered it. | Module 1, lesson 5 |
| 117 | QuoteID | Body | Required (in a Quote) | Unique identifier of a quote. | Module 2, lesson 6 |
| 122 | OrigSendingTime | Header | Conditionally required (when PossDupFlag (43) = Y) | When a retransmitted message was originally sent (UTC). | Module 1, lesson 5 |
| 123 | GapFillFlag | Body | Optional (in a Sequence Reset) | Y = Gap Fill mode; N or absent = Reset mode. Values: `Y` Gap Fill: skip messages that will not be resent, `N` Sequence Reset: exceptional recovery | Module 1, lesson 5 |
| 131 | QuoteReqID | Body | Required (in a Quote Request; in a Quote only when it answers a request) | Identifier of a Quote Request. | Module 2, lesson 5 |
| 132 | BidPx | Body | Optional (in a Quote) | Bid price: what the quoting party will pay. | Module 2, lesson 6 |
| 133 | OfferPx | Body | Optional (in a Quote) | Offer price: what the quoting party will sell at. | Module 2, lesson 6 |
| 134 | BidSize | Body | Optional (in a Quote) | Quantity available at the bid. | Module 2, lesson 6 |
| 135 | OfferSize | Body | Optional (in a Quote) | Quantity available at the offer. | Module 2, lesson 6 |
| 146 | NoRelatedSym | Body | Required (in a Quote Request and a Market Data Request (optional in News)) | The number of instruments (symbols) that follow. | Module 2, lesson 5 |
| 148 | Headline | Body | Required (in a News message) | The headline of a News message. | Module 2, lesson 4 |
| 150 | ExecType | Body | Required (in an Execution Report) | What event this report describes. Values: `0` New, `1` Partial fill, `2` Fill, `4` Canceled, `5` Replaced, `8` Rejected | Module 1, lesson 1 |
| 151 | LeavesQty | Body | Required (in an Execution Report) | Quantity still open for execution. | Module 1, lesson 1 |
| 262 | MDReqID | Body | Required (in V and Y; conditionally in W and X (when answering a request)) | Identifier of a Market Data Request. | Module 2, lesson 8 |
| 263 | SubscriptionRequestType | Body | Required (in a Market Data Request) | Snapshot, snapshot + updates, or unsubscribe. Values: `0` Snapshot, `1` Snapshot + Updates (subscribe), `2` Disable previous Snapshot + Updates (unsubscribe) | Module 2, lesson 8 |
| 264 | MarketDepth | Body | Required (in a Market Data Request) | How many price levels to send (0 = full book, 1 = top of book). Values: `0` Full book, `1` Top of book | Module 2, lesson 8 |
| 265 | MDUpdateType | Body | Conditionally required (when SubscriptionRequestType (263) = 1) | How updates are sent: full refresh or incremental. Values: `0` Full refresh, `1` Incremental refresh | Module 2, lesson 8 |
| 267 | NoMDEntryTypes | Body | Required (in a Market Data Request) | The number of MDEntryType (269) fields that follow. | Module 2, lesson 8 |
| 268 | NoMDEntries | Body | Required (in W and X) | The number of market data entries that follow. | Module 2, lesson 9 |
| 269 | MDEntryType | Body | Required (in V and W; in X when MDUpdateAction = New) | The kind of market data entry: bid, offer, trade… Values: `0` Bid, `1` Offer, `2` Trade | Module 2, lesson 8 |
| 270 | MDEntryPx | Body | Required (in W; in X when MDUpdateAction = New) | The price of a market data entry. | Module 2, lesson 9 |
| 271 | MDEntrySize | Body | Conditionally required (for bid, offer and trade entries) | The quantity of a market data entry. | Module 2, lesson 9 |
| 278 | MDEntryID | Body | Optional (in an Incremental Refresh) | Identifier of a market data entry. | Module 2, lesson 10 |
| 279 | MDUpdateAction | Body | Required (first field of each entry in an Incremental Refresh) | New, Change or Delete for an incremental update. Values: `0` New, `1` Change, `2` Delete | Module 2, lesson 10 |
| 280 | MDEntryRefID | Body | Optional (in an Incremental Refresh) | Refers to a previous MDEntryID. | Module 2, lesson 10 |
| 281 | MDReqRejReason | Body | Optional (in a Market Data Request Reject) | Why a market data request was rejected. Values: `0` Unknown symbol, `1` Duplicate MDReqID, `2` Insufficient bandwidth, `3` Insufficient permissions, `4` Unsupported SubscriptionRequestType, `5` Unsupported MarketDepth, `6` Unsupported MDUpdateType, `7` Unsupported AggregatedBook, `8` Unsupported MDEntryType | Module 2, lesson 12 |
| 371 | RefTagID | Body | Optional (in a Reject, when a particular field is at fault) | Tag number of the field that caused the Reject. | Module 1, lesson 5 |
| 372 | RefMsgType | Body | Optional (in a Reject) | MsgType of the rejected message. | Module 1, lesson 5 |
| 373 | SessionRejectReason | Body | Optional (in a Reject) | Code for why a message was rejected at session level. Values: `0` Invalid tag number, `1` Required tag missing, `2` Tag not defined for this message type, `3` Undefined tag, `4` Tag specified without a value, `5` Value is incorrect (out of range) for this tag, `6` Incorrect data format for value, `7` Decryption problem, `8` Signature problem, `9` CompID problem, `10` SendingTime accuracy problem, `11` Invalid MsgType | Module 1, lesson 5 |
| 434 | CxlRejResponseTo | Body | Required (in an Order Cancel Reject) | Which request type is being rejected. Values: `1` Order Cancel Request, `2` Order Cancel/Replace Request | Module 1, lesson 6 |
| 636 | WorkingIndicator | Body | Optional (not part of FIX 4.2; added in a later version) | Whether a New order is working in the order book. Values: `Y` Working, `N` Not working | Module 1, lesson 1 |
