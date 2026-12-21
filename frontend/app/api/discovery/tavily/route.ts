import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export function POST(request: NextRequest) {
  return forward(request, "/api/discovery/tavily", "POST", 20000);
}
