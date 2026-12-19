import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL, sessionToken } from "./session";

export function rejectCrossOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const parsed = origin && URL.canParse(origin) ? new URL(origin) : null;
  if (
    origin &&
    (!parsed ||
      !host ||
      parsed.host !== host ||
      (process.env.NODE_ENV === "production" && parsed.protocol !== "https:"))
  ) {
    return NextResponse.json(
      { error: "Cross-origin request denied." },
      { status: 403 },
    );
  }
  return null;
}

export async function forward(
  request: NextRequest,
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH",
  timeoutMs = 15000,
) {
  if (method !== "GET") {
    const denied = rejectCrossOrigin(request);
    if (denied) return denied;
  }
  const token = await sessionToken();
  if (!token)
    return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  let body: string | undefined;
  if (method !== "GET") {
    body = await request.text();
    if (body.length > 20000)
      return NextResponse.json(
        { error: "Request is too large." },
        { status: 413 },
      );
  }
  try {
    const response = await fetch(`${BACKEND_URL}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { error: "LeadPilot API is unavailable." },
      { status: 503 },
    );
  }
}
