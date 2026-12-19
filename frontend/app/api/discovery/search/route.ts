import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export async function POST(request: NextRequest) {
  return forward(request, "/api/discovery/search", "POST", 50000);
}
