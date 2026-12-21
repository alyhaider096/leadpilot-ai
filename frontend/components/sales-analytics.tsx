import world from "@svg-maps/world";

export type SalesAnalyticsData = {
  countries: { name: string; count: number }[];
  drafts: number;
  accepted: number;
  replies: number;
  meetings: number;
};

type Country = { id: string; name: string; path: string };
const map = world as { viewBox: string; locations: Country[] };
const palette = ["#60d8b3", "#bba2ff", "#fbd081", "#77cafa", "#ffa4be", "#b9e787", "#e4a1f2", "#f8a889"];
const formatCountry = new Intl.DisplayNames(["en"], { type: "region" });
const normalize = (name: string) => name.trim().toLowerCase();
const countriesByName = new Map<string, string>();
for (const country of map.locations) {
  const code = country.id.toUpperCase();
  countriesByName.set(normalize(country.name), country.id);
  if (/^[A-Z]{2}$/.test(code)) {
    countriesByName.set(normalize(formatCountry.of(code) ?? code), country.id);
    countriesByName.set(normalize(code), country.id);
  }
}
countriesByName.set("usa", "us");
countriesByName.set("uk", "gb");

export function SalesAnalytics({ data, counts }: {
  data: SalesAnalyticsData;
  counts: { total: number; discovered: number; qualified: number; approved: number; contacted: number; rejected: number };
}) {
  const countries = [...data.countries].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const byCountry = new Map<string, { count: number; color: string }>();
  const places = countries.map(({ name, count }) => {
    const code = countriesByName.get(normalize(name));
    const previous = code ? byCountry.get(code) : undefined;
    const color = previous?.color ?? palette[byCountry.size % palette.length];
    if (code) byCountry.set(code, { count: (previous?.count ?? 0) + count, color });
    return { name, count, color, mapped: Boolean(code) };
  });
  const unknown = Math.max(0, counts.total - countries.reduce((sum, entry) => sum + entry.count, 0));
  const stages = [
    { label: "To review", count: counts.discovered, color: "#77cafa" },
    { label: "Qualified", count: counts.qualified, color: "#bba2ff" },
    { label: "Approved", count: counts.approved, color: "#fbd081" },
    { label: "Contacted", count: counts.contacted, color: "#60d8b3" },
    { label: "Rejected", count: counts.rejected, color: "#ffa4be" },
  ];
  const max = Math.max(1, ...stages.map(stage => stage.count));
  return (
    <section className="sales-analytics" aria-label="Sales analytics">
      <div className="sales-analytics-grid">
        <article className="panel sales-analytics-panel">
          <h2>Leads by country</h2>
          <p>Countries recorded at source review</p>
          <svg className="sales-map" role="img" aria-label="World map of recorded lead countries" viewBox={map.viewBox}>
            {map.locations.map(country => {
              const entry = byCountry.get(country.id);
              return <path key={country.id} d={country.path} fill={entry?.color ?? "#333444"} stroke="#181821" strokeWidth=".65">
                {entry && <title>{country.name}: {entry.count}</title>}
              </path>;
            })}
          </svg>
          <ul className="sales-country-list">
            {places.map(place => <li key={place.name}><i style={{ background: place.mapped ? place.color : "#858597" }} /><span>{place.name}{place.mapped ? "" : " (unmapped)"}</span><strong>{place.count}</strong></li>)}
            {unknown > 0 && <li><i style={{ background: "#858597" }} /><span>Country unrecorded</span><strong>{unknown}</strong></li>}
          </ul>
          {!places.length && <p>Save a lead from a web search with a reviewed location to color its country.</p>}
          <small>World geometry by <a href="https://github.com/VictorCazanave/svg-maps/tree/master/packages/world">SVG Maps</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>
        </article>
        <article className="panel sales-analytics-panel">
          <h2>Pipeline by stage</h2>
          <p>Current status of each company</p>
          <ul className="sales-stages">
            {stages.map(stage => <li key={stage.label}><div><span>{stage.label}</span><strong>{stage.count}</strong></div><div className="sales-stage-track" aria-hidden="true"><i style={{ width: (stage.count / max) * 100 + "%", background: stage.color }} /></div></li>)}
          </ul>
          <dl className="sales-outcomes">
            <div><dt>Drafts saved</dt><dd>{data.drafts}</dd></div>
            <div><dt>Zoho accepted</dt><dd>{data.accepted}</dd></div>
            <div><dt>Replies recorded</dt><dd>{data.replies}</dd></div>
            <div><dt>Meetings recorded</dt><dd>{data.meetings}</dd></div>
          </dl>
        </article>
      </div>
    </section>
  );
}