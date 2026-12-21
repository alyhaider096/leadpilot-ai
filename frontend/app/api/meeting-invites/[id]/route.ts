import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, "/api/meeting-invites/" + encodeURIComponent(id), "GET");
}
export async function POST(request: NextRequest, { params }: Context) {
  const { id } = await params;
  return forward(request, "/api/meeting-invites/" + encodeURIComponent(id), "POST", 40000);
}
