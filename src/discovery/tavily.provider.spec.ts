import { mapTavilyResults, publicDomain } from './tavily.provider';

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
