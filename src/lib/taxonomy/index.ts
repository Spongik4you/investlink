/**
 * Taxonomia comună: valorile din profiluri care se filtrează și se sortează.
 *
 * În DB se salvează CODUL (ex. „angel”, „pre-seed”, „fintech”), nu eticheta.
 * Eticheta și iconița vin de aici, la afișare. Așa „Angel”, „angel” și
 * „👼 Angel Investor” devin o singură valoare, iar filtrele au o ordine logică.
 *
 * Valorile scrise de utilizator la „Other” nu au cod: se salvează ca etichetă
 * curățată (fără emoji, cu Majusculă). label() le întoarce neschimbate.
 *
 * Fișierul nu atinge DB-ul: e folosit și în componentele client (onboarding).
 */

// Importuri relative: modulul e folosit și de scripturile din prisma/ (ts-node, fără alias @/).
import { COUNTRIES } from "../countries";

export type TaxonomyOption = {
  code: string;
  label: string;
  icon?: string;
  /** Alte scrieri care înseamnă același lucru (fără emoji, orice majuscule). */
  aliases?: string[];
};

const EMOJI_RE = /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F1E6}-\u{1F1FF}]/gu;

/** Textul fără emoji și spații în plus. */
export function stripEmoji(input: string): string {
  return input.replace(EMOJI_RE, "").replace(/\s+/g, " ").trim();
}

/**
 * Cheia de comparare: fără emoji, diacritice, majuscule; liniuțele unificate,
 * spațiile din jurul separatorilor eliminate. „ Pre–Seed ” = „pre-seed”.
 */
export function matchKey(input: string): string {
  return stripEmoji(input)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[‐-―−]/g, "-")
    .replace(/\s*([/&+,-])\s*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Acronimele corectate în textul liber, cu forma lor canonică.
 * Lipsesc intenționat cele care sunt și cuvinte („it”, „us”, „pr”, „ip”, „ar”).
 */
const ACRONYMS = new Map(
  [
    "AI", "ML", "UX", "UI", "HR", "QA", "VC", "KPI", "CTO", "CEO", "CFO", "COO", "CMO",
    "SEO", "SEM", "API", "SDK", "B2B", "B2C", "D2C", "ROI", "CRM", "ERP", "NLP", "LLM",
    "VR", "IoT", "ESG", "GTM", "SaaS", "PaaS", "IaaS", "GDPR", "FDA", "MVP", "AWS",
  ].map((a) => [a.toLowerCase(), a]),
);

/**
 * Eticheta liberă, curățată: fără emoji, cu prima literă mare, acronimele
 * cunoscute corectate („ui/ux design” → „UI/UX design”), intervalele cu „–”.
 *
 * NU face Title Case: ar strica scrierile corecte („PostgreSQL”, „Node.js”,
 * „HealthTech”). Cuvintele scrise integral cu majuscule (peste 5 litere,
 * „GROWTH”) devin „Growth”.
 */
export function cleanLabel(input: unknown): string | null {
  const s = stripEmoji(String(input ?? ""));
  if (!s) return null;
  const out = s
    .split(/([\s/\-&(),+]+)/)
    .map((tok) => {
      const lower = tok.toLowerCase();
      if (ACRONYMS.has(lower) && (tok === lower || tok === tok.toUpperCase())) return ACRONYMS.get(lower)!;
      if (tok.length > 5 && /^[A-Z]+$/.test(tok)) return tok.charAt(0) + lower.slice(1);
      return tok;
    })
    .join("")
    .replace(/(\d)\s*[-\u2010-\u2015]\s*(\d)/g, "$1–$2");
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Lista curățată, fără duplicate (după cheia de comparare). */
export function cleanLabels(items: unknown): string[] {
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const label = cleanLabel(item);
    if (!label) continue;
    const key = matchKey(label);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

export type Vocab = ReturnType<typeof vocab>;

function vocab(
  options: TaxonomyOption[],
  /** Cum se curăță o valoare necunoscută (implicit: cleanLabel). */
  custom: (raw: string) => string | null = cleanLabel,
) {
  const byCode = new Map(options.map((o) => [o.code, o]));
  const byKey = new Map<string, string>();
  for (const o of options) {
    for (const s of [o.code, o.label, ...(o.aliases ?? [])]) byKey.set(matchKey(s), o.code);
  }
  const rank = new Map(options.map((o, i) => [o.code, i]));

  /** Codul, dacă valoarea e cunoscută. */
  function code(value: unknown): string | null {
    const s = String(value ?? "").trim();
    if (!s) return null;
    if (byCode.has(s)) return s;
    return byKey.get(matchKey(s)) ?? null;
  }

  /** Valoarea de salvat în DB: codul sau eticheta liberă curățată. */
  function normalize(value: unknown): string | null {
    const s = String(value ?? "").trim();
    if (!s) return null;
    return code(s) ?? custom(s);
  }

  function normalizeList(values: unknown): string[] {
    if (!Array.isArray(values)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const v of values) {
      const n = normalize(v);
      if (!n) continue;
      const key = byCode.has(n) ? n : matchKey(n);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(n);
    }
    return out;
  }

  /** Eticheta de afișat. Merge și pe valori vechi, încă necurățate. */
  function label(value: string | null | undefined): string | null {
    if (!value) return null;
    const c = code(value);
    return c ? byCode.get(c)!.label : custom(value) ?? value;
  }

  function labels(values: readonly string[]): string[] {
    const out: string[] = [];
    for (const v of values) {
      const l = label(v);
      if (l && !out.includes(l)) out.push(l);
    }
    return out;
  }

  /** „🤖 AI / Machine Learning” — pentru chip-urile din onboarding. */
  function tag(value: string): string {
    const c = code(value);
    const o = c ? byCode.get(c)! : null;
    if (!o) return label(value) ?? value;
    return o.icon ? `${o.icon} ${o.label}` : o.label;
  }

  /**
   * Etichetele unice ale valorilor date, în ordinea taxonomiei; valorile
   * libere la sfârșit, alfabetic. Pentru opțiunile din filtre.
   */
  function sortedLabels(values: readonly (string | null | undefined)[]): string[] {
    const known = new Set<string>();
    const customs = new Set<string>();
    for (const v of values) {
      if (!v) continue;
      const c = code(v);
      if (c) known.add(c);
      else {
        const l = label(v);
        if (l) customs.add(l);
      }
    }
    return [
      ...[...known].sort((a, b) => rank.get(a)! - rank.get(b)!).map((c) => byCode.get(c)!.label),
      ...[...customs].sort((a, b) => a.localeCompare(b)),
    ];
  }

  /** Toate valorile care corespund unui filtru (cod + scrieri vechi), pentru Prisma. */
  function variants(value: string): string[] {
    const c = code(value);
    if (!c) return [value];
    const o = byCode.get(c)!;
    return [...new Set([c, o.label, ...(o.aliases ?? [])])];
  }

  return {
    options,
    codes: options.map((o) => o.code),
    tags: options.map((o) => (o.icon ? `${o.icon} ${o.label}` : o.label)),
    isCode: (v: string) => byCode.has(v),
    code,
    normalize,
    normalizeList,
    label,
    labels,
    tag,
    sortedLabels,
    variants,
  };
}

// ── Investitori ─────────────────────────────────────────────────────────

export const INVESTOR_TYPES = vocab([
  { code: "angel", icon: "👼", label: "Angel Investor", aliases: ["angel", "business angel"] },
  { code: "vc", icon: "🏦", label: "Venture Capital", aliases: ["vc", "vc fund", "venture capitalist"] },
  { code: "family", icon: "👨‍👩‍👧", label: "Family Office", aliases: ["family"] },
  { code: "pe", icon: "📈", label: "Private Equity", aliases: ["pe"] },
  { code: "corp", icon: "🏢", label: "Corporate Investor", aliases: ["corporate", "cvc", "corporate vc"] },
  { code: "inst", icon: "🏛", label: "Institutional Fund", aliases: ["institutional"] },
  { code: "other", icon: "✏️", label: "Other" },
]);

/** Tipul de afișat: pentru „other”, textul scris de investitor. */
export function investorTypeLabel(type: string | null | undefined, other?: string | null): string | null {
  if (INVESTOR_TYPES.code(type) === "other") return cleanLabel(other) ?? "Other";
  return INVESTOR_TYPES.label(type);
}

export const RISK_APPETITES = vocab([
  { code: "conservative", icon: "🛡", label: "Conservative" },
  { code: "moderate", icon: "⚖️", label: "Moderate" },
  { code: "aggressive", icon: "🔥", label: "Aggressive" },
]);

export const INVESTMENT_FREQUENCIES = vocab([
  { code: "1-3", label: "1–3 per year", aliases: ["1-3", "1-3 per year", "1-3 deals"] },
  { code: "4-10", label: "4–10 per year", aliases: ["4-10", "4-10 per year", "4-10 deals"] },
  { code: "11-25", label: "11–25 per year", aliases: ["11-25", "11-25 per year", "11-25 deals"] },
  { code: "25+", label: "25+ per year", aliases: ["25+", "25+ deals"] },
]);

export const GEOGRAPHIES = vocab(
  [
    { code: "europe", icon: "🌍", label: "Europe" },
    { code: "cee", icon: "🇪🇺", label: "Central & Eastern Europe", aliases: ["cee", "eastern europe", "central and eastern europe"] },
    { code: "north-america", icon: "🌎", label: "North America", aliases: ["na", "usa & canada"] },
    { code: "latin-america", icon: "🌎", label: "Latin America", aliases: ["latam"] },
    { code: "asia-pacific", icon: "🌏", label: "Asia-Pacific", aliases: ["apac", "asia pacific", "asia"] },
    { code: "africa", icon: "🌍", label: "Africa" },
    { code: "global", icon: "🌐", label: "Global / No Preference", aliases: ["global", "worldwide", "no preference"] },
  ],
  // O țară scrisă liber („România”) devine numele din lista de țări.
  (raw) => canonicalCountry(raw),
);

// ── Comune ──────────────────────────────────────────────────────────────

/** Sectoarele: aceeași listă pentru investitori, startup-uri și experți. */
export const SECTORS = vocab([
  { code: "ai", icon: "🤖", label: "AI / Machine Learning", aliases: ["ai", "ml", "ai/ml", "artificial intelligence", "machine learning"] },
  { code: "saas", icon: "🧩", label: "SaaS / B2B", aliases: ["saas", "b2b", "saas/b2b software", "b2b software", "software"] },
  { code: "fintech", icon: "💳", label: "FinTech", aliases: ["fin tech", "finance"] },
  { code: "healthtech", icon: "🏥", label: "HealthTech / BioTech", aliases: ["healthtech", "health tech", "biotech", "bio tech", "medtech", "healthcare"] },
  { code: "cleantech", icon: "🌿", label: "CleanTech / GreenTech", aliases: ["cleantech", "greentech", "climate", "climate tech"] },
  { code: "agritech", icon: "🌾", label: "AgriTech / FoodTech", aliases: ["agritech", "agtech", "foodtech", "foodtech/agritech"] },
  { code: "edtech", icon: "🎓", label: "EdTech", aliases: ["education"] },
  { code: "cybersecurity", icon: "🔒", label: "Cybersecurity", aliases: ["security", "cyber security"] },
  { code: "ecommerce", icon: "🛒", label: "E-Commerce", aliases: ["ecommerce", "e commerce", "retail"] },
  { code: "consumer", icon: "🛍", label: "Consumer / D2C", aliases: ["consumer", "consumer apps", "d2c", "b2c"] },
  { code: "marketplace", icon: "🏪", label: "Marketplace", aliases: ["marketplaces"] },
  { code: "proptech", icon: "🏗", label: "PropTech / Real Estate", aliases: ["proptech", "real estate"] },
  { code: "logistics", icon: "📦", label: "Logistics / Supply Chain", aliases: ["logistics", "supply chain"] },
  { code: "deeptech", icon: "🏭", label: "DeepTech / Hardware", aliases: ["deeptech", "deep tech", "hardware"] },
  { code: "iot", icon: "📡", label: "IoT", aliases: ["internet of things"] },
  { code: "spacetech", icon: "🚀", label: "SpaceTech", aliases: ["space tech", "space"] },
  { code: "gaming", icon: "🎮", label: "Gaming / Web3", aliases: ["gaming", "web3", "crypto", "blockchain"] },
]);

/** Etapele de finanțare (startup) și cele preferate (investitori, experți). */
export const STAGES = vocab([
  { code: "pre-seed", icon: "🌱", label: "Pre-Seed", aliases: ["preseed", "pre seed"] },
  { code: "seed", icon: "🌿", label: "Seed" },
  { code: "series-a", icon: "🌳", label: "Series A" },
  { code: "series-b", icon: "🏢", label: "Series B" },
  { code: "series-b-plus", icon: "🏢", label: "Series B+", aliases: ["series b plus"] },
  { code: "series-c-plus", icon: "🏙", label: "Series C+", aliases: ["series c", "series c plus"] },
  { code: "growth", icon: "🚀", label: "Growth", aliases: ["late stage", "growth stage"] },
  { code: "any", icon: "✨", label: "Any stage", aliases: ["any", "any/no preference", "no preference"] },
]);

// ── Experți ─────────────────────────────────────────────────────────────

export const EXPERT_CATEGORIES = vocab([
  { code: "legal", icon: "⚖️", label: "Legal & Compliance", aliases: ["legal", "compliance"] },
  { code: "finance", icon: "💼", label: "Finance & CFO", aliases: ["finance", "cfo", "accounting"] },
  { code: "ai", icon: "🤖", label: "AI / Machine Learning", aliases: ["ai", "ml", "ai/ml", "artificial intelligence"] },
  { code: "engineering", icon: "🔧", label: "Engineering / CTO", aliases: ["engineering", "cto", "development", "software engineering"] },
  { code: "design", icon: "🎨", label: "Design & Product", aliases: ["design", "product", "ui/ux", "ux/ui", "product design"] },
  { code: "marketing", icon: "🎯", label: "Marketing & GTM", aliases: ["marketing", "gtm", "growth"] },
  { code: "biotech", icon: "🔬", label: "BioTech / Clinical", aliases: ["biotech", "clinical"] },
]);

export const AVAILABILITY = vocab([
  { code: "part", icon: "🕐", label: "Part-time", aliases: ["part time", "part-time (1-10h/week)", "limited", "few hours"] },
  { code: "half", icon: "🕑", label: "Half-time", aliases: ["half", "half time", "half-time (10-20h/week)"] },
  { code: "full", icon: "🕘", label: "Full-time", aliases: ["full", "full time", "full-time (20-40h/week)"] },
  { code: "project", icon: "📋", label: "Project-based", aliases: ["project", "project-by-project", "per project"] },
]);

// ── Țări ────────────────────────────────────────────────────────────────

const COUNTRY_BY_KEY = new Map<string, string>(COUNTRIES.map((c) => [matchKey(c), c]));
const COUNTRY_ALIASES: Record<string, string> = {
  usa: "United States",
  us: "United States",
  "united states of america": "United States",
  uk: "United Kingdom",
  "republic of moldova": "Moldova",
  "republica moldova": "Moldova",
};

/** Numele țării ca în lista COUNTRIES („România” → „Romania”); altfel eticheta curățată. */
export function canonicalCountry(input: unknown): string | null {
  const s = String(input ?? "").trim();
  if (!s) return null;
  const key = matchKey(s);
  return COUNTRY_BY_KEY.get(key) ?? COUNTRY_ALIASES[key] ?? cleanLabel(s);
}
