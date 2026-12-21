import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export function GET(request: NextRequest) {
  return forward(request, "/api/apollo/status", "GET");
}
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return forward(request, "/api/apollo/leads/" + encodeURIComponent(id), "POST", 15000);
}
