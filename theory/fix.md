# FIX Protocol (FIX 4.2)

Markdown copy of the FIX Protocol track in the [Tech Academy](../linux-academy.html). It is generated from the course data in `academy/courses/fix/`, so it matches the platform; only the interactive parts (clickable fields, exercises, progress) are missing.

In messages, `^A` marks the SOH delimiter (ASCII `0x01`). BodyLength (9) and CheckSum (10) are the real calculated values for each example.

- [Module 1: FIX Message Structure and Tags](#module-1-fix-message-structure-and-tags)
- [Module 2: Application Messages](#module-2-application-messages)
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
2. [Anatomy of a FIX Message](#module-1-lesson-2-anatomy-of-a-fix-message)
3. [Understanding FIX Tags](#module-1-lesson-3-understanding-fix-tags)
4. [Standard Message Header](#module-1-lesson-4-standard-message-header)
5. [Standard Message Trailer](#module-1-lesson-5-standard-message-trailer)
6. [Required and Optional Fields](#module-1-lesson-6-required-and-optional-fields)
7. [Introduction to Message Types](#module-1-lesson-7-introduction-to-message-types)
8. [Administrative Messages](#module-1-lesson-8-administrative-messages)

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

### Module 1 lesson 2: Anatomy of a FIX Message

*Every FIX message has three sections, always in the same order: header, body, trailer.*

<p>Every FIX message has three sections, always in this order:</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>All examples in this module are complete messages: 9 (BodyLength) and 10 (CheckSum) are their real values. This body is simplified; <a href="#module-1-lesson-1-what-is-fix-protocol">Lesson 1: What is FIX Protocol?</a> shows a complete New Order Single.</sub>

Header → Body → Trailer.

#### The same message, field by field

<p>On the wire the message is one continuous stream of fields. Each field is separated by the <b>SOH</b> character, explained in <a href="#module-1-lesson-3-understanding-fix-tags">Lesson 3: Understanding FIX Tags</a>. Hover a field for a hint; click it for its full definition.</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>All examples in this module are complete messages: 9 (BodyLength) and 10 (CheckSum) are their real values. This body is simplified; <a href="#module-1-lesson-1-what-is-fix-protocol">Lesson 1: What is FIX Protocol?</a> shows a complete New Order Single.</sub>

<details><summary>More detail: Why the header and trailer are "standard"</summary>

<p>Every message, whatever its type, uses the same header and trailer fields. Only the body changes. Compare this order with a Logon in <a href="#module-1-lesson-7-introduction-to-message-types">Lesson 7: Introduction to Message Types</a>.</p>

</details>

#### Key takeaways

<ul><li>Every message has three sections, always in this order: header, body, trailer.</li><li>Header and trailer are the same for every message; only the body changes.</li></ul>

<details><summary>Knowledge check (3)</summary>

- Paint every field of the message with the section it belongs to, then press Check.<br>**Answer:** Fields 8 to 52 are the header, 55, 54 and 38 the body, and 10 the trailer.
- Which section contains the checksum?<br>**Answer:** Trailer. The trailer ends every message with CheckSum (10).
- Click the first field of the <b>body</b>. (message: New Order Single (35=D) · illustrative)<br>**Answer:** tag 55. After the last header field (52 SendingTime) the body starts: 55=AAPL.

</details>

### Module 1 lesson 3: Understanding FIX Tags

*How a field is written (tag=value), how fields are separated (SOH), and why every field needs a value.*

<p>A field is written <code>TAG=VALUE</code>.</p>

`35=D^A`: tag number, `=`, value, SOH. The field name (MsgType) comes from the dictionary and is not sent.

<table><tr><th>Tag</th><th>Field name</th><th>Example value</th></tr><tr><td>35</td><td>MsgType</td><td><code>D</code></td></tr><tr><td>49</td><td>SenderCompID</td><td><code>CLIENT1</code></td></tr><tr><td>56</td><td>TargetCompID</td><td><code>BROKER1</code></td></tr><tr><td>55</td><td>Symbol</td><td><code>AAPL</code></td></tr><tr><td>54</td><td>Side</td><td><code>1</code></td></tr><tr><td>38</td><td>OrderQty</td><td><code>100</code></td></tr></table>

*Exercise in the academy: Take this field apart.*

#### The field delimiter: SOH

<p>Each field ends with the invisible ASCII character <b>SOH</b> (<code>0x01</code>). Logs display it as <code>|</code>, <code>^A</code> or <code>&lt;SOH&gt;</code>; the file still contains SOH. Switch the display in the example below.</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>All examples in this module are complete messages: 9 (BodyLength) and 10 (CheckSum) are their real values. This body is simplified; <a href="#module-1-lesson-1-what-is-fix-protocol">Lesson 1: What is FIX Protocol?</a> shows a complete New Order Single.</sub>

<details><summary>Technical note: Seeing SOH on a Linux server</summary>

<p><code>cat -v fix.log</code> shows SOH as <code>^A</code> (see `cat`). To read a log with pipes instead: <code>tr '\001' '|' &lt; fix.log | less</code> (see `tr` and `less`). Search for <code>35=D</code>, not <code>|35=D|</code>: the file has no pipes.</p>

</details>

#### Every field must have a value

<p>Every field included in a FIX message must have a value. An optional field you have nothing to send for is <b>left out</b>, not sent empty.</p>

> **FIX 4.2 specification:** A tag received without a value is answered with a <code>35=3</code> Reject (<a href="#module-1-lesson-8-administrative-messages">Lesson 8: Administrative Messages</a>).

#### Key takeaways

<ul><li>A field is <code>TAG=VALUE</code>, ended by SOH (<code>0x01</code>).</li><li><code>|</code> and <code>^A</code> are only how logs display SOH.</li><li>A field with no value is left out, never sent empty.</li></ul>

<details><summary>Knowledge check (3)</summary>

- What separates the fields of a FIX message?<br>**Answer:** SOH, ASCII 0x01. SOH (0x01) is the delimiter; <code>|</code> and <code>^A</code> are only how logs display it.
- An optional field has no value to send. What should the sender do?<br>**Answer:** Leave the field out of the message. Every field must have a value; an empty field is invalid, so optional fields without a value are omitted.
- Match each tag number with its field name.<br>**Answer:** `35` → MsgType, `49` → SenderCompID, `56` → TargetCompID, `55` → Symbol, `54` → Side, `38` → OrderQty.

</details>

### Module 1 lesson 4: Standard Message Header

*The header that starts every message: the three fixed fields (8, 9, 35) and who, when and which number.*

<p>Every message starts with the <b>standard header</b>.</p>

#### The first three fields: fixed order

<table><tr><th>Position</th><th>Tag</th><th>Field</th><th>Purpose</th></tr><tr><td>1</td><td>8</td><td>BeginString</td><td>Identifies the FIX version.</td></tr><tr><td>2</td><td>9</td><td>BodyLength</td><td>Specifies the message body length.</td></tr><tr><td>3</td><td>35</td><td>MsgType</td><td>Identifies the message type.</td></tr></table>

> **FIX 4.2 specification:** 8, 9 and 35 must be the first three fields, in this order.

#### Other standard header fields

<table><tr><th>Tag</th><th>Field</th><th>Purpose</th></tr><tr><td>49</td><td>SenderCompID</td><td>Identifies the sender.</td></tr><tr><td>56</td><td>TargetCompID</td><td>Identifies the recipient.</td></tr><tr><td>34</td><td>MsgSeqNum</td><td>The message's sequence number.</td></tr><tr><td>52</td><td>SendingTime</td><td>When the message was sent (UTC).</td></tr></table><p>All four are required in the FIX 4.2 standard header. After the first three fields, header fields may come in any order; <code>49, 56, 34, 52</code> is simply a common convention.</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>All examples in this module are complete messages: 9 (BodyLength) and 10 (CheckSum) are their real values. This body is simplified; <a href="#module-1-lesson-1-what-is-fix-protocol">Lesson 1: What is FIX Protocol?</a> shows a complete New Order Single.</sub>

> **Careful:** In your outgoing messages <code>49</code> is you; in incoming messages <code>56</code> is you.

<details><summary>Related: Other header fields you will meet later</summary>

<p>Resent messages carry 43 and 122 (<a href="#module-1-lesson-8-administrative-messages">Lesson 8: Administrative Messages</a>); routing fields belong to FIX routing (later module).</p>

</details>

#### Key takeaways

<ul><li><code>8</code>, <code>9</code>, <code>35</code> come first, in that order.</li><li><code>49</code> sender, <code>56</code> target, <code>34</code> sequence number, <code>52</code> sending time (UTC).</li></ul>

<details><summary>Knowledge check (3)</summary>

- Which three fields must start every FIX message, in order?<br>**Answer:** 8, 9, 35. BeginString (8), BodyLength (9), MsgType (35), always in that order.
- Click the field that identifies <b>who sent</b> the message. (message: New Order Single (35=D) · illustrative)<br>**Answer:** tag 49. SenderCompID (49): CLIENT1 sent this order.
- <code>52=20261222-08:00:00</code>: in which time zone is SendingTime?<br>**Answer:** UTC. SendingTime is always in UTC.

</details>

### Module 1 lesson 5: Standard Message Trailer

*How every message ends: CheckSum (10) is mandatory and always last; signature fields are optional.*

<p>Every FIX message ends with the <b>standard trailer</b>. Its job is to terminate the message and let the receiver verify its integrity.</p>

<table><tr><th>Tag</th><th>Field</th><th>Requirement</th><th>Purpose</th></tr><tr><td>93</td><td>SignatureLength</td><td>Conditional: when 89 is present</td><td>Length of the Signature (89).</td></tr><tr><td>89</td><td>Signature</td><td>Optional</td><td>Electronic signature; rarely used.</td></tr><tr><td>10</td><td>CheckSum</td><td><b>Required</b></td><td>Integrity check.</td></tr></table>

> **FIX 4.2 specification:** CheckSum (10) is required and is <b>always the last field</b> of a FIX message. Its value is always three digits, for example <code>10=004</code>. How it is calculated comes in BodyLength and CheckSum calculation (later module).

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>All examples in this module are complete messages: 9 (BodyLength) and 10 (CheckSum) are their real values. This body is simplified; <a href="#module-1-lesson-1-what-is-fix-protocol">Lesson 1: What is FIX Protocol?</a> shows a complete New Order Single.</sub>

#### Key takeaways

<ul><li>CheckSum (<code>10</code>) is required, always last, and always three digits.</li><li>Signature fields (<code>93</code>, <code>89</code>) are optional and rarely used.</li></ul>

<details><summary>Knowledge check (2)</summary>

- Which tag must always be the last field in a FIX message?<br>**Answer:** 10 CheckSum. CheckSum (10) is mandatory and always last.
- This message has <b>three</b> structural mistakes. Click the fields that are wrong, then press Check. (Ignore the BodyLength and CheckSum values themselves.)

</details>

### Module 1 lesson 6: Required and Optional Fields

*How message definitions mark each field: required, optional or conditionally required, and what happens when a required field is missing.*

<p>Every FIX message definition lists its fields and says, for each, whether it must be present. In the FIX 4.2 specification this is the <b>Req'd</b> column (<code>Y</code> or <code>N</code>), plus conditions written in the field's comment.</p>

<div><div><b>Required</b><p>Must be present. Without it the message does not satisfy its definition.</p><p>New Order Single: Symbol (55), Side (54)</p></div><div><b>Optional</b><p>May be included when relevant; otherwise left out.</p><p>New Order Single: Text (58)</p></div><div><b>Conditionally required</b><p>Becomes mandatory when a stated condition is met.</p><p>New Order Single: Price (44) for limit orders; OrderQty (38) unless CashOrderQty is used</p></div></div>

> **FIX 4.2 specification:** Requirements are <b>message-specific</b>: each message definition sets its own. A field required in one message may be optional, or not used at all, in another. Symbol (55) is required in a New Order Single, while a Logon doesn't use it at all. The trailer has its own example: SignatureLength (93) is required only when a Signature (89) is present (<a href="#module-1-lesson-5-standard-message-trailer">Lesson 5: Standard Message Trailer</a>).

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

### Module 1 lesson 7: Introduction to Message Types

*What MsgType (35) tells the receiver, and the difference between administrative and application messages.*

<p>MsgType (35) identifies the type of message being sent. It tells the receiving system <b>how to interpret the message</b>, and therefore which body fields to expect.</p>

#### Two broad categories

<div><div><b>Administrative messages</b><p>Run the FIX session.</p><p><code>35=A</code> Logon · <code>35=0</code> Heartbeat · <code>35=1</code> Test Request · <code>35=2</code> Resend Request · <code>35=3</code> Reject · <code>35=4</code> Sequence Reset · <code>35=5</code> Logout</p><p>All seven are explained in <a href="#module-1-lesson-8-administrative-messages">Lesson 8: Administrative Messages</a>.</p></div><div><b>Application messages</b><p>Carry business information.</p><p><code>35=D</code> New Order Single · <code>35=8</code> Execution Report</p><p>Many more: see <a href="#module-2-lesson-1-application-messages-the-business-layer">Module 2</a>.</p></div></div>

#### Same header, different body

<p>Compare this Logon with the order in <a href="#module-1-lesson-2-anatomy-of-a-fix-message">Lesson 2: Anatomy of a FIX Message</a>: identical header fields, but after <code>35=A</code> the body carries session settings instead of an order.</p>

**Logon (35=A) · from CLIENT1**

```text
8=FIX.4.2^A9=65^A35=A^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-07:59:58^A98=0^A108=30^A10=042^A
```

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

### Module 1 lesson 8: Administrative Messages

*The seven FIX 4.2 messages that run a session: Logon, Heartbeat, Test Request, Resend Request, Reject, Sequence Reset and Logout.*

<p><b>Administrative messages</b> run the session; they carry no trading instructions. FIX 4.2 defines seven. Each has the standard <a href="#module-1-lesson-4-standard-message-header">header</a> and <a href="#module-1-lesson-5-standard-message-trailer">trailer</a>; the tags listed are its body fields.</p>

#### The seven administrative messages

<table><tr><th>MsgType (35)</th><th>Message</th><th>Purpose</th></tr><tr><td><code>A</code></td><td>Logon</td><td>Establish a FIX session</td></tr><tr><td><code>0</code></td><td>Heartbeat</td><td>Monitor connection health</td></tr><tr><td><code>1</code></td><td>Test Request</td><td>Check whether the counterparty is responsive</td></tr><tr><td><code>2</code></td><td>Resend Request</td><td>Request missing messages</td></tr><tr><td><code>3</code></td><td>Reject</td><td>Report a session-level error</td></tr><tr><td><code>4</code></td><td>Sequence Reset</td><td>Advance or reset sequence numbering</td></tr><tr><td><code>5</code></td><td>Logout</td><td>Terminate a FIX session</td></tr></table>

#### 35=A · Logon

**Definition:** First message of a session, sent by the initiator; the acceptor replies with its own Logon.

**Typical situation:** 

**Important tags:** EncryptMethod (98), HeartBtInt (108)

**Logon (35=A) · from CLIENT1**

```text
8=FIX.4.2^A9=65^A35=A^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-07:59:58^A98=0^A108=30^A10=042^A
```

**Logon (35=A) · reply from BROKER1**

```text
8=FIX.4.2^A9=65^A35=A^A49=BROKER1^A56=CLIENT1^A34=1^A52=20261222-07:59:59^A98=0^A108=30^A10=043^A
```

> <code>98=0</code>: no encryption. <code>108=30</code>: heartbeat interval, 30 s.

#### 35=0 · Heartbeat

**Definition:** Sent when nothing else has been sent for HeartBtInt (108) seconds. A routine Heartbeat has no body fields.

**Typical situation:** 

**Important tags:** TestReqID (112)

**Heartbeat (35=0) · routine**

```text
8=FIX.4.2^A9=53^A35=0^A49=CLIENT1^A56=BROKER1^A34=2^A52=20261222-08:00:28^A10=238^A
```

**Heartbeat (35=0) · reply from BROKER1**

```text
8=FIX.4.2^A9=66^A35=0^A49=BROKER1^A56=CLIENT1^A34=2^A52=20261222-08:01:31^A112=TEST-001^A10=189^A
```

> Answering a <code>35=1</code> Test Request, it must carry the same TestReqID (112).

#### 35=1 · Test Request

**Definition:** Sent when nothing has been received for longer than expected; the other side must answer with a Heartbeat carrying the same TestReqID (112).

**Typical situation:** 

**Important tags:** TestReqID (112)

**Test Request (35=1) · from CLIENT1**

```text
8=FIX.4.2^A9=66^A35=1^A49=CLIENT1^A56=BROKER1^A34=3^A52=20261222-08:01:30^A112=TEST-001^A10=190^A
```

**Heartbeat (35=0) · reply from BROKER1**

```text
8=FIX.4.2^A9=66^A35=0^A49=BROKER1^A56=CLIENT1^A34=2^A52=20261222-08:01:31^A112=TEST-001^A10=189^A
```


#### 35=2 · Resend Request

**Definition:** Sent when a sequence gap is detected, giving the first and last missing sequence numbers (<code>16=0</code> means 'to the end').

**Typical situation:** CLIENT1 expects 7 from BROKER1 but receives 10, so it requests 7 to 9.

**Important tags:** BeginSeqNo (7), EndSeqNo (16)

**Resend Request (35=2) · messages 7 to 9**

```text
8=FIX.4.2^A9=62^A35=2^A49=CLIENT1^A56=BROKER1^A34=4^A52=20261222-08:05:00^A7=7^A16=9^A10=119^A
```

**Resend Request (35=2) · 7 onward**

```text
8=FIX.4.2^A9=62^A35=2^A49=CLIENT1^A56=BROKER1^A34=4^A52=20261222-08:05:00^A7=7^A16=0^A10=110^A
```

> The other side resends them, or skips any it won't resend with a <code>35=4</code> Gap Fill.

#### 35=3 · Reject

**Definition:** The received message breaks a session-level rule (required tag missing, invalid value, unknown MsgType…). Business refusals use an <code>35=8</code> Execution Report instead.

**Typical situation:** 

**Important tags:** RefSeqNum (45), RefTagID (371), RefMsgType (372), SessionRejectReason (373), Text (58)

**Reject (35=3) · from BROKER1**

```text
8=FIX.4.2^A9=112^A35=3^A49=BROKER1^A56=CLIENT1^A34=11^A52=20261222-08:06:00^A45=12^A371=55^A372=D^A373=1^A58=Required Symbol field missing^A10=128^A
```

> Example: message 12, a New Order Single, was missing Symbol (55).

#### 35=4 · Sequence Reset

**Definition:** <b>Gap Fill</b> (<code>123=Y</code>): during resend, skips messages that won't be resent by moving the receiver's expected number to NewSeqNo (36). <b>Reset</b> mode: exceptional recovery only.

**Typical situation:** 

**Important tags:** GapFillFlag (123), NewSeqNo (36)

**Sequence Reset (35=4) · Gap Fill from BROKER1**

```text
8=FIX.4.2^A9=92^A35=4^A49=BROKER1^A56=CLIENT1^A34=7^A43=Y^A52=20261222-08:05:01^A122=20261222-08:03:10^A123=Y^A36=10^A10=090^A
```

> In the example BROKER1 replaces 7 to 9: MsgSeqNum is 7, and like any resent message it carries PossDupFlag (43=Y) and OrigSendingTime (122).

#### 35=5 · Logout

**Definition:** Either side sends it to close the session; the other side confirms with its own Logout before disconnecting.

**Typical situation:** 

**Important tags:** Text (58)

**Logout (35=5) · from CLIENT1**

```text
8=FIX.4.2^A9=73^A35=5^A49=CLIENT1^A56=BROKER1^A34=13^A52=20261222-17:00:00^A58=Session closing^A10=187^A
```

**Logout (35=5) · reply from BROKER1**

```text
8=FIX.4.2^A9=54^A35=5^A49=BROKER1^A56=CLIENT1^A34=20^A52=20261222-17:00:01^A10=027^A
```


#### How these messages work together

```text
CLIENT1 (initiator)  ⇄  BROKER1 (acceptor)
  ──▶ 35=A         Logon
  ◀── 35=A         Logon
  ──▶ 35=0         Heartbeat
  ──▶ 35=1         Test Request
  ◀── 35=0         Heartbeat
  ──▶ 35=2         Resend Request
  ◀── 35=4         Sequence Reset (Gap Fill)
  ◀── 35=3         Reject
  ──▶ 35=5         Logout
  ◀── 35=5         Logout
```

<p>Apart from Logon first and Logout last, the order varies, and either side can send any of them.</p>

<details><summary>Technical note: On the server: find session events in a log</summary>

<p><code>grep "35=2" fix.log</code> finds Resend Requests, but in a raw log it also matches any field ending in 35 with value 2 (for example <code>135=2</code>). Anchor on the SOH delimiters for an exact match: <code>grep -P '\x0135=2\x01' fix.log</code>. See `grep`.</p>

</details>

#### Key takeaways

<ul><li>A Logon · 0 Heartbeat · 1 Test Request · 2 Resend Request · 3 Reject · 4 Sequence Reset · 5 Logout.</li><li>Gap Fill skips messages during resend.</li><li>Reject is for broken session rules; business refusals use an Execution Report.</li></ul>

<details><summary>Knowledge check (8)</summary>

- Which message is sent first when establishing a FIX session?<br>**Answer:** Logon (A). The initiator's Logon is the first message of the session.
- Which message forces the other side to send a Heartbeat?<br>**Answer:** Test Request (1). A Test Request must be answered by a Heartbeat with the same TestReqID (112).
- Which message requests missing messages?<br>**Answer:** Resend Request (2). Resend Request, with BeginSeqNo (7) and EndSeqNo (16).
- Which message skips messages during normal resend recovery?<br>**Answer:** Sequence Reset in Gap Fill mode (123=Y). Gap Fill is for normal recovery; Reset mode is only for exceptional situations.
- What is the difference between a session-level Reject and a business-level rejection?<br>**Answer:** A session Reject (35=3) says a message broke a FIX session rule, such as a missing required tag; a business rejection refuses a valid message for business reasons, e.g. an Execution Report rejecting an order. Reject (3) is about FIX validity; business refusals use business messages such as the Execution Report.
- Which message initiates or confirms session termination?<br>**Answer:** Logout (5). Each side sends a Logout; the second confirms the first.
- In this Reject, click the field that gives the sequence number of the rejected message. (message: Reject (35=3) · from BROKER1)<br>**Answer:** tag 45. RefSeqNum (45): message 12 was rejected.
- Match each MsgType with its administrative message.<br>**Answer:** `A` → Logon, `0` → Heartbeat, `1` → Test Request, `2` → Resend Request, `3` → Reject, `4` → Sequence Reset, `5` → Logout.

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

## Module 2: Application Messages

The business messages for trading interest, prices and market data.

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

<p>Session-level messages keep the connection running (<a href="#module-1-lesson-8-administrative-messages">Module 1</a>). <b>Application messages</b> carry the business: FIX uses a different message type for each business activity.</p>

#### The messages in this module

<table><tr><th>Business purpose</th><th>Message</th><th>MsgType</th><th>Lesson</th></tr><tr><td>Announce a completed transaction</td><td>Advertisement</td><td><code>7</code></td><td><a href="#module-2-lesson-2-advertisement-357">2</a></td></tr><tr><td>Communicate trading interest</td><td>Indication of Interest (IOI)</td><td><code>6</code></td><td><a href="#module-2-lesson-3-indication-of-interest-356">3</a></td></tr><tr><td>Send general information</td><td>News</td><td><code>B</code></td><td><a href="#module-2-lesson-4-news-35b">4</a></td></tr><tr><td>Request a price</td><td>Quote Request</td><td><code>R</code></td><td><a href="#module-2-lesson-5-quote-request-35r">5</a></td></tr><tr><td>Provide a price</td><td>Quote</td><td><code>S</code></td><td><a href="#module-2-lesson-6-quote-35s">6</a></td></tr><tr><td>Subscribe to market data</td><td>Market Data Request</td><td><code>V</code></td><td><a href="#module-2-lesson-8-market-data-request-35v">8</a></td></tr><tr><td>Send a full market data view</td><td>Snapshot / Full Refresh</td><td><code>W</code></td><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">9</a></td></tr><tr><td>Send individual market data changes</td><td>Incremental Refresh</td><td><code>X</code></td><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">10</a></td></tr><tr><td>Reject a market data request</td><td>Market Data Request Reject</td><td><code>Y</code></td><td><a href="#module-2-lesson-12-market-data-request-reject-35y">12</a></td></tr></table>

> **Careful:** None of these is an order or an execution: those come in Module 3: Order management (later module).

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

<p>Neither message is an order: if the price suits, the institution sends a New Order Single (Module 3).</p>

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
  ──▶ 35=D         New Order Single, in a later workflow (Module 3)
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

#### What comes next: Module 3, Order Management Messages

<p>The next module moves from communicating interest and prices to the actual order lifecycle: New Order Single, Order Cancel Request, Order Cancel/Replace Request, Execution Report, Order Cancel Reject, and order state. The central question: <b>how does an intention to trade become an order, and how does the FIX workflow communicate its progress and outcome?</b></p>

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

A quote arrives from your broker. Click each field and say what it tells you. Header fields are from <a href="#module-1-lesson-4-standard-message-header">Module 1</a>.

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

## Tag reference

| Tag | Field | Section | Requirement | Meaning | Introduced |
|---|---|---|---|---|---|
| 2 | AdvId | Body | Required (in an Advertisement) | Unique identifier of an advertisement. | Module 2, lesson 2 |
| 3 | AdvRefID | Body | Conditionally required (for Cancel and Replace advertisements) | The AdvId of the advertisement being cancelled or replaced. | Module 2, lesson 2 |
| 4 | AdvSide | Body | Required (in an Advertisement) | The side of the advertised transaction. Values: `B` Buy, `S` Sell, `X` Cross, `T` Trade | Module 2, lesson 2 |
| 5 | AdvTransType | Body | Required (in an Advertisement) | New, Cancel or Replace for an advertisement. Values: `N` New, `C` Cancel, `R` Replace | Module 2, lesson 2 |
| 6 | AvgPx | Body | Required (in an Execution Report) | Average price of the fills so far. | Module 1, lesson 1 |
| 7 | BeginSeqNo | Body | Required (in a Resend Request) | First sequence number requested in a Resend Request. | Module 1, lesson 8 |
| 8 | BeginString | Header | Required (always the 1st field) | Identifies the FIX protocol version of the message. Values: `FIX.4.2` FIX version 4.2 | Module 1, lesson 4 |
| 9 | BodyLength | Header | Required (always the 2nd field) | Specifies the length of the message body. | Module 1, lesson 4 |
| 10 | CheckSum | Trailer | Required (always the last field) | A three-digit checksum; always the last field of the message. | Module 1, lesson 5 |
| 11 | ClOrdID | Body | Required (in a New Order Single) | The client's own ID for the order. | Module 1, lesson 1 |
| 14 | CumQty | Body | Required (in an Execution Report) | Total quantity filled so far. | Module 1, lesson 1 |
| 16 | EndSeqNo | Body | Required (in a Resend Request) | Last sequence number requested; 0 means infinity. Values: `0` Infinity: all messages from BeginSeqNo onward | Module 1, lesson 8 |
| 17 | ExecID | Body | Required (in an Execution Report) | Unique ID of this execution report. | Module 1, lesson 1 |
| 20 | ExecTransType | Body | Required (in a FIX 4.2 Execution Report) | New report, or a cancel/correction of an earlier one. Values: `0` New, `1` Cancel, `2` Correct, `3` Status | Module 1, lesson 1 |
| 21 | HandlInst | Body | Required (in a FIX 4.2 New Order Single) | How the broker may handle the order. Values: `1` Automated execution, no broker intervention, `2` Automated execution, broker intervention OK, `3` Manual order | Module 1, lesson 1 |
| 23 | IOIid | Body | Required (in an IOI) | Unique identifier of an Indication of Interest. | Module 2, lesson 3 |
| 26 | IOIRefID | Body | Conditionally required (for Cancel and Replace IOIs) | The IOIid of the IOI being cancelled or replaced. | Module 2, lesson 3 |
| 27 | IOIShares | Body | Required (in an IOI) | The quantity of the indicated interest. Values: `S` Small, `M` Medium, `L` Large | Module 2, lesson 3 |
| 28 | IOITransType | Body | Required (in an IOI) | New, Cancel or Replace for an IOI. Values: `N` New, `C` Cancel, `R` Replace | Module 2, lesson 3 |
| 33 | LinesOfText | Body | Required (in a News message) | The number of Text (58) lines that follow. | Module 2, lesson 4 |
| 34 | MsgSeqNum | Header | Required | The message's sequence number in the session. | Module 1, lesson 4 |
| 35 | MsgType | Header | Required (always the 3rd field) | Identifies the message type, so the receiver knows how to interpret it. Values: `0` Heartbeat, `1` Test Request, `2` Resend Request, `3` Reject, `4` Sequence Reset, `5` Logout, `6` Indication of Interest, `7` Advertisement, `8` Execution Report, `A` Logon, `D` New Order Single, `B` News, `R` Quote Request, `S` Quote, `V` Market Data Request, `W` Market Data Snapshot / Full Refresh, `X` Market Data Incremental Refresh, `Y` Market Data Request Reject | Module 1, lesson 7 |
| 36 | NewSeqNo | Body | Required (in a Sequence Reset) | The sequence number the receiver should expect next. | Module 1, lesson 8 |
| 37 | OrderID | Body | Required (in an Execution Report) | The broker's ID for the order. | Module 1, lesson 1 |
| 38 | OrderQty | Body | Conditionally required (in a New Order Single, either OrderQty or CashOrderQty (152) must be present) | The quantity ordered. | Module 1, lesson 3 |
| 39 | OrdStatus | Body | Required (in an Execution Report) | The order's current status. Values: `0` New, `1` Partially filled, `2` Filled, `4` Canceled, `5` Replaced, `8` Rejected | Module 1, lesson 1 |
| 40 | OrdType | Body | Required (in a New Order Single) | The order type: market, limit, stop… Values: `1` Market, `2` Limit, `3` Stop, `4` Stop limit | Module 1, lesson 1 |
| 42 | OrigTime | Body | Optional (in a News message) | When the news item was originally created (UTC). | Module 2, lesson 4 |
| 43 | PossDupFlag | Header | Conditionally required (when a message is retransmitted) | Y = this message may be a duplicate (it is being resent). Values: `Y` Possible duplicate, `N` Original transmission | Module 1, lesson 8 |
| 44 | Price | Body | Conditionally required (in a New Order Single, required for limit orders (OrdType 40=2)) | The price per unit (for a limit order). | Module 1, lesson 6 |
| 45 | RefSeqNum | Body | Required (in a Reject) | MsgSeqNum of the message being rejected. | Module 1, lesson 8 |
| 49 | SenderCompID | Header | Required | Identifies the firm sending the message. | Module 1, lesson 4 |
| 52 | SendingTime | Header | Required | When the message was sent (UTC). | Module 1, lesson 4 |
| 53 | Shares | Body | Required (in an Advertisement) | The number of shares advertised. | Module 2, lesson 2 |
| 54 | Side | Body | Required (in a New Order Single) | The side of the order: buy or sell. Values: `1` Buy, `2` Sell, `7` Undisclosed (valid for IOIs) | Module 1, lesson 3 |
| 55 | Symbol | Body | Required (in a New Order Single) | The ticker symbol of the instrument. | Module 1, lesson 3 |
| 56 | TargetCompID | Header | Required | Identifies the firm the message is intended for. | Module 1, lesson 4 |
| 58 | Text | Body | Optional | Free-format text. | Module 1, lesson 6 |
| 60 | TransactTime | Body | Required (in a New Order Single) | When the order was created (UTC). | Module 1, lesson 1 |
| 61 | Urgency | Body | Optional (in a News message) | The urgency of a News message. Values: `0` Normal, `1` Flash, `2` Background | Module 2, lesson 4 |
| 89 | Signature | Trailer | Optional | An electronic signature of the message. | Module 1, lesson 5 |
| 93 | SignatureLength | Trailer | Optional (required when a Signature (89) is included) | The length of the signature, when one is included. | Module 1, lesson 5 |
| 98 | EncryptMethod | Body | Required (in a Logon) | Logon body field: the encryption method (0 = none). Values: `0` None | Module 1, lesson 8 |
| 108 | HeartBtInt | Body | Required (in a Logon) | Logon body field: the heartbeat interval in seconds. | Module 1, lesson 8 |
| 112 | TestReqID | Body | Required (in a Test Request; in a Heartbeat only when it answers a Test Request) | Matches a Heartbeat to the Test Request that triggered it. | Module 1, lesson 8 |
| 117 | QuoteID | Body | Required (in a Quote) | Unique identifier of a quote. | Module 2, lesson 6 |
| 122 | OrigSendingTime | Header | Conditionally required (when PossDupFlag (43) = Y) | When a retransmitted message was originally sent (UTC). | Module 1, lesson 8 |
| 123 | GapFillFlag | Body | Optional (in a Sequence Reset) | Y = Gap Fill mode; N or absent = Reset mode. Values: `Y` Gap Fill: skip messages that will not be resent, `N` Sequence Reset: exceptional recovery | Module 1, lesson 8 |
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
| 371 | RefTagID | Body | Optional (in a Reject, when a particular field is at fault) | Tag number of the field that caused the Reject. | Module 1, lesson 8 |
| 372 | RefMsgType | Body | Optional (in a Reject) | MsgType of the rejected message. | Module 1, lesson 8 |
| 373 | SessionRejectReason | Body | Optional (in a Reject) | Code for why a message was rejected at session level. Values: `0` Invalid tag number, `1` Required tag missing, `2` Tag not defined for this message type, `3` Undefined tag, `4` Tag specified without a value, `5` Value is incorrect (out of range) for this tag, `6` Incorrect data format for value, `7` Decryption problem, `8` Signature problem, `9` CompID problem, `10` SendingTime accuracy problem, `11` Invalid MsgType | Module 1, lesson 8 |
