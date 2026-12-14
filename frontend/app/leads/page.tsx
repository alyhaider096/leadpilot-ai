import { LeadsWorkspace } from "@/components/leads-workspace";
import { requireSession } from "@/lib/session";

export default async function LeadsPage() {
  const account = await requireSession();
  return <LeadsWorkspace businessName={account.organization.name} />;
}
