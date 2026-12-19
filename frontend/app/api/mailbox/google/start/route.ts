import { NextRequest } from "next/server";
import { forward } from "@/lib/proxy-api";

export async function POST(request: NextRequest) { return forward(request, "/api/mailbox/google/start", "POST"); }
