import type { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export function POST(request: NextRequest) {
  return forward(request, "/api/mailbox/replies/sync", "POST", 175000);
}
