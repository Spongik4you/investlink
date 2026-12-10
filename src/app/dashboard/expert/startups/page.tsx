import { redirect } from "next/navigation";

import { getCurrentExpertProfile } from "@/lib/dashboard/get-current-expert";
import { getExpertInvitations } from "@/lib/dashboard/get-expert-invitations";
import { getExpertCollaborations } from "@/lib/dashboard/get-expert-collaborations";
import {
  getStartupDirectory,
  getStartupFundingStages,
} from "@/lib/dashboard/get-startup-directory";
import { ExpertInvitationsSection } from "@/components/dashboard/expert/ExpertInvitationsSection";
import { ExpertPortfolioSection } from "@/components/dashboard/expert/ExpertPortfolioSection";
import { StartupDirectorySection } from "@/components/dashboard/expert/StartupDirectorySection";
import { PageTabs, resolveTab } from "@/components/dashboard/shared/PageTabs";

const TABS = ["invitations", "collaborations", "discover"] as const;

// Startups (expert) = invitațiile primite · colaborările · căutarea de startup-uri.
// Autorizarea de rută (rol EXPERT) e făcută de middleware.ts; expertProfileId vine din sesiune.
export default async function ExpertStartupsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const expert = await getCurrentExpertProfile();
  if (!expert) redirect("/dashboard/expert");

  const tab = resolveTab((await searchParams).tab, TABS);
  // Invitațiile și colaborările sunt mereu încărcate (puține): dau numerele din taburi.
  const [invitations, collaborations] = await Promise.all([
    getExpertInvitations(expert.expertProfileId),
    getExpertCollaborations(expert.expertProfileId),
  ]);

  return (
    <>
      <PageTabs
        basePath="/dashboard/expert/startups"
        active={tab}
        tabs={[
          { key: "invitations", label: "Invitations", count: invitations.pendingCount },
          { key: "collaborations", label: "Collaborations", count: collaborations.activeCount },
          { key: "discover", label: "Discover" },
        ]}
      />
      {tab === "invitations" && <ExpertInvitationsSection data={invitations} />}
      {tab === "collaborations" && <ExpertPortfolioSection data={collaborations} />}
      {tab === "discover" && <DiscoverStartups expertProfileId={expert.expertProfileId} />}
    </>
  );
}

async function DiscoverStartups({ expertProfileId }: { expertProfileId: string }) {
  const [startups, fundingStages] = await Promise.all([
    getStartupDirectory(expertProfileId),
    getStartupFundingStages(),
  ]);
  return <StartupDirectorySection startups={startups} fundingStages={fundingStages} />;
}
