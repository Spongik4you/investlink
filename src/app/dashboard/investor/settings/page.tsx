import { redirect } from "next/navigation";

import { getCurrentInvestorProfile } from "@/lib/dashboard/get-current-investor";
import { getInvestorSettings } from "@/lib/dashboard/get-investor-settings";
import { InvestorSettingsForm } from "@/components/dashboard/investor/settings/InvestorSettingsForm";

// Autorizarea de rută (rol INVESTOR) e făcută de middleware.ts.
export default async function InvestorSettingsPage() {
  const investor = await getCurrentInvestorProfile();
  if (!investor) redirect("/dashboard/investor");

  const data = await getInvestorSettings(investor.investorProfileId);
  if (!data) redirect("/dashboard/investor");

  return <InvestorSettingsForm data={data} />;
}
