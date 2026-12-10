import { Construction } from "lucide-react";

/**
 * Placeholder onest pentru rutele de meniu care încă nu au model de date.
 * Scopul: meniul nu are link-uri moarte (fiecare rută duce la o pagină reală),
 * dar nici nu minte utilizatorul cu date inventate. Se înlocuiește cu pagina
 * reală când modelul din spate există.
 */
export function ComingSoonPage({
  feature,
  description,
}: {
  feature: string;
  description?: string;
}) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center rounded-[10px] border border-dashed border-line-strong bg-fill px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft">
        <Construction className="h-6 w-6 text-accent" />
      </div>
      <h2 className="mb-2 text-[17px] font-bold text-ink">
        {feature} — coming soon
      </h2>
      <p className="max-w-md text-[13px] text-ink-4">
        {description ??
          "This section is being built. It will appear here once the underlying data is available."}
      </p>
    </div>
  );
}
