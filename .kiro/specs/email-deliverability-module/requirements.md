# Requirements Document: Email Deliverability and Bounce Detection System

## Introduction

The Email Deliverability and Bounce Detection System is a critical component of LeadPilot AI's Outreach Agent that ensures email campaigns maintain high deliverability rates and protect sender reputation. The system provides pre-send email verification, post-send bounce detection and classification, automatic suppression list management, and comprehensive delivery monitoring. By implementing SMTP-compliant bounce handling, DNS authentication checks, and intelligent retry logic, the system prevents sending to invalid addresses and maintains the business owner's email domain reputation.

## Glossary

- **Email_Verifier**: The component that performs pre-send validation checks on email addresses including syntax, DNS, MX records, and domain validation
- **Bounce_Detector**: The component that monitors sent emails and detects delivery failures through provider APIs and SMTP status codes
- **Suppression_Manager**: The component that maintains the list of email addresses that should not receive future emails due to hard bounces or other permanent failures
- **Contact_Health_Tracker**: The component that tracks the email status lifecycle and bounce history for each lead contact
- **DNS_Validator**: The component that checks SPF, DKIM, DMARC records and MX records for domains
- **Retry_Scheduler**: The component that manages retry logic for soft bounces using BullMQ and Redis
- **Email_Event_Logger**: The component that records all email lifecycle events (sent, delivered, bounced, suppressed) to the database
- **Deliverability_Dashboard**: The component that displays email health metrics including acceptance, bounce, and block rates
- **Hard_Bounce**: A permanent email delivery failure (SMTP 5.x.x codes) indicating the email address is invalid or the domain does not exist
- **Soft_Bounce**: A temporary email delivery failure (SMTP 4.x.x codes) indicating issues like full mailbox or temporary server problems
- **Lead_Contact**: A database record representing a business prospect with contact information and email status
- **Email_Record**: A database record representing a sent email with delivery status and bounce information
- **Campaign**: A collection of emails sent to multiple lead contacts for outreach purposes
- **Provider_API**: External email service API (Gmail API) used to send emails and retrieve delivery status
- **Outreach_Agent**: The AI-powered component of LeadPilot AI that sends emails to business prospects

## Requirements

### Requirement 1: Email Syntax Validation

**User Story:** As a business owner using LeadPilot AI, I want email addresses to be validated for correct syntax before sending, so that I don't waste sends on obviously invalid addresses.

#### Acceptance Criteria

1. WHEN an email address is submitted for validation, THE Email_Verifier SHALL check that the email matches RFC 5322 syntax rules
2. WHEN an email address contains invalid characters, THE Email_Verifier SHALL reject the email and return a descriptive error
3. WHEN an email address is missing the @ symbol, THE Email_Verifier SHALL reject the email and return a descriptive error
4. WHEN an email address has an invalid domain format, THE Email_Verifier SHALL reject the email and return a descriptive error
5. THE Email_Verifier SHALL use Zod validation schema for email syntax checking

### Requirement 2: DNS and MX Record Verification

**User Story:** As a business owner using LeadPilot AI, I want to verify that recipient email domains have valid MX records, so that I don't send to domains that cannot receive email.

#### Acceptance Criteria

1. WHEN an email address passes syntax validation, THE DNS_Validator SHALL query the domain's MX records using Node.js DNS module
2. WHEN a domain has no MX records, THE DNS_Validator SHALL reject the email and mark it as invalid
3. WHEN DNS resolution fails temporarily, THE DNS_Validator SHALL retry the check up to 3 times with exponential backoff
4. WHEN MX records are found, THE DNS_Validator SHALL mark the domain as valid for email delivery
5. THE DNS_Validator SHALL cache DNS lookup results for 24 hours to reduce redundant queries

### Requirement 3: Domain Authentication Verification

**User Story:** As a business owner using LeadPilot AI, I want my sending domain's SPF, DKIM, and DMARC records verified during onboarding, so that my emails have proper authentication and better deliverability.

#### Acceptance Criteria

1. WHEN a user configures their sending domain, THE DNS_Validator SHALL check for the presence of SPF records
2. WHEN a user configures their sending domain, THE DNS_Validator SHALL check for the presence of DKIM records
3. WHEN a user configures their sending domain, THE DNS_Validator SHALL check for the presence of DMARC records
4. WHEN any authentication record is missing, THE DNS_Validator SHALL provide setup instructions to the user
5. WHEN all authentication records are present, THE DNS_Validator SHALL mark the domain as properly configured

### Requirement 4: Optional External Email Verification API Integration

**User Story:** As a business owner using LeadPilot AI, I want the option to use third-party email verification services, so that I can get additional validation signals beyond basic checks.

#### Acceptance Criteria

1. WHERE external email verification is enabled, THE Email_Verifier SHALL send the email address to the configured verification API
2. WHERE external email verification is enabled, THE Email_Verifier SHALL respect the API's rate limits and retry logic
3. WHERE external email verification is enabled, THE Email_Verifier SHALL incorporate the API response into the validation decision
4. WHERE external email verification is disabled, THE Email_Verifier SHALL proceed with only internal validation checks
5. THE Email_Verifier SHALL support configurable timeout values for external API calls with a default of 5 seconds

### Requirement 5: Hard Bounce Detection

**User Story:** As a business owner using LeadPilot AI, I want hard bounces to be automatically detected, so that permanently invalid addresses are identified and suppressed.

#### Acceptance Criteria

1. WHEN an email delivery fails with SMTP code 5.x.x, THE Bounce_Detector SHALL classify it as a Hard_Bounce
2. WHEN a Provider_API returns a permanent failure status, THE Bounce_Detector SHALL classify it as a Hard_Bounce
3. WHEN a Hard_Bounce is detected, THE Bounce_Detector SHALL record the bounce_type as 'hard' in the Email_Record
4. WHEN a Hard_Bounce is detected, THE Bounce_Detector SHALL capture the SMTP error message and store it in bounce_reason
5. WHEN a Hard_Bounce is detected, THE Email_Event_Logger SHALL create an event record with event_type 'bounced'

### Requirement 6: Soft Bounce Detection

**User Story:** As a business owner using LeadPilot AI, I want soft bounces to be detected and retried intelligently, so that temporary delivery issues don't result in lost outreach opportunities.

#### Acceptance Criteria

1. WHEN an email delivery fails with SMTP code 4.x.x, THE Bounce_Detector SHALL classify it as a Soft_Bounce
2. WHEN a Provider_API returns a temporary failure status, THE Bounce_Detector SHALL classify it as a Soft_Bounce
3. WHEN a Soft_Bounce is detected, THE Bounce_Detector SHALL record the bounce_type as 'soft' in the Email_Record
4. WHEN a Soft_Bounce is detected, THE Bounce_Detector SHALL capture the SMTP error message and store it in bounce_reason
5. WHEN a Soft_Bounce is detected, THE Bounce_Detector SHALL increment the bounce_count in the Lead_Contact record

### Requirement 7: Automatic Hard Bounce Suppression

**User Story:** As a business owner using LeadPilot AI, I want hard bounced addresses to be automatically suppressed, so that I never send to permanently invalid addresses again and protect my sender reputation.

#### Acceptance Criteria

1. WHEN a Hard_Bounce is detected, THE Suppression_Manager SHALL set is_suppressed to true on the Lead_Contact record
2. WHEN a Hard_Bounce is detected, THE Suppression_Manager SHALL set email_status to 'BOUNCED' on the Lead_Contact record
3. WHEN a Hard_Bounce is detected, THE Suppression_Manager SHALL record last_bounce_at with the current timestamp
4. WHEN the Outreach_Agent attempts to send to a suppressed contact, THE Suppression_Manager SHALL prevent the send and return an error
5. THE Suppression_Manager SHALL provide an API endpoint to manually remove contacts from the suppression list

### Requirement 8: Soft Bounce Retry Logic

**User Story:** As a business owner using LeadPilot AI, I want soft bounces to be retried with intelligent backoff, so that temporary issues can be overcome without overwhelming recipient servers.

#### Acceptance Criteria

1. WHEN a Soft_Bounce is detected, THE Retry_Scheduler SHALL schedule a retry using BullMQ with exponential backoff
2. WHEN the first soft bounce occurs, THE Retry_Scheduler SHALL schedule a retry after 1 hour
3. WHEN the second soft bounce occurs, THE Retry_Scheduler SHALL schedule a retry after 4 hours
4. WHEN the third soft bounce occurs, THE Retry_Scheduler SHALL schedule a retry after 24 hours
5. WHEN a contact reaches 5 soft bounces, THE Retry_Scheduler SHALL stop retrying and THE Suppression_Manager SHALL mark the contact as suppressed

### Requirement 9: Gmail API Integration for Bounce Detection

**User Story:** As a business owner using LeadPilot AI with Gmail, I want bounce notifications from Gmail API to be processed automatically, so that delivery failures are detected quickly.

#### Acceptance Criteria

1. WHEN an email is sent through Gmail API, THE Bounce_Detector SHALL store the provider_message_id from the API response
2. WHEN Gmail API sends a delivery status notification, THE Bounce_Detector SHALL match it to the Email_Record using provider_message_id
3. WHEN Gmail API reports a delivery failure, THE Bounce_Detector SHALL parse the error message to determine bounce type
4. WHEN Gmail API reports successful delivery, THE Bounce_Detector SHALL update delivery_status to 'DELIVERED'
5. THE Bounce_Detector SHALL poll Gmail API every 5 minutes for delivery status updates using BullMQ scheduled jobs

### Requirement 10: Email Status Lifecycle Tracking

**User Story:** As a business owner using LeadPilot AI, I want to track the complete lifecycle of each email sent, so that I can understand delivery outcomes and contact health.

#### Acceptance Criteria

1. WHEN an email is queued for sending, THE Contact_Health_Tracker SHALL set email_status to 'PENDING' on the Lead_Contact record
2. WHEN an email is successfully sent to the provider, THE Contact_Health_Tracker SHALL set email_status to 'SENT'
3. WHEN delivery confirmation is received, THE Contact_Health_Tracker SHALL set email_status to 'DELIVERED'
4. WHEN a bounce is detected, THE Contact_Health_Tracker SHALL set email_status to 'BOUNCED'
5. FOR ALL email status transitions, THE Email_Event_Logger SHALL create an event record with the transition timestamp

### Requirement 11: Campaign Sending Limits

**User Story:** As a business owner using LeadPilot AI, I want sending limits enforced per campaign, so that I don't exceed provider limits and risk account suspension.

#### Acceptance Criteria

1. WHEN a Campaign is created, THE Outreach_Agent SHALL accept a configurable daily_sending_limit parameter
2. WHEN the Outreach_Agent processes a Campaign, THE Outreach_Agent SHALL track the number of emails sent in the current 24-hour period
3. WHEN the daily_sending_limit is reached, THE Outreach_Agent SHALL pause sending and schedule resumption after 24 hours from the first send
4. WHERE no daily_sending_limit is specified, THE Outreach_Agent SHALL apply a default limit of 500 emails per day
5. THE Outreach_Agent SHALL provide an API endpoint to query remaining sending capacity for a Campaign

### Requirement 12: Duplicate Contact Prevention

**User Story:** As a business owner using LeadPilot AI, I want duplicate email addresses to be prevented in campaigns, so that I don't send multiple emails to the same recipient and appear unprofessional.

#### Acceptance Criteria

1. WHEN a contact is added to a Campaign, THE Outreach_Agent SHALL check if the email address already exists in the Campaign
2. WHEN a duplicate email address is detected within the same Campaign, THE Outreach_Agent SHALL reject the addition and return a descriptive error
3. WHEN a contact is added with an email that is suppressed, THE Outreach_Agent SHALL reject the addition and return a suppression notice
4. THE Outreach_Agent SHALL normalize email addresses to lowercase before duplicate checking
5. THE Outreach_Agent SHALL provide an API endpoint to check if an email address is already in a Campaign

### Requirement 13: Email Health Dashboard Metrics

**User Story:** As a business owner using LeadPilot AI, I want to view comprehensive email health metrics, so that I can monitor deliverability and identify reputation issues early.

#### Acceptance Criteria

1. THE Deliverability_Dashboard SHALL display the total count of accepted emails in the last 30 days
2. THE Deliverability_Dashboard SHALL display the total count of hard bounces in the last 30 days
3. THE Deliverability_Dashboard SHALL display the total count of soft bounces in the last 30 days
4. THE Deliverability_Dashboard SHALL display the total count of blocked or unknown delivery failures in the last 30 days
5. THE Deliverability_Dashboard SHALL calculate and display the bounce rate as a percentage with 2 decimal precision

### Requirement 14: Domain Reputation Monitoring

**User Story:** As a business owner using LeadPilot AI, I want to monitor my sending domain's reputation metrics, so that I can take action if deliverability degrades.

#### Acceptance Criteria

1. WHEN the bounce rate exceeds 5 percent over a 7-day period, THE Deliverability_Dashboard SHALL display a warning indicator
2. WHEN the bounce rate exceeds 10 percent over a 7-day period, THE Deliverability_Dashboard SHALL display a critical alert and THE Outreach_Agent SHALL pause all campaigns
3. THE Deliverability_Dashboard SHALL display the bounce rate trend over the last 30 days as a line chart
4. THE Deliverability_Dashboard SHALL group bounce metrics by domain to identify problematic recipient domains
5. THE Deliverability_Dashboard SHALL refresh metrics every 15 minutes using cached database queries

### Requirement 15: Bounce Reason Classification

**User Story:** As a business owner using LeadPilot AI, I want bounce reasons to be classified into human-readable categories, so that I can understand why emails failed and take corrective action.

#### Acceptance Criteria

1. WHEN a bounce message contains "address not found" or similar phrases, THE Bounce_Detector SHALL classify the bounce_reason as 'INVALID_ADDRESS'
2. WHEN a bounce message contains "mailbox full" or similar phrases, THE Bounce_Detector SHALL classify the bounce_reason as 'MAILBOX_FULL'
3. WHEN a bounce message contains "domain not found" or similar phrases, THE Bounce_Detector SHALL classify the bounce_reason as 'INVALID_DOMAIN'
4. WHEN a bounce message contains "blocked" or "spam" or similar phrases, THE Bounce_Detector SHALL classify the bounce_reason as 'BLOCKED_BY_RECIPIENT'
5. WHERE the AI classification model (Qwen3 4B via Ollama) is available, THE Bounce_Detector SHALL use the model to classify ambiguous bounce messages

### Requirement 16: Suppression List Export

**User Story:** As a business owner using LeadPilot AI, I want to export my suppression list, so that I can use it in other email tools and maintain consistency across platforms.

#### Acceptance Criteria

1. THE Suppression_Manager SHALL provide an API endpoint to export all suppressed email addresses
2. WHEN a suppression list export is requested, THE Suppression_Manager SHALL return email addresses in CSV format
3. WHEN a suppression list export is requested, THE Suppression_Manager SHALL include the email address, suppression_date, and bounce_reason columns
4. THE Suppression_Manager SHALL support filtering the export by date range
5. THE Suppression_Manager SHALL support pagination for large suppression lists with a default page size of 1000 records

### Requirement 17: Webhook Support for Bounce Events

**User Story:** As a business owner using LeadPilot AI, I want to receive webhook notifications for bounce events, so that I can integrate with external systems and trigger custom workflows.

#### Acceptance Criteria

1. WHERE webhook notifications are enabled, WHEN a Hard_Bounce is detected, THE Email_Event_Logger SHALL send an HTTP POST request to the configured webhook URL
2. WHERE webhook notifications are enabled, WHEN a contact is suppressed, THE Email_Event_Logger SHALL send an HTTP POST request to the configured webhook URL
3. THE Email_Event_Logger SHALL include the email address, bounce type, bounce reason, and timestamp in the webhook payload as JSON
4. WHEN a webhook delivery fails, THE Email_Event_Logger SHALL retry up to 3 times with exponential backoff
5. THE Email_Event_Logger SHALL provide an API endpoint to configure webhook URLs and authentication credentials

### Requirement 18: Database Schema for Lead Contacts

**User Story:** As a developer implementing LeadPilot AI, I want a properly designed database schema for lead contacts, so that email status and bounce history are tracked efficiently.

#### Acceptance Criteria

1. THE Contact_Health_Tracker SHALL maintain a lead_contacts table with columns: id, email, email_status, is_suppressed, bounce_count, last_bounce_at, created_at, updated_at
2. THE Contact_Health_Tracker SHALL enforce a unique constraint on the email column in lead_contacts table
3. THE Contact_Health_Tracker SHALL create an index on email_status for efficient status filtering
4. THE Contact_Health_Tracker SHALL create an index on is_suppressed for efficient suppression list queries
5. THE Contact_Health_Tracker SHALL set email_status default value to 'PENDING' for new Lead_Contact records

### Requirement 19: Database Schema for Email Records

**User Story:** As a developer implementing LeadPilot AI, I want a properly designed database schema for sent emails, so that delivery status and bounce information are tracked for each send.

#### Acceptance Criteria

1. THE Bounce_Detector SHALL maintain an emails table with columns: id, lead_contact_id, campaign_id, delivery_status, bounce_type, bounce_reason, provider_message_id, sent_at, delivered_at, bounced_at, created_at, updated_at
2. THE Bounce_Detector SHALL create a foreign key relationship from emails.lead_contact_id to lead_contacts.id
3. THE Bounce_Detector SHALL create an index on provider_message_id for efficient bounce matching
4. THE Bounce_Detector SHALL create an index on delivery_status for efficient status queries
5. THE Bounce_Detector SHALL create an index on campaign_id for efficient campaign analytics

### Requirement 20: Database Schema for Email Events

**User Story:** As a developer implementing LeadPilot AI, I want a properly designed database schema for email events, so that the complete lifecycle of each email is auditable.

#### Acceptance Criteria

1. THE Email_Event_Logger SHALL maintain an email_events table with columns: id, email_id, event_type, event_data, created_at
2. THE Email_Event_Logger SHALL create a foreign key relationship from email_events.email_id to emails.id
3. THE Email_Event_Logger SHALL create an index on event_type for efficient event filtering
4. THE Email_Event_Logger SHALL create an index on created_at for efficient time-based queries
5. THE Email_Event_Logger SHALL store event_type as an enum with values: 'QUEUED', 'SENT', 'DELIVERED', 'BOUNCED', 'SUPPRESSED', 'RETRIED'

### Requirement 21: Background Job Processing for Email Delivery

**User Story:** As a business owner using LeadPilot AI, I want email sending to be processed in the background, so that campaign creation is fast and large campaigns don't block other operations.

#### Acceptance Criteria

1. WHEN a Campaign is started, THE Outreach_Agent SHALL queue email jobs to BullMQ instead of sending synchronously
2. THE Outreach_Agent SHALL configure a dedicated BullMQ queue named 'email-sending' with a concurrency of 5 workers
3. WHEN an email job is processed, THE Outreach_Agent SHALL send the email through Provider_API and update the Email_Record
4. WHEN an email job fails, THE Outreach_Agent SHALL retry up to 3 times with exponential backoff before marking as failed
5. THE Outreach_Agent SHALL store BullMQ job state in Redis with a TTL of 7 days for completed jobs

### Requirement 22: Background Job Processing for Bounce Detection

**User Story:** As a business owner using LeadPilot AI, I want bounce detection to run continuously in the background, so that delivery failures are detected and processed promptly.

#### Acceptance Criteria

1. THE Bounce_Detector SHALL create a scheduled BullMQ job that runs every 5 minutes to poll Provider_API for delivery status updates
2. THE Bounce_Detector SHALL query all Email_Record entries with delivery_status 'SENT' and sent_at within the last 72 hours
3. WHEN the bounce detection job finds a delivery status update, THE Bounce_Detector SHALL update the Email_Record and trigger suppression logic if needed
4. THE Bounce_Detector SHALL configure the bounce detection queue with a concurrency of 2 workers
5. WHEN the bounce detection job fails, THE Bounce_Detector SHALL retry after 1 minute before alerting administrators

### Requirement 23: Manual Bounce Review Interface

**User Story:** As a business owner using LeadPilot AI, I want to review and manually classify ambiguous bounces, so that I can ensure correct suppression decisions for edge cases.

#### Acceptance Criteria

1. THE Deliverability_Dashboard SHALL display a list of bounced emails with bounce_type 'unknown' requiring manual review
2. WHEN reviewing an ambiguous bounce, THE Deliverability_Dashboard SHALL display the full SMTP error message and provider response
3. THE Deliverability_Dashboard SHALL provide action buttons to reclassify the bounce as 'hard', 'soft', or 'not_a_bounce'
4. WHEN a bounce is reclassified as 'hard', THE Suppression_Manager SHALL add the contact to the suppression list
5. WHEN a bounce is reclassified as 'not_a_bounce', THE Contact_Health_Tracker SHALL reset the bounce_count and allow future sends

### Requirement 24: Rate Limiting for DNS Queries

**User Story:** As a business owner using LeadPilot AI, I want DNS queries to be rate-limited, so that the system doesn't overwhelm DNS resolvers or trigger rate limits.

#### Acceptance Criteria

1. THE DNS_Validator SHALL enforce a maximum rate of 100 DNS queries per second
2. WHEN the DNS query rate limit is reached, THE DNS_Validator SHALL queue additional queries using BullMQ
3. THE DNS_Validator SHALL prioritize DNS queries for emails that are about to be sent over batch validation requests
4. THE DNS_Validator SHALL use a Redis-based sliding window counter to track query rates across multiple worker processes
5. WHERE cached DNS results exist and are less than 24 hours old, THE DNS_Validator SHALL use cached results instead of making new queries

### Requirement 25: Bounce Detection Parsing and Error Handling

**User Story:** As a developer implementing LeadPilot AI, I want robust parsing of SMTP error messages, so that bounce detection works reliably across different email providers.

#### Acceptance Criteria

1. WHEN the Provider_API returns an error response, THE Bounce_Detector SHALL parse the response to extract the SMTP status code
2. WHEN the SMTP status code matches pattern 5.x.x, THE Bounce_Detector SHALL extract the enhanced status code if present
3. WHEN the SMTP status code matches pattern 4.x.x, THE Bounce_Detector SHALL extract the enhanced status code if present
4. WHEN the Provider_API response does not contain a standard SMTP code, THE Bounce_Detector SHALL attempt to classify using the error message text
5. WHEN bounce classification fails, THE Bounce_Detector SHALL record the bounce_type as 'unknown' and queue for manual review

### Requirement 26: Contact Health Score Calculation

**User Story:** As a business owner using LeadPilot AI, I want each contact to have a health score, so that I can prioritize high-quality contacts and avoid low-quality ones.

#### Acceptance Criteria

1. THE Contact_Health_Tracker SHALL calculate a health_score for each Lead_Contact based on email_status, bounce_count, and delivery history
2. WHEN a Lead_Contact has email_status 'DELIVERED' and bounce_count of 0, THE Contact_Health_Tracker SHALL assign health_score of 100
3. WHEN a Lead_Contact has 1 soft bounce, THE Contact_Health_Tracker SHALL reduce health_score by 15 points
4. WHEN a Lead_Contact has 2 or more soft bounces, THE Contact_Health_Tracker SHALL reduce health_score by 30 points
5. WHEN a Lead_Contact has a hard bounce, THE Contact_Health_Tracker SHALL set health_score to 0

### Requirement 27: Bulk Email Validation API

**User Story:** As a business owner using LeadPilot AI, I want to validate a list of email addresses in bulk, so that I can clean my contact list before importing into campaigns.

#### Acceptance Criteria

1. THE Email_Verifier SHALL provide an API endpoint that accepts an array of email addresses for validation
2. WHEN bulk validation is requested, THE Email_Verifier SHALL queue each email for validation using BullMQ
3. WHEN bulk validation is complete, THE Email_Verifier SHALL return a JSON response with each email address and its validation status
4. THE Email_Verifier SHALL support bulk validation of up to 10,000 email addresses per request
5. THE Email_Verifier SHALL provide a job ID for tracking bulk validation progress and retrieving results asynchronously

### Requirement 28: Delivery Latency Monitoring

**User Story:** As a business owner using LeadPilot AI, I want to monitor how long emails take to be delivered, so that I can identify provider issues and optimize sending patterns.

#### Acceptance Criteria

1. THE Deliverability_Dashboard SHALL calculate delivery latency as the time difference between sent_at and delivered_at for each Email_Record
2. THE Deliverability_Dashboard SHALL display the average delivery latency over the last 7 days
3. THE Deliverability_Dashboard SHALL display the 95th percentile delivery latency over the last 7 days
4. WHEN average delivery latency exceeds 5 minutes, THE Deliverability_Dashboard SHALL display a warning indicator
5. THE Deliverability_Dashboard SHALL group delivery latency metrics by Provider_API to compare provider performance

### Requirement 29: Automated Suppression List Cleanup

**User Story:** As a business owner using LeadPilot AI, I want old soft-bounce suppressions to be automatically removed, so that temporarily invalid addresses can be retried after sufficient time has passed.

#### Acceptance Criteria

1. THE Suppression_Manager SHALL create a scheduled BullMQ job that runs daily to review suppressed contacts
2. WHEN a Lead_Contact has been suppressed for a soft bounce and 90 days have passed since last_bounce_at, THE Suppression_Manager SHALL remove the suppression and reset bounce_count to 0
3. WHEN a Lead_Contact has been suppressed for a hard bounce, THE Suppression_Manager SHALL keep the suppression permanently
4. THE Suppression_Manager SHALL log all automatic suppression removals to email_events table with event_type 'UNSUPPRESSED'
5. THE Suppression_Manager SHALL provide a configuration option to adjust the soft-bounce cleanup period with a default of 90 days

### Requirement 30: Provider-Specific Bounce Handling

**User Story:** As a business owner using LeadPilot AI with multiple email providers, I want bounce handling to work correctly across different providers, so that I get consistent behavior regardless of which provider I use.

#### Acceptance Criteria

1. WHERE Gmail API is the Provider_API, THE Bounce_Detector SHALL parse Gmail-specific error codes and map them to standard bounce types
2. WHERE a different Provider_API is used, THE Bounce_Detector SHALL use the provider's native bounce classification if available
3. THE Bounce_Detector SHALL maintain a mapping table of provider-specific error codes to standard bounce types
4. WHEN a provider returns an unmapped error code, THE Bounce_Detector SHALL classify as 'unknown' and log the error code for future mapping
5. THE Bounce_Detector SHALL provide a configuration interface for administrators to add new provider error code mappings

---

## Notes

This requirements document defines the Email Deliverability and Bounce Detection System for LeadPilot AI using EARS patterns and INCOSE quality rules. All requirements are testable, solution-free, and use consistent terminology from the Glossary. The system protects sender reputation through comprehensive validation, bounce detection, suppression management, and delivery monitoring.
