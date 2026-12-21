const levels = [
  { id: "VERIFIED", label: "Verified facts" },
  { id: "HYPOTHESIS", label: "Needs verification" },
  { id: "UNKNOWN", label: "Unknown" },
] as const;

export function LeadEvidenceChart({ score, evidence }: {
  score: number | null;
  evidence: { confidence: string }[];
}) {
  return (
    <div className="lead-evidence-chart">
      <div className="lead-chart-label">
        <span>Fit score</span><strong>{score == null ? "Unscored" : score + "/100"}</strong>
      </div>
      {score != null && <progress aria-label="Fit score" className="lead-chart-meter fit" max={100} value={score} />}
      <h3>Evidence quality</h3>
      {evidence.length === 0 && <p>No sources recorded.</p>}
      {evidence.length > 0 && levels.map(({ id, label }) => {
        const count = evidence.filter(item => item.confidence === id).length;
        return (
          <div key={id}>
            <div className="lead-chart-label"><span>{label}</span><strong>{count} / {evidence.length}</strong></div>
            <progress aria-label={label} className={"lead-chart-meter " + id.toLowerCase()} max={evidence.length} value={count} />
          </div>
        );
      })}
    </div>
  );
}
