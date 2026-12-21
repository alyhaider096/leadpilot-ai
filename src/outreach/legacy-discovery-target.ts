export function legacyDiscoveryTarget(evidence: { observation: string }[], rationale: string | null) {
  for (const source of evidence) {
    const entry = /^Search target:\s*([^·]{2,120})\s*·\s*([^,\r\n]{2,100}),/.exec(source.observation);
    if (entry) return { targetIndustry: entry[1].trim(), targetGeography: entry[2].trim() };
  }
  const parts = rationale?.split(" / ") ?? [];
  if (parts.length > 2 && ["shortlist", "review", "reject"].includes(parts[2]) && parts[0].length <= 120 && parts[1].length <= 120) {
    return { targetIndustry: parts[0], targetGeography: parts[1] };
  }
  return null;
}
