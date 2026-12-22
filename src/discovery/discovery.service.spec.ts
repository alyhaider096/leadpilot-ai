import { DiscoveryService, sourceCoverage } from "./discovery.service";
import { BadRequestException, ServiceUnavailableException } from "@nestjs/common";
import { LeadsService } from "../leads/leads.service";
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
    const tavily = { findCompanies: jest.fn(), research: jest.fn().mockResolvedValue({ credits: 1, observations: [{
      sourceUrl: "https://example.com/about", title, observation: "We offer private fitness coaching.",
    }] }) };
    const keys = { resolve: jest.fn().mockResolvedValue({ apiKey: "test" }) };
    const leads = { findExisting: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({ lead: { id: "lead-123" } }) };
    const service = new DiscoveryService(osm as never, tavily as never, keys as never, leads as never);
    return { service, osm, tavily, leads };
  };

  it("finds a public listing without spending Tavily credits", async () => {
    const { service, tavily, leads } = setup(candidate.companyName);
    const result = await service.searchLocal("org", input);
    expect(result.candidates[0]).toMatchObject({ coverageScore: 60, phone: null });
    expect(tavily.research).not.toHaveBeenCalled();
    expect(leads.create).not.toHaveBeenCalled();
  });

  it("uses web search once when combined discovery has no map listings and leaves results for review", async () => {
    const { service, osm, tavily, leads } = setup(candidate.companyName);
    osm.searchLocal.mockResolvedValue([]);
    tavily.findCompanies.mockResolvedValue({ provider: "Tavily Search", candidates: [candidate], note: "Inspect the source." });
    const result = await service.searchLocal("org", { ...input, researchListing: true, autoReview: true });
    expect(result).toMatchObject({ provider: "Tavily Search", candidates: [candidate] });
    expect(tavily.findCompanies).toHaveBeenCalledTimes(1);
    expect(tavily.research).not.toHaveBeenCalled();
    expect(leads.create).not.toHaveBeenCalled();
  });

  it("falls back on an Overpass outage only in combined mode", async () => {
    const { service, osm, tavily, leads } = setup(candidate.companyName);
    osm.searchLocal.mockRejectedValue(new ServiceUnavailableException("Overpass unavailable"));
    tavily.findCompanies.mockResolvedValue({ provider: "Tavily Search", candidates: [candidate], note: "Inspect the source." });
    await expect(service.searchLocal("org", { ...input, researchListing: true })).resolves.toMatchObject({
      provider: "Tavily Search", note: expect.stringContaining("OpenStreetMap did not respond"),
    });
    await expect(service.searchLocal("other", input)).rejects.toThrow("Overpass unavailable");
    expect(tavily.findCompanies).toHaveBeenCalledTimes(1);
    expect(leads.create).not.toHaveBeenCalled();
  });

  it("adds a corroborated listing once to the same workspace with its two sources", async () => {
    const { service, tavily, leads } = setup(candidate.companyName);
    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(tavily.research).toHaveBeenCalledTimes(1);
    expect(leads.create).toHaveBeenCalledWith("org", expect.objectContaining({ sourceUrl: candidate.sourceUrl, excerpts: [expect.objectContaining({ sourceUrl: "https://example.com/about" })] }), expect.objectContaining({ score: 70 }));
    expect(result.candidates[0]).toMatchObject({ coverageScore: 80, leadId: "lead-123" });
  });

  it("saves a corroborated listing with a full Advanced Tavily excerpt", async () => {
    const { service, tavily, leads } = setup(candidate.companyName);
    const observation = ("Published menu and opening hours. ").repeat(80).slice(0, 2600).trim();
    tavily.research.mockResolvedValue({ credits: 2, observations: [
      { sourceUrl: "https://example.com/about", title: candidate.companyName, observation },
    ] });
    const create = jest.fn().mockResolvedValue({ id: "lead-123" });
    const leadService = new LeadsService({ lead: { findFirst: jest.fn().mockResolvedValue(null), create } } as never);
    leads.create.mockImplementation(leadService.create.bind(leadService));

    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(result.candidates[0]).toMatchObject({ leadId: "lead-123" });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        evidence: { create: expect.arrayContaining([
          { url: "https://example.com/about", observation, confidence: "HYPOTHESIS" },
        ]) },
      }),
    }));
  });

  it("returns the researched candidates when the optional CRM save fails", async () => {
    const { service, leads } = setup(candidate.companyName);
    leads.create.mockRejectedValue(new BadRequestException("Invalid research excerpts."));
    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(result.note).toContain("could not be saved automatically");
    expect(result.candidates).toEqual([expect.objectContaining({ providerId: candidate.providerId })]);
    expect(result.candidates[0]).not.toHaveProperty("leadId");
  });

  it("keeps unrelated website results out of automatic CRM saves", async () => {
    const { service, leads } = setup("Software for gyms");
    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(result.candidates[0]).toMatchObject({ coverageScore: 60 });
    expect(leads.create).not.toHaveBeenCalled();
  });

  it("shows source detail differences without claiming a buying need", () => {
    expect(sourceCoverage({ ...candidate, website: null }).coverageScore).toBe(50);
    expect(sourceCoverage({ ...candidate, phone: "123", address: "1 Example St" }).coverageScore).toBe(80);
    expect(sourceCoverage({ ...candidate, phone: "123", address: "1 Example St" }, true).coverageScore).toBe(100);
  });

  it("never auto-saves an uncorroborated listing even with a high completeness score", async () => {
    const { service, leads } = setup("Unrelated page");
    (service as any).osm.searchLocal.mockResolvedValue([{ ...candidate, address: "1 Example St", phone: "123" }]);
    const result = await service.searchLocal("org", { ...input, autoReview: true });
    expect(result.candidates[0]).toMatchObject({ coverageScore: 80 });
    expect(leads.create).not.toHaveBeenCalled();
  });
});
