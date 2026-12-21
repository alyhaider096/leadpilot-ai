import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export function PUT(request: NextRequest) {
  return forward(request, "/api/provider-keys", "PUT");
}
