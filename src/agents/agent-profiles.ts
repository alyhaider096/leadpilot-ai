import { z } from 'zod';

const modelParametersSchema = z.object({
  provider: z.literal('ollama'),
  name: z.string().min(1),
  parameterCountB: z.number().positive(),
  temperature: z.number().min(0).max(2),
  topP: z.number().gt(0).lte(1),
  numCtx: z.number().int().min(1024).max(32768),
  maxOutputTokens: z.number().int().min(1).max(2048),
  timeoutMs: z.number().int().min(1000).max(120000),
});

export const agentProfileSchema = z.object({
  id: z.string().min(1),
  purpose: z.string().min(1),
  status: z.enum(['active', 'planned']),
  inputs: z.array(z.string().min(1)).min(1),
  logic: z.string().min(1),
  output: z.string().min(1),
  dataAccess: z.array(z.string().min(1)),
  model: modelParametersSchema.nullable(),
  maxSteps: z.number().int().min(1).max(20),
  requiresApproval: z.boolean(),
  allowedTools: z.array(z.string().min(1)),
});

export type AgentProfile = z.infer<typeof agentProfileSchema>;

const model = (temperature: number, maxOutputTokens = 512) => ({
  provider: 'ollama' as const,
  name: 'qwen3:4b-instruct',
  parameterCountB: 4,
  temperature,
  topP: 0.8,
  numCtx: 4096,
  maxOutputTokens,
  timeoutMs: 90000,
});

// Planned profiles declare boundaries and starting parameters. They do not
// imply the corresponding tools or model runtime are already implemented.
export const AGENT_PROFILES = z.array(agentProfileSchema).parse([
  {
    id: 'orchestrator', purpose: 'Plan and coordinate agent tasks', status: 'planned',
    inputs: ['Business profile', 'Ideal customer profile', 'User objective'],
    logic: 'Choose a bounded workflow, delegate to permitted agents, and stop at approval gates.',
    output: 'Task plan, agent run status, and a reviewable result.',
    dataAccess: ['Workspace task state'], model: model(0.2, 400), maxSteps: 10,
    requiresApproval: false, allowedTools: ['create_task', 'delegate_task', 'check_task_status'],
  },
  {
    id: 'research', purpose: 'Find and research prospects', status: 'planned',
    inputs: ['Ideal customer profile', 'Search filters'],
    logic: 'Search connected company sources, inspect shortlisted websites, and label observed facts separately from hypotheses.',
    output: 'Candidate companies with source URLs, observations, and uncertainty.',
    dataAccess: ['Connected company data provider', 'Public company websites'], model: model(0.2), maxSteps: 10,
    requiresApproval: false, allowedTools: ['search_companies', 'research_website'],
  },
  {
    id: 'qualification', purpose: 'Score prospect fit', status: 'active',
    inputs: ['Ideal customer profile', 'Candidate company facts', 'Source evidence'],
    logic: 'Apply explicit fit rules to industry, geography, size, buyer role, and evidence; use the local model only to explain the score.',
    output: 'Fit score, shortlist decision, matched signals, missing facts, and explanation.',
    dataAccess: ['Submitted profile and candidate evidence'], model: model(0.1, 256), maxSteps: 6,
    requiresApproval: false, allowedTools: ['score_lead', 'check_ideal_customer_profile'],
  },
  {
    id: 'outreach', purpose: 'Prepare a reviewable email draft', status: 'active',
    inputs: ['Approved lead', 'Business offer', 'Verified research'],
    logic: 'Choose one bounded angle with local Qwen when available and render a grounded template from the saved business profile. Never infer a recipient or send.',
    output: 'Reviewable email draft, source references, and model-use status.',
    dataAccess: ['Approved lead record', 'Business knowledge'], model: model(0.6), maxSteps: 8,
    requiresApproval: true, allowedTools: ['retrieve_business_knowledge', 'create_email_draft'],
  },
  {
    id: 'conversation', purpose: 'Classify replies and prepare follow-ups', status: 'planned',
    inputs: ['Existing email thread', 'Campaign context'],
    logic: 'Classify reply intent and propose a response; never send without human approval.',
    output: 'Intent label, next action, and optional response draft.',
    dataAccess: ['Authorized email thread', 'Campaign context'], model: model(0.3, 400), maxSteps: 8,
    requiresApproval: true, allowedTools: ['read_email_thread', 'classify_reply', 'draft_response'],
  },
  {
    id: 'meeting', purpose: 'Propose available meeting times', status: 'planned',
    inputs: ['Positive reply', 'Calendar availability', 'Time zone'],
    logic: 'Select available slots deterministically and draft a proposal; booking requires approval.',
    output: 'Meeting time options and a proposed reply.',
    dataAccess: ['Authorized calendar free/busy data', 'Email thread'], model: model(0.1, 256), maxSteps: 6,
    requiresApproval: true, allowedTools: ['check_calendar_availability', 'propose_times'],
  },
  {
    id: 'crm_intelligence', purpose: 'Update CRM and summarize activity', status: 'planned',
    inputs: ['Lead events', 'Agent outcomes'],
    logic: 'Record authorized events and summarize verified activity without inventing metrics.',
    output: 'Lead timeline updates and activity summary.',
    dataAccess: ['Organization-scoped lead records and activity'], model: model(0.2, 256), maxSteps: 8,
    requiresApproval: false, allowedTools: ['update_lead', 'add_activity', 'generate_report'],
  },
  {
    id: 'email_verification', purpose: 'Check syntax and recipient MX records', status: 'active',
    inputs: ['Email address'],
    logic: 'Validate syntax first, then query recipient-domain MX records with bounded retries and caching.',
    output: 'Syntax result, MX result, and failure reason when available.',
    dataAccess: ['Submitted email address', 'Recipient-domain DNS records'], model: null, maxSteps: 2,
    requiresApproval: false, allowedTools: ['validate_email_syntax', 'check_mx_records'],
  },
  {
    id: 'bounce_detection', purpose: 'Classify submitted delivery notifications', status: 'active',
    inputs: ['Submitted DSN action', 'SMTP code', 'Enhanced status code'],
    logic: 'Apply deterministic status-code rules; suppress only proven invalid destination addresses and hold ambiguous failures for review.',
    output: 'Hard, soft, blocked, delivered, or unknown status with a next-action recommendation.',
    dataAccess: ['Submitted delivery notification only'], model: null, maxSteps: 2,
    requiresApproval: false, allowedTools: ['classify_bounce'],
  },
  {
    id: 'suppression', purpose: 'Prevent unsafe future sends', status: 'planned',
    inputs: ['Hard bounce', 'Unsubscribe', 'Manual block'],
    logic: 'Apply explicit suppression rules and check the list before any send.',
    output: 'Suppression decision and reason.',
    dataAccess: ['Organization-scoped suppression records'], model: null, maxSteps: 6,
    requiresApproval: false, allowedTools: ['check_suppression', 'suppress_contact'],
  },
]);
