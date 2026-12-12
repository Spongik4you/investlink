/**
 * Taburile paginilor. Componenta e client (PageTabsNav); `resolveTab` stă aici,
 * separat, pentru că îl apelează paginile de pe server.
 */
export { PageTabs, type PageTab } from "./PageTabsNav";

/** Tab-ul activ din ?tab=, validat; necunoscut sau lipsă → primul tab. */
export function resolveTab<K extends string>(
  value: string | string[] | undefined,
  keys: readonly K[],
): K {
  const v = Array.isArray(value) ? value[0] : value;
  return (keys as readonly string[]).includes(v ?? "") ? (v as K) : keys[0];
}
