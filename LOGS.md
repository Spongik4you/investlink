# InvestLink — Jurnal de schimbări

Fiecare schimbare făcută în proiect se adaugă aici, cea mai nouă sus.
Format: data · ce s-a schimbat · fișiere atinse · observații.

---

## 2026-12-02 · Git: unificare istoric cu GitHub (`Spongik4you/investlink`)

**Problemă:** repo-ul local avea 2 commit-uri fără strămoș comun cu `origin/main` (28 de commit-uri), iar pe GitHub proiectul e în subfolderul `investlink/`.

**Ce s-a făcut:** am făcut un singur commit (`5eb1125`) peste `origin/main` (`666ea08`) al cărui conținut e identic cu codul local. Proiectul se mută din `investlink/` în rădăcină. Istoricul local vechi e păstrat în ramura `backup-local-main`.

**Starea:** push reușit, `666ea08..5eb1125  main -> main`. `main` local urmărește acum `origin/main`.

**Autentificare:** pe mașina asta `gh` era un alias din `~/.bashrc` (`alias gh='web https://github.com'`), de aceea `gh auth login` nu rula. Se folosește `command gh auth login`. Login-ul se face o singură dată și nu trebuie întrerupt cu Ctrl+C. Acum e logat contul `Spongik4you` (HTTPS, keyring).

**Observații:** dacă ai deploy (Vercel etc.) cu Root Directory = `investlink`, trebuie schimbat în rădăcină după push. `.env` nu e în commit.

---

## 2026-12-02 · Fix: `PrismaClientInitializationError` pe Home (Can't reach database server)

**Simptom:** pe pagina principală, `getPlatformStats()` (`investorProfile.count()`) arunca „Can't reach database server at …neon.tech:5432”.

**Cauză:** nu era codul. Portul 5432 era accesibil, dar rețeaua are latență mare (ping 430–770 ms), iar Prisma renunță după 5 s implicit; Neon își mai trezește și baza după inactivitate. Înainte, ~2 din 3 conexiuni de test eșuau.

**Soluție:** în `.env` (local, în `.gitignore`) am adăugat `&connect_timeout=30&pool_timeout=30` la `DATABASE_URL` și `DIRECT_URL`. După asta, 6 din 6 conexiuni de test au reușit. Nicio schimbare de cod.

**Observații:** după modificarea `.env` trebuie repornit `npm run dev`. Dacă eroarea reapare des, verifică conexiunea la internet.

---

## 2026-12-02 · Pagini publice investor / startup / expert: hero centrat

**Ce s-a făcut:** secțiunea de sus (badge „For Investors/Startups/Experts", titlu, paragraf, butoane) era aliniată la stânga. Acum e centrată, ca pe Home și Pricing: `flex flex-col items-center text-center` pe containerul hero.

**Fișiere:** `src/app/(public)/investors/page.tsx`, `src/app/(public)/startups/page.tsx`, `src/app/(public)/experts/page.tsx` (câte o linie în fiecare).

**Testat:** `tsc` trece; clasele apar în HTML-ul servit. Nu am verificat vizual (panoul de browser era ascuns). Restul paginilor (carduri, liste) nu l-am schimbat.

---

## 2026-12-02 · Fix: câmpuri din pasul 1 de onboarding (startup) care nu se salvau

**Problemă:** `StartupStep1` trimite `legalType`, `yearFounded` și `description`, dar `buildStartupProfileData` în `onboarding-persist.ts` citea `legalEntityType`, `foundedYear` și `shortPitch`/`pitch`. De aceea tipul juridic, anul înființării și descrierea rămâneau goale în profil.

**Soluție:** adăugat fallback către numele trimise de pas, păstrând și numele vechi:
- `legalEntityType` ← `legalEntityType ?? legalType`
- `foundedYear` ← `foundedYear ?? yearFounded`
- `shortPitch` ← `shortPitch ?? pitch ?? description`

**Fișiere:** `src/lib/onboarding-persist.ts`

**Testat:** `tsc` și `eslint` trec. Nu am rulat un onboarding complet.

**Observații:** pentru conturile deja create, câmpurile rămân goale; se pot completa din Settings.

---

## 2026-11-30 · Startup → System Settings (pagină reală, nu mai e „coming soon”)

**Ce s-a făcut:** pagina `/dashboard/startup/settings` permite acum startup-ului să-și editeze contul și profilul public.

- **Secțiuni:** Account (nume, telefon; email-ul e doar afișat), Company identity, Pitch, Fundraising, Team & traction, Needs.
- Listele (industrii, modele de business, use of funds, nevoi) se scriu separate prin virgulă.
- Funding stage folosește aceleași chei ca onboarding-ul (`pre-seed`, `seed`, `series-a`, `series-b-plus`, `other`), ca filtrul investitorilor să funcționeze în continuare.
- Bară de salvare fixă jos, cu Save / Discard; butoanele sunt active doar dacă ai modificat ceva.
- **API nou:** `PATCH /api/startup/settings`. Profilul se ia din sesiune, nu din body. Validarea se face cu Zod: URL-uri, numere întregi, min check ≤ max check, telefon. Telefon duplicat → 409. Profilul și contul se salvează într-o singură tranzacție.

**Fișiere:**
- nou: `src/app/api/startup/settings/route.ts`
- nou: `src/lib/dashboard/get-startup-settings.ts`
- nou: `src/components/dashboard/startup/settings/StartupSettingsForm.tsx`
- modificat: `src/app/dashboard/startup/settings/page.tsx` (înlocuit `ComingSoonPage`)
- nou: `.claude/launch.json` (pornește `npm run dev` cu Node 20 din nvm)

**Testat:** `tsc` și `eslint` trec. Cu contul seed `startup.agrosense`:
- pagina se încarcă cu datele reale;
- fără sesiune API-ul răspunde 403; URL invalid → 400; min > max → 400;
- o salvare validă ajunge în DB, apoi am readus valorile la cele inițiale.

**Observații:**
- Node-ul implicit din sistem e v18, dar Next 16 cere ≥ 20.9. Folosește `nvm use 20`.
- Bug găsit, încă nereparat: la onboarding, pasul 1 trimite `legalType`, dar `onboarding-persist.ts` citește `legalEntityType`. Din cauza asta tipul juridic nu se salvează la onboarding (acum se poate seta din Settings).
- Schimbarea numelui nu se vede în sesiunea JWT până la următorul login.

---

## 2026-11-30 · Punct de pornire (sesiune nouă pe Linux)

**Ce s-a făcut:** creat acest fișier `LOGS.md`. Nicio schimbare de cod.

**Starea proiectului la acest moment** (commit `96708b1` — „O schimbare pentru a trece pe proiect local in linux”):

- **Stack:** Next.js 16 (App Router) + React 19, TypeScript, Tailwind 4, Prisma 6 + PostgreSQL, NextAuth 4 (email/parolă cu bcrypt + Google), Zod, Recharts. Stripe e instalat, dar încă nefolosit.
- **Concept:** platformă care leagă trei roluri — **Startup**, **Investitor**, **Expert**.
- **Funcționează deja:**
  - Pagini publice de marketing: `/`, `/startups`, `/investors`, `/experts`, `/pricing`.
  - Autentificare (signin / signup / continue / error) și onboarding pe roluri (wizard în 6 pași pentru startup și investitor; rolul se alege la pasul 0).
  - **Startup ↔ Expert:** invitații (de la startup) și aplicații (de la expert) bidirecționale, acceptare/refuz/retragere, colaborări cu terminare + rating privat 1–5.
  - **Investitor ↔ Startup:** cereri de interes bidirecționale (`InvestmentInterest`) + evidența investițiilor introduse manual de startup (`Investment`), cu analytics (sumă cumulată, runde, equity, top investitori).
  - **Notificări in-app** create în aceeași tranzacție cu acțiunea (ultima migrare: `20260723092546_add_notifications`).
  - Dashboard-uri pentru toate cele trei roluri (overview, browse, notificări etc.).
- **Încă „Coming soon” (placeholder `ComingSoonPage`):**
  - Expert: `casestudies`, `messages`, `payments`, `profile`, `reviews`
  - Investitor: `analytics`, `consultations`, `experts`, `portfolio`, `settings`, `vault`
  - Startup: `auditlogs`, `portfolios`, `settings`
- **Notă:** istoricul vechi de git nu a fost adus pe Linux (repo-ul are un singur commit), iar conversațiile anterioare nu sunt accesibile pe această mașină — starea de mai sus e reconstituită din cod și din comentariile din el.
