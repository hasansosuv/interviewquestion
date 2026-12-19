# RA Interview

FIX connectivity support: questions and answers

---

## Q1. What will you do if a FIX session goes down?

First, I would check whether all FIX sessions are down or only a particular session or a group of sessions. This helps identify whether the issue is with a specific counterparty or a common connectivity component.

Next, I would check how the FIX session is connected: whether it uses plain connectivity over an Internet VPN or TLS connectivity.

### 1. If it uses plain connectivity over an Internet VPN

First, I would identify whether we are the FIX Initiator or Acceptor.

- **If we are the Initiator:** I would check whether the counterparty is reachable using Telnet or netcat.

  ```
  telnet <IP> <PORT>
  ```

- **If we are the Acceptor:** I would check whether the configured port is listening on our server.

  ```
  ss -lntp | grep <PORT>
  ```

- I would also check whether the VPN tunnel is up or down using the VPN management application available in our environment, such as pfSense.

### 2. If it uses TLS connectivity

I would check whether the certificates are valid and have not expired.

```
openssl x509 -in certificate.pem -noout -dates
```

> There should also be a certificate inventory maintained with certificate issue dates and expiry dates, so that we can track upcoming expirations and renew certificates in advance.

### 3. Check FIX logs and application logs

First, I would check the FIX logs to identify the reason for disconnection.

If the FIX logs don't provide sufficient information, I would check the application logs. Some FIX engines also provide a separate **Event Log**, which can provide additional information about session-level events and connection failures.

In particular, I would look for connection errors, heartbeat timeouts and sequence number mismatches.

If there is a sequence number mismatch, I would compare the sequence numbers with the counterparty and take the necessary recovery action.

---

## Q2. What would you do if customers suddenly started complaining that their orders were getting rejected?

First, it depends on which side of the business we are sitting: whether we are acting as the Client, FIX Hub or Broker. The troubleshooting approach would differ depending on our role.

Second, I would identify what type of reject it is: a Session-level Reject (MsgType 3, reason in Tag 373), a Business Message Reject (MsgType j, reason in Tag 380) or an Order Reject (Execution Report, Tag 39 = 8). The type tells me whether the problem is at the protocol level, the business-rule level or with the specific order.

### 1. Check the scope of the issue

I would check whether orders are getting rejected for:

- Only one client.
- Multiple clients.
- All clients.

### 2. Identify the type of rejection

I would first determine what type of rejection we are receiving:

- **Session-level Reject (MsgType 3):** Indicates a session-level or protocol-related issue. The reason code is in **Tag 373 (SessionRejectReason)**.
- **Business Message Reject (MsgType j):** Indicates rejection of a business message. The reason code is in **Tag 380 (BusinessRejectReason)**.
- **Order Reject (Execution Report, MsgType 8):** An order rejection is indicated by Tag 39 (OrdStatus) = 8 (Rejected).

After identifying the rejection type, I would check the reason code (**Tag 373** for MsgType 3, **Tag 380** for MsgType j) together with Tag 58 (Text), if available, to understand the rejection reason.

### 3. Investigate based on our role

- **If we are the Client:** Compare rejected orders with previously successful orders and identify differences in the FIX messages being sent.
- **If we are the FIX Hub:** Compare incoming messages with previously successful messages. Check whether any tags, values or mappings have changed during message processing or routing.
- **If we are the Broker:** Check application logs to identify why orders are being rejected and whether they are failing any business validations.

### 4. Check recent configuration changes

Check whether any configuration changes were recently applied, particularly:

- Client-specific tag mappings.
- Client identifiers.
- Routing configurations.
- Quantity or price restrictions.

Compare the previous and current configurations to identify what changed.

Finally, take the necessary corrective action and verify that orders are being accepted successfully.

---

## Q3. What is the difference between a Session-level Reject and a Business-level Reject?

**1. Session-Level Reject (MsgType = 3)**

Generated when a FIX message violates FIX session-level or protocol requirements. The reason is given in **Tag 373 (SessionRejectReason)**, e.g. 0 = Invalid tag number, 1 = Required tag missing, 5 = Value is incorrect (out of range) for this tag, 6 = Incorrect data format for value, 11 = Invalid MsgType. Common reasons:

1. Invalid or missing mandatory FIX tag.
2. Incorrect data type or invalid tag value.
3. Invalid message structure or field ordering.
4. Incorrect BodyLength (Tag 9) or CheckSum (Tag 10).
5. Unsupported MsgType (Tag 35).
6. Invalid or unexpected message for the current session state.
7. Invalid or unsupported tag in the message.

**2. Business Message Reject (MsgType = j)**

Generated when a business message cannot be processed because it violates business-level rules. The reason is given in **Tag 380 (BusinessRejectReason)**, e.g. 0 = Other, 1 = Unknown ID, 2 = Unknown Security, 3 = Unsupported Message Type, 4 = Application not available, 5 = Conditionally required field missing, 6 = Not authorized. Common reasons:

1. Unsupported business message type.
2. Invalid or unknown client/account identifier.
3. Invalid instrument or security identifier.
4. Unsupported order type or time-in-force.
5. Order violates quantity restrictions.
6. Order violates price restrictions.
7. Client is not authorized to trade a particular instrument.
8. Required business information is missing or invalid.

### Summary of the difference

- **Session-level Reject (`3`):** The FIX message violates session/protocol requirements (reason in Tag 373).
- **Business Message Reject (`j`):** The business message cannot be processed due to business-level requirements (reason in Tag 380).
- **Order Reject (`8`, Tag 39 = 8):** A specific order has been rejected. For example, insufficient buying power, trading restrictions or invalid order parameters.

> These are common examples; the exact rejection reasons depend on the FIX engine, counterparty and application implementation.

> **Technical correction:** Tag 39 = 8 means Rejected, not 9. Tag 39 = 9 means Suspended.
