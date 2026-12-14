import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL, SESSION_COOKIE } from "@/lib/session";
import { rejectCrossOrigin } from "@/lib/proxy-api";

export async function POST(request: NextRequest) {
  const denied = rejectCrossOrigin(request);
  if (denied) return denied;
  const body = await request.text();
  if (body.length > 10000)
    return NextResponse.json(
      { error: "Request is too large." },
      { status: 413 },
    );
  try {
    const upstream = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await upstream.json();
    if (!upstream.ok)
      return NextResponse.json(data, { status: upstream.status });
    const { accessToken, ...account } = data;
    const response = NextResponse.json(account, { status: 201 });
    response.cookies.set(SESSION_COOKIE, accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "LeadPilot API is unavailable." },
      { status: 503 },
    );
  }
}
