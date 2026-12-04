import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Agent preview requires authentication before production use." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 10000) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const response = await fetch(
      `${process.env.BACKEND_URL ?? "http://127.0.0.1:3100"}/api/agents/qualify`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(100000),
        cache: "no-store",
      },
    );
    return NextResponse.json(await response.json(), { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "The local agent service is unavailable. Check NestJS and Ollama." },
      { status: 503 },
    );
  }
}
