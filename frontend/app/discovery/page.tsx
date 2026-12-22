import { DiscoveryWorkspace } from "@/components/discovery-workspace";
import { requireSession } from "@/lib/session";

export default async function DiscoveryPage() {
  const { user, organization } = await requireSession();
  return <DiscoveryWorkspace cacheKey={user.id + ":" + organization.id} />;
}
