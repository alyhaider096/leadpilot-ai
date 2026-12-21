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
    id: 'orchestrator', purpose: 'Run research, then score the lead using the saved results', status: 'active',
    inputs: ['Business profile', 'Ideal customer profile', 'User objective'],
    logic: 'Run website research, then score fit using the updated evidence. Return results for approval.',
    output: 'Research and qualification results for review.',
    dataAccess: ['Selected lead, business profile and evidence'], model: null, maxSteps: 2,
    requiresApproval: false, allowedTools: ['research_website', 'score_lead'],
  },
  {
    id: 'research', purpose: 'Find map listings and research company websites on request', status: 'active',
    inputs: ['Ideal customer profile', 'Search filters'],
    logic: 'Search connected company sources, inspect shortlisted websites, and label observed facts separately from hypotheses.',
    output: 'Candidate companies with source URLs, observations, and uncertainty.',
    dataAccess: ['Connected company data provider', 'Public company websites'], model: null, maxSteps: 10,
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
    logic: 'Use an approved offer and selected source quote to draft with local Qwen. Allow editable review before sending.',
    output: 'Reviewable email draft, source references, and model-use status.',
    dataAccess: ['Approved lead record', 'Business knowledge'], model: model(0.6), maxSteps: 8,
    requiresApproval: true, allowedTools: ['retrieve_business_knowledge', 'create_email_draft'],
  },
  {
    id: 'conversation', purpose: 'Match Zoho replies, flag opt-outs and prepare responses', status: 'active',
    inputs: ['Matched Zoho reply', 'Workspace reply settings'],
    logic: 'Match the reply to a sent message, suppress opt-outs and draft locally for review. Autopilot can acknowledge clear interest once.',
    output: 'Saved reply and intent, plus a suppression entry for an opt-out.',
    dataAccess: ['Saved lead and matched Zoho replies'], model: model(0.1, 300), maxSteps: 2,
    requiresApproval: true, allowedTools: ['record_reply', 'classify_explicit_opt_out'],
  },
  {
    id: 'meeting', purpose: 'Email a reviewed Google Meet invitation for an agreed time', status: 'active',
    inputs: ['Agreed meeting time', 'Google Meet link', 'Time zone'],
    logic: 'Format the confirmed meeting time and send the supplied link after explicit approval. Calendar availability is not checked.',
    output: 'Invitation preview and Zoho acceptance status.',
    dataAccess: ['Workspace meeting time', 'Approved recipient and connected Zoho mailbox'], model: null, maxSteps: 2,
    requiresApproval: true, allowedTools: ['prepare_meeting_invite', 'send_approved_invite'],
  },
  {
    id: 'crm_intelligence', purpose: 'Show pipeline, contact and meeting totals from saved records', status: 'active',
    inputs: ['Lead events', 'Agent outcomes'],
    logic: 'Compute pipeline and outreach counts from workspace records.',
    output: 'Pipeline counts, replies, recorded meetings and country totals.',
    dataAccess: ['Workspace leads and outreach records'], model: null, maxSteps: 1,
    requiresApproval: false, allowedTools: ['count_workspace_activity'],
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
    id: 'suppression', purpose: 'Block saved opt-outs before sending through Zoho', status: 'active',
    inputs: ['Recorded opt-out', 'Recipient address'],
    logic: 'Apply explicit suppression rules and check the list before any send.',
    output: 'Suppression decision and reason.',
    dataAccess: ['Organization-scoped suppression records'], model: null, maxSteps: 6,
    requiresApproval: false, allowedTools: ['check_suppression', 'suppress_contact'],
  },
]);
