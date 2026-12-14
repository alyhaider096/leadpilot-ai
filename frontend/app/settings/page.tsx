import { BusinessSettings } from "@/components/business-settings";
import { requireSession } from "@/lib/session";

export default async function SettingsPage() {
  const account = await requireSession();
  return (
    <BusinessSettings
      email={account.user.email}
      businessName={account.organization.name}
    />
  );
}
