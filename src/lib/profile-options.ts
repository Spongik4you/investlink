/**
 * Listele de opțiuni din onboarding care NU sunt în taxonomie (src/lib/taxonomy):
 * răspunsuri descriptive, salvate ca text, fără filtre sau sortare pe ele.
 *
 * Onboarding-ul și pagina de setări folosesc aceleași liste, ca un utilizator
 * să regăsească în setări exact alegerile de la înscriere.
 */

// ── Startup ─────────────────────────────────────────────────────────────

export const LEGAL_ENTITY_TYPES = ["LLC", "SRL", "Ltd", "C-Corp", "S-Corp", "GmbH", "SA", "Not yet incorporated"];

export const FUNDRAISING_GOALS = ["Under $250,000", "$250K – $1M", "$1M – $5M", "$5M – $20M", "$20M+"];

export const FUND_USE_OPTIONS = [
  "Product development",
  "Hiring / team expansion",
  "Sales & marketing",
  "Market expansion",
  "Regulatory / compliance",
  "Infrastructure / tech",
];

export const REVENUE_OPTIONS = ["Pre-revenue", "$0 – $10K/mo", "$10K – $100K/mo", "$100K – $500K/mo", "$500K+/mo"];

export const FOUNDER_COUNT_OPTIONS = ["1 (Solo founder)", "2", "3", "4+"];

export const TEAM_SIZE_OPTIONS = ["1–3", "4–10", "11–25", "26–50", "50+"];

export const FOUNDER_BACKGROUNDS = [
  "Serial entrepreneur",
  "First-time founder",
  "Ex-FAANG / Big Tech",
  "Academic / PhD",
  "Ex-VC / Finance",
  "Domain expert",
];

export const TRACTION_OPTIONS = [
  "Paying customers",
  "Letters of Intent (LOIs)",
  "Patents / IP filed",
  "Regulatory approval",
  "Strategic partnerships",
  "Award / recognition",
  "Prior VC backing",
  "Accelerator alumni",
];

export const PREVIOUS_FUNDING_OPTIONS = [
  "None",
  "Bootstrapped",
  "Friends & Family",
  "Grant / Non-dilutive",
  "Angel round",
  "Pre-seed VC",
];

export const STARTUP_EXPERT_NEEDS = [
  "⚖️ Legal / Compliance",
  "💼 CFO / Finance",
  "🎯 Marketing / GTM",
  "🔧 CTO / Tech Architecture",
  "🔬 Industry / Domain Expert",
  "🎨 Product / UX Design",
  "🤝 Fundraising Coach",
  "📊 Data Science / AI",
  "🏥 Regulatory / FDA",
  "🌐 International Expansion",
];

export const ENGAGEMENT_MODELS: { key: string; icon: string; name: string; desc: string }[] = [
  { key: "hourly", icon: "⏱", name: "Hourly / Ad-hoc", desc: "Pay for what you need, when you need it" },
  { key: "retainer", icon: "📅", name: "Monthly Retainer", desc: "Ongoing monthly commitment" },
  { key: "project", icon: "🎯", name: "Project-Based", desc: "Fixed scope, milestone delivery" },
  { key: "equity", icon: "📈", name: "Equity / Hybrid", desc: "Mix of cash and equity compensation" },
];

export const EXPERT_BUDGET_OPTIONS = [
  "Under $1,000 / mo",
  "$1K – $5K / mo",
  "$5K – $20K / mo",
  "$20K+ / mo",
  "Equity only / no cash",
];

// ── Expert ──────────────────────────────────────────────────────────────

export const YEARS_EXPERIENCE_OPTIONS = ["0–2 years", "3–5 years", "6–10 years", "11–15 years", "15+ years"];

export const EDUCATION_OPTIONS = [
  "Bachelor's",
  "Master's / MBA",
  "PhD / Doctorate",
  "Self-taught / Bootcamp",
  "Professional Certifications",
];

export const EXPERT_SKILL_OPTIONS = [
  "Series A / B Due Diligence",
  "IP Protection",
  "GDPR / Data Privacy",
  "Term Sheet Negotiation",
  "Cap Table Management",
  "FDA / Regulatory",
  "Contract Drafting",
  "M&A Advisory",
  "Venture Debt",
];

export const RATE_OPTIONS = ["Under $50/h", "$50–$100/h", "$100–$150/h", "$150–$250/h", "$250+/h", "Project-based only"];

export const EQUITY_PREFERENCE_OPTIONS = [
  "No, cash only",
  "Yes, hybrid (cash + equity)",
  "Yes, equity-only for right opportunity",
];

export const CREDENTIAL_OPTIONS = [
  "PhD / Doctorate",
  "CFA",
  "CPA / Chartered Accountant",
  "Bar Admission (Law)",
  "PMP",
  "AWS / Google Cloud Cert",
  "Published Research",
  "Patent Holder",
  "Board Member Experience",
];

export const COLLABORATION_STYLE_OPTIONS = [
  "Async first (email / Slack)",
  "Regular video calls",
  "In-person (for local startups)",
  "Fully remote",
  "Embedded / on-site",
];

export const PROJECT_TYPE_OPTIONS = [
  "High-stakes legal/financial review",
  "Early-stage strategy",
  "Technical audits & deep dives",
  "Quick advisory sessions",
  "Long-term partnership",
  "International expansion",
];

export const NDA_OPTIONS = ["Yes, always", "Case by case", "No, prefer open collaboration"];

export const NOTICE_OPTIONS = ["Immediately / same day", "1–3 days", "1 week", "2+ weeks"];

// ── Investitor ──────────────────────────────────────────────────────────

export const PREVIOUS_INVESTMENTS_OPTIONS = ["First investment", "1–5 investments", "6–15 investments", "15+ investments"];

export const SUCCESSFUL_EXITS_OPTIONS = ["None yet", "1–2 exits", "3–5 exits", "5+ exits"];

export const TICKET_SIZE_OPTIONS: { key: string; label: string; min: number | null; max: number | null }[] = [
  { key: "under25k", label: "Under $25,000", min: null, max: 25_000 },
  { key: "25k-250k", label: "$25K – $250K", min: 25_000, max: 250_000 },
  { key: "250k-2m", label: "$250K – $2M", min: 250_000, max: 2_000_000 },
  { key: "2m+", label: "$2M+", min: 2_000_000, max: null },
];

export const STARTUP_VALUE_OPTIONS = [
  "Strong founding team",
  "Traction & revenue",
  "Market size (TAM)",
  "Proprietary tech / IP",
  "Scalability model",
  "Social / ESG impact",
  "Defensibility / moat",
  "Clear exit strategy",
];

export const BOARD_PREFERENCE_OPTIONS = ["Yes, always", "Sometimes, deal-specific", "No, passive investor"];

export const CO_INVESTING_OPTIONS = [
  "Yes, actively looking for syndicates",
  "Open but prefer to lead",
  "No, solo investments only",
];


/** Primul număr dintr-un text („4–10” → 4, „1 (Solo founder)” → 1, „$25,000” → 25000). */
export function firstNumber(value: unknown): number | null {
  const m = String(value ?? "").replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}
