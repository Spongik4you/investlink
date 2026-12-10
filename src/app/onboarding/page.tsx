import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getDashboardPath } from "@/lib/navigation";
import { OnboardingWizardProvider } from "@/contexts/OnboardingWizardContext";
import OnboardingFlowClient from "./OnboardingFlowClient";

export default async function OnboardingPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/auth/signin");

  // Starea vine din DB, nu din JWT (care poate fi învechit). Un cont deja
  // înscris nu mai are ce căuta aici: rolul și profilul se schimbă din setări.
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    select: { type: true, onboardingStatus: true },
  });
  if (user?.type && user.onboardingStatus === "COMPLETED") {
    redirect(getDashboardPath(user.type));
  }

  return (
    <OnboardingWizardProvider>
      <OnboardingFlowClient />
    </OnboardingWizardProvider>
  );
}
