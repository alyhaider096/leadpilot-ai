# Implementation Plan: Email Deliverability and Bounce Detection System

## Overview

This implementation plan converts the Email Deliverability and Bounce Detection System design into a series of actionable coding tasks for a NestJS (TypeScript) application. The system uses PostgreSQL with Prisma ORM, BullMQ + Redis for background processing, Gmail API for email sending, Ollama (Qwen3 4B/8B) for AI-powered bounce classification, and LangGraph for multi-agent orchestration.

**Technology Stack**: NestJS (TypeScript), PostgreSQL 15+, Prisma ORM, BullMQ, Redis, Gmail API, Ollama, LangGraph

**Implementation Strategy**: Build incrementally with early validation, starting with database schema and core services, then adding LangGraph agents, background jobs, API endpoints, and comprehensive testing.

## Tasks

### 1. Project Setup and Infrastructure Configuration

- [-] 1.1 Initialize NestJS project structure and core dependencies
  - Create NestJS project with CLI: `nest new email-deliverability-module`
  - Install core dependencies: `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`, `@nestjs/config`
  - Install Prisma: `@prisma/client`, `prisma`
  - Install BullMQ and Redis: `bullmq`, `ioredis`
  - Install validation: `zod`, `class-validator`, `class-transformer`
  - Install LangGraph: `@langchain/langgraph`, `@langchain/core`
  - Install Ollama client: `ollama`
  - Set up TypeScript configuration with strict mode
  - Create environment configuration structure with `.env.example`
  - _Requirements: Infrastructure foundation for all components_

- [~] 1.2 Configure Prisma ORM and PostgreSQL connection
  - Initialize Prisma: `npx prisma init`
  - Configure `DATABASE_URL` in environment
  - Set up Prisma client generation
  - Configure connection pooling settings
  - _Requirements: 18.1 (database schema foundation)_

- [~] 1.3 Set up Redis connection and BullMQ configuration
  - Create Redis connection module
  - Configure Redis connection options (host, port, password)
  - Create BullMQ queue configuration service
  - Set up queue monitoring and health checks
  - _Requirements: 21.1 (background job infrastructure)_

- [~] 1.4 Configure Gmail API client setup
  - Install Google API dependencies: `googleapis`
  - Create Gmail API authentication service
  - Configure OAuth2 credentials
  - Implement token refresh logic
  - Add Gmail API error handling wrapper
  - _Requirements: 9.1 (Gmail API integration foundation)_

- [~] 1.5 Configure Ollama client for AI classification
  - Create Ollama connection service
  - Configure Qwen3 4B model endpoint
  - Configure Qwen3 8B model endpoint
  - Implement model availability check
  - Add connection retry logic with exponential backoff
  - _Requirements: 15.5 (AI classification foundation)_

### 2. Database Schema Implementation with Prisma

- [~] 2.1 Create Prisma schema for all database tables
  - Define `LeadContact` model with all fields (id, email, emailStatus, isSuppressed, bounceCount, healthScore, lastBounceAt, timestamps)
  - Define `EmailRecord` model with all fields (id, leadContactId, campaignId, deliveryStatus, bounceType, bounceReason, providerMessageId, smtpCode, errorMessage, timestamps)
  - Define `EmailEvent` model with all fields (id, emailId, eventType, eventData, createdAt)
  - Define `Campaign` model with all fields (id, name, status, dailySendingLimit, emailTemplate, fromAddress, counts, timestamps)
  - Define `DNSCache` model with all fields (id, domain, recordType, recordData, expiresAt, createdAt)
  - Define `WebhookConfig` model with all fields (id, url, authType, authCredentials, events, isActive, timestamps)
  - Define all enums: EmailStatus, DeliveryStatus, BounceType, EventType, CampaignStatus
  - Define all relationships and foreign keys
  - _Requirements: 18.1, 19.1, 20.1 (complete database schema)_

- [~] 2.2 Add database indexes and constraints
  - Add indexes for `lead_contacts`: email_status, is_suppressed, health_score, email (lowercase unique)
  - Add indexes for `emails`: lead_contact_id, campaign_id, provider_message_id, delivery_status, sent_at, bounce_type
  - Add indexes for `email_events`: email_id, event_type, created_at
  - Add indexes for `campaigns`: status, created_at
  - Add indexes for `dns_cache`: domain, expires_at, record_type
  - Add check constraints for email_status, delivery_status, bounce_type, campaign status, health_score (0-100), bounce_count (>=0)
  - _Requirements: 18.2, 18.3, 18.4, 19.3, 19.4, 19.5, 20.3, 20.4_

- [~] 2.3 Create initial Prisma migration
  - Generate migration: `npx prisma migrate dev --name init`
  - Verify migration SQL output
  - Apply migration to development database
  - Generate Prisma client: `npx prisma generate`
  - _Requirements: 18.1 (database setup)_

- [ ]* 2.4 Create database seed script for testing
  - Create seed script with sample lead contacts
  - Add sample campaigns with various statuses
  - Add sample email records with different delivery statuses
  - Add sample bounce scenarios (hard, soft, unknown)
  - Run seed: `npx prisma db seed`
  - _Requirements: Testing infrastructure_

### 3. Core Validation Services Implementation

- [~] 3.1 Implement Zod validation schemas
  - Create `emailSchema` with RFC 5322 validation, min/max length, lowercase transformation
  - Create `createCampaignSchema` with name, dailySendingLimit, emailTemplate, fromAddress validation
  - Create `bounceClassificationSchema` with bounceType, bounceReason, confidence, smtpCode validation
  - Create `validationResultSchema` for email validation responses
  - Create `domainValidationSchema` for DNS validation responses
  - Export all schemas from validation module
  - _Requirements: 1.5, validation foundation_

- [ ]* 3.2 Write property test for email syntax validation
  - **Property 1: Email Syntax Validation**
  - **Validates: Requirements 1.1, 1.2, 1.3, 1.4**
  - Generate random strings with fast-check
  - Verify Email_Verifier correctly classifies valid/invalid emails
  - Test valid RFC 5322 formats return isValid=true
  - Test invalid formats (missing @, invalid domain, special chars) return isValid=false with descriptive errors
  - Run minimum 100 iterations

- [~] 3.3 Implement DNS Validator service
  - Create `DNSValidatorService` with Node.js DNS module integration
  - Implement `checkMXRecords(domain: string): Promise<MXRecord[]>` with retry logic (3 attempts, exponential backoff: 1s, 2s, 4s)
  - Implement `checkSPF(domain: string): Promise<DNSRecord | null>`
  - Implement `checkDKIM(domain: string, selector: string): Promise<DNSRecord | null>`
  - Implement `checkDMARC(domain: string): Promise<DNSRecord | null>`
  - Implement `validateDomain(domain: string): Promise<DomainValidationResult>` comprehensive check
  - Add DNS error handling and timeout management
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5_

- [~] 3.4 Implement DNS caching with Redis
  - Create Redis cache wrapper in DNSValidatorService
  - Implement 24-hour TTL for DNS cache entries
  - Store successful lookups in Redis with key pattern: `dns:{domain}:{recordType}`
  - Check cache before making DNS queries
  - Implement cache invalidation on errors
  - _Requirements: 2.5_

- [ ]* 3.5 Write property test for DNS cache persistence
  - **Property 2: DNS Cache Persistence**
  - **Validates: Requirements 2.5**
  - Generate random domain names
  - Perform DNS lookup and cache result
  - Verify subsequent lookups within 24 hours return cached result without new DNS queries
  - Verify cache expiration after 24 hours triggers new query
  - Run minimum 100 iterations

- [~] 3.6 Implement DNS rate limiting with Redis sliding window
  - Create rate limiter using Redis sorted sets
  - Enforce 100 queries per second limit
  - Queue excess queries for delayed processing
  - Implement priority queue (emails about to send get priority)
  - _Requirements: 24.1, 24.2, 24.3, 24.4, 24.5_

### 4. Email Verifier Service Implementation

- [~] 4.1 Implement Email Verifier service core logic
  - Create `EmailVerifierService` with dependency injection for DNS validator
  - Implement `validateEmail(email: string): Promise<ValidationResult>` with syntax check, DNS validation, MX record check
  - Implement suppression list check integration
  - Implement optional external API integration with configurable timeout (default 5 seconds)
  - Return structured ValidationResult with errors, warnings, metadata
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 4.1, 4.2, 4.3, 4.4, 4.5_

- [~] 4.2 Implement bulk email validation with BullMQ
  - Implement `validateBulk(emails: string[]): Promise<BulkValidationJob>` that queues validation jobs
  - Create BullMQ queue: `email-validation-queue`
  - Implement worker to process individual email validations
  - Limit bulk validation to 10,000 emails per request
  - Store results in Redis with job ID
  - Implement `getBulkValidationResults(jobId: string): Promise<ValidationResult[]>`
  - _Requirements: 27.1, 27.2, 27.3, 27.4, 27.5_

- [ ]* 4.3 Write property test for case-insensitive duplicate detection
  - **Property 8: Case-Insensitive Duplicate Detection**
  - **Validates: Requirements 12.1, 12.4**
  - Generate email addresses with random case variations
  - Verify duplicate detection normalizes to lowercase
  - Test emails that differ only in case are detected as duplicates
  - Run minimum 100 iterations

- [ ]* 4.4 Write unit tests for Email Verifier service
  - Test valid email syntax acceptance
  - Test invalid email rejection (no @, invalid domain, special chars)
  - Test MX record validation success/failure
  - Test external API integration (mocked)
  - Test suppression list blocking
  - Test bulk validation job creation

### 5. Checkpoint - Verify Email Validation Pipeline

- [~] 5. Ensure all tests pass, ask the user if questions arise

### 6. Bounce Detection Service Implementation

- [~] 6.1 Implement SMTP error code parsing logic
  - Create `SMTPCodeParser` utility class
  - Implement regex patterns for 4.x.x (soft bounce) and 5.x.x (hard bounce)
  - Implement enhanced status code extraction (e.g., 5.1.1)
  - Handle missing or malformed SMTP codes
  - Return parsed code with classification
  - _Requirements: 25.1, 25.2, 25.3_

- [ ]* 6.2 Write property test for hard bounce classification by SMTP code
  - **Property 3: Hard Bounce Classification by SMTP Code**
  - **Validates: Requirements 5.1**
  - Generate random SMTP codes matching pattern 5.x.x
  - Verify Bounce_Detector classifies all as hard bounces
  - Test various 5.x.x combinations (5.1.1, 5.2.2, 5.7.1, etc.)
  - Run minimum 100 iterations

- [ ]* 6.3 Write property test for soft bounce classification by SMTP code
  - **Property 4: Soft Bounce Classification by SMTP Code**
  - **Validates: Requirements 6.1**
  - Generate random SMTP codes matching pattern 4.x.x
  - Verify Bounce_Detector classifies all as soft bounces
  - Test various 4.x.x combinations (4.2.2, 4.4.1, 4.7.1, etc.)
  - Run minimum 100 iterations

- [ ]* 6.4 Write property test for SMTP error code parsing
  - **Property 6: SMTP Error Code Parsing**
  - **Validates: Requirements 25.1, 25.2, 25.3**
  - Generate provider error responses with SMTP codes
  - Verify parser extracts standard status code
  - Verify parser extracts enhanced status code when present
  - Test malformed codes are handled gracefully
  - Run minimum 100 iterations

- [~] 6.5 Implement bounce reason text classification
  - Create `BounceReasonClassifier` with keyword mapping
  - Map "address not found" → INVALID_ADDRESS
  - Map "mailbox full" → MAILBOX_FULL
  - Map "domain not found" → INVALID_DOMAIN
  - Map "blocked", "spam" → BLOCKED_BY_RECIPIENT
  - Return UNKNOWN for unmatched messages
  - _Requirements: 15.1, 15.2, 15.3, 15.4_

- [ ]* 6.6 Write property test for bounce reason text classification
  - **Property 7: Bounce Reason Text Classification**
  - **Validates: Requirements 15.1, 15.2, 15.3, 15.4**
  - Generate bounce messages with classification keywords
  - Verify classifier assigns correct bounce reason categories
  - Test all keyword variations map correctly
  - Run minimum 100 iterations

- [~] 6.7 Implement Ollama AI bounce classification integration
  - Create `OllamaBounceClassifier` service
  - Implement `classifyWithQwen3_4B(errorMessage: string): Promise<AIClassificationResult>` for fast classification
  - Implement `classifyWithQwen3_8B(errorMessage: string): Promise<AIClassificationResult>` for complex cases
  - Implement `classifyWithAutoModel(errorMessage: string)` that selects model based on message complexity
  - Parse AI response to extract bounceType, bounceReason, confidence, reasoning
  - Add fallback to rule-based classification on AI failure
  - _Requirements: 15.5_

- [ ]* 6.8 Write unit tests for bounce classification
  - Test SMTP 5.x.x codes classified as hard bounce
  - Test SMTP 4.x.x codes classified as soft bounce
  - Test keyword-based classification for each bounce reason
  - Test AI classification with mocked Ollama responses
  - Test fallback to rule-based on AI failure
  - Test unknown bounce handling

### 7. Provider-Specific Bounce Detection Implementation

- [~] 7.1 Implement provider error code mapping system
  - Create `ProviderBounceMapper` service
  - Implement `mapProviderError(providerCode: string, provider: string): BounceClassification`
  - Create Gmail-specific error code mapping table
  - Add method to register custom provider mappings
  - Store unmapped codes for future mapping
  - _Requirements: 30.1, 30.2, 30.3, 30.4, 30.5_

- [ ]* 7.2 Write property test for Gmail error response parsing
  - **Property 15: Gmail Error Response Parsing**
  - **Validates: Requirements 9.3**
  - Generate Gmail API error responses
  - Verify parser extracts bounce type information
  - Verify mapping to standard bounce types is correct
  - Run minimum 100 iterations

- [~] 7.3 Implement Bounce Detector service with Gmail API integration
  - Create `BounceDetectorService` with Gmail API client injection
  - Implement `pollDeliveryStatus(): Promise<void>` to query Gmail API every 5 minutes
  - Implement `processDeliveryUpdate(update: DeliveryUpdate): Promise<void>` with SMTP parsing and classification
  - Query emails with delivery_status='SENT' and sent_at within last 72 hours
  - Match Gmail responses to email records using provider_message_id
  - Update email records with delivery status, bounce information
  - Trigger suppression workflow for hard bounces
  - Trigger retry workflow for soft bounces
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 6.1, 6.2, 6.3, 6.4, 6.5, 9.1, 9.2, 9.3, 9.4, 9.5_

- [ ]* 7.4 Write unit tests for Bounce Detector service
  - Test Gmail API polling (mocked responses)
  - Test delivery update processing for DELIVERED status
  - Test hard bounce detection and classification
  - Test soft bounce detection and classification
  - Test provider_message_id matching
  - Test error handling for API failures

### 8. Suppression Manager Service Implementation

- [~] 8.1 Implement Suppression Manager service
  - Create `SuppressionManagerService` with Prisma injection
  - Implement `suppressContact(email: string, reason: BounceReason, bounceType: 'hard' | 'soft'): Promise<void>` - set is_suppressed=true, email_status='BOUNCED', record last_bounce_at
  - Implement `unsuppressContact(email: string): Promise<void>` for manual removal
  - Implement `isSuppressed(email: string): Promise<boolean>` with Redis caching for fast lookups
  - Implement `getSuppressionList(filters: SuppressionFilters): Promise<PaginatedSuppressionList>` with pagination (default 1000 per page)
  - Implement `exportSuppressionList(filters: SuppressionFilters): Promise<string>` as CSV with columns: email, suppression_date, bounce_reason
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 16.1, 16.2, 16.3, 16.4, 16.5_

- [ ]* 8.2 Write property test for suppression check enforcement
  - **Property 5: Suppression Check Enforcement**
  - **Validates: Requirements 7.4**
  - Generate contacts with is_suppressed=true
  - Verify all send attempts are blocked with suppression error
  - Test suppression check prevents email sending
  - Run minimum 100 iterations

- [ ]* 8.3 Write property test for CSV export format validity
  - **Property 11: CSV Export Format Validity**
  - **Validates: Requirements 16.2**
  - Generate suppression lists with various sizes
  - Verify CSV output has correct headers (email, suppression_date, bounce_reason)
  - Verify all suppressed contacts are included
  - Verify CSV format is valid (parseable)
  - Run minimum 100 iterations

- [~] 8.4 Implement automated suppression cleanup job
  - Create `cleanupOldSuppressions(): Promise<CleanupResult>` method
  - Query contacts with is_suppressed=true, bounce_type='soft', and last_bounce_at > 90 days ago
  - Remove suppression: set is_suppressed=false, reset bounce_count=0
  - Log UNSUPPRESSED events to email_events table
  - Keep hard bounce suppressions permanently
  - Return cleanup statistics
  - _Requirements: 29.1, 29.2, 29.3, 29.4, 29.5_

- [ ]* 8.5 Write unit tests for Suppression Manager
  - Test suppressContact for hard bounce (immediate suppression)
  - Test suppressContact for soft bounce (increment counter)
  - Test unsuppressContact manual removal
  - Test isSuppressed check with Redis cache
  - Test suppression list pagination
  - Test CSV export format
  - Test automated cleanup logic (90-day threshold)

### 9. Contact Health Tracker Service Implementation

- [~] 9.1 Implement Contact Health Tracker service
  - Create `ContactHealthTrackerService` with Prisma injection
  - Implement `updateEmailStatus(email: string, status: EmailStatus): Promise<void>` - update email_status in lead_contacts
  - Implement `incrementBounceCount(email: string): Promise<number>` - increment bounce_count, return new count
  - Implement `resetBounceCount(email: string): Promise<void>` - set bounce_count=0
  - Implement `calculateHealthScore(email: string): Promise<number>` using algorithm from design
  - Implement `getContactHealth(email: string): Promise<ContactHealth>` - return complete health details
  - Implement `getContactsByHealthScore(minScore: number, maxScore: number): Promise<LeadContact[]>`
  - _Requirements: 10.1, 10.2, 10.3, 10.4, 26.1_

- [~] 9.2 Implement health score calculation algorithm
  - Base score: 100
  - If is_suppressed=true OR email_status='BOUNCED': return 0
  - If bounce_count=1: score = 85
  - If bounce_count>=2: score = 70
  - Return max(0, calculated_score)
  - _Requirements: 26.2, 26.3, 26.4, 26.5_

- [ ]* 9.3 Write property test for health score calculation
  - **Property 10: Health Score Calculation Algorithm**
  - **Validates: Requirements 26.1, 26.2, 26.3, 26.4, 26.5**
  - Generate contacts with various email_status and bounce_count values
  - Verify health score = 100 when email_status='DELIVERED' and bounce_count=0
  - Verify health score = 85 when bounce_count=1
  - Verify health score = 70 when bounce_count>=2
  - Verify health score = 0 when email_status='BOUNCED' or is_suppressed=true
  - Run minimum 100 iterations

- [ ]* 9.4 Write unit tests for Contact Health Tracker
  - Test updateEmailStatus transitions (PENDING→SENT→DELIVERED)
  - Test incrementBounceCount increments correctly
  - Test resetBounceCount sets to zero
  - Test calculateHealthScore for each scenario
  - Test getContactHealth returns complete data
  - Test getContactsByHealthScore filtering

### 10. Checkpoint - Verify Core Services

- [~] 10. Ensure all tests pass, ask the user if questions arise

### 11. Retry Scheduler Service Implementation

- [~] 11.1 Implement Retry Scheduler service with BullMQ
  - Create `RetrySchedulerService` with BullMQ queue injection
  - Create BullMQ queue: `email-retry-queue`
  - Implement `scheduleRetry(emailId: string, bounceCount: number): Promise<string>` with exponential backoff logic
  - Implement retry schedule: 1st bounce → 1 hour, 2nd → 4 hours, 3rd → 24 hours, 4th → 24 hours, 5th → stop and suppress
  - Implement `cancelRetry(jobId: string): Promise<void>`
  - Implement `getRetryStatus(emailId: string): Promise<RetryStatus>`
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [ ]* 11.2 Write unit tests for Retry Scheduler
  - Test retry schedule timing (1h, 4h, 24h, 24h)
  - Test 5th bounce triggers suppression instead of retry
  - Test cancelRetry removes scheduled job
  - Test getRetryStatus returns correct next retry time
  - Test BullMQ job creation and processing

### 12. Email Event Logger Service Implementation

- [~] 12.1 Implement Email Event Logger service
  - Create `EmailEventLoggerService` with Prisma injection
  - Implement `logEvent(event: EmailEvent): Promise<void>` - insert into email_events table
  - Implement `getEventsForEmail(emailId: string): Promise<EmailEvent[]>` - query by email_id
  - Implement `getEventsByType(eventType: EmailEventType, filters: EventFilters): Promise<EmailEvent[]>` with pagination
  - Support all event types: QUEUED, SENT, DELIVERED, BOUNCED, SUPPRESSED, RETRIED, UNSUPPRESSED
  - _Requirements: 10.5, 20.1, 20.2, 20.3, 20.4, 20.5_

- [~] 12.2 Implement webhook notification system
  - Create `WebhookManagerService` with HTTP client
  - Implement `configureWebhook(config: WebhookConfig): Promise<void>` - store in webhook_configs table
  - Implement `sendWebhook(payload: WebhookPayload): Promise<void>` with retry logic (3 attempts, exponential backoff: 5s, 15s, 45s)
  - Support authentication types: none, basic, bearer
  - Filter events based on webhook configuration
  - _Requirements: 17.1, 17.2, 17.3, 17.4, 17.5_

- [ ]* 12.3 Write property test for webhook JSON structure
  - **Property 12: Webhook JSON Structure**
  - **Validates: Requirements 17.3**
  - Generate bounce events
  - Verify webhook payload contains email, bounce_type, bounce_reason, timestamp
  - Verify all fields have valid values
  - Run minimum 100 iterations

- [ ]* 12.4 Write unit tests for Email Event Logger
  - Test logEvent inserts correctly
  - Test getEventsForEmail retrieves all events for email
  - Test getEventsByType filters correctly
  - Test webhook delivery with authentication
  - Test webhook retry logic on failure

### 13. LangGraph Email Verification Agent Implementation

- [~] 13.1 Define Email Verification Agent state machine
  - Create state type: `EmailVerificationState` with fields: email, syntaxValid, dnsValid, mxValid, externalValid, domainAuthValid, status, errors, warnings
  - Define state transitions: SyntaxValidation → DNSValidation → MXRecordCheck → OptionalExternal → DomainAuth → Approved/Warning/Failed
  - Create LangGraph StateGraph for verification workflow
  - _Requirements: LangGraph architecture_

- [~] 13.2 Implement Email Verification Agent workflow nodes
  - Create `syntaxValidationNode` - validates email syntax using Zod
  - Create `dnsValidationNode` - queries DNS records with caching
  - Create `mxRecordCheckNode` - verifies MX records exist
  - Create `optionalExternalNode` - calls external API if enabled
  - Create `domainAuthNode` - checks SPF/DKIM/DMARC
  - Define conditional edges based on validation results
  - Integrate with Redis for state persistence
  - _Requirements: LangGraph workflow_

- [~] 13.3 Wire Email Verification Agent to Email Verifier service
  - Integrate agent workflow into `validateEmail` method
  - Execute agent state machine for each validation request
  - Return validation result from final agent state
  - Add error handling for agent failures
  - _Requirements: Integration with existing services_

- [ ]* 13.4 Write integration tests for Email Verification Agent
  - Test complete workflow: valid email passes all checks
  - Test syntax failure stops workflow early
  - Test DNS failure marks as failed
  - Test external API integration (mocked)
  - Test state persistence in Redis

### 14. LangGraph Bounce Detection Agent Implementation

- [~] 14.1 Define Bounce Detection Agent state machine
  - Create state type: `BounceDetectionState` with fields: emailId, providerMessageId, deliveryStatus, smtpCode, errorMessage, bounceType, bounceReason, confidence, status
  - Define state transitions: Monitoring → CheckProvider → ParseResponse → ClassifyHard/ClassifySoft/AIClassify → TriggerSuppression/TriggerRetry/ManualReview → LogEvent
  - Create LangGraph StateGraph for bounce detection workflow
  - _Requirements: LangGraph architecture_

- [~] 14.2 Implement Bounce Detection Agent workflow nodes
  - Create `monitoringNode` - polls Gmail API every 5 minutes
  - Create `checkProviderNode` - queries delivery status updates
  - Create `parseResponseNode` - extracts SMTP codes and error messages
  - Create `classifyHardNode` - handles SMTP 5.x.x codes
  - Create `classifySoftNode` - handles SMTP 4.x.x codes
  - Create `aiClassifyNode` - uses Ollama for ambiguous messages
  - Create `triggerSuppressionNode` - calls Suppression Manager
  - Create `triggerRetryNode` - calls Retry Scheduler
  - Create `logEventNode` - logs to email_events
  - Define conditional edges based on SMTP codes and classification
  - Integrate with Redis for state persistence
  - _Requirements: LangGraph workflow_

- [~] 14.3 Wire Bounce Detection Agent to background job
  - Create BullMQ scheduled job: `bounce-detection-job` runs every 5 minutes
  - Execute agent workflow for each email needing status check
  - Handle agent failures with retry logic
  - _Requirements: Integration with background jobs_

- [ ]* 14.4 Write integration tests for Bounce Detection Agent
  - Test complete workflow: sent email → delivered (success path)
  - Test hard bounce path: SMTP 5.x.x → classify → suppress
  - Test soft bounce path: SMTP 4.x.x → classify → retry
  - Test AI classification for ambiguous messages
  - Test state persistence in Redis

### 15. LangGraph Suppression Management Agent Implementation

- [~] 15.1 Define Suppression Management Agent state machine
  - Create state type: `SuppressionManagementState` with fields: email, bounceType, bounceReason, bounceCount, isSuppressed, healthScore, status
  - Define state transitions: EvaluateBounce → HardBounce/SoftBounce → AddToSuppression/IncrementCount → CheckThreshold → CalculateHealth → NotifyWebhook
  - Create LangGraph StateGraph for suppression workflow
  - _Requirements: LangGraph architecture_

- [~] 15.2 Implement Suppression Management Agent workflow nodes
  - Create `evaluateBounceNode` - determines bounce type
  - Create `hardBounceNode` - handles hard bounces
  - Create `softBounceNode` - handles soft bounces
  - Create `addToSuppressionNode` - calls Suppression Manager
  - Create `incrementCountNode` - increments bounce count
  - Create `checkThresholdNode` - checks if bounce_count >= 5
  - Create `calculateHealthNode` - updates contact health score
  - Create `notifyWebhookNode` - sends webhook notifications
  - Define conditional edges based on bounce type and count
  - Integrate with Redis for state persistence
  - _Requirements: LangGraph workflow_

- [~] 15.3 Wire Suppression Management Agent to Bounce Detector
  - Integrate agent workflow into Bounce Detector's suppression trigger
  - Execute agent when hard or soft bounce is detected
  - Handle agent failures with error logging
  - _Requirements: Integration with Bounce Detector_

- [ ]* 15.4 Write integration tests for Suppression Management Agent
  - Test hard bounce → immediate suppression
  - Test soft bounce → increment counter
  - Test 5 soft bounces → add to suppression
  - Test health score calculation in workflow
  - Test webhook notification
  - Test state persistence in Redis

### 16. Campaign Manager Service Implementation

- [~] 16.1 Implement Campaign Manager service
  - Create `CampaignManagerService` with Prisma and BullMQ injection
  - Implement `createCampaign(campaign: CreateCampaignDto): Promise<Campaign>` - insert into campaigns table
  - Implement `addContacts(campaignId: string, emails: string[]): Promise<AddContactsResult>` - check duplicates, suppression, validate, return results
  - Implement `startCampaign(campaignId: string): Promise<void>` - set status to ACTIVE, queue emails to BullMQ
  - Implement `pauseCampaign(campaignId: string): Promise<void>` - set status to PAUSED, pause queue processing
  - Implement `getRemainingCapacity(campaignId: string): Promise<SendingCapacity>` - calculate remaining daily limit
  - Implement `isDuplicateInCampaign(campaignId: string, email: string): Promise<boolean>` - check for duplicates
  - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 12.1, 12.2, 12.4, 12.5_

- [ ]* 16.2 Write unit tests for Campaign Manager
  - Test createCampaign creates record
  - Test addContacts detects duplicates
  - Test addContacts filters suppressed contacts
  - Test addContacts validates email syntax
  - Test startCampaign queues emails to BullMQ
  - Test pauseCampaign stops processing
  - Test getRemainingCapacity calculates correctly (daily limit - sent today)
  - Test daily limit reset after 24 hours

### 17. Background Job Implementation

- [~] 17.1 Create email sending queue and worker
  - Create BullMQ queue: `email-sending-queue` with concurrency=5
  - Implement worker that processes email sending jobs
  - Call Gmail API to send email
  - Store provider_message_id in emails table
  - Update email_status to SENT
  - Log SENT event to email_events
  - Implement retry logic: 3 attempts with exponential backoff (30s, 2m, 5m)
  - _Requirements: 21.1, 21.2, 21.3, 21.4, 21.5_

- [~] 17.2 Create bounce detection scheduled job
  - Create scheduled BullMQ job: `bounce-detection-job` runs every 5 minutes
  - Execute Bounce Detection Agent workflow
  - Query emails with delivery_status='SENT' and sent_at within last 72 hours
  - Poll Gmail API for each email
  - Update email records with delivery status
  - Implement retry logic: retry after 1 minute on job failure
  - _Requirements: 22.1, 22.2, 22.3, 22.4, 22.5_

- [~] 17.3 Create suppression cleanup scheduled job
  - Create scheduled BullMQ job: `suppression-cleanup-job` runs daily
  - Execute Suppression Manager's `cleanupOldSuppressions()` method
  - Remove soft-bounce suppressions older than 90 days
  - Log UNSUPPRESSED events
  - _Requirements: 29.1, 29.2, 29.3, 29.4, 29.5_

- [ ]* 17.4 Write integration tests for background jobs
  - Test email sending queue processes jobs
  - Test bounce detection job polls API and updates records
  - Test suppression cleanup job removes old suppressions
  - Test job retry logic on failures
  - Test job state persistence in Redis

### 18. Deliverability Dashboard Service Implementation

- [~] 18.1 Implement dashboard metrics queries
  - Create `DeliverabilityDashboardService` with Prisma injection
  - Implement `getHealthMetrics(timeRange: TimeRange): Promise<HealthMetrics>` - query emails table, calculate totals, percentages
  - Implement `getBounceRateTrend(timeRange: TimeRange): Promise<TrendData[]>` - group by date, calculate daily bounce rates
  - Implement `getDeliveryLatency(timeRange: TimeRange): Promise<LatencyStats>` - calculate average, p50, p95, p99 from (delivered_at - sent_at)
  - Implement `getBouncesByReason(timeRange: TimeRange): Promise<Record<BounceReason, number>>` - group by bounce_reason
  - Implement `getBouncesByDomain(timeRange: TimeRange): Promise<Record<string, number>>` - extract recipient domain, group by domain
  - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 28.1, 28.2, 28.3, 28.5_

- [~] 18.2 Implement reputation monitoring logic
  - Implement reputation status calculation: bounce rate < 5% → HEALTHY, 5-10% → WARNING, > 10% → CRITICAL
  - Query 7-day bounce rate for reputation assessment
  - Display warning indicator when WARNING status
  - Display critical alert when CRITICAL status
  - Automatically pause campaigns when CRITICAL
  - _Requirements: 14.1, 14.2, 14.3_

- [ ]* 18.3 Write property test for bounce rate calculation
  - **Property 9: Bounce Rate Calculation**
  - **Validates: Requirements 13.5**
  - Generate sets of sent emails with known delivery outcomes
  - Verify bounce rate = (total_bounced / total_sent) × 100
  - Verify precision is 2 decimals
  - Run minimum 100 iterations

- [ ]* 18.4 Write property test for delivery latency calculation
  - **Property 14: Delivery Latency Calculation**
  - **Validates: Requirements 28.1**
  - Generate email records with sent_at and delivered_at timestamps
  - Verify latency = delivered_at - sent_at (in milliseconds)
  - Test various time differences
  - Run minimum 100 iterations

- [~] 18.5 Implement manual bounce review interface
  - Implement `getBouncesForReview(): Promise<ManualReviewBounce[]>` - query emails with bounce_type='unknown'
  - Implement `reclassifyBounce(emailId: string, newClassification: BounceClassification): Promise<void>` - update email record, trigger suppression if hard bounce
  - Support reclassification options: 'hard', 'soft', 'not_a_bounce'
  - Reset bounce_count if reclassified as 'not_a_bounce'
  - _Requirements: 23.1, 23.2, 23.3, 23.4, 23.5_

- [ ]* 18.6 Write unit tests for Deliverability Dashboard
  - Test getHealthMetrics calculates totals correctly
  - Test getBounceRateTrend groups by date
  - Test getDeliveryLatency calculates percentiles
  - Test getBouncesByReason groups correctly
  - Test getBouncesByDomain extracts domains
  - Test reputation status calculation (HEALTHY, WARNING, CRITICAL)
  - Test manual bounce reclassification

### 19. Checkpoint - Verify Dashboard and Jobs

- [~] 19. Ensure all tests pass, ask the user if questions arise

### 20. API Endpoints Implementation

- [~] 20.1 Create Email Validation API endpoints
  - Create `EmailValidationController` with EmailVerifierService injection
  - POST `/api/email-validation/validate` - single email validation
  - POST `/api/email-validation/validate-bulk` - bulk validation (returns job ID)
  - GET `/api/email-validation/validate-bulk/:jobId` - get bulk validation results
  - Add Zod validation for request bodies
  - Add error handling middleware
  - Add request logging
  - _Requirements: API access to email validation_

- [~] 20.2 Create Campaign Management API endpoints
  - Create `CampaignController` with CampaignManagerService injection
  - POST `/api/campaigns` - create campaign
  - POST `/api/campaigns/:id/contacts` - add contacts to campaign
  - POST `/api/campaigns/:id/start` - start campaign
  - POST `/api/campaigns/:id/pause` - pause campaign
  - GET `/api/campaigns/:id` - get campaign details
  - GET `/api/campaigns/:id/capacity` - get remaining sending capacity
  - GET `/api/campaigns/:id/contacts/check/:email` - check duplicate
  - Add Zod validation for request bodies
  - _Requirements: API access to campaign management_

- [~] 20.3 Create Suppression List API endpoints
  - Create `SuppressionController` with SuppressionManagerService injection
  - GET `/api/suppression` - get suppression list (paginated, with filters)
  - POST `/api/suppression/:email/unsuppress` - manually unsuppress contact
  - GET `/api/suppression/export` - export suppression list as CSV
  - GET `/api/suppression/:email/check` - check if email is suppressed
  - Add query parameter validation
  - _Requirements: API access to suppression management_

- [~] 20.4 Create Dashboard Metrics API endpoints
  - Create `DashboardController` with DeliverabilityDashboardService injection
  - GET `/api/dashboard/health-metrics` - get overall health metrics
  - GET `/api/dashboard/bounce-rate-trend` - get bounce rate trend data
  - GET `/api/dashboard/delivery-latency` - get latency statistics
  - GET `/api/dashboard/bounces-by-reason` - get bounces grouped by reason
  - GET `/api/dashboard/bounces-by-domain` - get bounces grouped by domain
  - GET `/api/dashboard/manual-review` - get bounces needing review
  - POST `/api/dashboard/bounces/:emailId/reclassify` - reclassify bounce
  - Add query parameter validation for time ranges
  - _Requirements: API access to dashboard metrics_

- [~] 20.5 Create Webhook Configuration API endpoints
  - Create `WebhookController` with WebhookManagerService injection
  - POST `/api/webhooks` - configure webhook
  - GET `/api/webhooks` - get all webhook configurations
  - PUT `/api/webhooks/:id` - update webhook configuration
  - DELETE `/api/webhooks/:id` - delete webhook configuration
  - POST `/api/webhooks/:id/test` - send test webhook
  - Add authentication validation
  - _Requirements: API access to webhook configuration_

- [ ]* 20.6 Write integration tests for API endpoints
  - Test all email validation endpoints
  - Test all campaign management endpoints
  - Test all suppression list endpoints
  - Test all dashboard metrics endpoints
  - Test all webhook configuration endpoints
  - Test request validation (invalid inputs)
  - Test error responses
  - Test authentication/authorization

### 21. Property-Based Tests for Remaining Properties

- [ ]* 21.1 Write property test for bulk validation response completeness
  - **Property 13: Bulk Validation Response Completeness**
  - **Validates: Requirements 27.3**
  - Generate bulk validation requests with N email addresses
  - Verify response contains exactly N validation results
  - Verify each result includes original email and validation status
  - Run minimum 100 iterations

### 22. Integration and End-to-End Workflow Testing

- [~] 22.1 Create end-to-end test: Email validation to campaign creation
  - Validate email list using Email Verifier
  - Create campaign with validated emails
  - Verify campaign created with correct contact count
  - Verify suppressed emails excluded
  - _Requirements: E2E workflow validation_

- [~] 22.2 Create end-to-end test: Email sending to bounce detection
  - Create campaign with test emails
  - Start campaign (emails queued to BullMQ)
  - Mock Gmail API responses (success, hard bounce, soft bounce)
  - Wait for bounce detection job to run
  - Verify email records updated with correct status
  - Verify hard bounce triggers suppression
  - Verify soft bounce schedules retry
  - _Requirements: E2E workflow validation_

- [~] 22.3 Create end-to-end test: Soft bounce retry workflow
  - Send email that soft bounces
  - Verify retry scheduled after 1 hour
  - Simulate 2nd soft bounce
  - Verify retry scheduled after 4 hours
  - Simulate 5th soft bounce
  - Verify contact added to suppression (no more retries)
  - _Requirements: E2E workflow validation_

- [~] 22.4 Create end-to-end test: Dashboard metrics accuracy
  - Create campaign with known email outcomes
  - Send emails and process bounces
  - Query dashboard metrics
  - Verify totals, bounce rates, latency calculations match expected values
  - _Requirements: E2E workflow validation_

- [~] 22.5 Create end-to-end test: LangGraph agent workflows
  - Test Email Verification Agent complete workflow
  - Test Bounce Detection Agent complete workflow
  - Test Suppression Management Agent complete workflow
  - Verify agent state transitions
  - Verify Redis state persistence
  - _Requirements: E2E LangGraph validation_

### 23. Performance and Load Testing

- [ ]* 23.1 Create performance test for bulk email validation
  - Validate 10,000 emails in bulk
  - Measure total time and throughput (emails/second)
  - Verify DNS rate limiting (100 queries/second) is enforced
  - Verify no memory leaks
  - _Requirements: Performance validation_

- [ ]* 23.2 Create performance test for campaign sending
  - Create campaign with 1,000 emails
  - Start campaign and measure sending throughput
  - Verify BullMQ queue processing (concurrency=5)
  - Verify daily sending limit enforcement
  - _Requirements: Performance validation_

- [ ]* 23.3 Create performance test for dashboard queries
  - Insert 100,000 email records with various statuses
  - Query dashboard metrics for 30-day time range
  - Measure query response times
  - Verify database indexes are used
  - Verify queries complete within acceptable time (<500ms)
  - _Requirements: Performance validation_

### 24. Final Checkpoint and Documentation

- [~] 24.1 Create API documentation
  - Document all API endpoints with request/response schemas
  - Add example requests and responses
  - Document authentication requirements
  - Document error codes and responses
  - Create Postman collection or OpenAPI spec
  - _Requirements: Documentation_

- [~] 24.2 Create deployment documentation
  - Document environment variables and configuration
  - Document database migration process
  - Document BullMQ and Redis setup
  - Document Gmail API setup and credentials
  - Document Ollama setup and model installation
  - Create Docker Compose configuration for local development
  - _Requirements: Deployment guide_

- [~] 24.3 Create monitoring and observability setup
  - Configure structured logging for all services
  - Add health check endpoints
  - Set up metrics collection (email counts, bounce rates, latency)
  - Configure alerting for critical issues (high bounce rate, API failures)
  - _Requirements: Observability_

- [~] 24.4 Final checkpoint - Ensure all tests pass
  - Run full test suite (unit, integration, property-based, E2E)
  - Verify all 15 correctness properties pass
  - Verify test coverage meets requirements (≥80% for unit tests)
  - Verify no linting errors
  - Verify TypeScript compilation succeeds
  - Ensure all tests pass, ask the user if questions arise

## Notes

- **Tasks marked with `*` are optional** and can be skipped for faster MVP delivery
- **Property-based tests** validate universal correctness properties and require minimum 100 iterations
- **Unit tests** validate specific examples and edge cases with mocked dependencies
- **Integration tests** validate end-to-end workflows with real database and Redis
- **Each task references specific requirements** for traceability back to requirements document
- **Checkpoints ensure incremental validation** - pause after major phases to verify correctness
- **LangGraph agents** provide intelligent orchestration for email verification, bounce detection, and suppression management
- **Background jobs** enable scalable, asynchronous processing for high-volume campaigns
- **TypeScript with strict mode** ensures type safety and reduces runtime errors

## Implementation Order Rationale

1. **Phase 1 (Tasks 1-5)**: Foundation - Set up infrastructure, database schema, and core validation services
2. **Phase 2 (Tasks 6-10)**: Core Services - Implement bounce detection, suppression, health tracking with early testing
3. **Phase 3 (Tasks 11-15)**: Advanced Features - Add retry logic, event logging, LangGraph agents
4. **Phase 4 (Tasks 16-19)**: Campaign Management - Implement campaign orchestration, background jobs, dashboard
5. **Phase 5 (Tasks 20-24)**: API & Integration - Expose REST APIs, complete E2E testing, performance validation, deployment

This order ensures each phase builds on previous work and validates functionality early with checkpoints.
