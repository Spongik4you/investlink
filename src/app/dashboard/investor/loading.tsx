import DashboardSkeleton from "@/components/dashboard/shared/DashboardSkeleton";

// Afișat instant la navigarea în /dashboard/investor și sub-paginile ei,
// cât timp componenta server încarcă datele.
export default function Loading() {
  return <DashboardSkeleton />;
}
