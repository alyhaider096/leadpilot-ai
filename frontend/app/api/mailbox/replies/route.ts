import type { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export function GET(request: NextRequest) {
  return forward(request, "/api/mailbox/replies", "GET", 10000);
}
