import { extractPossibleContacts, mapNameResearchResults, mapTavilyResults, publicDomain } from './tavily.provider';

describe('Tavily website research boundaries', () => {
  it('rejects local or IP hosts before a provider request', () => {
    expect(() => publicDomain('http://localhost:3000')).toThrow();
    expect(() => publicDomain('http://127.0.0.1')).toThrow();
    expect(publicDomain('https://www.example.com/about')).toBe('example.com');
  });
  it('keeps only cited pages from the requested company domain', () => {
    const observations = mapTavilyResults({ results: [
      { url: 'https://example.com/services', title: 'Services', content: 'Public service description' },
      { url: 'https://other.example/services', title: 'Wrong company', content: 'Unrelated' },
      { url: 'http://example.com/insecure', title: 'HTTP page', content: 'Insecure' },
    ] }, 'example.com');
    expect(observations).toEqual([{ sourceUrl: 'https://example.com/services', title: 'Services', observation: 'Public service description', confidence: 'HYPOTHESIS' }]);
  });
});

describe('Name-based research', () => {
  it('returns only public snippets mentioning the company and location, marked for review', () => {
    const results = mapNameResearchResults({ results: [
      { url: 'https://directory.example/1', title: 'Harbour Cafe', content: 'Harbour Cafe in Glasgow. Contact hello@harbour.example.' },
      { url: 'https://directory.example/2', title: 'Harbour Cafe', content: 'Harbour Cafe in London.' },
      { url: 'https://directory.example/3', title: 'Another Cafe', content: 'A cafe in Glasgow.' },
      { url: 'http://localhost/1', title: 'Harbour Cafe Glasgow', content: 'Harbour Cafe in Glasgow.' },
    ] }, 'Harbour Cafe', 'Glasgow');
    expect(results).toHaveLength(1);
    expect(results[0]).toMatchObject({ sourceUrl: 'https://directory.example/1', confidence: 'HYPOTHESIS' });
    expect(results[0].observation).toContain('hello@harbour.example');
  });
  it('extracts contact candidates from cited snippets without inventing values', () => {
    expect(extractPossibleContacts([{ sourceUrl: 'https://example.org', observation: 'Call +44 141 555 1212 or email info@example.org.' }])).toEqual({
      contacts: [{ email: 'info@example.org', sourceUrl: 'https://example.org' }],
      phones: [{ phone: '+44 141 555 1212', sourceUrl: 'https://example.org' }],
    });
    expect(extractPossibleContacts([{ sourceUrl: 'https://example.org', observation: 'Founded in 2023. No contacts listed.' }])).toEqual({ contacts: [], phones: [] });
  });
  it('ignores parking contacts and rejects emails on unrelated domains in official-site mode', () => {
    const sourceUrl = 'https://example.org/contact';
    const observation = 'Phone: 0141 334 5566. Email: reception@ example.org. Email: other@parking.example. Parking near Cadogan Square. Phone: 0141 276 1830.';
    const result = extractPossibleContacts([{ sourceUrl, observation }], 'example.org');
    expect(result.contacts).toEqual([{ email: 'reception@example.org', sourceUrl }]);
    expect(result.phones).toEqual([{ phone: '0141 334 5566', sourceUrl }]);
  });
});
