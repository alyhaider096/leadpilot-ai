import { buildLocalQuery, mapOsmElements, OsmProvider } from './osm.provider';

describe('OSM discovery normalization', () => {
  const input = { city: 'karachi', category: 'clinic' } as const;
  it('keeps provenance and does not invent an email or qualification', () => {
    const result = mapOsmElements([{ type: 'node', id: 123, tags: { name: 'Sample Clinic', website: 'https://example.org/' } }], input);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ companyName: 'Sample Clinic', website: 'https://example.org/', sourceUrl: 'https://www.openstreetmap.org/node/123' });
    expect(result[0].observation).toContain('does not verify buying intent');
    expect(result[0].email).toBeNull();
  });
  it('returns only an email actually listed on the map', () => {
    const result = mapOsmElements([{ type: 'node', id: 5, tags: { name: 'Example Clinic', 'contact:email': 'info@example.org' } }], input);
    expect(result[0].email).toBe('info@example.org');
    expect(result[0].observation).toContain('info@example.org');
    expect(mapOsmElements([{ type: 'node', id: 6, tags: { name: 'Other Clinic', email: 'not-an-email' } }], input)[0].email).toBeNull();
  });
  it('rejects invalid websites, missing names, and duplicate listings', () => {
    const result = mapOsmElements([
      { type: 'node', id: 1, tags: { name: 'Example Dental', website: 'javascript:alert(1)' } },
      { type: 'way', id: 2, tags: { name: 'Example Dental', website: 'javascript:alert(1)' } },
      { type: 'node', id: 3, tags: {} },
      { type: 'node', id: 4, tags: { name: 'Dentist' } },
    ], { city: 'lahore', category: 'dentist' });
    expect(result).toHaveLength(1);
    expect(result[0].website).toBeNull();
  });
});

it("searches Islamabad for named construction businesses", () => {
  const { query, target } = buildLocalQuery({ industry: "Construction companies", city: "Islamabad", country: "Pakistan" });
  expect(target.category).toBe("Construction business");
  expect(query).toContain('nwr(33.59,72.91,33.79,73.23)["office"="construction_company"]["name"]');
  expect(query).toContain('["office"="company"]["company"="construction"]["name"]');
  expect(query).toContain('["craft"="builder"]["name"]');
});

it("bounds Islamabad gym searches to facility tags and rejects invalid location input", () => {
  const input = { city: "Islamabad", country: "Pakistan", industry: "Gyms" };
  const { query } = buildLocalQuery(input);
  expect(query).toContain("nwr(33.59,72.91,33.79,73.23)");
  expect(query).toContain('["leisure"="fitness_centre"]');
  expect(query).toContain("out center 30");
  expect(() => buildLocalQuery({ ...input, city: 'Islamabad"];out;' })).toThrow();
});

it("keeps public-facing gyms and skips institutional and restricted listings", async () => {
  const fetch = jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ elements: [
    { type: "node", id: 1, tags: { name: "Campus University Gym", leisure: "fitness_centre" } },
    { type: "node", id: 2, tags: { name: "Members Only Annex", access: "private" } },
    { type: "node", id: 3, tags: { name: "Army swimming pool" } },
    { type: "node", id: 4, tags: { name: "Example Fitness", "contact:phone": "+92 51 1234567" } },
  ] })));
  try {
    const result = await new OsmProvider().searchLocal({ industry: "Gyms", city: "Islamabad", country: "Pakistan" });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ companyName: "Example Fitness", phone: "+92 51 1234567", website: null });
  } finally { fetch.mockRestore(); }
});

it("uses a bounded search for Rawalpindi dentists even when the optional region is misspelled", () => {
  const { query } = buildLocalQuery({ industry: "Dental clinics", city: "Rawalpindi", country: "Pakistan", region: "pujab rawalpindi" });
  expect(query).toContain('nwr(33.51,72.96,33.66,73.17)["amenity"="dentist"]["name"]');
  expect(query).not.toContain("area.country");
});
