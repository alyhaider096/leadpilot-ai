import { DiscoveryService } from "./discovery.service";
import type { DiscoveryCandidate } from "./osm.provider";

describe("Map-first discovery", () => {
  const input = { city: "Islamabad", country: "Pakistan", industry: "Gyms" };
  const candidate: DiscoveryCandidate = {
    providerId: "node/123", sourceUrl: "https://www.openstreetmap.org/node/123",
    companyName: "Bright Example Gym", website: "https://example.com/", city: "Islamabad", category: "Gym",
    observation: "The map lists a gym in the requested city.", phone: null, address: null, coordinates: null,
  };
  const setup = (title: string) => {
    const osm = { searchLocal: jest.fn().mockResolvedValue([candidate]) };
    const tavily = { research: jest.fn().mockResolvedValue({ credits: 1, observations: [{
      sourceUrl: "https://example.com/about", title, observation: "We offer private fitness coaching.",
    }] }) };
    const keys = { resolve: jest.fn().mockResolvedValue({ apiKey: "test" }) };
    const leads = { findExisting: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ lead: { id: "lead-123" } }) };
    const service = new DiscoveryService(osm as never, tavily as never, keys as never, leads as never);
    return { service, tavily, leads };
  };

  it("finds a public listing without spending Tavily credits", async () => {
    const { service, tavily, leads } = setup(candidate.companyName);
    const result = await service.searchLocal("org", input);
    expect(result.candidates[0]).toMatchObject({ fitScore: 50, phone: null });
    expect(tavily.research).not.toHaveBeenCalled();
    expect(leads.create).not.toHaveBeenCalled();
  });

  it("adds a corroborated listing once to the same workspace with its two sources", async () => {
    const { service, tavily, leads } = setup(candidate.companyName);
    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(tavily.research).toHaveBeenCalledTimes(1);
    expect(leads.create).toHaveBeenCalledWith("org", expect.objectContaining({ sourceUrl: candidate.sourceUrl, excerpts: [expect.objectContaining({ sourceUrl: "https://example.com/about" })] }), expect.objectContaining({ score: 70 }));
    expect(result.candidates[0]).toMatchObject({ fitScore: 70, leadId: "lead-123" });
  });

  it("keeps unrelated website results out of automatic CRM saves", async () => {
    const { service, leads } = setup("Software for gyms");
    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(result.candidates[0].fitScore).toBe(50);
    expect(leads.create).not.toHaveBeenCalled();
  });
});
