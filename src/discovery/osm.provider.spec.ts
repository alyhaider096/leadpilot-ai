import { mapOsmElements } from './osm.provider';

describe('OSM discovery normalization', () => {
  const input = { city: 'karachi', category: 'clinic' } as const;
  it('keeps provenance and does not invent an email or qualification', () => {
    const result = mapOsmElements([{ type: 'node', id: 123, tags: { name: 'Sample Clinic', website: 'https://example.org/' } }], input);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ companyName: 'Sample Clinic', website: 'https://example.org/', sourceUrl: 'https://www.openstreetmap.org/node/123' });
    expect(result[0].observation).toContain('does not verify buying intent');
    expect(JSON.stringify(result[0])).not.toMatch(/email/i);
  });
  it('rejects invalid websites, missing names, and duplicate listings', () => {
    const result = mapOsmElements([
      { type: 'node', id: 1, tags: { name: 'Example Dental', website: 'javascript:alert(1)' } },
      { type: 'way', id: 2, tags: { name: 'Example Dental', website: 'javascript:alert(1)' } },
      { type: 'node', id: 3, tags: {} },
    ], { city: 'lahore', category: 'dentist' });
    expect(result).toHaveLength(1);
    expect(result[0].website).toBeNull();
  });
});
