import { NextRequest, NextResponse } from "next/server";
import { rejectCrossOrigin } from "@/lib/proxy-api";
import { SESSION_COOKIE } from "@/lib/session";

export async function POST(request: NextRequest) {
  const denied = rejectCrossOrigin(request);
  if (denied) return denied;
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
