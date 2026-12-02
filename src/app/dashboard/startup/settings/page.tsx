import { redirect } from "next/navigation";

import { getCurrentStartupProfile } from "@/lib/dashboard/get-current-startup";
import { getStartupSettings } from "@/lib/dashboard/get-startup-settings";
import { StartupSettingsForm } from "@/components/dashboard/startup/settings/StartupSettingsForm";

export default async function StartupSettingsPage() {
  const startup = await getCurrentStartupProfile();
  if (!startup) redirect("/dashboard/startup");

  const data = await getStartupSettings(startup.startupProfileId);
  if (!data) redirect("/dashboard/startup");

  return <StartupSettingsForm data={data} />;
}
