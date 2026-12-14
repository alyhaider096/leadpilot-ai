import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: Context) {
  const { id } = await context.params;
  return forward(request, `/api/leads/${encodeURIComponent(id)}`, "GET");
}

export async function PATCH(request: NextRequest, context: Context) {
  const { id } = await context.params;
  return forward(request, `/api/leads/${encodeURIComponent(id)}`, "PATCH");
}
