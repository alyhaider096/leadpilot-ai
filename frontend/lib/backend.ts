export type AgentProfile = {
  id: string;
  purpose: string;
  status: "active" | "planned";
  model: {
    provider: string;
    name: string;
    parameterCountB: number;
    temperature: number;
    topP: number;
    numCtx: number;
  } | null;
  maxSteps: number;
  requiresApproval: boolean;
  allowedTools: string[];
};

export async function getAgentProfiles(): Promise<{
  profiles: AgentProfile[];
  connected: boolean;
}> {
  try {
    const response = await fetch(
      `${process.env.BACKEND_URL ?? "http://127.0.0.1:3000"}/api/agents/profiles`,
      { cache: "no-store" },
    );
    if (!response.ok) throw new Error(`Backend returned ${response.status}`);
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("Unexpected agent response");
    return { profiles: data as AgentProfile[], connected: true };
  } catch {
    return { profiles: [], connected: false };
  }
}
