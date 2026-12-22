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

it('accepts treating practices and excludes agencies targeting the same market', () => {
  const results = discoveryCandidates([
    {url:'https://agency.example.uk/clinics',title:'Glasgow Healthcare Marketing Agency',content:'We help private clinics in Glasgow get booked appointments.'},
    {url:'https://agency-two.example.uk/for/gps',title:'GP surgery websites in Glasgow',content:'Website design for doctors. Dedicated online booking for healthcare clients in Glasgow.'},
    {url:'https://practice.example.uk/contact',title:'Private GP Glasgow',content:'Our Glasgow clinic sees patients in Scotland. Call us to book an appointment.'},
  ],{industry:'Healthcare',city:'Glasgow',region:'Scotland',country:'United Kingdom'});
  expect(results).toHaveLength(1);
  expect(results[0]).toMatchObject({providerId:'practice.example.uk',locationStatus:'supported',fitSignal:expect.stringContaining('Phone contact')});
});

it('excludes healthcare reviews and contact listings from company discovery', () => {
  const results = discoveryCandidates([
    { url: 'https://reviews.example.uk/clinic', title: 'Smile Stylist Dental Clinics, Manchester: Reviews and contact', content: 'Dental clinic in Manchester, United Kingdom.' },
    { url: 'https://practice.example.uk/contact', title: 'Contact | Manchester Dental Practice', content: 'Our dental practice treats patients in Manchester, United Kingdom.' },
  ], market);

  expect(results.map((result) => result.providerId)).toEqual(['practice.example.uk']);
});
