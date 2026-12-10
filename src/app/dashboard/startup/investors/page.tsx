import { redirect } from "next/navigation";

import { getCurrentStartupProfile } from "@/lib/dashboard/get-current-startup";
import { getStartupInvestmentInterests } from "@/lib/dashboard/get-startup-investment-interests";
import {
  getInvestorsForStartup,
  getInvestorTypes,
} from "@/lib/dashboard/get-investors-for-startup";
import { InvestmentInterestsSection } from "@/components/dashboard/startup/InvestmentInterestsSection";
import { InvestorBrowseSection } from "@/components/dashboard/startup/InvestorBrowseSection";
import { PageTabs, resolveTab } from "@/components/dashboard/shared/PageTabs";

const TABS = ["requests", "discover"] as const;

// Investors = cererile de interes (primite și trimise) + căutarea de investitori.
// Autorizarea de rută (rol STARTUP) e făcută de middleware.ts.
export default async function StartupInvestorsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const startup = await getCurrentStartupProfile();
  if (!startup) redirect("/dashboard/startup");

  const tab = resolveTab((await searchParams).tab, TABS);
  // Cererile sunt mereu încărcate (puține): dau și numărul din tab.
  const requests = await getStartupInvestmentInterests(startup.startupProfileId);

  return (
    <>
      <PageTabs
        basePath="/dashboard/startup/investors"
        active={tab}
        tabs={[
          { key: "requests", label: "Requests", count: requests.pendingCount },
          { key: "discover", label: "Discover" },
        ]}
      />
      {tab === "requests" ? (
        <InvestmentInterestsSection data={requests} />
      ) : (
        <DiscoverInvestors startupProfileId={startup.startupProfileId} />
      )}
    </>
  );
}

async function DiscoverInvestors({ startupProfileId }: { startupProfileId: string }) {
  const [investors, investorTypes] = await Promise.all([
    getInvestorsForStartup(startupProfileId),
    getInvestorTypes(),
  ]);
  return <InvestorBrowseSection investors={investors} investorTypes={investorTypes} />;
}
