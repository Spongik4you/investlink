import { redirect } from "next/navigation";

import { getCurrentInvestorProfile } from "@/lib/dashboard/get-current-investor";
import { getInvestorReceivedInterests } from "@/lib/dashboard/get-investor-received-interests";
import {
  getStartupsForInvestor,
  getStartupFundingStagesForInvestor,
} from "@/lib/dashboard/get-startups-for-investor";
import { ReceivedInterestsSection } from "@/components/dashboard/investor/ReceivedInterestsSection";
import { StartupBrowseSection } from "@/components/dashboard/investor/StartupBrowseSection";
import { PageTabs, resolveTab } from "@/components/dashboard/shared/PageTabs";

const TABS = ["requests", "discover"] as const;

// Startups (investitor) = cererile de interes · căutarea de startup-uri.
// Autorizarea de rută (rol INVESTOR) e făcută de middleware.ts.
export default async function InvestorStartupsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const investor = await getCurrentInvestorProfile();
  if (!investor) redirect("/dashboard/investor");

  const tab = resolveTab((await searchParams).tab, TABS);
  // Cererile sunt mereu încărcate (puține): dau și numărul din tab.
  const requests = await getInvestorReceivedInterests(investor.investorProfileId);

  return (
    <>
      <PageTabs
        basePath="/dashboard/investor/startups"
        active={tab}
        tabs={[
          { key: "requests", label: "Requests", count: requests.pendingCount },
          { key: "discover", label: "Discover" },
        ]}
      />
      {tab === "requests" ? (
        <ReceivedInterestsSection data={requests} />
      ) : (
        <DiscoverStartups investorProfileId={investor.investorProfileId} />
      )}
    </>
  );
}

async function DiscoverStartups({ investorProfileId }: { investorProfileId: string }) {
  const [startups, fundingStages] = await Promise.all([
    getStartupsForInvestor(investorProfileId),
    getStartupFundingStagesForInvestor(),
  ]);
  return <StartupBrowseSection startups={startups} fundingStages={fundingStages} />;
}
