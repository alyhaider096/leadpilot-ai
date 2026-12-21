# Zoho reply workflow

LeadPilot records the internet message ID returned by Zoho for each new outreach email. Inbox sync checks the original ID in In-Reply-To and the exact saved recipient. Imported replies, opt-outs and send outcomes are saved in PostgreSQL.

## Run the local scheduler

LeadPilot checks enabled workspaces every five minutes while its API is running. Select **Sync for review** to import replies or **Autopilot acknowledgments** to allow one automatic acknowledgment per lead. The Inbox search uses the existing ZohoMail.messages.READ permission.

## Use n8n for scheduling

1. Connect Zoho Mail in Settings. Existing connections that can read messages can use the Inbox search without reconnecting.
2. Configure N8N_MAILBOX_ORGANIZATION_ID and a unique N8N_MAILBOX_SYNC_TOKEN on the API server. Restart the API.
3. Import [the inactive n8n workflow](n8n-zoho-inbox.json). Set the HTTP Request node to use Header Auth with header name Authorization and value Bearer followed by your sync token. Set the URL to the API address reachable from your n8n host and publish the workflow.
4. Select **Sync for review** in Settings and send a reviewed email to a test mailbox you control. Reply from that mailbox and verify the lead and reply in LeadPilot.
5. To enable acknowledgments, select **Autopilot acknowledgments**. The worker can send one per poll and one per lead for an explicit, short expression of interest received after activation. Ollama selects the tone of an approved acknowledgment. Other replies can be drafted with Ollama from Settings.

Check Zoho Sent if an acknowledgment has an unknown outcome. Existing sends without a stored internet message ID are excluded from automated matching. Manual sync imports recent matching replies for review. The scheduler uses the 50 most recent inbox messages per run.
