import { BadRequestException } from '@nestjs/common';
import { OutreachService } from './outreach.service';

describe('OutreachService', () => {
  const approved = { id: 'lead-1', companyName: 'Example Clinic', status: 'APPROVED', evidence: [{ url: 'https://example.org/', confidence: 'VERIFIED', observation: 'Public website lists online booking.' }] };
  const business = { companyName: 'Agenryx Lab', description: 'Agenryx Lab builds AI reception and connected business workflows.', website: 'https://www.agenryxlab.com/', targetIndustries: ['Healthcare'] };
  const prisma = { lead: { findFirst: jest.fn() }, businessProfile: { findUnique: jest.fn() } };
  const model = { generateJson: jest.fn() };
  const service = new OutreachService(prisma as never, model as never);
  beforeEach(() => { jest.clearAllMocks(); prisma.lead.findFirst.mockResolvedValue(approved); prisma.businessProfile.findUnique.mockResolvedValue(business); model.generateJson.mockRejectedValue(new Error('Ollama offline')); });

  it('isolates lead lookup to the organization and leaves recipient and sending unavailable', async () => {
    const result = await service.draft('org-1', 'lead-1');
    expect(prisma.lead.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'lead-1', organizationId: 'org-1' } }));
    expect(result.recipient).toBeNull();
    expect(result.sendAvailable).toBe(false);
    expect(result.model.used).toBe(false);
    expect(result.sources).toEqual(expect.arrayContaining([expect.objectContaining({ url: 'https://example.org/' })]));
  });
  it('blocks drafts before approval', async () => {
    prisma.lead.findFirst.mockResolvedValue({ ...approved, status: 'DISCOVERED' });
    await expect(service.draft('org-1', 'lead-1')).rejects.toBeInstanceOf(BadRequestException);
    expect(model.generateJson).not.toHaveBeenCalled();
  });
  it('uses the model only to choose a bounded focus', async () => {
    model.generateJson.mockResolvedValue({ focus: 'qualification' });
    const result = await service.draft('org-1', 'lead-1');
    expect(result.focus).toBe('qualification');
    expect(result.model.used).toBe(true);
    expect(result.body).toContain('how your team qualifies enquiries');
  });
});
