# Design Document: Email Deliverability and Bounce Detection System

## Overview

The Email Deliverability and Bounce Detection System is a critical component of LeadPilot AI's Outreach Agent that ensures email campaigns maintain high deliverability rates and protect sender reputation. This system provides:

- **Pre-send email verification**: Validates email syntax, DNS records, MX records, and domain authentication before sending
- **Post-send bounce detection**: Monitors delivery status through provider APIs and classifies bounces as hard (permanent) or soft (temporary)
- **Automatic suppression management**: Maintains lists of addresses that should not receive future emails
- **Contact health tracking**: Monitors email status lifecycle and bounce history for each lead
- **Comprehensive monitoring**: Provides dashboards and metrics for deliverability and domain reputation

### Design Goals

1. **Sender Reputation Protection**: Prevent sending to invalid addresses and maintain domain reputation through intelligent bounce handling
2. **High Deliverability**: Maximize email delivery success through pre-send validation and intelligent retry logic
3. **Scalability**: Handle high-volume email campaigns with background job processing and efficient database queries
4. **Provider Flexibility**: Support multiple email providers (Gmail API primary, extensible architecture)
5. **Observability**: Provide comprehensive metrics and dashboards for monitoring email health
6. **AI-Powered Classification**: Use Qwen3 4B via Ollama for intelligent bounce reason classification

### Technology Stack

- **Backend**: NestJS (TypeScript) with modular architecture
- **Database**: PostgreSQL 15+ with Prisma ORM
- **Queue/Cache**: BullMQ + Redis for background job processing
- **Email Provider**: Gmail API (primary), extensible for other providers
- **Validation**: Zod schemas for input validation
- **DNS Operations**: Node.js DNS module with caching
- **AI Model**: Qwen3 4B via Ollama (bounce classification), Qwen3 8B (complex classification), nomic-embed-text (embeddings)
- **Multi-Agent Framework**: LangGraph for orchestrating email verification, bounce detection, and suppression management agents

## Architecture

### High-Level System Architecture

```mermaid
graph TB
    subgraph "Outreach Agent"
        OA[Outreach Agent]
    end
    
    subgraph "Email Deliverability System"
        EV[Email Verifier]
        DNS[DNS Validator]
        BD[Bounce Detector]
        SM[Suppression Manager]
        CHT[Contact Health Tracker]
        RS[Retry Scheduler]
        EEL[Email Event Logger]
        DD[Deliverability Dashboard]
    end
    
    subgraph "LangGraph Agents"
        EVA[Email Verification Agent]
        BDA[Bounce Detection Agent]
        SMA[Suppression Management Agent]
    end
    
    subgraph "External Services"
        GMAIL[Gmail API]
        OLLAMA[Ollama - Qwen3 4B/8B]
        EXT_API[External Verification APIs]
    end
    
    subgraph "Infrastructure"
        BULL[BullMQ]
        REDIS[Redis Cache]
        PG[(PostgreSQL)]
    end
    
    OA -->|validate & send| EV
    EV -->|pre-send checks| DNS
    EV -->|LangGraph workflow| EVA
    
    OA -->|send email| GMAIL
    GMAIL -->|delivery status| BD
    BD -->|detect bounces| BDA
    
    BD -->|hard bounce| SM
    BD -->|soft bounce| RS
    SM -->|update status| CHT
    SM -->|LangGraph workflow| SMA
    
    RS -->|schedule retry| BULL
    BULL -->|store jobs| REDIS
    
    BD -->|classify reason| OLLAMA
    EV -->|optional| EXT_API
    
    EEL -->|log events| PG
    CHT -->|store contacts| PG
    DD -->|query metrics| PG
    
    EVA -.->|state management| REDIS
    BDA -.->|state management| REDIS
    SMA -.->|state management| REDIS
```

### LangGraph Multi-Agent Architecture

The system uses LangGraph to orchestrate three primary agents that work together to ensure email deliverability:

#### 1. Email Verification Agent (Pre-Send Workflow)

**Purpose**: Validates email addresses before sending to maximize deliverability and protect sender reputation.

**State Machine**:
```mermaid
stateDiagram-v2
    [*] --> SyntaxValidation
    SyntaxValidation --> DNSValidation: Valid
    SyntaxValidation --> Failed: Invalid
    DNSValidation --> MXRecordCheck: DNS Resolved
    DNSValidation --> Failed: DNS Failed
    MXRecordCheck --> OptionalExternal: MX Valid
    MXRecordCheck --> Failed: No MX Records
    OptionalExternal --> DomainAuth: External OK / Skipped
    OptionalExternal --> Failed: External Failed
    DomainAuth --> Approved: Auth Valid
    DomainAuth --> Warning: Auth Missing
    Warning --> [*]
    Approved --> [*]
    Failed --> [*]
```

**Agent Responsibilities**:
- Execute syntax validation using Zod schemas
- Query DNS records with caching
- Check MX records for recipient domains
- Optionally call external verification APIs
- Verify SPF/DKIM/DMARC for sending domain
- Maintain validation state in Redis
- Return validation result with detailed error messages

**Integration with Lead Discovery**:
- Receives email addresses from Research Agent (lead finding)
- Validates discovered contacts before adding to campaigns
- Provides feedback loop to improve lead quality

#### 2. Bounce Detection Agent (Post-Send Workflow)

**Purpose**: Monitors sent emails for delivery failures and classifies bounce types.

**State Machine**:
```mermaid
stateDiagram-v2
    [*] --> Monitoring
    Monitoring --> CheckProvider: Poll Interval (5 min)
    CheckProvider --> ParseResponse: Status Update
    CheckProvider --> Monitoring: No Update
    ParseResponse --> ClassifyHard: SMTP 5.x.x
    ParseResponse --> ClassifySoft: SMTP 4.x.x
    ParseResponse --> Delivered: Success
    ParseResponse --> AIClassify: Ambiguous
    ClassifyHard --> TriggerSuppression
    ClassifySoft --> TriggerRetry
    AIClassify --> ClassifyHard: Hard (AI)
    AIClassify --> ClassifySoft: Soft (AI)
    AIClassify --> ManualReview: Unknown
    TriggerSuppression --> LogEvent
    TriggerRetry --> LogEvent
    Delivered --> LogEvent
    ManualReview --> LogEvent
    LogEvent --> [*]
```

**Agent Responsibilities**:
- Poll Gmail API for delivery status updates every 5 minutes
- Parse SMTP error codes and provider responses
- Use Qwen3 4B via Ollama for bounce message classification
- Switch to Qwen3 8B for complex/ambiguous cases
- Trigger suppression workflow for hard bounces
- Schedule retries for soft bounces
- Log all events to database
- Maintain bounce detection state in Redis

**Integration with Outreach Agent**:
- Receives sent email metadata from Outreach Agent
- Provides delivery confirmation back to Outreach Agent
- Feeds contact health data for future campaign decisions

#### 3. Suppression Management Agent (Contact Health Workflow)

**Purpose**: Manages suppression lists and contact health scores to prevent sending to invalid addresses.

**State Machine**:
```mermaid
stateDiagram-v2
    [*] --> EvaluateBounce
    EvaluateBounce --> HardBounce: Hard
    EvaluateBounce --> SoftBounce: Soft
    HardBounce --> AddToSuppression
    AddToSuppression --> UpdateContactStatus
    UpdateContactStatus --> NotifyWebhook
    SoftBounce --> IncrementCount
    IncrementCount --> CheckThreshold
    CheckThreshold --> AddToSuppression: Count >= 5
    CheckThreshold --> CalculateHealth: Count < 5
    CalculateHealth --> NotifyWebhook
    NotifyWebhook --> [*]
```

**Agent Responsibilities**:
- Evaluate bounce events from Bounce Detection Agent
- Add hard bounced addresses to suppression list immediately
- Track soft bounce counts and suppress after 5 occurrences
- Calculate contact health scores (0-100)
- Update contact status in database
- Send webhook notifications for suppression events
- Manage automated cleanup of old soft-bounce suppressions (90 days)
- Maintain suppression state in Redis for fast lookups

**Integration with Other Agents**:
- Receives bounce events from Bounce Detection Agent
- Consulted by Email Verification Agent before sending
- Provides suppression list to Outreach Agent
- Exports suppression data for external systems

### Agent Communication Patterns

**Message Passing**:
- Agents communicate via typed message events stored in Redis
- Each agent subscribes to specific event types
- LangGraph orchestrates message routing and state transitions

**State Management**:
- Shared state stored in Redis with TTL-based expiration
- Each agent maintains its own local state machine
- Persistent state stored in PostgreSQL for durability

**Error Handling**:
- Each agent has retry logic with exponential backoff
- Failed state transitions logged to database
- Manual intervention queue for unresolvable cases

**Scalability**:
- Agents can be horizontally scaled as separate workers
- BullMQ provides distributed job processing
- Redis ensures state consistency across workers

### Data Flow Architecture

```mermaid
sequenceDiagram
    participant OA as Outreach Agent
    participant EVA as Email Verification Agent
    participant Gmail as Gmail API
    participant BDA as Bounce Detection Agent
    participant SMA as Suppression Management Agent
    participant DB as PostgreSQL
    
    OA->>EVA: Validate email list
    EVA->>EVA: Syntax, DNS, MX checks
    EVA-->>OA: Validation results
    
    OA->>Gmail: Send email
    Gmail-->>OA: provider_message_id
    OA->>DB: Store email record (SENT)
    
    loop Every 5 minutes
        BDA->>Gmail: Poll delivery status
        Gmail-->>BDA: Delivery updates
    end
    
    BDA->>BDA: Parse & classify bounce
    BDA->>DB: Update email record
    
    alt Hard Bounce
        BDA->>SMA: Hard bounce event
        SMA->>DB: Add to suppression
        SMA->>DB: Update contact status
    else Soft Bounce
        BDA->>SMA: Soft bounce event
        SMA->>DB: Increment bounce_count
        alt Count >= 5
            SMA->>DB: Add to suppression
        else Count < 5
            SMA->>BullMQ: Schedule retry
        end
    end
```

## Components and Interfaces

### 1. Email Verifier Component

**Responsibilities**:
- Validate email syntax using Zod schemas
- Coordinate DNS and MX record validation
- Integrate with optional external verification APIs
- Return structured validation results

**Public Interface**:
```typescript
interface IEmailVerifier {
  /**
   * Validate a single email address
   * @returns Validation result with detailed error messages
   */
  validateEmail(email: string): Promise<ValidationResult>;
  
  /**
   * Validate multiple email addresses in bulk
   * @returns Job ID for tracking progress
   */
  validateBulk(emails: string[]): Promise<BulkValidationJob>;
  
  /**
   * Get bulk validation results
   */
  getBulkValidationResults(jobId: string): Promise<ValidationResult[]>;
}

interface ValidationResult {
  email: string;
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  metadata: {
    hasMXRecords: boolean;
    hasSPF: boolean;
    hasDKIM: boolean;
    hasDMARC: boolean;
    externalVerificationUsed: boolean;
  };
}

interface ValidationError {
  code: 'INVALID_SYNTAX' | 'NO_MX_RECORDS' | 'DNS_FAILURE' | 'EXTERNAL_API_FAILURE' | 'SUPPRESSED';
  message: string;
  field: string;
}

interface ValidationWarning {
  code: 'MISSING_SPF' | 'MISSING_DKIM' | 'MISSING_DMARC';
  message: string;
  setupInstructions: string;
}
```

**Dependencies**:
- DNS Validator
- Zod validation schemas
- External verification API client (optional)
- Redis cache

**Configuration**:
```typescript
interface EmailVerifierConfig {
  enableExternalVerification: boolean;
  externalApiKey?: string;
  externalApiTimeout: number; // default: 5000ms
  maxBulkValidationSize: number; // default: 10000
}
```

### 2. DNS Validator Component

**Responsibilities**:
- Query DNS records for domains
- Check MX records for email delivery capability
- Verify SPF, DKIM, DMARC records for sending domains
- Cache DNS results for 24 hours
- Rate limit DNS queries (100/second)

**Public Interface**:
```typescript
interface IDNSValidator {
  /**
   * Query MX records for a domain
   */
  checkMXRecords(domain: string): Promise<MXRecord[]>;
  
  /**
   * Check SPF record for sending domain
   */
  checkSPF(domain: string): Promise<DNSRecord | null>;
  
  /**
   * Check DKIM record for sending domain
   */
  checkDKIM(domain: string, selector: string): Promise<DNSRecord | null>;
  
  /**
   * Check DMARC record for sending domain
   */
  checkDMARC(domain: string): Promise<DNSRecord | null>;
  
  /**
   * Comprehensive domain validation
   */
  validateDomain(domain: string): Promise<DomainValidationResult>;
}

interface MXRecord {
  exchange: string;
  priority: number;
}

interface DNSRecord {
  type: string;
  value: string;
  ttl: number;
}

interface DomainValidationResult {
  domain: string;
  hasMXRecords: boolean;
  mxRecords: MXRecord[];
  hasSPF: boolean;
  hasDKIM: boolean;
  hasDMARC: boolean;
  errors: string[];
}
```

**Dependencies**:
- Node.js DNS module
- Redis cache
- BullMQ for rate limiting

**Implementation Notes**:
- Use Redis sliding window counter for rate limiting
- Retry failed DNS queries up to 3 times with exponential backoff (1s, 2s, 4s)
- Cache successful lookups for 24 hours
- Priority queue for emails about to be sent

### 3. Bounce Detector Component

**Responsibilities**:
- Poll Gmail API for delivery status updates
- Parse SMTP error codes and provider responses
- Classify bounces as hard, soft, or unknown
- Use Qwen3 AI models for ambiguous bounce message classification
- Trigger suppression and retry workflows
- Match provider responses to email records

**Public Interface**:
```typescript
interface IBounceDetector {
  /**
   * Poll provider API for delivery status updates
   */
  pollDeliveryStatus(): Promise<void>;
  
  /**
   * Process a single delivery status update
   */
  processDeliveryUpdate(update: DeliveryUpdate): Promise<void>;
  
  /**
   * Classify a bounce message using SMTP codes and AI
   */
  classifyBounce(errorMessage: string, smtpCode?: string): Promise<BounceClassification>;
  
  /**
   * Get bounce statistics for dashboard
   */
  getBounceStats(timeRange: TimeRange): Promise<BounceStatistics>;
}

interface DeliveryUpdate {
  providerMessageId: string;
  status: 'DELIVERED' | 'BOUNCED' | 'FAILED';
  smtpCode?: string;
  errorMessage?: string;
  timestamp: Date;
}

interface BounceClassification {
  bounceType: 'hard' | 'soft' | 'unknown';
  bounceReason: BounceReason;
  confidence: number; // 0-100, from AI model
  smtpCode?: string;
  rawMessage: string;
}

type BounceReason = 
  | 'INVALID_ADDRESS'
  | 'INVALID_DOMAIN'
  | 'MAILBOX_FULL'
  | 'BLOCKED_BY_RECIPIENT'
  | 'SPAM_FILTER'
  | 'UNKNOWN';

interface BounceStatistics {
  totalBounces: number;
  hardBounces: number;
  softBounces: number;
  unknownBounces: number;
  bounceRate: number; // percentage
  byReason: Record<BounceReason, number>;
}
```

**Dependencies**:
- Gmail API client
- Ollama client (Qwen3 4B, Qwen3 8B)
- Bounce classification mapping table
- BullMQ scheduled jobs
- PostgreSQL

**AI Model Integration**:
```typescript
interface IBounceClassificationAI {
  /**
   * Classify bounce message using Qwen3 4B (fast, most cases)
   */
  classifyWithQwen3_4B(errorMessage: string): Promise<AIClassificationResult>;
  
  /**
   * Classify bounce message using Qwen3 8B (complex cases)
   */
  classifyWithQwen3_8B(errorMessage: string): Promise<AIClassificationResult>;
  
  /**
   * Automatically select appropriate model based on complexity
   */
  classifyWithAutoModel(errorMessage: string): Promise<AIClassificationResult>;
}

interface AIClassificationResult {
  bounceType: 'hard' | 'soft' | 'unknown';
  bounceReason: BounceReason;
  confidence: number;
  reasoning: string; // explanation from model
  modelUsed: 'qwen3-4b' | 'qwen3-8b';
}
```

**Provider-Specific Handling**:
```typescript
interface IBounceDetectorProvider {
  /**
   * Map provider-specific error codes to standard bounce types
   */
  mapProviderError(providerCode: string, provider: 'gmail' | 'other'): BounceClassification;
  
  /**
   * Get provider-specific error code mappings
   */
  getProviderMappings(provider: string): Map<string, BounceClassification>;
  
  /**
   * Add custom provider error code mapping
   */
  addProviderMapping(provider: string, errorCode: string, classification: BounceClassification): void;
}
```

### 4. Suppression Manager Component

**Responsibilities**:
- Maintain suppression list for bounced addresses
- Prevent sending to suppressed contacts
- Calculate contact health scores
- Manage automated cleanup of old soft-bounce suppressions
- Export suppression lists
- Handle manual suppression/unsuppression

**Public Interface**:
```typescript
interface ISuppressionManager {
  /**
   * Add contact to suppression list
   */
  suppressContact(email: string, reason: BounceReason, bounceType: 'hard' | 'soft'): Promise<void>;
  
  /**
   * Remove contact from suppression list (manual)
   */
  unsuppressContact(email: string): Promise<void>;
  
  /**
   * Check if contact is suppressed
   */
  isSuppressed(email: string): Promise<boolean>;
  
  /**
   * Get suppression list with filters
   */
  getSuppressionList(filters: SuppressionFilters): Promise<PaginatedSuppressionList>;
  
  /**
   * Export suppression list as CSV
   */
  exportSuppressionList(filters: SuppressionFilters): Promise<string>;
  
  /**
   * Run automated cleanup of old soft-bounce suppressions
   */
  cleanupOldSuppressions(): Promise<CleanupResult>;
}

interface SuppressionFilters {
  bounceType?: 'hard' | 'soft';
  bounceReason?: BounceReason;
  dateRange?: { start: Date; end: Date };
  page?: number;
  pageSize?: number; // default: 1000
}

interface PaginatedSuppressionList {
  items: SuppressedContact[];
  total: number;
  page: number;
  pageSize: number;
}

interface SuppressedContact {
  email: string;
  suppressedAt: Date;
  bounceType: 'hard' | 'soft';
  bounceReason: BounceReason;
  bounceCount: number;
}

interface CleanupResult {
  totalReviewed: number;
  unsuppressed: number;
  remainingSuppressed: number;
}
```

**Dependencies**:
- Contact Health Tracker
- PostgreSQL
- Redis (for fast suppression checks)
- BullMQ (scheduled cleanup jobs)

### 5. Contact Health Tracker Component

**Responsibilities**:
- Track email status lifecycle for each contact
- Maintain bounce counts and history
- Calculate contact health scores (0-100)
- Update contact records in database
- Provide contact health analytics

**Public Interface**:
```typescript
interface IContactHealthTracker {
  /**
   * Update contact email status
   */
  updateEmailStatus(email: string, status: EmailStatus): Promise<void>;
  
  /**
   * Increment bounce count for contact
   */
  incrementBounceCount(email: string): Promise<number>;
  
  /**
   * Reset bounce count (after successful delivery or cleanup)
   */
  resetBounceCount(email: string): Promise<void>;
  
  /**
   * Calculate health score for contact
   */
  calculateHealthScore(email: string): Promise<number>;
  
  /**
   * Get contact health details
   */
  getContactHealth(email: string): Promise<ContactHealth>;
  
  /**
   * Get contacts by health score range
   */
  getContactsByHealthScore(minScore: number, maxScore: number): Promise<LeadContact[]>;
}

type EmailStatus = 'PENDING' | 'SENT' | 'DELIVERED' | 'BOUNCED';

interface ContactHealth {
  email: string;
  emailStatus: EmailStatus;
  bounceCount: number;
  lastBounceAt: Date | null;
  healthScore: number; // 0-100
  isSuppressed: boolean;
  deliveryHistory: EmailRecord[];
}

interface LeadContact {
  id: string;
  email: string;
  emailStatus: EmailStatus;
  bounceCount: number;
  healthScore: number;
  isSuppressed: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

**Health Score Calculation Logic**:
```typescript
/**
 * Health Score Algorithm:
 * - Start with base score of 100
 * - emailStatus 'DELIVERED' + bounceCount 0: 100 points
 * - 1 soft bounce: -15 points (85)
 * - 2+ soft bounces: -30 points (70)
 * - Hard bounce: 0 points
 * - Suppressed: 0 points
 */
function calculateHealthScore(contact: LeadContact): number {
  if (contact.isSuppressed) return 0;
  if (contact.emailStatus === 'BOUNCED') return 0;
  
  let score = 100;
  
  if (contact.bounceCount === 1) {
    score -= 15;
  } else if (contact.bounceCount >= 2) {
    score -= 30;
  }
  
  return Math.max(0, score);
}
```

### 6. Retry Scheduler Component

**Responsibilities**:
- Schedule retries for soft bounced emails
- Implement exponential backoff (1h, 4h, 24h)
- Stop retrying after 5 soft bounces
- Coordinate with BullMQ for delayed jobs

**Public Interface**:
```typescript
interface IRetryScheduler {
  /**
   * Schedule a retry for soft bounced email
   */
  scheduleRetry(emailId: string, bounceCount: number): Promise<string>; // returns job ID
  
  /**
   * Cancel scheduled retry
   */
  cancelRetry(jobId: string): Promise<void>;
  
  /**
   * Get retry status for email
   */
  getRetryStatus(emailId: string): Promise<RetryStatus>;
}

interface RetryStatus {
  emailId: string;
  bounceCount: number;
  nextRetryAt: Date | null;
  retriesRemaining: number;
  status: 'SCHEDULED' | 'CANCELLED' | 'MAX_RETRIES_REACHED';
}
```

**Retry Schedule**:
- 1st soft bounce: retry after 1 hour
- 2nd soft bounce: retry after 4 hours
- 3rd soft bounce: retry after 24 hours
- 4th soft bounce: retry after 24 hours
- 5th soft bounce: stop retrying, add to suppression list

**Dependencies**:
- BullMQ
- Redis
- PostgreSQL

### 7. Email Event Logger Component

**Responsibilities**:
- Log all email lifecycle events to database
- Support webhook notifications for key events
- Provide event query interface for analytics

**Public Interface**:
```typescript
interface IEmailEventLogger {
  /**
   * Log an email event
   */
  logEvent(event: EmailEvent): Promise<void>;
  
  /**
   * Send webhook notification for event
   */
  sendWebhook(event: EmailEvent): Promise<void>;
  
  /**
   * Get events for email
   */
  getEventsForEmail(emailId: string): Promise<EmailEvent[]>;
  
  /**
   * Get events by type
   */
  getEventsByType(eventType: EmailEventType, filters: EventFilters): Promise<EmailEvent[]>;
}

type EmailEventType = 'QUEUED' | 'SENT' | 'DELIVERED' | 'BOUNCED' | 'SUPPRESSED' | 'RETRIED' | 'UNSUPPRESSED';

interface EmailEvent {
  id: string;
  emailId: string;
  eventType: EmailEventType;
  eventData: Record<string, any>;
  createdAt: Date;
}

interface EventFilters {
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}
```

**Webhook Integration**:
```typescript
interface IWebhookManager {
  /**
   * Configure webhook URL and credentials
   */
  configureWebhook(config: WebhookConfig): Promise<void>;
  
  /**
   * Send webhook with retry logic
   */
  sendWebhook(payload: WebhookPayload): Promise<void>;
}

interface WebhookConfig {
  url: string;
  authType: 'none' | 'basic' | 'bearer';
  authCredentials?: {
    username?: string;
    password?: string;
    token?: string;
  };
  events: EmailEventType[]; // which events to send
}

interface WebhookPayload {
  event: EmailEventType;
  email: string;
  timestamp: Date;
  data: {
    bounceType?: 'hard' | 'soft';
    bounceReason?: BounceReason;
    emailId?: string;
    campaignId?: string;
  };
}
```

### 8. Deliverability Dashboard Component

**Responsibilities**:
- Display email health metrics
- Show bounce rate trends
- Monitor domain reputation
- Provide drill-down analytics
- Alert on deliverability issues

**Public Interface**:
```typescript
interface IDeliverabilityDashboard {
  /**
   * Get overall email health metrics
   */
  getHealthMetrics(timeRange: TimeRange): Promise<HealthMetrics>;
  
  /**
   * Get bounce rate trend data
   */
  getBounceRateTrend(timeRange: TimeRange): Promise<TrendData[]>;
  
  /**
   * Get delivery latency statistics
   */
  getDeliveryLatency(timeRange: TimeRange): Promise<LatencyStats>;
  
  /**
   * Get bounces grouped by reason
   */
  getBouncesByReason(timeRange: TimeRange): Promise<Record<BounceReason, number>>;
  
  /**
   * Get bounces grouped by recipient domain
   */
  getBouncesByDomain(timeRange: TimeRange): Promise<Record<string, number>>;
  
  /**
   * Get list of bounces needing manual review
   */
  getBouncesForReview(): Promise<ManualReviewBounce[]>;
  
  /**
   * Manually reclassify a bounce
   */
  reclassifyBounce(emailId: string, newClassification: BounceClassification): Promise<void>;
}

interface TimeRange {
  start: Date;
  end: Date;
  preset?: '7d' | '30d' | '90d';
}

interface HealthMetrics {
  totalSent: number;
  totalDelivered: number;
  totalBounced: number;
  hardBounces: number;
  softBounces: number;
  unknownBounces: number;
  bounceRate: number; // percentage with 2 decimal precision
  deliveryRate: number; // percentage
  reputationStatus: 'HEALTHY' | 'WARNING' | 'CRITICAL';
}

interface TrendData {
  date: Date;
  bounceRate: number;
  totalSent: number;
  totalBounced: number;
}

interface LatencyStats {
  average: number; // milliseconds
  p50: number;
  p95: number;
  p99: number;
  byProvider: Record<string, number>;
}

interface ManualReviewBounce {
  emailId: string;
  email: string;
  sentAt: Date;
  bouncedAt: Date;
  smtpCode: string;
  errorMessage: string;
  providerResponse: string;
  currentClassification: BounceClassification;
}
```

**Reputation Monitoring Logic**:
- **HEALTHY**: Bounce rate < 5% over 7 days
- **WARNING**: Bounce rate 5-10% over 7 days (display warning)
- **CRITICAL**: Bounce rate > 10% over 7 days (pause campaigns, display alert)

### 9. Campaign Manager Integration

**Responsibilities**:
- Coordinate with Outreach Agent for campaign execution
- Enforce sending limits
- Prevent duplicate contacts
- Queue emails for background processing

**Public Interface**:
```typescript
interface ICampaignManager {
  /**
   * Create a new email campaign
   */
  createCampaign(campaign: CreateCampaignDto): Promise<Campaign>;
  
  /**
   * Add contacts to campaign
   */
  addContacts(campaignId: string, emails: string[]): Promise<AddContactsResult>;
  
  /**
   * Start campaign execution
   */
  startCampaign(campaignId: string): Promise<void>;
  
  /**
   * Pause campaign execution
   */
  pauseCampaign(campaignId: string): Promise<void>;
  
  /**
   * Get remaining sending capacity
   */
  getRemainingCapacity(campaignId: string): Promise<SendingCapacity>;
  
  /**
   * Check if email is duplicate in campaign
   */
  isDuplicateInCampaign(campaignId: string, email: string): Promise<boolean>;
}

interface CreateCampaignDto {
  name: string;
  dailySendingLimit?: number; // default: 500
  emailTemplate: string;
  fromAddress: string;
}

interface Campaign {
  id: string;
  name: string;
  status: 'DRAFT' | 'ACTIVE' | 'PAUSED' | 'COMPLETED';
  dailySendingLimit: number;
  totalContacts: number;
  sentCount: number;
  deliveredCount: number;
  bouncedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface AddContactsResult {
  added: number;
  duplicates: string[];
  suppressed: string[];
  invalid: string[];
}

interface SendingCapacity {
  dailyLimit: number;
  sentToday: number;
  remaining: number;
  resetAt: Date;
}
```

## Data Models

### Database Schema

#### 1. lead_contacts Table

Stores contact information and email health status.

```sql
CREATE TABLE lead_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  email_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  is_suppressed BOOLEAN NOT NULL DEFAULT FALSE,
  bounce_count INTEGER NOT NULL DEFAULT 0,
  health_score INTEGER NOT NULL DEFAULT 100,
  last_bounce_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_lead_contacts_email_status ON lead_contacts(email_status);
CREATE INDEX idx_lead_contacts_is_suppressed ON lead_contacts(is_suppressed);
CREATE INDEX idx_lead_contacts_health_score ON lead_contacts(health_score);
CREATE UNIQUE INDEX idx_lead_contacts_email_lower ON lead_contacts(LOWER(email));

-- Check constraints
ALTER TABLE lead_contacts
ADD CONSTRAINT chk_email_status CHECK (email_status IN ('PENDING', 'SENT', 'DELIVERED', 'BOUNCED'));

ALTER TABLE lead_contacts
ADD CONSTRAINT chk_health_score CHECK (health_score >= 0 AND health_score <= 100);

ALTER TABLE lead_contacts
ADD CONSTRAINT chk_bounce_count CHECK (bounce_count >= 0);
```

**Prisma Schema**:
```prisma
model LeadContact {
  id            String        @id @default(uuid())
  email         String        @unique @db.VarChar(255)
  emailStatus   EmailStatus   @default(PENDING) @map("email_status")
  isSuppressed  Boolean       @default(false) @map("is_suppressed")
  bounceCount   Int           @default(0) @map("bounce_count")
  healthScore   Int           @default(100) @map("health_score")
  lastBounceAt  DateTime?     @map("last_bounce_at")
  createdAt     DateTime      @default(now()) @map("created_at")
  updatedAt     DateTime      @updatedAt @map("updated_at")
  
  emails        EmailRecord[]
  
  @@index([emailStatus], map: "idx_lead_contacts_email_status")
  @@index([isSuppressed], map: "idx_lead_contacts_is_suppressed")
  @@index([healthScore], map: "idx_lead_contacts_health_score")
  @@map("lead_contacts")
}

enum EmailStatus {
  PENDING
  SENT
  DELIVERED
  BOUNCED
}
```

#### 2. emails Table

Stores sent email records with delivery status and bounce information.

```sql
CREATE TABLE emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_contact_id UUID NOT NULL REFERENCES lead_contacts(id) ON DELETE CASCADE,
  campaign_id UUID REFERENCES campaigns(id) ON DELETE SET NULL,
  delivery_status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  bounce_type VARCHAR(10),
  bounce_reason VARCHAR(50),
  provider_message_id VARCHAR(255),
  smtp_code VARCHAR(10),
  error_message TEXT,
  sent_at TIMESTAMP,
  delivered_at TIMESTAMP,
  bounced_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_emails_lead_contact_id ON emails(lead_contact_id);
CREATE INDEX idx_emails_campaign_id ON emails(campaign_id);
CREATE INDEX idx_emails_provider_message_id ON emails(provider_message_id);
CREATE INDEX idx_emails_delivery_status ON emails(delivery_status);
CREATE INDEX idx_emails_sent_at ON emails(sent_at);
CREATE INDEX idx_emails_bounce_type ON emails(bounce_type);

-- Check constraints
ALTER TABLE emails
ADD CONSTRAINT chk_delivery_status CHECK (delivery_status IN ('PENDING', 'QUEUED', 'SENT', 'DELIVERED', 'BOUNCED', 'FAILED'));

ALTER TABLE emails
ADD CONSTRAINT chk_bounce_type CHECK (bounce_type IN ('hard', 'soft', 'unknown') OR bounce_type IS NULL);
```

**Prisma Schema**:
```prisma
model EmailRecord {
  id                  String          @id @default(uuid())
  leadContactId       String          @map("lead_contact_id")
  campaignId          String?         @map("campaign_id")
  deliveryStatus      DeliveryStatus  @default(PENDING) @map("delivery_status")
  bounceType          BounceType?     @map("bounce_type")
  bounceReason        String?         @db.VarChar(50) @map("bounce_reason")
  providerMessageId   String?         @db.VarChar(255) @map("provider_message_id")
  smtpCode            String?         @db.VarChar(10) @map("smtp_code")
  errorMessage        String?         @db.Text @map("error_message")
  sentAt              DateTime?       @map("sent_at")
  deliveredAt         DateTime?       @map("delivered_at")
  bouncedAt           DateTime?       @map("bounced_at")
  createdAt           DateTime        @default(now()) @map("created_at")
  updatedAt           DateTime        @updatedAt @map("updated_at")
  
  leadContact         LeadContact     @relation(fields: [leadContactId], references: [id], onDelete: Cascade)
  campaign            Campaign?       @relation(fields: [campaignId], references: [id], onDelete: SetNull)
  events              EmailEvent[]
  
  @@index([leadContactId], map: "idx_emails_lead_contact_id")
  @@index([campaignId], map: "idx_emails_campaign_id")
  @@index([providerMessageId], map: "idx_emails_provider_message_id")
  @@index([deliveryStatus], map: "idx_emails_delivery_status")
  @@index([sentAt], map: "idx_emails_sent_at")
  @@index([bounceType], map: "idx_emails_bounce_type")
  @@map("emails")
}

enum DeliveryStatus {
  PENDING
  QUEUED
  SENT
  DELIVERED
  BOUNCED
  FAILED
}

enum BounceType {
  hard
  soft
  unknown
}
```

#### 3. email_events Table

Stores lifecycle events for email audit trail.

```sql
CREATE TABLE email_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email_id UUID NOT NULL REFERENCES emails(id) ON DELETE CASCADE,
  event_type VARCHAR(20) NOT NULL,
  event_data JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_email_events_email_id ON email_events(email_id);
CREATE INDEX idx_email_events_event_type ON email_events(event_type);
CREATE INDEX idx_email_events_created_at ON email_events(created_at);
CREATE INDEX idx_email_events_event_data ON email_events USING GIN(event_data);

-- Check constraints
ALTER TABLE email_events
ADD CONSTRAINT chk_event_type CHECK (event_type IN ('QUEUED', 'SENT', 'DELIVERED', 'BOUNCED', 'SUPPRESSED', 'RETRIED', 'UNSUPPRESSED'));
```

**Prisma Schema**:
```prisma
model EmailEvent {
  id         String       @id @default(uuid())
  emailId    String       @map("email_id")
  eventType  EventType    @map("event_type")
  eventData  Json?        @map("event_data")
  createdAt  DateTime     @default(now()) @map("created_at")
  
  email      EmailRecord  @relation(fields: [emailId], references: [id], onDelete: Cascade)
  
  @@index([emailId], map: "idx_email_events_email_id")
  @@index([eventType], map: "idx_email_events_event_type")
  @@index([createdAt], map: "idx_email_events_created_at")
  @@map("email_events")
}

enum EventType {
  QUEUED
  SENT
  DELIVERED
  BOUNCED
  SUPPRESSED
  RETRIED
  UNSUPPRESSED
}
```

#### 4. campaigns Table

Stores email campaign information.

```sql
CREATE TABLE campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
  daily_sending_limit INTEGER NOT NULL DEFAULT 500,
  email_template TEXT NOT NULL,
  from_address VARCHAR(255) NOT NULL,
  total_contacts INTEGER NOT NULL DEFAULT 0,
  sent_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  bounced_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_campaigns_status ON campaigns(status);
CREATE INDEX idx_campaigns_created_at ON campaigns(created_at);

-- Check constraints
ALTER TABLE campaigns
ADD CONSTRAINT chk_campaign_status CHECK (status IN ('DRAFT', 'ACTIVE', 'PAUSED', 'COMPLETED'));

ALTER TABLE campaigns
ADD CONSTRAINT chk_daily_sending_limit CHECK (daily_sending_limit > 0);
```

**Prisma Schema**:
```prisma
model Campaign {
  id                 String          @id @default(uuid())
  name               String          @db.VarChar(255)
  status             CampaignStatus  @default(DRAFT)
  dailySendingLimit  Int             @default(500) @map("daily_sending_limit")
  emailTemplate      String          @db.Text @map("email_template")
  fromAddress        String          @db.VarChar(255) @map("from_address")
  totalContacts      Int             @default(0) @map("total_contacts")
  sentCount          Int             @default(0) @map("sent_count")
  deliveredCount     Int             @default(0) @map("delivered_count")
  bouncedCount       Int             @default(0) @map("bounced_count")
  createdAt          DateTime        @default(now()) @map("created_at")
  updatedAt          DateTime        @updatedAt @map("updated_at")
  
  emails             EmailRecord[]
  
  @@index([status], map: "idx_campaigns_status")
  @@index([createdAt], map: "idx_campaigns_created_at")
  @@map("campaigns")
}

enum CampaignStatus {
  DRAFT
  ACTIVE
  PAUSED
  COMPLETED
}
```

#### 5. dns_cache Table

Stores cached DNS lookup results.

```sql
CREATE TABLE dns_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain VARCHAR(255) NOT NULL UNIQUE,
  record_type VARCHAR(10) NOT NULL,
  record_data JSONB NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX idx_dns_cache_domain ON dns_cache(domain);
CREATE INDEX idx_dns_cache_expires_at ON dns_cache(expires_at);
CREATE INDEX idx_dns_cache_record_type ON dns_cache(record_type);

-- Check constraints
ALTER TABLE dns_cache
ADD CONSTRAINT chk_record_type CHECK (record_type IN ('MX', 'SPF', 'DKIM', 'DMARC', 'A', 'TXT'));
```

**Prisma Schema**:
```prisma
model DNSCache {
  id          String      @id @default(uuid())
  domain      String      @unique @db.VarChar(255)
  recordType  String      @db.VarChar(10) @map("record_type")
  recordData  Json        @map("record_data")
  expiresAt   DateTime    @map("expires_at")
  createdAt   DateTime    @default(now()) @map("created_at")
  
  @@index([domain], map: "idx_dns_cache_domain")
  @@index([expiresAt], map: "idx_dns_cache_expires_at")
  @@index([recordType], map: "idx_dns_cache_record_type")
  @@map("dns_cache")
}
```

#### 6. webhook_configs Table

Stores webhook configuration for event notifications.

```sql
CREATE TABLE webhook_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  url VARCHAR(500) NOT NULL,
  auth_type VARCHAR(20) NOT NULL DEFAULT 'none',
  auth_credentials JSONB,
  events TEXT[] NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Check constraints
ALTER TABLE webhook_configs
ADD CONSTRAINT chk_auth_type CHECK (auth_type IN ('none', 'basic', 'bearer'));
```

**Prisma Schema**:
```prisma
model WebhookConfig {
  id               String    @id @default(uuid())
  url              String    @db.VarChar(500)
  authType         String    @default("none") @db.VarChar(20) @map("auth_type")
  authCredentials  Json?     @map("auth_credentials")
  events           String[]
  isActive         Boolean   @default(true) @map("is_active")
  createdAt        DateTime  @default(now()) @map("created_at")
  updatedAt        DateTime  @updatedAt @map("updated_at")
  
  @@map("webhook_configs")
}
```

### Entity Relationship Diagram

```mermaid
erDiagram
    LeadContact ||--o{ EmailRecord : "has many"
    Campaign ||--o{ EmailRecord : "has many"
    EmailRecord ||--o{ EmailEvent : "has many"
    
    LeadContact {
        uuid id PK
        string email UK
        enum emailStatus
        boolean isSuppressed
        int bounceCount
        int healthScore
        timestamp lastBounceAt
        timestamp createdAt
        timestamp updatedAt
    }
    
    EmailRecord {
        uuid id PK
        uuid leadContactId FK
        uuid campaignId FK
        enum deliveryStatus
        enum bounceType
        string bounceReason
        string providerMessageId
        string smtpCode
        text errorMessage
        timestamp sentAt
        timestamp deliveredAt
        timestamp bouncedAt
        timestamp createdAt
        timestamp updatedAt
    }
    
    EmailEvent {
        uuid id PK
        uuid emailId FK
        enum eventType
        jsonb eventData
        timestamp createdAt
    }
    
    Campaign {
        uuid id PK
        string name
        enum status
        int dailySendingLimit
        text emailTemplate
        string fromAddress
        int totalContacts
        int sentCount
        int deliveredCount
        int bouncedCount
        timestamp createdAt
        timestamp updatedAt
    }
    
    DNSCache {
        uuid id PK
        string domain UK
        string recordType
        jsonb recordData
        timestamp expiresAt
        timestamp createdAt
    }
    
    WebhookConfig {
        uuid id PK
        string url
        string authType
        jsonb authCredentials
        array events
        boolean isActive
        timestamp createdAt
        timestamp updatedAt
    }
```

### Data Model Validation Rules

**Email Syntax Validation** (Zod Schema):
```typescript
const emailSchema = z.string()
  .email('Invalid email format')
  .min(5, 'Email too short')
  .max(255, 'Email too long')
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email structure')
  .transform(email => email.toLowerCase());
```

**Campaign Creation Validation** (Zod Schema):
```typescript
const createCampaignSchema = z.object({
  name: z.string().min(1).max(255),
  dailySendingLimit: z.number().int().min(1).max(10000).default(500),
  emailTemplate: z.string().min(1),
  fromAddress: emailSchema,
});
```

**Bounce Classification Validation** (Zod Schema):
```typescript
const bounceClassificationSchema = z.object({
  bounceType: z.enum(['hard', 'soft', 'unknown']),
  bounceReason: z.enum([
    'INVALID_ADDRESS',
    'INVALID_DOMAIN',
    'MAILBOX_FULL',
    'BLOCKED_BY_RECIPIENT',
    'SPAM_FILTER',
    'UNKNOWN'
  ]),
  confidence: z.number().min(0).max(100),
  smtpCode: z.string().optional(),
  rawMessage: z.string(),
});
```

## Error Handling

### Error Classification

The system categorizes errors into the following types:

1. **Validation Errors** (4xx equivalent)
   - Invalid email syntax
   - Missing required fields
   - Invalid domain format
   - Suppressed contact attempt

2. **Provider Errors** (5xx equivalent)
   - Gmail API failures
   - External verification API failures
   - Rate limit exceeded

3. **Infrastructure Errors**
   - Database connection failures
   - Redis connection failures
   - BullMQ job failures
   - DNS resolution failures

4. **Business Logic Errors**
   - Duplicate contact in campaign
   - Campaign sending limit exceeded
   - Contact already suppressed

### Error Response Format

All API endpoints return consistent error responses:

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
    timestamp: string;
    requestId: string;
  };
}
```

**Example Error Responses**:

```json
{
  "error": {
    "code": "INVALID_EMAIL_SYNTAX",
    "message": "The email address 'invalid@' does not match RFC 5322 syntax rules",
    "details": {
      "email": "invalid@",
      "field": "email",
      "validationErrors": ["Missing domain after @"]
    },
    "timestamp": "2024-01-15T10:30:00Z",
    "requestId": "req_abc123"
  }
}
```

```json
{
  "error": {
    "code": "CONTACT_SUPPRESSED",
    "message": "Cannot send email to suppressed contact",
    "details": {
      "email": "bounced@example.com",
      "suppressedAt": "2024-01-10T08:00:00Z",
      "reason": "INVALID_ADDRESS",
      "bounceType": "hard"
    },
    "timestamp": "2024-01-15T10:30:00Z",
    "requestId": "req_xyz789"
  }
}
```

### Error Codes

| Code | Description | Recovery Strategy |
|------|-------------|-------------------|
| `INVALID_EMAIL_SYNTAX` | Email doesn't match RFC 5322 | Fix email format |
| `NO_MX_RECORDS` | Domain has no MX records | Verify domain or remove contact |
| `DNS_RESOLUTION_FAILED` | DNS lookup failed | Retry with backoff |
| `CONTACT_SUPPRESSED` | Contact is on suppression list | Remove from suppression if error |
| `DUPLICATE_CONTACT` | Email already in campaign | Skip or update existing |
| `SENDING_LIMIT_EXCEEDED` | Daily limit reached | Wait for reset or increase limit |
| `PROVIDER_API_ERROR` | Gmail API failure | Retry with backoff |
| `EXTERNAL_API_TIMEOUT` | Verification API timeout | Skip external check |
| `BOUNCE_CLASSIFICATION_FAILED` | AI classification error | Mark as unknown, queue for review |
| `DATABASE_ERROR` | PostgreSQL error | Retry operation |
| `REDIS_ERROR` | Redis connection error | Fallback to database |
| `QUEUE_ERROR` | BullMQ job failure | Retry with exponential backoff |

### Retry Strategies

**DNS Queries**:
- Max retries: 3
- Backoff: exponential (1s, 2s, 4s)
- Cache on success for 24 hours

**Provider API Calls** (Gmail API):
- Max retries: 3
- Backoff: exponential (2s, 4s, 8s)
- Respect rate limits (exponential backoff on 429)

**External Verification APIs**:
- Max retries: 2
- Timeout: 5 seconds
- Skip on repeated failures

**Webhook Delivery**:
- Max retries: 3
- Backoff: exponential (5s, 15s, 45s)
- Mark as failed after max retries

**BullMQ Jobs**:
- Max retries: 3
- Backoff: exponential (30s, 2m, 5m)
- Dead letter queue for failed jobs

**Database Operations**:
- Max retries: 5
- Backoff: exponential (100ms, 200ms, 400ms, 800ms, 1600ms)
- Alert on repeated failures

### Error Logging

All errors are logged with structured logging:

```typescript
interface ErrorLog {
  level: 'error' | 'warn' | 'info';
  code: string;
  message: string;
  context: {
    component: string;
    operation: string;
    email?: string;
    emailId?: string;
    campaignId?: string;
    requestId: string;
  };
  stack?: string;
  timestamp: string;
}
```

**Example**:
```json
{
  "level": "error",
  "code": "DNS_RESOLUTION_FAILED",
  "message": "Failed to resolve MX records for domain after 3 retries",
  "context": {
    "component": "DNSValidator",
    "operation": "checkMXRecords",
    "email": "test@example.com",
    "requestId": "req_abc123"
  },
  "stack": "Error: ENOTFOUND...",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Circuit Breaker Pattern

For external services (Gmail API, external verification APIs), implement circuit breaker:

```typescript
interface CircuitBreakerConfig {
  failureThreshold: number; // default: 5
  resetTimeout: number; // default: 60000ms (1 minute)
  halfOpenRequests: number; // default: 3
}

enum CircuitState {
  CLOSED = 'CLOSED',    // Normal operation
  OPEN = 'OPEN',        // Failing, reject requests
  HALF_OPEN = 'HALF_OPEN' // Testing if service recovered
}
```

**Circuit Breaker Behavior**:
- Track failure rate per service
- Open circuit after 5 consecutive failures
- Reject requests immediately when circuit is open
- After 1 minute, transition to half-open
- Allow 3 test requests in half-open state
- Close circuit if test requests succeed
- Reopen if test requests fail

### Graceful Degradation

When external services are unavailable:

1. **External Verification API Down**:
   - Skip external verification
   - Proceed with internal validation only
   - Log warning

2. **Gmail API Down**:
   - Pause email sending
   - Queue jobs for retry
   - Alert administrators
   - Continue accepting new campaigns

3. **Redis Down**:
   - Fallback to database for suppression checks
   - Disable DNS caching
   - Reduce performance but maintain functionality
   - Alert administrators

4. **Ollama AI Down**:
   - Fallback to rule-based bounce classification
   - Use SMTP code mapping only
   - Mark ambiguous cases as 'unknown'
   - Queue for manual review

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Email Syntax Validation

*For any* string input, the Email_Verifier SHALL correctly classify it as either valid (matching RFC 5322 syntax rules) or invalid with a descriptive error message.

**Validates: Requirements 1.1, 1.2, 1.3, 1.4**

### Property 2: DNS Cache Persistence

*For any* domain successfully resolved, subsequent DNS lookups within 24 hours SHALL return the cached result without making additional DNS queries.

**Validates: Requirements 2.5**

### Property 3: Hard Bounce Classification by SMTP Code

*For any* SMTP response code matching the pattern 5.x.x, the Bounce_Detector SHALL classify the bounce as a hard bounce (permanent failure).

**Validates: Requirements 5.1**

### Property 4: Soft Bounce Classification by SMTP Code

*For any* SMTP response code matching the pattern 4.x.x, the Bounce_Detector SHALL classify the bounce as a soft bounce (temporary failure).

**Validates: Requirements 6.1**

### Property 5: Suppression Check Enforcement

*For any* contact marked as suppressed (is_suppressed = true), attempts to send emails SHALL be blocked with an error indicating suppression.

**Validates: Requirements 7.4**

### Property 6: SMTP Error Code Parsing

*For any* provider error response containing an SMTP status code (4.x.x or 5.x.x), the Bounce_Detector SHALL correctly extract both the standard status code and the enhanced status code if present.

**Validates: Requirements 25.1, 25.2, 25.3**

### Property 7: Bounce Reason Text Classification

*For any* bounce error message containing classification keywords ("address not found", "mailbox full", "domain not found", "blocked", "spam"), the Bounce_Detector SHALL assign the corresponding bounce reason category (INVALID_ADDRESS, MAILBOX_FULL, INVALID_DOMAIN, BLOCKED_BY_RECIPIENT).

**Validates: Requirements 15.1, 15.2, 15.3, 15.4**

### Property 8: Case-Insensitive Duplicate Detection

*For any* email address (regardless of character case), duplicate detection within a campaign SHALL normalize to lowercase and correctly identify duplicates case-insensitively.

**Validates: Requirements 12.1, 12.4**

### Property 9: Bounce Rate Calculation

*For any* set of sent emails with known delivery outcomes, the bounce rate calculation SHALL equal (total_bounced / total_sent) × 100, displayed with 2 decimal precision.

**Validates: Requirements 13.5**

### Property 10: Health Score Calculation Algorithm

*For any* Lead_Contact with given email_status and bounce_count, the health score SHALL be calculated as:
- 100 points if email_status = 'DELIVERED' and bounce_count = 0
- 85 points if bounce_count = 1
- 70 points if bounce_count >= 2
- 0 points if email_status = 'BOUNCED' or is_suppressed = true

**Validates: Requirements 26.1, 26.2, 26.3, 26.4, 26.5**

### Property 11: CSV Export Format Validity

*For any* suppression list export, the output SHALL be valid CSV format with headers (email, suppression_date, bounce_reason) and all suppressed contacts included.

**Validates: Requirements 16.2**

### Property 12: Webhook JSON Structure

*For any* bounce event triggering a webhook, the JSON payload SHALL contain email, bounce_type, bounce_reason, and timestamp fields with valid values.

**Validates: Requirements 17.3**

### Property 13: Bulk Validation Response Completeness

*For any* bulk validation request with N email addresses, the response SHALL contain exactly N validation results, each with the original email address and its validation status.

**Validates: Requirements 27.3**

### Property 14: Delivery Latency Calculation

*For any* email record with both sent_at and delivered_at timestamps, the delivery latency SHALL equal the time difference between these timestamps in milliseconds.

**Validates: Requirements 28.1**

### Property 15: Gmail Error Response Parsing

*For any* Gmail API error response, the Bounce_Detector SHALL parse the error message to extract bounce type classification information and map it to standard bounce types.

**Validates: Requirements 9.3**

## Testing Strategy

This feature is suitable for property-based testing (PBT) for core validation and classification logic, combined with example-based unit tests for specific scenarios and integration tests for external services.

### Testing Approach

**Unit Tests**:
- Specific examples demonstrating correct behavior
- Edge cases (empty strings, special characters, boundary values)
- Error conditions (network failures, invalid inputs)
- Mock external dependencies (APIs, databases)

**Property-Based Tests**:
- Universal properties that hold across all inputs
- Validation logic (email syntax, DNS checks)
- Classification algorithms (bounce detection)
- State transitions (email lifecycle)
- Run minimum 100 iterations per property

**Integration Tests**:
- End-to-end workflows with real database
- Gmail API integration (use test credentials)
- Ollama AI classification
- BullMQ job processing
- Webhook delivery

**Performance Tests**:
- Bulk validation (10,000 emails)
- DNS query rate limiting
- Campaign sending throughput
- Database query performance

### Test Coverage Requirements

- **Unit test coverage**: ≥ 80%
- **Integration test coverage**: All critical paths
- **Property test coverage**: All validation and classification logic

### Property-Based Testing Configuration

Each property test must:
- Run minimum 100 iterations (due to randomization)
- Reference the design document property number
- Use comment tag format: `Feature: email-deliverability-module, Property {number}: {property_text}`

**Example**:
```typescript
// Feature: email-deliverability-module, Property 1: Email syntax validation round-trip
test.prop([fc.string()])('valid email format preserves structure', (email) => {
  // test implementation
});
```

### Test Dependencies

- **Testing Framework**: Jest
- **Property Testing Library**: fast-check
- **Mocking**: jest.mock(), @nestjs/testing
- **Database**: PostgreSQL test database with Prisma
- **Email Provider**: Gmail API test credentials or mock
- **AI Models**: Ollama test instance

---

## Notes

This design document provides a comprehensive architecture for the Email Deliverability and Bounce Detection System with LangGraph multi-agent orchestration, NestJS modular components, PostgreSQL data models, and AI-powered bounce classification. The system is designed for scalability, reliability, and extensibility while maintaining high code quality through property-based testing.

