import { AGENT_PROFILES, agentProfileSchema } from './agent-profiles';

describe('Agent profiles', () => {
  it('defines unique, valid profiles with accurate active status', () => {
    expect(AGENT_PROFILES).toHaveLength(10);
    expect(new Set(AGENT_PROFILES.map((profile) => profile.id)).size).toBe(10);
    AGENT_PROFILES.forEach((profile) => expect(agentProfileSchema.safeParse(profile).success).toBe(true));
    expect(AGENT_PROFILES.filter((profile) => profile.status === 'active').map((profile) => profile.id)).toEqual(['orchestrator', 'research', 'qualification', 'outreach', 'conversation', 'meeting', 'crm_intelligence', 'email_verification', 'bounce_detection', 'suppression']);
  });

  it('requires review for planned external communication agents', () => {
    for (const id of ['outreach', 'conversation', 'meeting']) {
      expect(AGENT_PROFILES.find((profile) => profile.id === id)?.requiresApproval).toBe(true);
    }
  });
});
