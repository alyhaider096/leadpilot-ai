import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "leadpilot_session";
export const BACKEND_URL = process.env.BACKEND_URL ?? "http://127.0.0.1:3100";

export async function sessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function requireSession() {
  const token = await sessionToken();
  if (!token) redirect("/login");
  let response: Response;
  try {
    response = await fetch(`${BACKEND_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "The LeadPilot API is unavailable. Start the backend on port 3100.",
    );
  }
  if (!response.ok) redirect("/login");
  return (await response.json()) as {
    user: { id: string; email: string };
    organization: { id: string; name: string };
    role: string;
  };
}
