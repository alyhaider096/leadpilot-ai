export type AuthContext = { userId: string; organizationId: string };
export type AuthRequest = {
  headers: Record<string, string | string[] | undefined>;
  auth: AuthContext;
};
