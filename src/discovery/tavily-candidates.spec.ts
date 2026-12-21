import { discoveryCandidates } from './tavily-candidates';

const market = { industry:'Dental clinics', city:'Manchester', region:'Greater Manchester', country:'United Kingdom' };
describe('Tavily company candidates', () => {
  it('keeps the best cited page per domain and excludes a New Hampshire match', () => {
    const items=discoveryCandidates([
      {url:'https://example.uk/', title:'Example Dental',content:'Our dental professionals provide dental care.'},
      {url:'https://example.uk/contact',title:'Contact | Example Dental',content:'Find Example Dental in Manchester, United Kingdom.'},
      {url:'https://example.com/',title:'Manchester NH Dentist',content:'Our practice is located in Manchester, New Hampshire.'},
    ],market);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({sourceUrl:'https://example.uk/contact',locationStatus:'supported'});
  });
  it('queues ambiguous location and drops directory pages', () => {
    const items=discoveryCandidates([
      {url:'https://example.com/', title:'Example Dental',content:'Quality dentistry in Manchester for all the family.'},
      {url:'https://www.yelp.com/search',title:'Best dental clinics',content:'Manchester, United Kingdom. Top dental clinics.'},
    ],market);
    expect(items).toHaveLength(1);
    expect(items[0].locationStatus).toBe('review');
  });
});
