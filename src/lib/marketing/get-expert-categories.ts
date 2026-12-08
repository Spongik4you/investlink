import { prisma } from "@/lib/prisma";
import { EXPERT_CATEGORIES } from "@/lib/taxonomy";

/**
 * Categoriile de experți prezente EFECTIV pe platformă.
 *
 * Macheta avea o grilă hardcodată de 12 domenii („Blockchain", „HR &
 * Recruiting"…) — decor, nu informație. Astea sunt reale: un fondator vede ce
 * specializări există acum.
 *
 * Afișăm doar NUMELE, fără numărători: o listă de domenii e utilă la orice
 * scară, dar „2 experți în Design" ar semnala doar că platforma e goală.
 */
export async function getExpertCategories(): Promise<string[]> {
  const rows = await prisma.expertProfile.findMany({
    where: { primaryCategory: { not: null } },
    select: { primaryCategory: true },
    distinct: ["primaryCategory"],
  });

  // Codurile din taxonomie → etichete, în ordinea logică; textele libere la final.
  return EXPERT_CATEGORIES.sortedLabels(rows.map((r) => r.primaryCategory)).slice(0, 12);
}
