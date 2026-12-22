# FIX Protocol (FIX 4.2)

Markdown copy of the FIX Protocol track in the [Tech Academy](../linux-academy.html). It is generated from the course data in `academy/courses/fix/`, so it matches the platform; only the interactive parts (clickable fields, exercises, progress) are missing.

In messages, `^A` marks the SOH delimiter (ASCII `0x01`). BodyLength (9) and CheckSum (10) are the real calculated values for each example.

- [Module 1: FIX Message Structure and Tags](#module-1-fix-message-structure-and-tags)
- [Module 2: Application Messages](#module-2-application-messages)
- [Tag reference](#tag-reference)

---

## Module 1: FIX Message Structure and Tags

What a FIX message is, how it is built (header, body, trailer), how tags work, the standard header and trailer fields, required vs optional fields, and what MsgType tells the receiver, and the seven administrative messages that run a FIX session.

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

1. [Understanding FIX Messages](#module-1-lesson-1-understanding-fix-messages)
2. [Anatomy of a FIX Message](#module-1-lesson-2-anatomy-of-a-fix-message)
3. [Understanding FIX Tags](#module-1-lesson-3-understanding-fix-tags)
4. [Standard Message Header](#module-1-lesson-4-standard-message-header)
5. [Standard Message Trailer](#module-1-lesson-5-standard-message-trailer)
6. [Required and Optional Fields](#module-1-lesson-6-required-and-optional-fields)
7. [Introduction to Message Types](#module-1-lesson-7-introduction-to-message-types)
8. [Administrative Messages](#module-1-lesson-8-administrative-messages)

### Module 1 lesson 1: Understanding FIX Messages

*What a FIX message is, why it exists, and the two levels of FIX communication.*

<p><b>FIX</b> (Financial Information Exchange) is a messaging protocol that trading participants use to exchange information electronically.</p><p>A <b>FIX message</b> is one structured unit of information sent from one party to the other. Each message communicates one specific thing:</p><ul><li>establishing a FIX session,</li><li>submitting an order,</li><li>reporting an execution,</li><li>requesting cancellation of an order.</li></ul>

```text
CLIENT1 (your firm)  ⇄  BROKER1 (counterparty)
  ──▶ 35=A         Logon: open the session
  ──▶ 35=D         New Order Single: buy 100 AAPL
  ◀── 35=8         Execution Report: the order's status
```

<p>Both systems follow the same <b>standardised structure</b>, so each can interpret the other's messages consistently, even though they were built by different firms.</p>

#### Two levels of FIX communication

<div><div><b>Session level</b><p>Delivery of messages between the two parties: establishing the session, sequencing messages, ending the session.</p></div><div><b>Application level</b><p>The business information exchanged between trading participants: orders, execution reports.</p></div></div>

> **Simplified:** Both levels travel in the same kind of message; the <a href="#module-1-lesson-7-introduction-to-message-types">message type</a> tells you which level a message belongs to. Each level gets its own module later.

<details><summary>Technical note: Where you will meet FIX messages on a server</summary>

<p>A FIX engine such as RA Hub writes every message it sends and receives to a log. Finding a message is usually a `grep` for one of its fields, for example every order: <code>grep "35=D" fix.log</code>.</p>

</details>

<details><summary>Knowledge check (2)</summary>

- What is the primary purpose of a FIX message?<br>**Answer:** Exchange structured trading information between parties. A FIX message carries one structured piece of information from one trading party to another.
- Which FIX level handles business content such as orders and execution reports?<br>**Answer:** Application level. The application level carries business information; the session level handles delivery.

</details>

### Module 1 lesson 2: Anatomy of a FIX Message

*Every FIX message has three sections, always in the same order: header, body, trailer.*

<p>Every FIX message consists of three sections, always in this order:</p><ol><li><b>Standard Header</b>: identifies and describes the message.</li><li><b>Message Body</b>: the message-specific information.</li><li><b>Standard Trailer</b>: terminates the message and carries its checksum.</li></ol>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>Example message. <b>9=73</b> and <b>10=209</b> are the real values for this exact message. The body is simplified: a complete FIX 4.2 New Order Single needs more body fields (ClOrdID 11, HandlInst 21, OrdType 40, TransactTime 60), covered in Order lifecycle (later module).</sub>

Header → Body → Trailer.

#### The same message, field by field

<p>On the wire the message is one continuous stream of fields. Each field is separated by the <b>SOH</b> character, explained in <a href="#module-1-lesson-3-understanding-fix-tags">Lesson 3: Understanding FIX Tags</a>. Hover a field for a hint; click it for its full definition.</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>Example message. <b>9=73</b> and <b>10=209</b> are the real values for this exact message. The body is simplified: a complete FIX 4.2 New Order Single needs more body fields (ClOrdID 11, HandlInst 21, OrdType 40, TransactTime 60), covered in Order lifecycle (later module).</sub>

<details><summary>More detail: Why the header and trailer are "standard"</summary>

<p>Every message, whatever its type, uses the same header and trailer fields. Only the body changes. Compare this order with a Logon in <a href="#module-1-lesson-7-introduction-to-message-types">Lesson 7: Introduction to Message Types</a>.</p>

</details>

<details><summary>Knowledge check (3)</summary>

- Paint every field of the message with the section it belongs to, then press Check.<br>**Answer:** Fields 8 to 52 are the header, 55, 54 and 38 the body, and 10 the trailer.
- Which section contains the checksum?<br>**Answer:** Trailer. The trailer ends every message with CheckSum (10).
- Click the first field of the <b>body</b>. (message: New Order Single (35=D) · illustrative)<br>**Answer:** tag 55. After the last header field (52 SendingTime) the body starts: 55=AAPL.

</details>

### Module 1 lesson 3: Understanding FIX Tags

*How a field is written (tag=value), how fields are separated (SOH), and why every field needs a value.*

<p>A <b>tag</b> identifies a specific field in a FIX message. Every field has:</p><ul><li>a <b>tag number</b>, its numeric identifier;</li><li>a <b>field name</b>, defined in the FIX specification;</li><li>a <b>value</b>, carried in the message.</li></ul><p>A field is written as <code>TAG=VALUE</code>.</p>

`35=D^A`: tag number, `=`, value, SOH. The field name (MsgType) comes from the dictionary and is not sent.

> **FIX 4.2 specification:** Only the tag number and the value travel in the message. The field name (MsgType) comes from the specification's dictionary: both sides look it up.

<table><tr><th>Tag</th><th>Field name</th><th>Example value</th></tr><tr><td>35</td><td>MsgType</td><td><code>D</code></td></tr><tr><td>49</td><td>SenderCompID</td><td><code>CLIENT1</code></td></tr><tr><td>56</td><td>TargetCompID</td><td><code>BROKER1</code></td></tr><tr><td>55</td><td>Symbol</td><td><code>AAPL</code></td></tr><tr><td>54</td><td>Side</td><td><code>1</code></td></tr><tr><td>38</td><td>OrderQty</td><td><code>100</code></td></tr></table>

*Exercise in the academy: Take this field apart.*

#### The field delimiter: SOH

<p>FIX separates fields with the non-printing ASCII character <b>SOH</b> (Start of Header), hexadecimal <code>0x01</code>. A FIX message is a stream of <code>tag=value</code> fields, each ended by SOH.</p><p>SOH is invisible, so logs and tools <b>display</b> it as something else:</p><ul><li><code>|</code> (pipe),</li><li><code>^A</code> (how <code>cat -v</code> and <code>less</code> show it),</li><li><code>&lt;SOH&gt;</code>.</li></ul><p>These are display representations, not the transmitted character. Switch the display in the example below.</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>Example message. <b>9=73</b> and <b>10=209</b> are the real values for this exact message. The body is simplified: a complete FIX 4.2 New Order Single needs more body fields (ClOrdID 11, HandlInst 21, OrdType 40, TransactTime 60), covered in Order lifecycle (later module).</sub>

<details><summary>Technical note: Seeing SOH on a Linux server</summary>

<p><code>cat -v fix.log</code> shows SOH as <code>^A</code> (see `cat`). To read a log with pipes instead: <code>tr '\001' '|' &lt; fix.log | less</code> (see `tr` and `less`). The file itself is unchanged: it still contains SOH.</p>

</details>

#### Every field must have a value

<p>Every field included in a FIX message must have a value. An optional field you have nothing to send for is <b>left out</b>, not sent empty.</p>

> **FIX 4.2 specification:** A tag received without a value is answered with a session-level Reject (<code>35=3</code>). Reject handling is covered in Session management (later module).

<details><summary>Common mistakes: Common mistakes</summary>

<ul><li>Sending <code>58=</code> with no text: leave the Text field out instead.</li><li>Treating the <code>|</code> in a log as part of the message: it is only how the viewer displays SOH.</li><li>Searching a raw log for <code>|35=D|</code>: the file contains SOH, not pipes. Search for <code>35=D</code>.</li></ul>

</details>

<details><summary>Knowledge check (3)</summary>

- What separates the fields of a FIX message?<br>**Answer:** SOH, ASCII 0x01. SOH (0x01) is the delimiter; <code>|</code> and <code>^A</code> are only how logs display it.
- An optional field has no value to send. What should the sender do?<br>**Answer:** Leave the field out of the message. Every field must have a value; an empty field is invalid, so optional fields without a value are omitted.
- Match each tag number with its field name.<br>**Answer:** `35` → MsgType, `49` → SenderCompID, `56` → TargetCompID, `55` → Symbol, `54` → Side, `38` → OrderQty.

</details>

### Module 1 lesson 4: Standard Message Header

*The header that starts every message: the three fixed fields (8, 9, 35) and who, when and which number.*

<p>Every administrative and application message starts with the <b>standard header</b>. It tells the receiver:</p><ul><li>which protocol version and message type this is,</li><li>who sent it and who it is for,</li><li>its sequence number,</li><li>when it was sent.</li></ul>

#### The first three fields: fixed order

<table><tr><th>Position</th><th>Tag</th><th>Field</th><th>Purpose</th></tr><tr><td>1</td><td>8</td><td>BeginString</td><td>Identifies the FIX version.</td></tr><tr><td>2</td><td>9</td><td>BodyLength</td><td>Specifies the message body length.</td></tr><tr><td>3</td><td>35</td><td>MsgType</td><td>Identifies the message type.</td></tr></table>

> **FIX 4.2 specification:** BeginString (8), BodyLength (9) and MsgType (35) must always be the first three fields, in exactly this order. They are not interchangeable.

> **Simplified:** Think of it as the order the receiver needs: <b>8</b> says which rules apply, <b>9</b> says how much to read, <b>35</b> says how to interpret the rest.

#### Other standard header fields

<table><tr><th>Tag</th><th>Field</th><th>Purpose</th></tr><tr><td>49</td><td>SenderCompID</td><td>Identifies the sender.</td></tr><tr><td>56</td><td>TargetCompID</td><td>Identifies the recipient.</td></tr><tr><td>34</td><td>MsgSeqNum</td><td>The message's sequence number.</td></tr><tr><td>52</td><td>SendingTime</td><td>When the message was sent (UTC).</td></tr></table><p>All four are required in the FIX 4.2 standard header. After the first three fields, header fields may come in any order; <code>49, 56, 34, 52</code> is simply a common convention.</p>

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>Example message. <b>9=73</b> and <b>10=209</b> are the real values for this exact message. The body is simplified: a complete FIX 4.2 New Order Single needs more body fields (ClOrdID 11, HandlInst 21, OrdType 40, TransactTime 60), covered in Order lifecycle (later module).</sub>

> **Tip:** The header is the same for administrative and application messages. MsgType (35) identifies the type, and the body depends on that type: see <a href="#module-1-lesson-7-introduction-to-message-types">Lesson 7: Introduction to Message Types</a>.

<details><summary>Common mistakes: Common mistakes</summary>

<ul><li>Putting any field before 8, 9 or 35, or swapping them.</li><li>Reading SenderCompID and TargetCompID the wrong way round: in your outgoing messages <code>49</code> is <b>you</b>; in incoming messages <code>56</code> is you.</li><li>Writing SendingTime in local time: it is UTC.</li></ul>

</details>

<details><summary>Related: Other header fields you will meet later</summary>

<p>The FIX 4.2 header has further optional fields, for example for resent messages and for routing through third parties. They belong to Message recovery (later module) and FIX routing (later module).</p>

</details>

<details><summary>Knowledge check (3)</summary>

- Which three fields must start every FIX message, in order?<br>**Answer:** 8, 9, 35. BeginString (8), BodyLength (9), MsgType (35), always in that order.
- Click the field that identifies <b>who sent</b> the message. (message: New Order Single (35=D) · illustrative)<br>**Answer:** tag 49. SenderCompID (49): CLIENT1 sent this order.
- <code>52=20261222-08:00:00</code>: in which time zone is SendingTime?<br>**Answer:** UTC. SendingTime is always in UTC.

</details>

### Module 1 lesson 5: Standard Message Trailer

*How every message ends: CheckSum (10) is mandatory and always last; signature fields are optional.*

<p>Every FIX message ends with the <b>standard trailer</b>. Its job is to terminate the message and let the receiver verify its integrity.</p>

<table><tr><th>Tag</th><th>Field</th><th>Requirement</th><th>Purpose</th></tr><tr><td>93</td><td>SignatureLength</td><td>Optional</td><td>Length of the signature, when one is included.</td></tr><tr><td>89</td><td>Signature</td><td>Optional</td><td>The signature.</td></tr><tr><td>10</td><td>CheckSum</td><td><b>Required</b></td><td>The checksum value.</td></tr></table>

> **FIX 4.2 specification:** CheckSum (10) is required and is <b>always the last field</b> of a FIX message. Its value is always three digits, for example <code>10=209</code> or <code>10=004</code>.

**New Order Single (35=D) · illustrative**

```text
8=FIX.4.2^A9=73^A35=D^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-08:00:00^A55=AAPL^A54=1^A38=100^A10=209^A
```

<sub>Example message. <b>9=73</b> and <b>10=209</b> are the real values for this exact message. The body is simplified: a complete FIX 4.2 New Order Single needs more body fields (ClOrdID 11, HandlInst 21, OrdType 40, TransactTime 60), covered in Order lifecycle (later module).</sub>

<p>For this lesson you only need to know four things about the checksum: <b>why</b> it exists (to detect a damaged message), <b>where</b> it appears (the trailer), that it is <b>mandatory</b>, and that it is the <b>final field</b>. How it is calculated comes in BodyLength and CheckSum calculation (later module).</p>

<details><summary>More detail: Signature fields, briefly</summary>

<p>SignatureLength (93) and Signature (89) let counterparties sign messages electronically. They are optional and rarely used. When a Signature is included, SignatureLength must come with it. Signing and encryption belong to a later module.</p>

</details>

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

<p>The message doesn't match its definition, so the receiver can't process it as intended and rejects it. For a missing required tag that is typically a session-level Reject (<code>35=3</code>). The reject messages and how to handle them are covered in later modules.</p>

*Exercise in the academy: Classify each field <b>as it appears in a FIX 4.2 New Order Single</b>, or in the trailer for 93.*

<details><summary>Knowledge check (3)</summary>

- A field is optional in an Execution Report. Is it therefore optional in every message?<br>**Answer:** No, requirements are defined per message type. Each message definition sets its own requirements, so the same field can be required in one message and optional in another.
- What does "conditionally required" mean?<br>**Answer:** Required when a condition in the message definition is met. For example Price is required when the order is a limit order.
- A New Order Single arrives without Symbol (55). What happens?<br>**Answer:** The receiver rejects the message. A missing required field means the message cannot be processed as intended, so it is rejected.

</details>

### Module 1 lesson 7: Introduction to Message Types

*What MsgType (35) tells the receiver, and the difference between administrative and application messages.*

<p>MsgType (35) identifies the type of message being sent. It tells the receiving system <b>how to interpret the message</b>, and therefore which body fields to expect.</p>

#### Two broad categories

<div><div><b>Administrative messages</b><p>Support the operation and management of the FIX session: the <a href="#module-1-lesson-1-understanding-fix-messages">session level</a>.</p><p><code>35=A</code> Logon · <code>35=0</code> Heartbeat · <code>35=1</code> Test Request · <code>35=2</code> Resend Request · <code>35=3</code> Reject · <code>35=4</code> Sequence Reset · <code>35=5</code> Logout</p><p>All seven are explained in <a href="#module-1-lesson-8-administrative-messages">Lesson 8: Administrative Messages</a>.</p></div><div><b>Application messages</b><p>Carry business information: the <a href="#module-1-lesson-1-understanding-fix-messages">application level</a>.</p><p><code>35=D</code> New Order Single · <code>35=8</code> Execution Report</p><p>Many more: see <a href="#module-2-lesson-1-application-messages-the-business-layer">Module 2</a>.</p></div></div>

<table><tr><th>MsgType</th><th>Message name</th><th>Category</th></tr><tr><td><code>35=A</code></td><td>Logon</td><td>Administrative</td></tr><tr><td><code>35=0</code></td><td>Heartbeat</td><td>Administrative</td></tr><tr><td><code>35=1</code></td><td>Test Request</td><td>Administrative</td></tr><tr><td><code>35=2</code></td><td>Resend Request</td><td>Administrative</td></tr><tr><td><code>35=3</code></td><td>Reject</td><td>Administrative</td></tr><tr><td><code>35=4</code></td><td>Sequence Reset</td><td>Administrative</td></tr><tr><td><code>35=5</code></td><td>Logout</td><td>Administrative</td></tr><tr><td><code>35=D</code></td><td>New Order Single</td><td>Application</td></tr><tr><td><code>35=8</code></td><td>Execution Report</td><td>Application</td></tr></table><p>Click any MsgType for its definition and a complete example.</p>

#### Same header, different body

<p>Compare this Logon with the order in <a href="#module-1-lesson-2-anatomy-of-a-fix-message">Lesson 2: Anatomy of a FIX Message</a>: identical header fields, but after <code>35=A</code> the body carries session settings instead of an order. <a href="#module-1-lesson-8-administrative-messages">Lesson 8: Administrative Messages</a> covers the Logon body fields.</p>

**Logon (35=A) · CLIENT1 initiates**

```text
8=FIX.4.2^A9=65^A35=A^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-07:59:58^A98=0^A108=30^A10=042^A
```

<sub><code>98=0</code> no message-level encryption · <code>108=30</code> heartbeat every 30 seconds. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> **Tip:** Next, <a href="#module-1-lesson-8-administrative-messages">Lesson 8: Administrative Messages</a> goes through all seven administrative messages with a complete example of each. Application messages are the subject of <a href="#module-2-lesson-1-application-messages-the-business-layer">Module 2</a>.

<details><summary>Technical note: On the server: find messages by type</summary>

<p>Because every message carries <code>35=</code>, it is the quickest way to filter a log with `grep`: <code>grep -c "35=A" fix.log</code> counts logons, <code>grep "35=8" fix.log</code> lists execution reports.</p>

</details>

<details><summary>Knowledge check (4)</summary>

- Which tag identifies the message type?<br>**Answer:** 35. MsgType (35).
- What does <code>35=D</code> mean in FIX 4.2?<br>**Answer:** New Order Single. D is New Order Single.
- Is an Execution Report (<code>35=8</code>) an administrative or an application message?<br>**Answer:** Application. It reports on an order: business information, so application level.
- Match each MsgType value with its message.<br>**Answer:** `A` → Logon, `0` → Heartbeat, `5` → Logout, `D` → New Order Single, `8` → Execution Report.

</details>

### Module 1 lesson 8: Administrative Messages

*The seven FIX 4.2 messages that run a session: Logon, Heartbeat, Test Request, Resend Request, Reject, Sequence Reset and Logout.*

<p><b>Administrative messages</b> manage the FIX communication session between two connected systems. They do <b>not</b> carry trading instructions such as placing or cancelling an order. Instead they establish the connection, monitor communication, recover missing messages, handle session errors and terminate the connection.</p><p>FIX 4.2 defines <b>seven</b> core administrative message types. Every one of them has the standard <a href="#module-1-lesson-4-standard-message-header">header</a> and <a href="#module-1-lesson-5-standard-message-trailer">trailer</a>; the tags below are the message-specific body fields.</p>

#### The seven administrative messages

<table><tr><th>MsgType (35)</th><th>Message</th><th>Purpose</th></tr><tr><td><code>A</code></td><td>Logon</td><td>Establish a FIX session</td></tr><tr><td><code>0</code></td><td>Heartbeat</td><td>Monitor connection health</td></tr><tr><td><code>1</code></td><td>Test Request</td><td>Check whether the counterparty is responsive</td></tr><tr><td><code>2</code></td><td>Resend Request</td><td>Request missing messages</td></tr><tr><td><code>3</code></td><td>Reject</td><td>Report a session-level error</td></tr><tr><td><code>4</code></td><td>Sequence Reset</td><td>Advance or reset sequence numbering</td></tr><tr><td><code>5</code></td><td>Logout</td><td>Terminate a FIX session</td></tr></table>

#### 35=A · Logon

**Definition:** The Logon message establishes a FIX session. It is the first message sent by the application initiating the session.

**Typical situation:** A broker's FIX client connects to the broker's FIX server. The client sends Logon, and the server responds with a Logon confirmation.

**Important tags:** EncryptMethod (98), HeartBtInt (108)

**Logon (35=A) · CLIENT1 initiates**

```text
8=FIX.4.2^A9=65^A35=A^A49=CLIENT1^A56=BROKER1^A34=1^A52=20261222-07:59:58^A98=0^A108=30^A10=042^A
```

<sub><code>98=0</code> no message-level encryption · <code>108=30</code> heartbeat every 30 seconds. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

**Logon (35=A) · BROKER1 confirms**

```text
8=FIX.4.2^A9=65^A35=A^A49=BROKER1^A56=CLIENT1^A34=1^A52=20261222-07:59:59^A98=0^A108=30^A10=043^A
```

<sub>Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> <code>98=0</code>: no message-level encryption. <code>108=30</code>: both sides send a Heartbeat if they have sent nothing for 30 seconds.

#### 35=0 · Heartbeat

**Definition:** A Heartbeat indicates that the FIX connection is still active.

**Typical situation:** When a system has not sent any data for the agreed HeartBtInt (108) interval, it sends a Heartbeat.

**Important tags:** TestReqID (112)

**Heartbeat (35=0) · nothing sent for 30 s**

```text
8=FIX.4.2^A9=53^A35=0^A49=CLIENT1^A56=BROKER1^A34=2^A52=20261222-08:00:28^A10=238^A
```

<sub>No body fields at all. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

**Heartbeat (35=0) · answers TEST-001**

```text
8=FIX.4.2^A9=66^A35=0^A49=BROKER1^A56=CLIENT1^A34=2^A52=20261222-08:01:31^A112=TEST-001^A10=189^A
```

<sub>TestReqID matches the Test Request. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> A routine Heartbeat has no body fields. A Heartbeat answering a <code>35=1</code> Test Request must carry the TestReqID (112) it received.

#### 35=1 · Test Request

**Definition:** A Test Request asks the other side to send a Heartbeat, confirming that it is responsive.

**Typical situation:** A system has not received any messages within the expected communication interval. It sends a Test Request to check the connection.

**Important tags:** TestReqID (112)

**Test Request (35=1)**

```text
8=FIX.4.2^A9=66^A35=1^A49=CLIENT1^A56=BROKER1^A34=3^A52=20261222-08:01:30^A112=TEST-001^A10=190^A
```

<sub>Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

**Heartbeat (35=0) · answers TEST-001**

```text
8=FIX.4.2^A9=66^A35=0^A49=BROKER1^A56=CLIENT1^A34=2^A52=20261222-08:01:31^A112=TEST-001^A10=189^A
```

<sub>TestReqID matches the Test Request. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> The answering Heartbeat repeats <code>112=TEST-001</code>: the matching identifier confirms it was generated in response to this Test Request.

#### 35=2 · Resend Request

**Definition:** A Resend Request asks the other side to retransmit messages that were missed.

**Typical situation:** CLIENT1 expects sequence number 7 from BROKER1 but receives 10. It detects a gap and requests messages 7 to 9.

**Important tags:** BeginSeqNo (7), EndSeqNo (16)

**Resend Request (35=2) · messages 7 to 9**

```text
8=FIX.4.2^A9=62^A35=2^A49=CLIENT1^A56=BROKER1^A34=4^A52=20261222-08:05:00^A7=7^A16=9^A10=119^A
```

<sub>Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

**Resend Request (35=2) · 7 onward (16=0)**

```text
8=FIX.4.2^A9=62^A35=2^A49=CLIENT1^A56=BROKER1^A34=4^A52=20261222-08:05:00^A7=7^A16=0^A10=110^A
```

<sub><code>16=0</code> means infinity: every message from 7 onward. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> <code>16=0</code> represents infinity: request everything from BeginSeqNo onward. The other side resends the messages, or skips ones it won't resend with a <code>35=4</code> Sequence Reset in Gap Fill mode.

#### 35=3 · Reject

**Definition:** A Reject reports that a received message cannot be processed because it violates a session-level FIX rule.

**Typical situation:** A received message is missing a required field, contains an invalid field value or has an invalid message type.

**Important tags:** RefSeqNum (45), RefTagID (371), RefMsgType (372), SessionRejectReason (373), Text (58)

**Reject (35=3) · session level**

```text
8=FIX.4.2^A9=112^A35=3^A49=BROKER1^A56=CLIENT1^A34=11^A52=20261222-08:06:00^A45=12^A371=55^A372=D^A373=1^A58=Required Symbol field missing^A10=128^A
```

<sub>Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> Message 12, a New Order Single (<code>372=D</code>), was rejected because the required Symbol field (<code>371=55</code>) was missing (<code>373=1</code> Required tag missing). A session-level Reject is <b>not</b> a business rejection: an order that is valid FIX but refused by the broker (for example, insufficient buying power) is rejected with an <code>35=8</code> Execution Report, covered in Order lifecycle (later module).

#### 35=4 · Sequence Reset

**Definition:** A Sequence Reset advances the receiving system's expected sequence number. It has two modes: <b>Gap Fill</b> (<code>123=Y</code>), used during normal resend processing to skip messages that will not be retransmitted; and <b>Reset</b>, used for exceptional sequence-number recovery when normal gap-fill processing cannot recover the session.

**Typical situation:** While answering a Resend Request for 7 to 9, BROKER1 does not resend messages 7 to 9 (for example, they were Heartbeats). It sends one Gap Fill telling CLIENT1 to expect 10 next.

**Important tags:** GapFillFlag (123), NewSeqNo (36)

**Sequence Reset (35=4) · Gap Fill**

```text
8=FIX.4.2^A9=92^A35=4^A49=BROKER1^A56=CLIENT1^A34=7^A43=Y^A52=20261222-08:05:01^A122=20261222-08:03:10^A123=Y^A36=10^A10=090^A
```

<sub>Sent during resend in place of messages 7 to 9: MsgSeqNum is 7 (the first one it replaces), and the header carries PossDupFlag (43=Y) and OrigSendingTime (122) like any resent message. Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> Gap Fill is used during normal resend recovery. Reset mode should only be used for exceptional recovery situations.

#### 35=5 · Logout

**Definition:** A Logout message initiates or confirms the termination of a FIX session.

**Typical situation:** Either side wants to close the FIX session in an orderly manner.

**Important tags:** Text (58)

**Logout (35=5) · CLIENT1 initiates**

```text
8=FIX.4.2^A9=73^A35=5^A49=CLIENT1^A56=BROKER1^A34=13^A52=20261222-17:00:00^A58=Session closing^A10=187^A
```

<sub>Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

**Logout (35=5) · BROKER1 confirms**

```text
8=FIX.4.2^A9=54^A35=5^A49=BROKER1^A56=CLIENT1^A34=20^A52=20261222-17:00:01^A10=027^A
```

<sub>Complete message: 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message; on a live session the FIX engine calculates them.</sub>

> The other side normally responds with a confirming Logout before the connection is terminated.

#### How these messages work together

```text
CLIENT1 (initiator)  ⇄  BROKER1 (acceptor)
  ──▶ 35=A         Logon: establish the session
  ◀── 35=A         Logon confirmation
  ──▶ 35=0         Heartbeat whenever nothing was sent for 30 s (both sides)
  ──▶ 35=1         Test Request when expected communication is missing
  ◀── 35=0         Heartbeat with the same TestReqID
  ──▶ 35=2         Resend Request after a sequence gap
  ◀── 35=4         Sequence Reset (Gap Fill) for messages that won't be resent
  ◀── 35=3         Reject: a message broke a session rule
  ──▶ 35=5         Logout
  ◀── 35=5         Logout confirmation
```

<p>These messages do not necessarily occur in this order. A Reject or Resend Request can happen at any point during an otherwise active session, and either side can send Test Requests, Resend Requests and Logouts.</p>

#### FIX mapping

<table><tr><th>Message</th><th>Tag 35</th><th>Important body tags</th></tr><tr><td>Logon</td><td><code>35=A</code></td><td>98, 108</td></tr><tr><td>Heartbeat</td><td><code>35=0</code></td><td>112</td></tr><tr><td>Test Request</td><td><code>35=1</code></td><td>112</td></tr><tr><td>Resend Request</td><td><code>35=2</code></td><td>7, 16</td></tr><tr><td>Reject</td><td><code>35=3</code></td><td>45, 371, 372, 373, 58</td></tr><tr><td>Sequence Reset</td><td><code>35=4</code></td><td>123, 36</td></tr><tr><td>Logout</td><td><code>35=5</code></td><td>58</td></tr></table>

> **FIX 4.2 specification:** Tag 35 identifies the message type. The standard header and trailer are present on these messages too: the fields above are message-specific fields, not a replacement for the header and trailer. On a live session the FIX engine supplies the header and trailer and calculates BodyLength (9) and CheckSum (10).

<details><summary>Technical note: On the server: find session events in a log</summary>

<p><code>grep "35=2" fix.log</code> finds Resend Requests, but in a raw log it also matches any field ending in 35 with value 2 (for example <code>135=2</code>). Anchor on the SOH delimiters for an exact match: <code>grep -P '\x0135=2\x01' fix.log</code>. See `grep`.</p>

</details>

<details><summary>Knowledge check (8)</summary>

- Which message is sent first when establishing a FIX session?<br>**Answer:** Logon (A). The initiator's Logon is the first message of the session.
- Which message forces the other side to send a Heartbeat?<br>**Answer:** Test Request (1). A Test Request must be answered by a Heartbeat with the same TestReqID (112).
- Which message requests missing messages?<br>**Answer:** Resend Request (2). Resend Request, with BeginSeqNo (7) and EndSeqNo (16).
- Which message skips messages during normal resend recovery?<br>**Answer:** Sequence Reset in Gap Fill mode (123=Y). Gap Fill is for normal recovery; Reset mode is only for exceptional situations.
- What is the difference between a session-level Reject and a business-level rejection?<br>**Answer:** A session Reject (35=3) says a message broke a FIX session rule, such as a missing required tag; a business rejection refuses a valid message for business reasons, e.g. an Execution Report rejecting an order. Reject (3) is about FIX validity; business refusals use business messages such as the Execution Report.
- Which message initiates or confirms session termination?<br>**Answer:** Logout (5). Each side sends a Logout; the second confirms the first.
- In this Reject, click the field that gives the sequence number of the rejected message. (message: Reject (35=3) · session level)<br>**Answer:** tag 45. RefSeqNum (45): message 12 was rejected.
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

How FIX messages represent real trading activities: communicating trading interest, requesting prices, distributing market data and responding to requests. Builds on <a href="#module-1-lesson-7-introduction-to-message-types">Module 1's message types</a>.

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

<p>FIX has two broad responsibilities:</p><div><div><b>Session layer</b><p>Delivers messages between connected systems.</p></div><div><b>Application layer</b><p>Defines the business information carried by those messages.</p></div></div><p><b>Application messages</b> communicate trading-related information. They can represent a request, an announcement, a quote, market data or an order. For example:</p><ul><li>A broker tells an institution that it is interested in buying a security.</li><li>An institution asks a broker for a price.</li><li>A broker responds with a quote.</li><li>A subscriber requests live market data.</li><li>A market data provider sends prices and updates.</li></ul><p>These are different business activities, so FIX uses different message types for them. Every one still has the standard header, a body and the standard trailer (<a href="#module-1-lesson-2-anatomy-of-a-fix-message">Module 1</a>).</p>

#### The messages in this module

<table><tr><th>Business purpose</th><th>Message</th><th>MsgType</th><th>Lesson</th></tr><tr><td>Announce a completed transaction</td><td>Advertisement</td><td><code>7</code></td><td><a href="#module-2-lesson-2-advertisement-357">2</a></td></tr><tr><td>Communicate trading interest</td><td>Indication of Interest (IOI)</td><td><code>6</code></td><td><a href="#module-2-lesson-3-indication-of-interest-356">3</a></td></tr><tr><td>Send general information</td><td>News</td><td><code>B</code></td><td><a href="#module-2-lesson-4-news-35b">4</a></td></tr><tr><td>Request a price</td><td>Quote Request</td><td><code>R</code></td><td><a href="#module-2-lesson-5-quote-request-35r">5</a></td></tr><tr><td>Provide a price</td><td>Quote</td><td><code>S</code></td><td><a href="#module-2-lesson-6-quote-35s">6</a></td></tr><tr><td>Subscribe to market data</td><td>Market Data Request</td><td><code>V</code></td><td><a href="#module-2-lesson-8-market-data-request-35v">8</a></td></tr><tr><td>Send a full market data view</td><td>Snapshot / Full Refresh</td><td><code>W</code></td><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">9</a></td></tr><tr><td>Send individual market data changes</td><td>Incremental Refresh</td><td><code>X</code></td><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">10</a></td></tr><tr><td>Reject a market data request</td><td>Market Data Request Reject</td><td><code>Y</code></td><td><a href="#module-2-lesson-12-market-data-request-reject-35y">12</a></td></tr></table>

> **Careful:** These messages do <b>not</b> all represent orders or executions. Each has a different business purpose. Orders come in Module 3: Order management (later module).

<details><summary>More detail: Who exchanges application messages?</summary>

<table><tr><th>Participant</th><th>Role</th></tr><tr><td><b>Buy-side institution</b></td><td>Investment manager, asset manager or institutional investor.</td></tr><tr><td><b>Broker / Dealer</b></td><td>Executes trades, provides quotes and communicates trading opportunities.</td></tr><tr><td><b>Exchange</b></td><td>Operates a marketplace and can distribute market information.</td></tr><tr><td><b>ECN</b></td><td>Electronic marketplace connecting trading participants.</td></tr><tr><td><b>Market maker</b></td><td>Provides buying and selling prices.</td></tr><tr><td><b>Market data vendor</b></td><td>Distributes market information to subscribers.</td></tr></table><p>Not every participant exchanges every message type: it depends on the business relationship.</p>

</details>

<details><summary>Technical note: Sample message conventions in this module</summary>

<ul><li>The academy shows the real SOH delimiter (switch the display to <code>|</code> or <code>^A</code> above any message). In plain-text notes <code>|</code> stands for SOH (ASCII <code>0x01</code>).</li><li>BodyLength (9) and CheckSum (10) must be calculated before a message can be sent. The examples here carry the real calculated values.</li><li>Participant IDs and values are illustrative. Required and conditional fields follow the FIX 4.2 message definitions; extra illustrative fields are marked as such.</li></ul>

</details>

<details><summary>Knowledge check (2)</summary>

- What does the application layer define?<br>**Answer:** The business information carried by the messages. Delivery is the session layer's job.
- Do all application messages represent orders or executions?<br>**Answer:** No: each type has its own business purpose. IOIs, quotes, news and market data are all application messages, and none of them is an order.

</details>

### Module 2 lesson 2: Advertisement (35=7)

*An Advertisement announces a completed transaction. It is not an order and does not execute a trade. New, Cancel or Replace.*

<p>An <b>Advertisement</b> communicates information about a <b>completed transaction</b>. It is not an order submission and does not itself execute a trade. It can be, set by AdvTransType (5):</p><table><tr><th>Operation</th><th>AdvTransType</th><th>Meaning</th></tr><tr><td>New</td><td><code>N</code></td><td>Announce a transaction.</td></tr><tr><td>Cancel</td><td><code>C</code></td><td>Cancel a previously announced advertisement.</td></tr><tr><td>Replace</td><td><code>R</code></td><td>Replace or modify a previous advertisement.</td></tr></table><p>A Cancel or Replace refers to the earlier advertisement with AdvRefID (3).</p>

> **Tip:** <b>Who exchanges it:</b> Broker / Dealer → other trading participants.

#### Example: a completed transaction of 5,000 AAPL

**Advertisement (35=7) · New**

```text
8=FIX.4.2^A9=88^A35=7^A49=BROKER1^A56=CLIENT1^A34=101^A52=20261222-08:00:00^A2=ADV001^A5=N^A55=AAPL^A4=B^A53=5000^A10=213^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>35=7</code> Advertisement · <code>2=ADV001</code> its identifier · <code>5=N</code> New · <code>55=AAPL</code> the security · <code>4=B</code> buy side (conventional FIX 4.2 value) · <code>53=5000</code> shares.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>2</td><td>AdvId</td><td>Yes</td></tr><tr><td>5</td><td>AdvTransType</td><td>Yes</td></tr><tr><td>3</td><td>AdvRefID</td><td>No: required for Cancel / Replace</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td></tr><tr><td>4</td><td>AdvSide</td><td>Yes</td></tr><tr><td>53</td><td>Shares</td><td>Yes</td></tr></table>

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>7</code></dd><dt>Key tags</dt><dd>2, 5, 3, 55, 4, 53</dd><dt>Workflow</dt><dd>A participant announces a completed transaction to another trading participant.</dd></dl>

<details><summary>Example: Cancelling ADV001</summary>

<p>A Cancel is a new advertisement (its own AdvId, ADV002) that points at the original with <code>3=ADV001</code>. A Replace works the same way with <code>5=R</code>.</p>

</details>

**Advertisement (35=7) · Cancel**

```text
8=FIX.4.2^A9=97^A35=7^A49=BROKER1^A56=CLIENT1^A34=110^A52=20261222-08:10:00^A2=ADV002^A5=C^A3=ADV001^A55=AAPL^A4=B^A53=5000^A10=169^A
```

<sub>Cancels ADV001: <code>5=C</code> plus <code>3=ADV001</code>. Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<details><summary>Knowledge check (3)</summary>

- What does an Advertisement communicate?<br>**Answer:** A completed transaction. It announces a transaction that has already happened; it executes nothing.
- Click the field that identifies the advertisement being cancelled. (message: Advertisement (35=7) · Cancel)<br>**Answer:** tag 3. AdvRefID (3) points back at ADV001.
- Which MsgType is an Advertisement?<br>**Answer:** 7. <code>35=7</code>. (<code>6</code> is an IOI.)

</details>

### Module 2 lesson 3: Indication of Interest (35=6)

*An IOI says a participant is interested in buying or selling a security. It is an expression of interest: not an order, not a completed transaction.*

<p>An <b>Indication of Interest</b> (IOI) communicates that a participant is interested in buying or selling a security, for example a broker telling an institutional investor that it is interested in buying a quantity of a particular security, in a proprietary capacity (its own account) or an agency capacity (for a client).</p><p>An IOI can be <b>New</b>, <b>Cancel</b> or <b>Replace</b>; Cancel and Replace refer to the previous IOI with IOIRefID (26).</p>

> **Careful:** An IOI is an expression of trading interest: <b>not an order</b> and <b>not a completed transaction</b>.

> **Tip:** <b>Who exchanges it:</b> Broker / Dealer → institutional investor. The institution decides whether to engage, through a separate trading workflow.

#### Example: interest in buying 10,000 AAPL

**Indication of Interest (35=6)**

```text
8=FIX.4.2^A9=92^A35=6^A49=BROKER1^A56=CLIENT1^A34=102^A52=20261222-08:01:00^A23=IOI001^A28=N^A55=AAPL^A54=1^A27=10000^A10=144^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>35=6</code> IOI · <code>23=IOI001</code> its identifier · <code>28=N</code> New · <code>55=AAPL</code> · <code>54=1</code> Buy · <code>27=10000</code> quantity of interest.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>23</td><td>IOIid</td><td>Yes</td></tr><tr><td>28</td><td>IOITransType</td><td>Yes</td></tr><tr><td>26</td><td>IOIRefID</td><td>No: required for Cancel / Replace</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td></tr><tr><td>54</td><td>Side</td><td>Yes</td></tr><tr><td>27</td><td>IOIShares</td><td>Yes</td></tr></table>

> **FIX 4.2 specification:** Side (54) values for IOIs: <code>1</code> Buy, <code>2</code> Sell, <code>7</code> Undisclosed.

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>6</code></dd><dt>Key tags</dt><dd>23, 28, 26, 55, 54, 27</dd><dt>Workflow</dt><dd>A broker communicates trading interest to another participant.</dd></dl>

<details><summary>Knowledge check (3)</summary>

- Is an IOI an order?<br>**Answer:** No, it communicates trading interest. An expression of interest, not a commitment to execute.
- Click the field that gives the direction of interest. (message: Indication of Interest (35=6))<br>**Answer:** tag 54. Side (54): <code>1</code> means Buy.
- In an IOI, what does <code>54=7</code> mean?<br>**Answer:** Undisclosed. <code>7</code> is Undisclosed: the side isn't revealed.

</details>

### Module 2 lesson 4: News (35=B)

*General information between trading participants: a headline and one or more lines of text. Either side can send it.*

<p>The <b>News</b> message communicates general information between trading participants. It can be sent by <b>either side</b> of a FIX connection, and carries a headline and one or more lines of text. LinesOfText (33) says how many text entries follow.</p>

> **Tip:** <b>Who exchanges it:</b> Broker → institutional investor. Or the other way round.

#### Example

**News (35=B)**

```text
8=FIX.4.2^A9=147^A35=B^A49=BROKER1^A56=CLIENT1^A34=103^A52=20261222-08:02:00^A148=Apple announces quarterly results^A33=1^A58=Company announces quarterly financial results^A10=193^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>35=B</code> News · <code>148</code> the headline · <code>33=1</code> one text entry follows · <code>58</code> the news text.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>148</td><td>Headline</td><td>Yes</td></tr><tr><td>33</td><td>LinesOfText</td><td>Yes</td></tr><tr><td>58</td><td>Text</td><td>Yes: repeating field</td></tr></table>

> **FIX 4.2 specification:** Urgency (61), OrigTime (42) and NoRelatedSym (146) are optional in a News message.

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>B</code></dd><dt>Key tags</dt><dd>148, 33, 58</dd><dt>Workflow</dt><dd>One trading participant distributes information to another.</dd></dl>

<details><summary>More detail: Two lines of text</summary>

<p>With <code>33=2</code> two Text fields follow one after the other: <code>58=First line</code>, <code>58=Second line</code>. Counting fields like this is the idea behind repeating groups (Repeating groups (later module)).</p>

</details>

<details><summary>Knowledge check (3)</summary>

- Who can send a News message?<br>**Answer:** Either side of the FIX connection. News can flow in either direction.
- Click the field that holds the headline. (message: News (35=B))<br>**Answer:** tag 148. Headline (148).
- What does <code>33=1</code> tell the receiver?<br>**Answer:** One text entry (58) follows. LinesOfText (33) counts the Text (58) entries.

</details>

### Module 2 lesson 5: Quote Request (35=R)

*Asks another participant to provide a price for one or more instruments, for example before deciding whether to trade.*

<p>A <b>Quote Request</b> asks another participant to provide a price for a security or financial instrument, for example an institutional investor asking a broker for a price before deciding whether to trade. The request identifies the instrument or instruments for which a quote is required.</p>

> **Tip:** <b>Who exchanges it:</b> Buy-side participant → broker / dealer. The broker answers with a <a href="#module-2-lesson-6-quote-35s">Quote</a>.

#### Example: a quote for AAPL

**Quote Request (35=R)**

```text
8=FIX.4.2^A9=79^A35=R^A49=CLIENT1^A56=BROKER1^A34=104^A52=20261222-08:03:00^A131=QR001^A146=1^A55=AAPL^A10=075^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>35=R</code> Quote Request · <code>131=QR001</code> request identifier · <code>146=1</code> one instrument included · <code>55=AAPL</code> the instrument.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>131</td><td>QuoteReqID</td><td>Yes</td></tr><tr><td>146</td><td>NoRelatedSym</td><td>Yes</td></tr><tr><td>55</td><td>Symbol</td><td>Yes: first instrument group field</td></tr></table>

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>R</code></dd><dt>Key tags</dt><dd>131, 146, 55</dd><dt>Workflow</dt><dd>Buy-side participant → broker / dealer.</dd></dl>

> **Careful:** A Quote Request does <b>not</b> place an order.

<details><summary>Knowledge check (3)</summary>

- An institution wants a price from a broker. Which message does it send?<br>**Answer:** Quote Request. Quote Request (<code>35=R</code>); the broker answers with a Quote (<code>35=S</code>).
- Click the field that identifies the request. (message: Quote Request (35=R))<br>**Answer:** tag 131. QuoteReqID (131).
- What does <code>146=1</code> mean here?<br>**Answer:** One instrument follows. NoRelatedSym (146) counts the instruments; each starts with Symbol (55).

</details>

### Module 2 lesson 6: Quote (35=S)

*Communicates a price. Either the answer to a Quote Request (carrying its QuoteReqID) or unsolicited (no QuoteReqID).*

<p>A <b>Quote</b> communicates a price for a financial instrument. It can be:</p><ul><li>a <b>response</b> to a <a href="#module-2-lesson-5-quote-request-35r">Quote Request</a>: it includes the original QuoteReqID (131);</li><li><b>unsolicited</b>, sent without a preceding Quote Request: no QuoteReqID.</li></ul>

> **Tip:** <b>Who exchanges it:</b> Broker / Dealer → buy-side institution.

#### Example: the answer to QR001

**Quote (35=S) · answers QR001**

```text
8=FIX.4.2^A9=126^A35=S^A49=BROKER1^A56=CLIENT1^A34=105^A52=20261222-08:03:05^A131=QR001^A117=QUOTE001^A55=AAPL^A132=189.95^A133=190.05^A134=5000^A135=5000^A10=178^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>35=S</code> Quote · <code>131=QR001</code> the original request · <code>117=QUOTE001</code> quote identifier · <code>132=189.95</code> bid price · <code>133=190.05</code> offer price · <code>134=5000</code> bid size · <code>135=5000</code> offer size.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>117</td><td>QuoteID</td><td>Yes</td></tr><tr><td>55</td><td>Symbol</td><td>Yes</td></tr><tr><td>131</td><td>QuoteReqID</td><td>No: required when responding to a Quote Request</td></tr></table>

<p>Useful price fields: BidPx (132), OfferPx (133), BidSize (134), OfferSize (135).</p>

> **FIX 4.2 specification:** The price and size fields are useful illustrative fields, not mandatory fields in the FIX 4.2 Quote definition.

#### Quote Request and Quote workflow

```text
Institution  ⇄  Broker
  ──▶ 35=R         Quote Request · QuoteReqID QR001
  ◀── 35=S         Quote · QuoteReqID QR001 · QuoteID QUOTE001
```

<p>The institution then evaluates the price. The Quote Request asks for a price; the Quote supplies it. <b>Neither message is itself an order execution.</b></p>

> **FIX mapping:** <dl><dt>Request</dt><dd><code>R</code></dd><dt>Response</dt><dd><code>S</code></dd><dt>Correlation</dt><dd>QuoteReqID (131)</dd><dt>Quote identifier</dt><dd>QuoteID (117)</dd><dt>Workflow</dt><dd>Institution → Broker → Institution.</dd></dl>

<details><summary>Knowledge check (3)</summary>

- Which field connects a Quote to its original Quote Request?<br>**Answer:** QuoteReqID. QuoteReqID (131) is echoed in the Quote; QuoteID (117) identifies the quote itself.
- Click the field that identifies <b>the quote itself</b>. (message: Quote (35=S) · answers QR001)<br>**Answer:** tag 117. QuoteID (117).
- Can a Quote be sent without a preceding Quote Request?<br>**Answer:** Yes, as an unsolicited quote. An unsolicited quote simply has no QuoteReqID.

</details>

### Module 2 lesson 7: Market Data: The Basic Idea

*What market data is, and the four messages that request it, deliver it (full or incremental) and reject the request.*

<p><b>Market data</b> is information about the market for a financial instrument. It may include:</p><ul><li>bid prices and quantities,</li><li>offer prices and quantities,</li><li>trade prices and quantities,</li><li>opening, closing, high, low and settlement prices,</li><li>index values and volume information.</li></ul><p>A participant requests market data from a provider. The provider then sends a <b>snapshot</b> or ongoing <b>updates</b>. That creates a group of related messages:</p>

<table><tr><th>Message</th><th>MsgType</th><th>Purpose</th><th>Lesson</th></tr><tr><td>Market Data Request</td><td><code>V</code></td><td>Request market data</td><td><a href="#module-2-lesson-8-market-data-request-35v">8</a></td></tr><tr><td>Snapshot / Full Refresh</td><td><code>W</code></td><td>Send a complete view</td><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">9</a></td></tr><tr><td>Incremental Refresh</td><td><code>X</code></td><td>Send individual changes</td><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">10</a></td></tr><tr><td>Market Data Request Reject</td><td><code>Y</code></td><td>Reject the request</td><td><a href="#module-2-lesson-12-market-data-request-reject-35y">12</a></td></tr></table>

```text
Subscriber  ⇄  Market data provider
  ──▶ 35=V         I want market data
  ◀── 35=W         Here is the full view
  ◀── 35=X         Here is what changed
  ◀── 35=Y         …or: I can't do that
```

<details><summary>Knowledge check (1)</summary>

- Match each market data MsgType with its purpose.<br>**Answer:** `V` → Request market data, `W` → Send a complete view, `X` → Send individual changes, `Y` → Reject the request.

</details>

### Module 2 lesson 8: Market Data Request (35=V)

*Asks a provider for market data: a snapshot or a subscription, a depth, the entry types, for one or more instruments.*

<p>A <b>Market Data Request</b> asks a provider for market data. It can ask for:</p><ul><li>a one-time <b>snapshot</b>,</li><li>a snapshot followed by ongoing <b>updates</b>,</li><li>a particular <b>depth</b> of market data,</li><li>particular <b>entry types</b>, such as bids, offers or trades,</li><li>data for one or more <b>instruments</b>.</li></ul><p>The provider is not required to support every requested parameter (see <a href="#module-2-lesson-12-market-data-request-reject-35y">Request Reject</a>).</p>

<div><div><b>SubscriptionRequestType (263)</b><p><code>0</code> Snapshot<br><code>1</code> Snapshot + Updates<br><code>2</code> Disable previous Snapshot + Updates</p></div><div><b>MDUpdateType (265)</b><p><code>0</code> Full Refresh (<a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">W</a>)<br><code>1</code> Incremental Refresh (<a href="#module-2-lesson-10-market-data-incremental-refresh-35x">X</a>)</p></div></div>

> **Tip:** <b>Who exchanges it:</b> Subscriber (institution or broker) → market data provider.

#### Example: an ongoing AAPL subscription

**Market Data Request (35=V) · subscription**

```text
8=FIX.4.2^A9=122^A35=V^A49=CLIENT1^A56=MARKETDATA1^A34=106^A52=20261222-08:04:00^A262=MDREQ001^A263=1^A264=1^A265=0^A267=2^A269=0^A269=1^A146=1^A55=AAPL^A10=185^A
```

<sub>Illustrative request: check enum values for market depth and entry types against the FIX 4.2 dictionary and the agreed implementation. Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p>Read it as: request <code>MDREQ001</code>, subscribe (<code>263=1</code>), top of book (<code>264=1</code>), updates as full refreshes (<code>265=0</code>), two entry types (<code>267=2</code>): bid (<code>269=0</code>) and offer (<code>269=1</code>), for one instrument (<code>146=1</code>): AAPL.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>262</td><td>MDReqID</td><td>Yes</td></tr><tr><td>263</td><td>SubscriptionRequestType</td><td>Yes</td></tr><tr><td>264</td><td>MarketDepth</td><td>Yes</td></tr><tr><td>265</td><td>MDUpdateType</td><td>No: required for Snapshot + Updates</td></tr><tr><td>267</td><td>NoMDEntryTypes</td><td>Yes</td></tr><tr><td>269</td><td>MDEntryType</td><td>Yes: first entry group field</td></tr><tr><td>146</td><td>NoRelatedSym</td><td>Yes</td></tr><tr><td>55</td><td>Symbol</td><td>Yes: first instrument group field</td></tr></table>

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>V</code></dd><dt>Key tags</dt><dd>262, 263, 264, 265, 267, 269, 146, 55</dd><dt>Workflow</dt><dd>Subscriber → market data provider.</dd></dl>

<details><summary>Knowledge check (3)</summary>

- Click the field that identifies the request. (message: Market Data Request (35=V) · subscription)<br>**Answer:** tag 262. MDReqID (262); every response and reject echoes it.
- Which SubscriptionRequestType value starts a subscription?<br>**Answer:** 1. <code>263=1</code> Snapshot + Updates. <code>0</code> is a one-off snapshot; <code>2</code> unsubscribes.
- When is MDUpdateType (265) required?<br>**Answer:** For Snapshot + Updates (263=1). It says how the updates arrive: full refresh or incremental.

</details>

### Module 2 lesson 9: Market Data Snapshot / Full Refresh (35=W)

*Sends a complete market data view for one instrument. With Full Refresh, every update resends the whole requested view.*

<p>This message sends a <b>complete market data view for one instrument</b>, commonly as the response to a <a href="#module-2-lesson-8-market-data-request-35v">Market Data Request</a>. It may contain bid and offer entries, trades, index values, and opening, closing, settlement, high, low or VWAP prices.</p><p>A response to a request carries the corresponding MDReqID (262). Unsolicited market data can omit it.</p>

#### What does Full Refresh mean?

<p>A participant requests the bid and offer for AAPL. The provider sends bid 189.95, offer 190.05. Later the bid changes. With Full Refresh the provider sends the <b>complete requested view again</b>, not just the changed bid, so the receiver gets the whole view for that instrument with each update.</p>

> **Tip:** <b>Who exchanges it:</b> Market data provider → subscriber.

#### Example: the current AAPL bid and offer

**Market Data Snapshot / Full Refresh (35=W)**

```text
8=FIX.4.2^A9=136^A35=W^A49=MARKETDATA1^A56=CLIENT1^A34=107^A52=20261222-08:04:01^A262=MDREQ001^A55=AAPL^A268=2^A269=0^A270=189.95^A271=500^A269=1^A270=190.05^A271=400^A10=138^A
```

<sub>Two entries: bid 189.95 × 500, offer 190.05 × 400. Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<table><tr><th>Entry</th><th>Type</th><th>Price</th><th>Size</th></tr><tr><td>1</td><td>Bid (<code>269=0</code>)</td><td>189.95</td><td>500</td></tr><tr><td>2</td><td>Offer (<code>269=1</code>)</td><td>190.05</td><td>400</td></tr></table>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>55</td><td>Symbol</td><td>Yes</td></tr><tr><td>268</td><td>NoMDEntries</td><td>Yes</td></tr><tr><td>269</td><td>MDEntryType</td><td>Yes: first field in each entry</td></tr><tr><td>270</td><td>MDEntryPx</td><td>Yes</td></tr><tr><td>271</td><td>MDEntrySize</td><td>Conditional: for Bid, Offer or Trade</td></tr><tr><td>262</td><td>MDReqID</td><td>Conditional: when responding to a request</td></tr></table>

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>W</code></dd><dt>Key tags</dt><dd>262, 55, 268, 269, 270, 271</dd><dt>Workflow</dt><dd>Market data provider → subscriber.</dd><dt>Relationship</dt><dd>Can be a response to a <code>V</code> request.</dd></dl>

<details><summary>Knowledge check (3)</summary>

- Which message sends a complete market data view?<br>**Answer:** W. Snapshot / Full Refresh (<code>35=W</code>).
- Click the field that says how many market data entries follow. (message: Market Data Snapshot / Full Refresh (35=W))<br>**Answer:** tag 268. NoMDEntries (268): <code>268=2</code>, so two entries follow, each starting with MDEntryType (269).
- Can a W message cover several instruments?<br>**Answer:** No, one instrument per message. In FIX 4.2 a Snapshot / Full Refresh refers to one instrument.

</details>

### Module 2 lesson 10: Market Data Incremental Refresh (35=X)

*Sends individual changes instead of the full view: New, Change or Delete an entry.*

<p><b>Incremental Refresh</b> sends individual market data changes rather than the complete view: a new entry, a change to an existing entry, or deletion of an existing entry. Useful when the market changes frequently: the provider doesn't retransmit the entire view for every change.</p>

#### The three update actions: MDUpdateAction (279)

<table><tr><th>Value</th><th>Action</th><th>Meaning</th></tr><tr><td><code>0</code></td><td>New</td><td>Add a market data entry.</td></tr><tr><td><code>1</code></td><td>Change</td><td>Modify an existing entry.</td></tr><tr><td><code>2</code></td><td>Delete</td><td>Remove an existing entry.</td></tr></table>

> **Tip:** <b>Who exchanges it:</b> Market data provider → subscriber.

#### Example A: New bid entry

**Incremental Refresh (35=X) · A: New bid**

```text
8=FIX.4.2^A9=128^A35=X^A49=MARKETDATA1^A56=CLIENT1^A34=108^A52=20261222-08:04:02^A262=MDREQ001^A268=1^A279=0^A269=0^A55=AAPL^A278=BID001^A270=189.95^A271=500^A10=092^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>268=1</code> one entry · <code>279=0</code> New · <code>269=0</code> bid · <code>55=AAPL</code> · <code>278=BID001</code> entry identifier · <code>270=189.95</code> price · <code>271=500</code> quantity.</p>

#### Example B: Change an existing entry

<p>The quantity of <code>BID001</code> changes from 500 to 700; the price stays the same.</p>

**Incremental Refresh (35=X) · B: Change BID001**

```text
8=FIX.4.2^A9=103^A35=X^A49=MARKETDATA1^A56=CLIENT1^A34=109^A52=20261222-08:04:03^A262=MDREQ001^A268=1^A279=1^A278=BID001^A271=700^A10=112^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p>Only the changed quantity is sent, along with the update action (<code>279=1</code>) and the entry identifier (<code>278=BID001</code>).</p>

#### Example C: Delete an existing entry

**Incremental Refresh (35=X) · C: Delete BID001**

```text
8=FIX.4.2^A9=95^A35=X^A49=MARKETDATA1^A56=CLIENT1^A34=110^A52=20261222-08:04:04^A262=MDREQ001^A268=1^A279=2^A278=BID001^A10=213^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>279=2</code> Delete · <code>278=BID001</code> the entry to delete.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Purpose</th></tr><tr><td>268</td><td>NoMDEntries</td><td>Number of entries.</td></tr><tr><td>279</td><td>MDUpdateAction</td><td>New, Change or Delete.</td></tr><tr><td>269</td><td>MDEntryType</td><td>Entry type; conditional for New.</td></tr><tr><td>278</td><td>MDEntryID</td><td>Identifies an entry.</td></tr><tr><td>280</td><td>MDEntryRefID</td><td>Refers to an earlier entry.</td></tr><tr><td>55</td><td>Symbol</td><td>Identifies the instrument.</td></tr><tr><td>270</td><td>MDEntryPx</td><td>Entry price.</td></tr><tr><td>271</td><td>MDEntrySize</td><td>Entry size.</td></tr></table>

> **FIX 4.2 specification:** The exact fields required depend on the action and the existing entry. A Change can send only the fields that changed.

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>X</code></dd><dt>Key tags</dt><dd>268, 279, 269, 278, 280, 55, 270, 271</dd><dt>Workflow</dt><dd>Market data provider → subscriber.</dd><dt>Relationship</dt><dd>Can deliver updates for a <code>V</code> request.</dd></dl>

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
New quantity = 700</pre></div></div><p>With Incremental Refresh the subscriber applies the change to the market data state it already holds. That's <a href="#module-2-lesson-10-market-data-incremental-refresh-35x">Example B</a>.</p>

<details><summary>Knowledge check (3)</summary>

- With Full Refresh, what does the provider send when one entry changes?<br>**Answer:** The complete requested view for the instrument. That is what "full refresh" means.
- Which approach makes the receiver maintain entries and apply changes?<br>**Answer:** Incremental Refresh (X). The receiver must keep the current state of each entry to apply New, Change and Delete actions.
- A provider has a 500-level book and one bid changes. Which update sends less data?<br>**Answer:** Incremental Refresh (X). Incremental refresh sends only the changed entry.

</details>

### Module 2 lesson 12: Market Data Request Reject (35=Y)

*Sent when a provider cannot honor a Market Data Request for business or technical reasons.*

<p>A <b>Market Data Request Reject</b> is sent when a provider cannot honor a <a href="#module-2-lesson-8-market-data-request-35v">Market Data Request</a> for business or technical reasons. Parameters a broker may restrict include:</p><ul><li>request size,</li><li>whether only top-of-book or the entire book is supported,</li><li>whether Full or Incremental updates are supported.</li></ul>

> **Tip:** <b>Who exchanges it:</b> Market data provider → subscriber.

#### Example: depth not supported

**Market Data Request Reject (35=Y)**

```text
8=FIX.4.2^A9=112^A35=Y^A49=MARKETDATA1^A56=CLIENT1^A34=111^A52=20261222-08:04:05^A262=MDREQ001^A58=Requested market depth not supported^A10=075^A
```

<sub>Illustrative example. 9 (BodyLength) and 10 (CheckSum) are the real values for this exact message.</sub>

<p><code>35=Y</code> Market Data Request Reject · <code>262=MDREQ001</code> the rejected request · <code>58</code> the reason.</p>

#### Important fields

<table><tr><th>Tag</th><th>Field</th><th>Required</th></tr><tr><td>262</td><td>MDReqID</td><td>Yes</td></tr><tr><td>281</td><td>MDReqRejReason</td><td>No</td></tr><tr><td>58</td><td>Text</td><td>No</td></tr></table>

> **FIX 4.2 specification:** MDReqID must refer to the original request. A coded reason is easier to handle automatically: here <code>281=5</code> (Unsupported MarketDepth) could be added next to the text.

> **FIX mapping:** <dl><dt>Message type</dt><dd><code>Y</code></dd><dt>Key tags</dt><dd>262, 281, 58</dd><dt>Workflow</dt><dd>Market data provider → subscriber.</dd><dt>Relationship</dt><dd>Refers to the original <code>V</code> request.</dd></dl>

> **Careful:** This is <b>not</b> a session-level Reject (<code>35=3</code>). A session Reject says a message was invalid; a Market Data Request Reject says a valid request cannot be honored.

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

<ul><li><code>V</code> requests market data.</li><li><code>W</code> supplies a full view.</li><li><code>X</code> supplies individual changes.</li><li><code>Y</code> says the request cannot be honored.</li></ul>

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

<details><summary>Knowledge check (2)</summary>

- Match each MsgType with its message.<br>**Answer:** `7` → Advertisement, `6` → Indication of Interest, `B` → News, `R` → Quote Request, `S` → Quote, `V` → Market Data Request, `W` → Snapshot / Full Refresh, `X` → Incremental Refresh, `Y` → Market Data Request Reject.
- Which of these is an instruction to trade?<br>**Answer:** New Order Single (D). Only the order commits; IOIs express interest, advertisements report the past and quotes offer prices.

</details>

### Module 2 lesson 14: Module Review and Knowledge Check

*The module's six-question knowledge check, a one-line summary of every message, and what comes next.*

#### What you have learned

<table><tr><th>Message</th><th>Purpose</th></tr><tr><td><a href="#module-2-lesson-2-advertisement-357">Advertisement</a> (<code>7</code>)</td><td>Announces a completed transaction.</td></tr><tr><td><a href="#module-2-lesson-3-indication-of-interest-356">IOI</a> (<code>6</code>)</td><td>Communicates trading interest.</td></tr><tr><td><a href="#module-2-lesson-4-news-35b">News</a> (<code>B</code>)</td><td>Distributes general information.</td></tr><tr><td><a href="#module-2-lesson-5-quote-request-35r">Quote Request</a> (<code>R</code>)</td><td>Requests a price.</td></tr><tr><td><a href="#module-2-lesson-6-quote-35s">Quote</a> (<code>S</code>)</td><td>Provides a price.</td></tr><tr><td><a href="#module-2-lesson-8-market-data-request-35v">Market Data Request</a> (<code>V</code>)</td><td>Requests market information.</td></tr><tr><td><a href="#module-2-lesson-9-market-data-snapshot-full-refresh-35w">Snapshot / Full Refresh</a> (<code>W</code>)</td><td>Sends a complete market data view.</td></tr><tr><td><a href="#module-2-lesson-10-market-data-incremental-refresh-35x">Incremental Refresh</a> (<code>X</code>)</td><td>Sends individual market data changes.</td></tr><tr><td><a href="#module-2-lesson-12-market-data-request-reject-35y">Market Data Request Reject</a> (<code>Y</code>)</td><td>Rejects an unsupported request.</td></tr></table>

#### What comes next: Module 3, Order Management Messages

<p>The next module moves from communicating interest and prices to the actual order lifecycle: New Order Single, Order Cancel Request, Order Cancel/Replace Request, Execution Report, Order Cancel Reject, and order state. The central question: <b>how does an intention to trade become an order, and how does the FIX workflow communicate its progress and outcome?</b></p>

> **Tip:** Then read a real quote in the practice exercise, or look up any tag or MsgType with FIX lookup in the top bar (press <code>/</code>).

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
| 7 | BeginSeqNo | Body | Required (in a Resend Request) | First sequence number requested in a Resend Request. | Module 1, lesson 8 |
| 8 | BeginString | Header | Required (always the 1st field) | Identifies the FIX protocol version of the message. Values: `FIX.4.2` FIX version 4.2 | Module 1, lesson 4 |
| 9 | BodyLength | Header | Required (always the 2nd field) | Specifies the length of the message body. | Module 1, lesson 4 |
| 10 | CheckSum | Trailer | Required (always the last field) | A three-digit checksum; always the last field of the message. | Module 1, lesson 5 |
| 16 | EndSeqNo | Body | Required (in a Resend Request) | Last sequence number requested; 0 means infinity. Values: `0` Infinity: all messages from BeginSeqNo onward | Module 1, lesson 8 |
| 23 | IOIid | Body | Required (in an IOI) | Unique identifier of an Indication of Interest. | Module 2, lesson 3 |
| 26 | IOIRefID | Body | Conditionally required (for Cancel and Replace IOIs) | The IOIid of the IOI being cancelled or replaced. | Module 2, lesson 3 |
| 27 | IOIShares | Body | Required (in an IOI) | The quantity of the indicated interest. Values: `S` Small, `M` Medium, `L` Large | Module 2, lesson 3 |
| 28 | IOITransType | Body | Required (in an IOI) | New, Cancel or Replace for an IOI. Values: `N` New, `C` Cancel, `R` Replace | Module 2, lesson 3 |
| 33 | LinesOfText | Body | Required (in a News message) | The number of Text (58) lines that follow. | Module 2, lesson 4 |
| 34 | MsgSeqNum | Header | Required | The message's sequence number in the session. | Module 1, lesson 4 |
| 35 | MsgType | Header | Required (always the 3rd field) | Identifies the message type, so the receiver knows how to interpret it. Values: `0` Heartbeat, `1` Test Request, `2` Resend Request, `3` Reject, `4` Sequence Reset, `5` Logout, `6` Indication of Interest, `7` Advertisement, `8` Execution Report, `A` Logon, `D` New Order Single, `B` News, `R` Quote Request, `S` Quote, `V` Market Data Request, `W` Market Data Snapshot / Full Refresh, `X` Market Data Incremental Refresh, `Y` Market Data Request Reject | Module 1, lesson 7 |
| 36 | NewSeqNo | Body | Required (in a Sequence Reset) | The sequence number the receiver should expect next. | Module 1, lesson 8 |
| 38 | OrderQty | Body | Conditionally required (in a New Order Single, either OrderQty or CashOrderQty (152) must be present) | The quantity ordered. | Module 1, lesson 3 |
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
