# Lead discovery decision flow

This is the next module design. The current app scores companies supplied by a user; it does not search for them. The orchestrator should coordinate a bounded LangGraph workflow in the existing TypeScript backend. Its model can explain a plan, but code must decide which tools may run and when the workflow stops.

## Inputs and result

The user enters an ideal customer profile: industry, location, company size range, buyer title, product or service, exclusion keywords, and desired number of leads. A run returns candidate companies with source links, observed facts, unknown facts, a fit score, and a reason for shortlist, review, or rejection. A company name alone is not a contact lead; contact identity and email need their own sourced, authorized enrichment step.

## Graph

```text
validate ICP
    -> build search queries
    -> search a configured business source
    -> normalize and deduplicate companies
    -> collect source evidence
    -> qualify each candidate
    -> rank and show review queue
    -> stop
```

1. **Validate ICP:** require industry and geography; reject impossible size ranges and set a per-run budget.
2. **Build queries:** use bounded templates such as `accounting firms in Manchester`; store each query. The local model may suggest synonyms, but a validator removes unsupported locations and extra scope.
3. **Search source:** a backend provider adapter calls the selected API. Start with one provider and a small cap, such as three queries and 30 returned companies. Record provider IDs, query, retrieval time, and source URL. Do not invent results when an API fails.
4. **Normalize and deduplicate:** canonicalize company names and websites; use provider IDs and domain matches before fuzzy name matching. Keep a review path for uncertain merges.
5. **Collect evidence:** distinguish `OBSERVED`, `INFERRED`, and `UNKNOWN`. A provider result can establish a business name and location; a buyer title or employee count must have its own evidence. A claimed source URL is not verification until its content has been checked.
6. **Qualify:** apply the existing weighted score. Require industry, geography, and verified evidence before shortlisting; route missing or conflicting facts to review. The local Qwen model writes a short explanation from the structured facts and cannot change the numeric score.
7. **Review:** show the source of each fact and let the user approve, reject, or correct the candidate. No email is sent in this graph.

The graph state should contain `runId`, `icp`, `queries`, `providerResults`, `candidates`, `evidence`, `scores`, `errors`, `budget`, and `approvalStatus`. Conditional edges should stop on missing credentials, exceeded budgets, provider errors, or no results. Persist checkpoints and company records only after authentication and tenant ownership are implemented.

## First data provider

Google Places Text Search (New) can search for location-based businesses using a text query. It requires an API key and a field mask, and requested fields affect billing; `websiteUri` is a higher-tier field. Its terms also govern storage and display of returned data. This makes it a possible provider for local business discovery, not a substitute for checking lead fit or finding a verified decision maker. See [Text Search documentation](https://developers.google.com/maps/documentation/places/web-service/text-search).

For a UK-focused pilot, Companies House offers an official [company search endpoint](https://developer-specs.company-information.service.gov.uk/companies-house-public-data-api/reference/search/search-companies) with [API-key setup](https://developer.company-information.service.gov.uk/get-started/). It can establish company registration facts but does not by itself supply the complete buyer, website, or contact evidence required for outreach. Implement provider adapters so the rest of the graph is independent of the first source.

## Improving decisions

- Keep hard requirements separate from weighted preferences. An industry or geography mismatch must not become a shortlist merely because other points are high.
- Treat missing data as unknown, and surface it for review. Never convert missing data into a model guess.
- Store the exact evidence used for each score and a version of the scoring rules so results can be explained later.
- Compare approved versus rejected leads to measure shortlist precision, source coverage, duplicate rate, and time per lead. Adjust weights and thresholds from this feedback rather than changing the model first.
- Limit the local model to extraction, short summaries, and query suggestions with JSON Schema output and Zod validation. Give each graph node a fixed tool and step budget.

The installed `qwen3:4b-instruct` is a shared 4-billion-parameter language model for these bounded language tasks. `nomic-embed-text` can later retrieve relevant business knowledge; it does not search the web or decide lead fit. LangGraph.js supports [state graphs and conditional edges](https://langchain-ai.github.io/langgraphjs/reference/classes/langgraph.StateGraph.html), while Ollama supports [JSON-schema structured output](https://ollama.com/blog/structured-outputs). The current email-verification graph demonstrates the framework; the discovery graph above remains to be implemented.
