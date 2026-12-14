import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export async function GET(request: NextRequest) {
  const status = request.nextUrl.searchParams.get("status");
  return forward(
    request,
    `/api/leads${status ? `?status=${encodeURIComponent(status)}` : ""}`,
    "GET",
  );
}

export async function POST(request: NextRequest) {
  return forward(request, "/api/leads", "POST");
}
