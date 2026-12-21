import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export async function GET(request: NextRequest) { return forward(request, "/api/discovery/providers", "GET"); }
