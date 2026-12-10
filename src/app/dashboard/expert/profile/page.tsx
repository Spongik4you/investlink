import { redirect } from "next/navigation";

import { getCurrentExpertProfile } from "@/lib/dashboard/get-current-expert";
import { getExpertSettings } from "@/lib/dashboard/get-expert-settings";
import { ExpertSettingsForm } from "@/components/dashboard/expert/settings/ExpertSettingsForm";

// Autorizarea de rută (rol EXPERT) e făcută de middleware.ts.
export default async function ExpertProfilePage() {
  const expert = await getCurrentExpertProfile();
  if (!expert) redirect("/dashboard/expert");

  const data = await getExpertSettings(expert.expertProfileId);
  if (!data) redirect("/dashboard/expert");

  return <ExpertSettingsForm data={data} />;
}
