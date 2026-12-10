import type { NextConfig } from "next";

/**
 * Rute vechi din dashboard, unite în pagini cu taburi (2026-12-10).
 * Rămân ca redirecționări: linkurile din notificările deja salvate în DB,
 * din emailuri și din bookmark-uri trebuie să meargă în continuare.
 * Temporare (307), ca să putem muta din nou fără cache în browsere.
 */
const LEGACY_DASHBOARD_ROUTES: Array<[string, string]> = [
  ["/dashboard/startup/browse-investors", "/dashboard/startup/investors?tab=discover"],
  ["/dashboard/startup/applications", "/dashboard/startup/experts?tab=applications"],
  ["/dashboard/expert/opportunities", "/dashboard/expert/startups"],
  ["/dashboard/expert/browse", "/dashboard/expert/startups?tab=discover"],
  ["/dashboard/expert/portfolio", "/dashboard/expert/startups?tab=collaborations"],
  ["/dashboard/expert/profile", "/dashboard/expert/settings"],
  ["/dashboard/investor/interests", "/dashboard/investor/startups"],
  ["/dashboard/investor/browse", "/dashboard/investor/startups?tab=discover"],
];

const nextConfig: NextConfig = {
  async redirects() {
    return LEGACY_DASHBOARD_ROUTES.map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    }));
  },
};

export default nextConfig;
