/** Constante comune serverului și UI-ului (fără dependențe de server). */

/** Cât timp după trimitere își poate edita sau șterge autorul mesajul. */
export const EDIT_WINDOW_MS = 15 * 60_000;

export const MAX_MESSAGE_LENGTH = 4000;

// ─── fișiere atașate ─────────────────────────────────────────────────

export const MAX_ATTACHMENTS_PER_MESSAGE = 5;
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;

/**
 * Tipurile permise. Fără SVG (poate conține scripturi), fără arhive și
 * executabile. Imaginile se afișează în fir; restul se descarcă.
 */
export const ATTACHMENT_TYPES: Record<string, { label: string; image?: boolean }> = {
  "image/png": { label: "PNG", image: true },
  "image/jpeg": { label: "JPG", image: true },
  "image/webp": { label: "WebP", image: true },
  "image/gif": { label: "GIF", image: true },
  "application/pdf": { label: "PDF" },
  "application/msword": { label: "Word" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { label: "Word" },
  "application/vnd.ms-excel": { label: "Excel" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { label: "Excel" },
  "application/vnd.ms-powerpoint": { label: "PowerPoint" },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { label: "PowerPoint" },
  "text/plain": { label: "Text" },
  "text/csv": { label: "CSV" },
};

export const ATTACHMENT_ACCEPT = Object.keys(ATTACHMENT_TYPES).join(",");

export function isImageType(contentType: string) {
  return ATTACHMENT_TYPES[contentType]?.image === true;
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
