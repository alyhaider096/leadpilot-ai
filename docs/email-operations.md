# Email connection and operations

## Current implementation

LeadPilot has authenticated Gmail and Zoho Mail OAuth start routes, provider-specific one-time state checks, encrypted refresh-token storage in PostgreSQL, connection status, and a disconnect action in Settings. One provider can be connected per workspace. The app does **not** send, read, or synchronize email yet. A separate outreach draft endpoint requires an approved lead and a saved business profile; it returns a preview with no recipient and no send action.

Local Qwen3 4B may choose only a bounded discussion focus for the draft. The message body comes from a fixed template and saved business text. When Ollama is offline, the draft uses a deterministic focus. The owner must verify every claim and the exact recipient before a future send. No model fine-tuning is required to reach this stage; reviewed corrections can later form an evaluation set.

## Connection setup needed from the owner

For Zoho Mail, create a **Server-based Application** in Zoho API Console. Set the homepage to `https://www.agenryxlab.com/` for the Agenryx pilot and the local redirect URI to `http://127.0.0.1:3100/api/mailbox/zoho/callback`. Put `ZOHO_CLIENT_ID`, `ZOHO_CLIENT_SECRET`, and that exact `ZOHO_REDIRECT_URI` in the backend `.env`. Configure `MAILBOX_ENCRYPTION_KEY` as described below, start the backend and frontend, sign in to LeadPilot, and choose **Connect Zoho Mail** in Settings. The requested scopes are `ZohoMail.accounts.READ`, `ZohoMail.messages.READ`, and `ZohoMail.messages.CREATE`. The current adapter targets Zoho's US `.com` data center. Other data centers need provider-specific endpoints before connecting. The callback verifies the mailbox address and account ID; it does not read messages or send mail. [Zoho OAuth guide](https://www.zoho.com/mail/help/api/using-oauth-2.html) and [account response](https://www.zoho.com/mail/help/api/get-all-users-accounts.html).

For Gmail:

1. In Google Cloud, create a project and OAuth consent screen, enable Gmail API, and create a **Web application** OAuth client. Add `http://127.0.0.1:3100/api/mailbox/google/callback` as the local redirect URI, or the deployed API callback for production.
2. Put the client ID and secret in the backend `.env` as `GMAIL_CLIENT_ID` and `GMAIL_CLIENT_SECRET`. Set `GMAIL_REDIRECT_URI` to the same registered callback. Never place these values in `frontend/.env.local` or browser code.
3. Set `MAILBOX_ENCRYPTION_KEY` to 32 random bytes encoded as 64 hex characters. Back it up securely; losing it makes stored mailbox tokens unreadable.
4. Add the intended Gmail address as an OAuth test user while the consent screen is in testing. Connect from LeadPilot Settings and review Google's `gmail.readonly` and `gmail.send` permission request.

Gmail's [official scope list](https://developers.google.com/workspace/gmail/api/auth/scopes) identifies `gmail.readonly` for reading messages and `gmail.send` for sending. Restricted scopes may require Google verification before a public production rollout. The address published on Agenryx's website is not an OAuth credential.

## Planned send and reply lifecycle

1. **Discover and research:** source a company, verify relevant website facts, deduplicate, and review fit. A map listing alone is never an email address or buying signal.
2. **Contact:** save a person or lawful contact route with a source and verification state. Check suppressions and prior thread history.
3. **Draft:** retrieve approved business knowledge and prospect evidence, choose a relevant offer, and produce a cited version. Keep model suggestions separate from verified facts.
4. **Approve:** an owner confirms the exact mailbox, recipient, subject, body, and planned time. Approval is invalidated when any of those fields changes.
5. **Send:** a background worker rechecks approval, suppression, daily limits, and duplicate-send idempotency before calling Gmail. Record accepted by Gmail separately from delivered.
6. **Sync:** read new replies and delivery notifications through the connected mailbox. A reply, unsubscribe, or confirmed hard bounce stops future follow-ups. Ambiguous delivery errors pause for review.
7. **Meet:** a positive reply creates a meeting suggestion; actual calendar availability and booking require a separately authorized calendar connection.

These steps are the acceptance criteria for the remaining mailbox milestone, not claims about code already running. Slack is optional later for internal notifications; it does not replace the CRM record or approval gate.
