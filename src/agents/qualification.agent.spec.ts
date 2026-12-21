import { evaluateQualification, QualificationAgent, QualificationInput } from './qualification.agent';
import { LocalModelService } from './local-model.service';

const sample: QualificationInput = {
  idealCustomer: {
    targetIndustries: ['Accounting'],
    targetGeographies: ['United Kingdom'],
    employeeMin: 10,
    employeeMax: 50,
    decisionMakerTitles: ['Founder'],
  },
  candidate: {
    companyName: 'Example Accounting',
    industry: 'Accounting',
    geography: 'United Kingdom',
    employeeCount: 25,
    decisionMakerTitle: 'Founder & CEO',
    evidence: [{
      sourceUrl: 'https://example.com/about',
      observation: 'The company offers accounting services in United Kingdom, has 25 employees, and the Founder & CEO is Alex.',
      confidence: 'VERIFIED',
    }],
  },
};

describe('QualificationAgent', () => {
  const localModel = {
    generateJson: jest.fn().mockResolvedValue({
      summary: 'The supplied facts match the target.',
      fitReasons: ['Industry and geography match.'],
      risks: [],
    }),
  } as unknown as LocalModelService;
  const agent = new QualificationAgent(localModel);

  beforeEach(() => jest.clearAllMocks());

  it('shortlists a candidate only when fit and verified evidence are present', async () => {
    const result = await agent.run(sample);
    expect(result.score).toBe(100);
    expect(result.decision).toBe('shortlist');
    expect(result.model.used).toBe(true);
    expect(result.sources).toEqual([{ sourceUrl: 'https://example.com/about', confidence: 'VERIFIED' }]);
  });

  it('requires review for a mismatched geography even when the score is high', async () => {
    const result = await agent.run({
      ...sample,
      candidate: { ...sample.candidate, geography: 'Canada' },
    });
    expect(result.score).toBe(65);
    expect(result.decision).toBe('review');
    expect(result.signals.geography).toBe(false);
  });

  it('does not shortlist an unverified claim and keeps the rules result if Ollama fails', async () => {
    jest.spyOn(localModel, 'generateJson').mockRejectedValueOnce(new Error('offline'));
    const result = await agent.run({
      ...sample,
      candidate: {
        ...sample.candidate,
        evidence: [{ ...sample.candidate.evidence[0], confidence: 'HYPOTHESIS' }],
      },
    });
    expect(result.score).toBe(0);
    expect(result.inputMatch).toBe(100);
    expect(result.evidenceCoverage).toEqual({ verified: 0, total: 1 });
    expect(result.decision).toBe('review');
    expect(result.model.used).toBe(false);
    expect(result.missingFacts).toContain('verified evidence');
    expect(result.breakdown.every(item => item.earned === 0)).toBe(true);
  });
});

it("does not lend unrelated reviewed evidence to industry and geography", () => {
  const result = evaluateQualification({ ...sample, candidate: { ...sample.candidate, employeeCount: undefined,
    decisionMakerTitle: undefined, evidence: [{ sourceUrl: "https://example.com/team", observation: "The business sponsors a community event.", confidence: "VERIFIED" }] } });
  expect(result.score).toBe(0);
  expect(result.decision).toBe("review");
  expect(result.breakdown.every(item => item.earned === 0)).toBe(true);
});
