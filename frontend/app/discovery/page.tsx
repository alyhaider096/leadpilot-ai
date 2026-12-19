import { DiscoveryWorkspace } from "@/components/discovery-workspace";
import { requireSession } from "@/lib/session";

export default async function DiscoveryPage() {
  await requireSession();
  return <DiscoveryWorkspace />;
}
