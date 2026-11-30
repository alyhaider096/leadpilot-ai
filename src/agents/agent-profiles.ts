import { z } from 'zod';

const modelParametersSchema = z.object({
  provider: z.literal('ollama'),
  name: z.string().min(1),
  parameterCountB: z.number().positive(),
  temperature: z.number().min(0).max(2),
  topP: z.number().gt(0).lte(1),
  numCtx: z.number().int().min(1024).max(32768),
});

export const agentProfileSchema = z.object({
  id: z.string().min(1),
  purpose: z.string().min(1),
  status: z.enum(['active', 'planned']),
  model: modelParametersSchema.nullable(),
  maxSteps: z.number().int().min(1).max(20),
  requiresApproval: z.boolean(),
  allowedTools: z.array(z.string().min(1)),
});

export type AgentProfile = z.infer<typeof agentProfileSchema>;

const model = (temperature: number) => ({
  provider: 'ollama' as const,
  name: 'qwen3:4b-instruct',
  parameterCountB: 4,
  temperature,
  topP: 0.8,
  numCtx: 4096,
});

// Planned profiles declare boundaries and starting parameters. They do not
// imply the corresponding tools or model runtime are already implemented.
export const AGENT_PROFILES = z.array(agentProfileSchema).parse([
  { id: 'orchestrator', purpose: 'Plan and coordinate agent tasks', status: 'planned', model: model(0.2), maxSteps: 10, requiresApproval: false, allowedTools: ['create_task', 'delegate_task', 'check_task_status'] },
  { id: 'research', purpose: 'Find and research prospects', status: 'planned', model: model(0.2), maxSteps: 10, requiresApproval: false, allowedTools: ['search_companies', 'research_website'] },
  { id: 'qualification', purpose: 'Score prospect fit', status: 'planned', model: model(0.1), maxSteps: 6, requiresApproval: false, allowedTools: ['score_lead', 'check_ideal_customer_profile'] },
  { id: 'outreach', purpose: 'Draft personalized email', status: 'planned', model: model(0.6), maxSteps: 8, requiresApproval: true, allowedTools: ['retrieve_business_knowledge', 'create_email_draft'] },
  { id: 'conversation', purpose: 'Classify replies and prepare follow-ups', status: 'planned', model: model(0.3), maxSteps: 8, requiresApproval: true, allowedTools: ['read_email_thread', 'classify_reply', 'draft_response'] },
  { id: 'meeting', purpose: 'Propose meeting times', status: 'planned', model: model(0.1), maxSteps: 6, requiresApproval: true, allowedTools: ['check_calendar_availability', 'propose_times'] },
  { id: 'crm_intelligence', purpose: 'Update CRM and summarize activity', status: 'planned', model: model(0.2), maxSteps: 8, requiresApproval: false, allowedTools: ['update_lead', 'add_activity', 'generate_report'] },
  { id: 'email_verification', purpose: 'Check syntax and recipient MX records', status: 'active', model: null, maxSteps: 2, requiresApproval: false, allowedTools: ['validate_email_syntax', 'check_mx_records'] },
  { id: 'bounce_detection', purpose: 'Classify delivery failures', status: 'planned', model: model(0), maxSteps: 6, requiresApproval: false, allowedTools: ['parse_provider_event', 'classify_bounce'] },
  { id: 'suppression', purpose: 'Prevent unsafe future sends', status: 'planned', model: null, maxSteps: 6, requiresApproval: false, allowedTools: ['check_suppression', 'suppress_contact'] },
]);
