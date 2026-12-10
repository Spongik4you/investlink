import { redirect } from "next/navigation";

import { getCurrentStartupProfile } from "@/lib/dashboard/get-current-startup";
import {
  getExpertDirectory,
  getExpertCategories,
} from "@/lib/dashboard/get-expert-directory";
import { getStartupCollaborations } from "@/lib/dashboard/get-startup-collaborations";
import { getStartupApplications } from "@/lib/dashboard/get-startup-applications";
import { StartupExpertsPageContent } from "@/components/dashboard/startup/StartupExpertsPageContent";
import { StartupApplicationsSection } from "@/components/dashboard/startup/StartupApplicationsSection";
import { ExpertDirectorySection } from "@/components/dashboard/startup/ExpertDirectorySection";
import { PageTabs, resolveTab } from "@/components/dashboard/shared/PageTabs";

const TABS = ["team", "applications", "discover"] as const;

// Experts = echipa (colaborări + invitații trimise) · aplicațiile primite · căutarea de experți.
// Autorizarea de rută (rol STARTUP) e făcută de middleware.ts; startupProfileId vine din sesiune.
export default async function StartupExpertsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const startup = await getCurrentStartupProfile();
  if (!startup) redirect("/dashboard/startup");

  const tab = resolveTab((await searchParams).tab, TABS);
  // Echipa și aplicațiile sunt mereu încărcate (puține): dau numerele din taburi.
  const [collaborations, applications] = await Promise.all([
    getStartupCollaborations(startup.startupProfileId),
    getStartupApplications(startup.startupProfileId),
  ]);

  return (
    <>
      <PageTabs
        basePath="/dashboard/startup/experts"
        active={tab}
        tabs={[
          { key: "team", label: "Team", count: collaborations.activeCount },
          { key: "applications", label: "Applications", count: applications.pendingCount },
          { key: "discover", label: "Discover" },
        ]}
      />
      {tab === "team" && <StartupExpertsPageContent collaborations={collaborations} />}
      {tab === "applications" && <StartupApplicationsSection data={applications} />}
      {tab === "discover" && <DiscoverExperts startupProfileId={startup.startupProfileId} />}
    </>
  );
}

async function DiscoverExperts({ startupProfileId }: { startupProfileId: string }) {
  const [experts, categories] = await Promise.all([
    getExpertDirectory(startupProfileId),
    getExpertCategories(),
  ]);
  return <ExpertDirectorySection experts={experts} categories={categories} />;
}
