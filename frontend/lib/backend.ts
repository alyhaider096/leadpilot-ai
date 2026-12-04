const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:3100";

export type AgentProfile = {
  id: string;
  purpose: string;
  status: "active" | "planned";
  inputs: string[];
  logic: string;
  output: string;
  dataAccess: string[];
  model: {
    provider: string;
    name: string;
    parameterCountB: number;
    temperature: number;
    topP: number;
    numCtx: number;
    maxOutputTokens: number;
    timeoutMs: number;
  } | null;
  maxSteps: number;
  requiresApproval: boolean;
  allowedTools: string[];
};

export type LocalModelStatus = {
  chat: { reachable: boolean; model: string; installed: boolean };
  embedding: { reachable: boolean; model: string; installed: boolean };
};

export async function getLocalModelStatus(): Promise<LocalModelStatus | null> {
  try {
    const response = await fetch(
      `${backendUrl}/api/agents/local-model`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;
    return (await response.json()) as LocalModelStatus;
  } catch {
    return null;
  }
}

export async function getAgentProfiles(): Promise<{
  profiles: AgentProfile[];
  connected: boolean;
}> {
  try {
    const response = await fetch(
      `${backendUrl}/api/agents/profiles`,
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
