"use client";

import { useEffect, useState } from "react";
import { apiJson } from "@/lib/client-api";

type Match = { name: string; title: string; company: string; emailAvailable: boolean };

export function ApolloContacts({ leadId }: { leadId: string }) {
  const path = "/api/apollo/" + encodeURIComponent(leadId);
  const [available, setAvailable] = useState(false);
  const [result, setResult] = useState<{ matches: Match[]; cached: boolean }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiJson<{ configured: boolean }>(path).then(status => setAvailable(status.configured)).catch(() => setAvailable(false));
  }, [path]);

  async function search() {
    setBusy(true);
    setError("");
    try {
      setResult(await apiJson<{ matches: Match[]; cached: boolean }>(path, { method: "POST" }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Apollo search failed.");
    } finally {
      setBusy(false);
    }
  }

  if (!available) return null;

  return (
    <section className="panel lead-detail-panel lead-flow">
      <h2>Decision-maker lookup</h2>
      <p>Search this company for the buyer roles listed in Settings. Apollo may show partial names. Confirm the person still works there before contacting anyone.</p>
      <button type="button" className="button button-primary" disabled={busy || Boolean(result)} onClick={() => void search()}>{busy ? "Checking Apollo…" : "Find up to 5 matches"}</button>
      {error && <p role="alert">{error}</p>}
      {result && <div aria-live="polite">
        <p>{result.cached ? "Using the recent lookup." : "People Search completed."} No emails were unlocked.</p>
        {result.matches.length > 0 ? <ul>
          {result.matches.map((person, index) => <li key={index}>
            <strong>{person.name}</strong> · {person.title}{person.company ? " · " + person.company : ""}
            {person.emailAvailable ? " · Apollo reports an email on file" : ""}
          </li>)}
        </ul> : <p>No matches for this company and the selected roles.</p>}
      </div>}
    </section>
  );
}
