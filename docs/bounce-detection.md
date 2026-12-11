# Bounce and delivery-status handling

The implemented `BounceDetectionModule` classifies **submitted structured delivery-notification fields**. The local preview accepts `action` (`failed`, `delayed`, or `delivered`), an optional SMTP reply code, an optional enhanced status code, and diagnostic text for context. Only structured action and codes drive the decision. It does not connect to Gmail, read messages, update contacts, send again, or persist suppression.

| Submitted evidence | Classification | Recommended next action |
| --- | --- | --- |
| `failed`, `550 5.1.1` | Hard bounce: invalid destination mailbox | Suppress the matched address after verifying the event belongs to that send |
| `failed`, `552 5.2.2` | Soft bounce: mailbox full | Pause and review; do not automatically resend |
| `delayed`, `421 4.3.2` | Soft/pending delivery | Wait for the provider's final status; do not create another send |
| `failed`, `554 5.7.1` | Blocked by policy/security | Pause and investigate sender/domain or recipient policy; do not mark the address invalid |
| `failed`, bare `550` | Unknown permanent failure | Review diagnostic and provider documentation before choosing a contact action |
| `delivered`, `2.0.0` | Delivery reported | Record delivery evidence, not an inbox read or engagement |

The exact code matters. [RFC 3463](https://www.rfc-editor.org/rfc/rfc3463) defines `X.1.1` as a nonexistent destination mailbox, `X.2.2` as mailbox full with persistent transient semantics, and `X.7.1` as delivery refused by policy. [RFC 3464](https://www.rfc-editor.org/rfc/rfc3464) distinguishes `failed` (the provider stopped trying) from `delayed` (it may still retry). A generic 5xx code does not by itself prove that the recipient mailbox is invalid. Conflicting fields are classified `unknown` and held for review.

## Related states

- **Pre-send validation:** the existing email agent checks syntax and recipient-domain MX. Neither check proves an individual mailbox exists.
- **Hard bounce:** block future sends to the exact address after the event is correlated to an outbound message. A corrected address is a new contact value, not an automatic “unbounce.”
- **Soft bounce:** pause or wait for the provider. If it reports a final failure, a later attempt needs a bounded retry policy and a fresh check of approval, replies, and suppression.
- **Blocked:** investigate authentication, policy, and sender reputation. Do not suppress the recipient merely because the sender was blocked.
- **Unknown:** keep the original event and request human review. An optional local-model explanation can be added later, but it must not override the structured-code rules.
- **Unsubscribe:** a separate explicit suppression event; it is not a bounce and must not be cleared because a later status says delivered.

## Production integration still required

After connecting a mailbox or delivery provider, an adapter must authenticate incoming events, parse real DSNs or provider webhooks, correlate each recipient and provider message ID to an organization-scoped sent message, and deduplicate events. Gmail [watch notifications](https://developers.google.com/workspace/gmail/api/guides/push) announce mailbox changes; the backend must retrieve the changed message and inspect the DSN. A watch notification is not itself a bounce. Persist the raw event, derived classification, contact-health transition, and audit trail before enabling automatic suppression or retries. The preview endpoint is disabled when `NODE_ENV=production` until authentication and tenant isolation exist.
