# LeadPilot AI module map

The implementation is TypeScript throughout the NestJS backend. Build each module around a working service and API contract before adding its agent workflow. The product specification is in `.kiro/specs/email-deliverability-module/`.

| Module | Responsibility | Status |
| --- | --- | --- |
| `AppModule` | Application configuration and root endpoints | Implemented |
| `EmailValidationModule` | Email syntax and recipient domain validation API | Implemented |
| `DnsValidationModule` | MX lookup, retries, and 24-hour process-local cache | Implemented; Redis cache and rate limits planned |
| Contacts | Contact records, status, and health | Planned |
| Campaigns | Campaign lifecycle, limits, and recipient selection | Planned |
| Email delivery | Provider adapter, sending, and event logging | Planned |
| Bounce processing | Deterministic classification of submitted delivery status; provider ingestion and retries later | Preview implemented; integration planned |
| Suppression | Prevent future sends to suppressed contacts | Planned |
| Dashboard | Deliverability metrics and manual review API | Planned |
| `AgentsModule` | Validated profiles, LangGraph email verification, Ollama adapter, and manual lead qualification | Verification and qualification implemented; other roles planned |

Database and queue modules should be shared infrastructure. The frontend should consume the backend APIs, with page routes designed around campaigns, contacts, deliverability, and settings. Define customer ownership in the data model before storing real customer data.

Gmail's send response establishes that Gmail accepted a message for sending; recipient delivery needs separate evidence. Keep `SENT` and `DELIVERED` distinct, and do not calculate a delivery rate from Gmail send responses alone.
