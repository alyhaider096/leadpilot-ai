import { NextResponse } from "next/server";

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Bounce preview requires authentication before production use." },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4000) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const response = await fetch(
      `${process.env.BACKEND_URL ?? "http://127.0.0.1:3100"}/api/bounce-detection/classify`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(5000),
        cache: "no-store",
      },
    );
    return NextResponse.json(await response.json(), { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "The local bounce service is unavailable. Check the NestJS backend." },
      { status: 503 },
    );
  }
}
