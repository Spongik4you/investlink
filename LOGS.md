# InvestLink — Jurnal de schimbări

Fiecare schimbare făcută în proiect se adaugă aici, cea mai nouă sus.
Format: data · ce s-a schimbat · fișiere atinse · observații.

---

## 2026-12-12 · UI etapa 4: animații, bare mai transparente, sticlă pe pagina principală

**Ce s-a făcut:**
- **Topbar și bara de jos:** mai transparente. Bara de jos are materialul ei (`glass-clear`); ferestrele și meniurile au rămas cum erau.
- **Pagina principală:** navbar-capsulă din sticlă metalică (pe toate paginile publice), meniu de telefon din sticlă, butoane rotunde, carduri cu colțuri de 24px, fundal discret în hero. Blocurile apar la derulare. Conținutul paginilor Investors, Startups, Experts și Pricing nu a fost restilizat.
- **Ferestre:** toate cele 6 folosesc acum `shared/Sheet.tsx` (element `<dialog>`):
  - urcă de jos pe telefon, se măresc din centru pe laptop, cu animație și la închidere;
  - se închid cu X, Escape, apăsare pe fundal și tragere în jos (telefon);
  - nu se închid cât timp se trimite ceva;
  - la „Record investment”, dacă s-a scris ceva, fundalul și tragerea nu mai închid, ca să nu se piardă datele. X, Cancel și Escape închid.
- **Panoul „More”:** se închide și prin tragere în jos.
- **Taburi, bara de jos, grilă/listă, perioada graficului:** pastila activă alunecă (`SlidingPill.tsx`). Taburile răspund la apăsare fără să aștepte serverul.
- **Restul:** meniurile cresc din butonul lor, cardurile apar pe rând, paginile intră lin, butoanele cedează la apăsare.
- **Telefon:** titlurile taburilor nu se mai taie („Collaborations” la expert).
- Fără bibliotecă nouă, doar CSS. Cu „Reduce motion” activ în sistem, animațiile devin instantanee.

**Fișiere:** `src/app/globals.css`, `src/app/(public)/layout.tsx`, `src/app/(public)/page.tsx`, `components/layout/Navbar.tsx`, `components/layout/NavbarAccount.tsx`, `components/marketing/*` (Hero, BetaNotice, HowItWorks, PlatformFeatures, RoadmapSection, StatsRow), `components/ui/IconTile.tsx`, `dashboard/shared/` (nou: `Sheet`, `SlidingPill`, `PageTabsNav`; modificat: `DashboardLayoutClient`, `PageTabs`, `directory`, `NotificationBell`, `AccountMenu`, `EndCollaborationButton`, `settings/ui`, `messages/Thread`, `messages/Composer`), cardurile din directoare, `InvestmentFormModal`, `CumulativeChart`

**Testat:**
- `tsc`, eslint pe dashboard și `npm run build`: fără erori.
- Vizual, laptop și telefon (375px): startup, expert și investitor, plus pagina principală. Fără derulare orizontală pe paginile măsurate.
- Foaia: Escape, fundal, tragere lentă scurtă (revine), tragere lungă și gest rapid (închid), date păstrate în formularul de investiții.

**Neverificat / de știut:**
- Nu s-a testat pe un iPhone real sau în Safari; tragerea a fost simulată.
- Fluiditatea nu a putut fi apreciată: panoul de previzualizare rulează animațiile lent.
- Ferestrele „End collaboration” și „Express interest” către investitor (startup) folosesc aceeași componentă, dar nu au fost deschise.
- Serverul dev nu a observat o dată modificarea din `globals.css`; a fost nevoie de repornire.

---

## 2026-12-12 · Mesagerie: timpul real repornit (pachetele noi Ably)

**Defect:** Ably refuza des pachetul `ably` 2.30 (eroarea 40168, cont cu tarifare MAU). Conexiunea cădea, iar mesageria trecea pe verificare periodică, deci mesajele apăreau cu întârziere.

**Ce s-a făcut:**
- `ably` a fost înlocuit cu `@ably/pubsub-device` (browser) și `@ably/pubsub-server` (server), versiunea 3.4.
- `new Ably.Realtime` → `createClient`; `new Ably.Rest` → `createHttpClient`. Logica de token, canale și reconectare e neschimbată.

**Fișiere:** `package.json`, `package-lock.json`, `src/lib/realtime/server.ts`, `shared/messages/realtime-client.ts`, `shared/messages/use-thread.ts`

**Testat:**
- `tsc`, eslint pe fișierele de mesagerie și `npm run build`: fără erori.
- Browser, ca Plativo: token acceptat din prima (201), fără erori 400 în 20 de secunde, fără iconița „offline”.
- Server → browser: un eveniment publicat de server a ajuns în browser la ~0,25 s după răspuns.

**Neverificat / de știut:**
- Pachetele noi cer oficial Node ≥ 22, iar local rulăm Node 20.20. Merge (token și publicare testate), dar `npm install` afișează avertismente `EBADENGINE`. Recomandat: trecerea la Node 22, local și pe server.
- Nu s-a trimis un mesaj nou între două conturi și nu s-a testat reînnoirea token-ului după 10 minute.

---

## 2026-12-12 · UI etapa 3: sticlă (Liquid Glass), topbar metalic, butoane rotunde

**Scop:** aspect ca în iOS 26/27: blur, sticlă, puțin metalic, butoane mici rotunde. Făcut și verificat pe startup (laptop și telefon).

**De știut:** topbarul, meniul, bara de jos și ferestrele sunt componente comune, deci expertul și investitorul au primit deja același aspect. O versiune separată doar pentru startup ar fi însemnat cod dublat.

**Ce s-a făcut:**
- **Materiale noi** în `globals.css`:
  - `glass`: panouri de sticlă (blur 24px, saturație, margine luminoasă);
  - `glass-metal`: sticlă cu reflexe argintii, pentru topbar;
  - `icon-btn`: buton rotund mic, cu luciu metalic;
  - `app-backdrop`: fundal foarte discret colorat, ca sticla să aibă ce reflecta;
  - cu „Reduce transparency” activ în sistem, sticla devine suprafață plină.
- **Topbar (toate paginile):** capsulă plutitoare metalică. Paginile se derulează pe sub ea; înainte nu trecea nimic pe dedesubt și blurul nu se vedea.
- **Laptop:** meniul lateral e un panou de sticlă plutitor, cu colțuri de 24px.
- **Telefon:**
  - bara de jos e o capsulă de sticlă plutitoare;
  - „More” deschide un panou de sticlă care urcă de jos, cu paginile în grupuri rotunjite (înainte era un sertar din stânga);
  - lista de conversații se derulează pe sub bara de jos.
- **Butoane:** clopoțel, închidere, înapoi, atașare, trimitere, editare și ștergere sunt rotunde. Butoanele cu text (Invite, Save, Accept…), taburile, căutarea și filtrele sunt capsule. Avatarele cu inițiale sunt rotunde.
- **Panouri de sticlă:** notificări, meniul de cont, membrii conversației, mențiuni, bara de salvare și cele 6 ferestre (pe telefon plutesc, cu toate colțurile rotunjite).

**Fișiere:**
- `src/app/globals.css`
- `shared/`: `DashboardLayoutClient`, `NotificationBell`, `AccountMenu`, `PageTabs`, `directory`, `settings/ui`, `messages/*`
- cardurile, secțiunile și ferestrele din dashboard (doar clase de stil)

**Testat:**
- `tsc` și eslint pe dashboard: fără erori.
- Browser, ca Plativo, pe laptop: Dashboard (derulare, notificări, meniul de cont), Messages, Investors → Discover, Analytics.
- Browser, ca Plativo, la 375px: Dashboard, panoul „More”, Experts → Discover cu fereastra „Invite”, Messages și o conversație, Settings cu bara de salvare. Nu s-a trimis și nu s-a salvat nimic.
- Curl: dashboard, Startups și Settings pentru expert și investitor răspund cu 200 și au topbarul nou.

**Neverificat / de știut:**
- Nu a fost testat pe un iPhone real sau în Safari, doar în Chromium la 375px.
- Expertul și investitorul nu au fost văzuți vizual.
- Refracția adevărată din Liquid Glass (îndoirea imaginii la margini) nu e posibilă în Safari din CSS; efectul e făcut din blur, saturație și reflexe.
- Ferestrele tot nu se închid cu Escape sau cu apăsare pe fundal. Urmează în etapa de animații.
- Problema cu timpul real din mesagerie, găsită aici, e rezolvată în intrarea de mai sus.

---

## 2026-12-10 · UI etapa 2: setări grupate (iOS), foi modale, titluri curățate

**Ce s-a făcut:**
- **Setările (toate cele 3 roluri)** sunt acum liste grupate, ca în Settings din iOS. Totul s-a schimbat într-un singur fișier comun, `shared/settings/ui.tsx`:
  - **Secțiuni:** titlul e mic și gri, deasupra unui card; descrierea apare sub card, ca nota de subsol din iOS.
  - **Câmpuri:** fiecare e un rând, despărțit de următorul printr-o linie fină. Pe desktop eticheta stă în stânga (220px) și câmpul în dreapta; pe telefon eticheta stă deasupra. Chip-urile și textele lungi (`wide`) stau sub etichetă.
  - **Câmpuri de introdus:** fără margine, pe fundal gri; la focus devin albe, cu un inel albastru.
  - **Chip-uri:** cele selectate sunt pline, albastre.
  - **Bara de salvare:** apare doar când ai modificări nesalvate, o eroare sau confirmarea „Saved”. Plutește deasupra barei de taburi de pe telefon și are butoane rotunjite. Pe telefon, textul „You have unsaved changes” e ascuns, ca bara să încapă pe un rând.
  - **Lățime:** formularul are cel mult 860px și e centrat.
- **Modalele (6 la număr):** invitație expert, interes investitor, aplicare la startup, interes startup, încheiere colaborare, investiție nouă.
  - **Telefon:** foaie care urcă de jos, cu „mâner” gri, colțuri de 20px și fundalul din spate ușor blurat.
  - **Desktop:** fereastră cu colțuri de 20px.
  - Câmpurile din ele au același stil iOS.
- **Căutare și filtre** în cele 4 directoare: același stil de câmp, gri și fără margine.
- **Titluri duplicate scoase:** „Discover Investors / Experts / Startups” și „Startups looking for experts” repetau tab-ul activ. Subsecțiunile reale („History”, „Sent Invitations”) au rămas.

**Fișiere:**
- `shared/settings/ui.tsx`
- cele 3 formulare `*SettingsForm.tsx` (lățime, câmpul de email dezactivat)
- cele 4 secțiuni de director
- cele 4 carduri de director, `EndCollaborationButton.tsx`, `InvestmentFormModal.tsx`

**Testat:**
- `tsc` și eslint (`src/components/dashboard`): fără erori.
- **Browser, ca Plativo:**
  - Settings pe desktop (1280px) și pe telefon (375px).
  - Am modificat orașul: bara de salvare a apărut deasupra barei de taburi, pe un rând. După Discard, valoarea a revenit și bara a dispărut. Nu s-a salvat nimic în DB.
  - Foaia „Invite” pe telefon: am deschis-o și am închis-o cu Cancel, fără trimitere.
  - Experts → Discover pe desktop: fără titlul dublat.
- **Curl:** setările expertului și investitorului afișează secțiunile grupate (6, respectiv 5 secțiuni).

**Neverificat / de știut:**
- Setările expertului și investitorului nu au fost văzute vizual.
- Foile nu se închid cu Escape sau cu apăsare pe fundal. Era așa și înainte; le fac în etapa de animații, împreună cu o componentă comună `Sheet` (glisare în jos, animație de intrare).
- Dashboard-urile, Analytics și Notifications sunt doar recolorate din etapa 1, nu redesenate.

---

## 2026-12-10 · UI etapa 1: design unic (stil Apple) și bară de taburi pe telefon

**Scop:** un singur limbaj vizual pentru toate rolurile. Pe telefon, aplicația arată și se folosește ca o aplicație iOS.

**Ce s-a făcut:**
- **Design tokens** în `globals.css` (`@theme` din Tailwind 4), o singură sursă pentru culori, raze și umbre:
  - `canvas`, `surface`, `fill` (fundaluri);
  - `ink` … `ink-4` (text);
  - `line`, `line-soft`, `line-strong` (margini);
  - `accent`, `success`, `warning`, `danger`, plus variantele `-soft`;
  - `rounded-card` (16px), `shadow-card`, `shadow-float`.
- **Culorile scrise direct** (`text-[#9CA3AF]` etc., ~990 de apariții în 53 de fișiere) au fost înlocuite mecanic cu tokens. Au rămas doar câteva nuanțe de galben/portocaliu, pentru stele și avertismente.
- **Fontul:** SF Pro pe dispozitivele Apple; în rest Inter, încărcat acum corect prin `next/font` (înainte era doar cerut în CSS, fără să fie încărcat).
- **Scheletul (`DashboardLayoutClient`):**
  - **Desktop:**
    - meniu lateral translucid, în stilul barei laterale din macOS;
    - antet lipicios, translucid, cu titlu mare;
    - conținutul centrat, cu lățimea maximă de 1200px;
    - am scos căutarea globală din antet, care nu făcea nimic.
  - **Telefon:**
    - **bara de taburi jos, ca în iOS:** paginile principale plus Settings;
    - **„More”:** la startup (6 pagini) apar primele 4 plus „More”, care deschide meniul complet; la expert și investitor încap toate;
    - **mesaje necitite:** apar ca insignă pe tabul Messages;
    - **conversație deschisă:** bara de jos se ascunde, ca în Messages pe iPhone;
    - **marginile ecranului:** se respectă zona de siguranță (`safe-area`).
  - Butonul ☰ din antet a fost eliminat. Meniul complet se deschide din „More”.
- **Taburile paginilor** (`PageTabs`): control segmentat, ca în iOS. Pe telefon ocupă toată lățimea.
- **Cardurile:** rază de 16px și umbră fină. Butoanele și câmpurile au raza de 9–10px.
- **Mesageria:** își calculează înălțimea din variabilele `--header-h` și `--tabbar-h`, ca să încapă exact între antet și bara de jos.

**Fișiere:**
- `src/app/globals.css`, `src/app/layout.tsx`
- `shared/DashboardLayoutClient.tsx`, `shared/PageTabs.tsx`, `shared/messages/MessagesPageContent.tsx`
- plus 53 de fișiere din `src/components/dashboard` și `src/app/dashboard` (doar culori și raze)

**Testat:**
- `tsc`: fără erori. Eslint: fără erori noi; singura eroare e veche, în `OnboardingFlowClient.tsx`.
- Curl: toate paginile celor 3 roluri răspund cu 200.
- **Browser, ca Plativo, desktop:** Dashboard; Investors → Discover în listă.
- **Browser, la 375px:**
  - Investors → Discover; Dashboard;
  - Messages: lista ocupă exact spațiul, fără derulare în plus;
  - conversația deschisă: bara de jos dispare, câmpul de scris stă jos;
  - „More” deschide meniul complet.
- Fără depășire orizontală.

**Neverificat / urmează:**
- Expertul și investitorul nu au fost văzuți vizual, doar prin curl.
- Paginile de setări nu sunt încă în stil de liste grupate iOS. Urmează în etapa 2.
- Titlurile din interiorul secțiunilor dublează încă antetul. Urmează în etapa 2.
- Modalele sunt doar recolorate, nu redesenate.
- Site-ul public și onboarding-ul nu au fost atinse.

---

## 2026-12-10 · Meniu unificat: o pagină per tip de om, cu taburi

**Scop:**
- Fiecare tip de om (investitori, experți, startup-uri) avea două pagini în meniu: una pentru cererile proprii, alta pentru căutare. Le-am unit într-o singură pagină cu taburi.
- Toate rolurile au acum același schelet de meniu și aceleași denumiri. Asta e moștenirea celor 3 designuri inițiale diferite.

**Meniul nou** (paginile „coming soon” sunt ascunse din meniu; rutele lor încă merg prin URL):
- **Startup:**
  - Dashboard;
  - Investors (Requests · Discover);
  - Experts (Team · Applications · Discover);
  - Messages;
  - Analytics.
- **Expert:**
  - Dashboard;
  - Startups (Invitations · Collaborations · Discover);
  - Messages.
- **Investitor:**
  - Dashboard;
  - Startups (Requests · Discover);
  - Messages.
- **Toate rolurile**, sub „Account”: Notifications · Settings. „Profile Settings”, „User Preferences” și „System Settings” au devenit toate „Settings”, cu ruta `/dashboard/expert/settings` în loc de `/profile`.

**Ce s-a făcut:**
- **Taburi:** `shared/PageTabs.tsx`.
  - Tab-ul activ e în URL (`?tab=discover`), deci merge cu Back, se poate partaja și e randat pe server.
  - Tab-urile au insigne cu numărul de lucruri în așteptare: cereri, aplicații, invitații, colaborări active.
  - Pe telefon, bara de taburi se derulează orizontal.
  - Datele mici (cererile) se încarcă mereu, pentru numere; directorul de căutare se încarcă doar pe tab-ul Discover.
- **Grilă ⇄ listă în căutare:** `shared/directory.tsx`, cu `LayoutToggle`, `DirectoryResults` și `DirectoryRow`.
  - Alegerea se ține minte per director, în localStorage.
  - În listă, fiecare rând are avatar, nume, subtitlu, maximum 3 etichete, detaliul (tichet, tarif, etapă) și butonul de acțiune.
  - Pe telefon, etichetele sunt ascunse.
  - Cele 4 carduri (investitor, expert, startup pentru expert, startup pentru investitor) au primit prop-ul `layout`; cardul din grilă și modalele sunt neschimbate.
- **Filtrele:** pe telefon câte două pe rând, ca să nu se mai trunchieze; numărul de rezultate și comutatorul stau pe același rând.
- **Redirecționări** (`next.config.ts`, 307):
  - `browse-investors` → `investors?tab=discover`;
  - `startup/applications` → `experts?tab=applications`;
  - `expert/opportunities | browse | portfolio` → `expert/startups` (cu tab-ul potrivit);
  - `expert/profile` → `expert/settings`;
  - `investor/interests | browse` → `investor/startups`.
  
  Notificările deja salvate în DB și bookmark-urile duc astfel în locul corect.
- **Linkuri interne actualizate:** notificările noi (`notify.ts`), dashboard-urile celor 3 roluri și meniul de cont.
- **Configurațiile de meniu** (`*-nav-config.ts`): rescrise după același model, cu secțiunile `main` și `account`. `DashboardLayoutClient` afișează secțiunea principală și „Account”.
- **Startup Experts:** directorul de căutare a fost scos din tab-ul Team și mutat în Discover.

**Fișiere:**
- noi:
  - `src/components/dashboard/shared/PageTabs.tsx`, `directory.tsx`
  - `src/app/dashboard/expert/startups/page.tsx`, `src/app/dashboard/investor/startups/page.tsx`
- mutat: `expert/profile/page.tsx` → `expert/settings/page.tsx`
- șterse (acum redirecționări):
  - `startup/browse-investors`, `startup/applications`
  - `expert/opportunities`, `expert/browse`, `expert/portfolio`
  - `investor/interests`, `investor/browse`
- modificate:
  - `next.config.ts`
  - `startup/investors/page.tsx`, `startup/experts/page.tsx`
  - cele 3 configurații de meniu, `DashboardLayoutClient.tsx`
  - cele 4 carduri și cele 4 secțiuni de director
  - `StartupExpertsPageContent.tsx`, `notify.ts`, `AccountMenu.tsx`
  - cele 3 dashboard-uri

**Testat:**
- `tsc` (fără tipurile vechi generate în `.next`) și eslint: fără erori.
- Serverul de dezvoltare a fost repornit, pentru `next.config`.
- Curl, pentru toate cele 3 roluri:
  - toate taburile răspund cu 200, iar un tab necunoscut cade pe primul;
  - toate cele 8 rute vechi răspund cu 307 spre destinația corectă;
  - paginile „coming soon” (ex. `expert/payments`) răspund încă cu 200.
- Meniul expertului și al investitorului: Dashboard, Startups, Messages, Notifications, Settings. Taburile expertului au numere (Invitations 1, Collaborations 1).
- În browser, ca Plativo:
  - meniul nou;
  - Investors → Discover, în grilă și în listă;
  - Experts → Team;
  - la 375px: Experts → Discover în listă, cu filtrele pe două rânduri și fără depășiri.

**Neverificat:**
- Paginile expertului și investitorului doar prin curl, nu vizual.
- Butoanele din listă deschid aceleași modale ca în grilă (același cod), dar nu le-am apăsat.
- Titlurile din interiorul secțiunilor („Discover Investors” etc.) dublează acum tab-ul. Le curățăm în etapa de UI.

---

## 2026-12-10 · Onboarding: conturile deja înscrise nu se mai pot strica

**Defect:**
- `/onboarding` se deschidea și pentru conturile deja înscrise.
- Butonul „Continue” din primul ecran apela `/api/onboarding/role`, care schimba tipul contului și îl punea înapoi pe `onboardingStatus: IN_PROGRESS`.
- Efectul: dashboard-ul devenea inaccesibil (middleware-ul trimitea înapoi la onboarding), iar la alt rol profilul vechi rămânea orfan.
- `/api/onboarding/complete` putea fi retrimis și suprascria profilul editat între timp din setări.

**Ce s-a făcut:**
- `src/app/onboarding/page.tsx`: citește starea din DB, nu din JWT (care poate fi învechit). Contul cu status `COMPLETED` e redirecționat la dashboard-ul rolului său.
- `src/app/api/onboarding/role/route.ts` și `src/app/api/onboarding/complete/route.ts`: răspund cu 409 „Onboarding is already complete.” pentru conturile înscrise. Rolul și profilul se schimbă doar din setări.

**Testat** (curl, ca Ana, cont de expert înscris):
- `/onboarding` → 307 spre `/dashboard/expert`;
- `POST /api/onboarding/role` cu `INVESTOR` → 409;
- `POST /api/onboarding/complete` → 409;
- delogat, `/onboarding` → 307 spre signin.

Contul Anei a rămas `EXPERT` / `COMPLETED`, iar dashboard-ul răspunde cu 200. `tsc` trece.

**Date verificate:** în DB, 18 conturi sunt `COMPLETED` și 2 `IN_PROGRESS`. Cele 2 nu au nici payload, nici profil, deci n-au terminat niciodată onboarding-ul și n-au fost afectate de defect.

**Neverificat:**
- Un cont nou, neînscris, care parcurge onboarding-ul cap-coadă după schimbare. Nu am creat conturi noi pe baza de date comună. Logica pentru conturile neînscrise nu s-a schimbat.
- Pașii onboarding-ului pe telefon, din același motiv.

---

## 2026-12-10 · Mobil, etapa 4: finisare (site public, autentificare, ținte de atingere)

**Ce s-a făcut:**
- **Meniu pe telefon în site-ul public** (`Navbar.tsx`): sub 768px, linkurile Home / Investors / Startups / Experts / Pricing erau ascunse și nu exista nimic în loc, deci de pe telefon nu se putea naviga între paginile publice.
  - A apărut butonul ☰, cu un meniu care se închide la navigare sau cu Esc.
  - Delogat, meniul include și „Sign In”, care în bară e ascuns pe telefon, ca să încapă „Get Started”.
- **`NavbarAccount.tsx`:** „Get Started” e mai compact pe telefon, iar placeholder-ul de încărcare e mai îngust.
- **Ținte de atingere mai mari pe telefon:**
  - 3M / 6M / 1Y / All din Analytics: de la 26px la 32px;
  - ✎/🗑 din tabelul de investiții: de la 27px la 35px;
  - chip-urile din setări: de la 33px la 36px, cu font de 13px;
  - câmpul „Add your own” ocupă tot rândul.
- **Filtrele din Browse:** numărul de rezultate („7 investors”) trece pe rândul lui pe telefon, deci listele de selectare nu se mai trunchiază („Investor ty…” → „Investor type”).

**Fișiere:**
- `src/components/layout/Navbar.tsx`, `NavbarAccount.tsx`
- `src/components/dashboard/shared/settings/ui.tsx`
- `startup/analytics/CumulativeChart.tsx`, `startup/InvestmentsSection.tsx`
- cele 4 directoare Browse:
  - `expert/StartupDirectorySection.tsx`
  - `startup/ExpertDirectorySection.tsx`, `startup/InvestorBrowseSection.tsx`
  - `investor/StartupBrowseSection.tsx`

**Testat:**
- `tsc` trece. Eslint nu are erori în fișierele modificate; cele 3 erori rămase există de dinainte, în `OnboardingFlowClient.tsx`, `ExpertStep1.tsx` și `InvestorStep1.tsx`.
- Auditul de lățime pentru paginile publice (`/`, `/experts`, `/investors`, `/startups`, `/pricing`), autentificare (`signin`, `signup`, `error`) și `/onboarding` la 375px, plus `/`, `/pricing` și `signin` la 768px: fără depășiri.
- Meniul public pe telefon: logat și delogat (cu „Sign In”); antetul se termină la 344 din 360px.
- Modalul „Express Interest” se deschide de jos. L-am închis fără să trimit.
- Filtrele din Browse arată „Investor type” întreg.
- Auditul țintelor de atingere, pe dashboard-ul, analytics-ul, browse-ul și setările startup-ului.

**Neverificat:**
- **Pașii 1–6 din onboarding pe telefon:** nu i-am parcurs, pentru că butonul „Continue” din primul ecran apelează `/api/onboarding/role`.
- Defectul de onboarding găsit aici a fost reparat imediat după; vezi intrarea de mai sus.
- Nu am testat pe un telefon real (iOS Safari, Android Chrome).
- Linkurile text („View all →”) rămân mici (18px), cum e normal pentru linkuri în text.

---

## 2026-12-10 · Mobil, etapa 3: paginile de conținut

**Scop:** am verificat toate cele 31 de pagini din dashboard, pentru toate cele trei roluri, și am reparat ce nu merge pe telefon.

**Cum s-a verificat:** un script care încarcă fiecare pagină într-un iframe de 375px și caută elementele care depășesc ecranul. Apoi am verificat vizual paginile cu conținut (multe sunt încă „coming soon”). Nicio pagină nu mai depășește lățimea, datorită etapei 1. Problemele rămase erau de înghesuire și de elemente tăiate.

**Ce s-a făcut:**
- **Tabelele de investiții** (Analytics) **și de experți** (startup):
  - erau într-un container `overflow-hidden`, iar pe telefon coloanele din dreapta, cu butoanele ✎/🗑 și „End”, erau tăiate și nu se puteau folosi;
  - acum se derulează orizontal (lățime minimă 640px);
  - tabelele din dashboard-urile startup și investitor au lățimea minimă de 520px, ca să se deruleze în loc să se înghesuie.
- **Ferestrele modale**:
  - sunt 6: Record investment, Express interest, Apply, Invite, Contact și End collaboration;
  - pe telefon devin panouri care urcă de jos, cu colțuri rotunjite sus și înălțime maximă 92% din ecran, cu derulare;
  - țin cont de zona de jos a iPhone-ului;
  - de la 640px în sus rămân centrate, ca înainte.
- **Cardurile cu cifre** de pe dashboard-uri:
  - sunt două pe rând pe telefon, în loc de unul (4 carduri ocupau un ecran întreg);
  - la startup sunt 3 carduri, iar ultimul ocupă tot rândul;
  - padding-ul e mai mic pe telefon.
- **Analytics:**
  - cercul de equity și legenda stau una sub alta pe telefon;
  - antetul graficului „Capital over time” și cel al secțiunii „Investments” se pot rupe pe două rânduri.
- **Filtrele din Browse** (toate cele 4 directoare): căutarea ocupă tot rândul, iar listele de selectare împart rândul următor.
- **Fonturile din câmpuri:** o regulă globală în `globals.css` pune 16px pe toate câmpurile sub 768px, ca iOS să nu facă zoom (setări, filtre, autentificare, modale).

**Fișiere:**
- `src/app/globals.css`
- tabele:
  - `InvestmentsSection.tsx`, `StartupExpertsPageContent.tsx`
  - `startup/overview/StartupOverviewSection.tsx`, `investor/overview/InvestorOverviewSection.tsx`
  - `expert/overview/ExpertOverviewSection.tsx`
  - `shared/DashboardSkeleton.tsx`
- modale:
  - `StartupDirectoryCardItem.tsx`, `ExpertDirectoryCardItem.tsx`
  - `InvestorCardItem.tsx`, `InvestmentFormModal.tsx`
  - `EndCollaborationButton.tsx`, `investor/StartupCardItem.tsx`
- analytics: `EquityDonut.tsx`, `CumulativeChart.tsx`
- filtre:
  - `expert/StartupDirectorySection.tsx`
  - `startup/ExpertDirectorySection.tsx`, `startup/InvestorBrowseSection.tsx`
  - `investor/StartupBrowseSection.tsx`

**Testat:**
- `tsc` trece; eslint fără erori.
- Auditul la 375px: toate cele 31 de pagini, ca Ana (expert), Andrei (investitor) și Plativo (startup), fără depășiri. La 768px: dashboard-ul și analytics-ul startup-ului.
- Vizual: dashboard-urile, Browse, Opportunities, Portfolio, Applications, Investors, Analytics și setările.
- Tabelul de investiții se derulează (640px într-un container de 326px).
- Panoul „Record investment” se deschide de jos. L-am închis fără să salvez.
- Câmpul de căutare are 16px pe telefon.

**Neverificat:**
- Celelalte 5 modale au primit aceeași schimbare, dar nu au fost deschise.
- Nu am testat pe un telefon real.
- Pe telefon, lista „Investor type” din Browse își trunchiază eticheta („Investor ty…”). Funcționează, dar arată tăiat.

---

## 2026-12-10 · Mobil, etapa 2: mesageria

**Scop:** mesageria să fie folosibilă pe telefon. Comutarea listă ↔ conversație exista deja; lipseau spațiul, țintele de atingere, acțiunile pe touch și comportamentul tastaturii.

**Ce s-a făcut:**
- **Pe tot ecranul:** pe telefon, mesageria ocupă tot spațiul de sub antet, fără margini, ramă sau colțuri rotunjite. Pe desktop rămâne cardul de dinainte.
- **Conversații:** rândurile din listă sunt mai înalte (64px), iar butonul „înapoi” are acum 40×40px.
- **Antetul și lista de membri** sunt mai compacte; lista de membri nu depășește ecranul.
- **Editare și ștergere pe touch:** pe dispozitivele fără hover, butoanele ✎ și 🗑 sunt mereu vizibile și mai mari. Înainte apăreau doar la hover, deci pe telefon nu se puteau folosi.
- **Câmpul de scriere:**
  - Pe telefon, Enter face rând nou și se trimite cu butonul, ca în aplicațiile de chat. Cu tastatură fizică, Enter trimite în continuare.
  - Font de 16px, ca iOS să nu facă zoom.
  - Butoanele 📎 și Trimite au 44px.
  - Ține cont de zona de jos a iPhone-ului.
  - Indiciul „Enter to send…” e ascuns pe telefon.
  - Lista de fișiere atașate are înălțimea limitată.
  - Același lucru și la editarea unui mesaj: 16px, butoane mai mari, fără indiciul de tastatură.
- **Atașamente:** imaginile și fișierele nu mai depășesc lățimea bulei.
- **Viewport:** am adăugat `interactive-widget=resizes-content` (`src/app/layout.tsx`). Pe Android, tastatura micșorează pagina, deci câmpul de scriere rămâne deasupra ei.

**Fișiere:**
- `src/components/dashboard/shared/messages/`: `MessagesPageContent.tsx`, `ConversationList.tsx`, `Thread.tsx`, `MessageList.tsx`, `Composer.tsx`
- `src/app/layout.tsx`

**Testat:**
- `tsc` trece; eslint fără erori.
- În browser, la 375px, ca Ana:
  - lista ocupă tot ecranul, iar rândurile au 64px;
  - „General” se deschide pe tot ecranul și nimic nu iese în lateral;
  - câmpul de scriere stă jos, are 16px și 44px înălțime, iar butonul Trimite are 44px;
  - „înapoi” revine la listă.
- Meta tag-ul viewport apare în HTML.
- Pe desktop, mesageria arată ca înainte.

**Neverificat:**
- Comportamentul real al tastaturii pe iOS Safari și Android. Pe iOS, `interactive-widget` nu e suportat, iar Safari derulează singur pagina.
- Nu am trimis mesaje de test, ca să nu umplu conversațiile.

---

## 2026-12-10 · Mobil, etapa 1: scheletul dashboard-ului și onboarding-ul

**Scop:** pe telefon, meniul lateral fix (220px) înghesuia conținutul dashboard-ului pe ~130px, pe toate paginile și la toate rolurile. La onboarding, panoul cu pași ocupa tot ecranul și împingea formularul în afara lui.

**Ce s-a făcut:**
- **Dashboard** (`DashboardLayoutClient.tsx`, comun pentru startup, expert și investitor), sub 768px (`md`):
  - meniul lateral devine un sertar care se deschide din butonul ☰;
  - sertarul se închide prin fundalul întunecat, butonul ✕, tasta Esc sau la navigare;
  - de la `md` în sus rămâne fix, ca înainte.
- **Antetul:**
  - titlul se trunchiază;
  - subtitlul se ascunde sub `sm`;
  - căutarea apare doar de la `lg` (oricum nu funcționa încă);
  - padding-ul conținutului e 16px pe telefon și 28px pe desktop;
  - înălțimea folosește `h-dvh`, ca bara browserului pe iOS și Android să nu taie conținutul.
- **Clopoțelul de notificări:** lista nu mai depășește lățimea ecranului.
- **Mesageria:** înălțimea panoului se adaptează la padding-ul mai mic de pe telefon. Layout-ul propriu-zis rămâne pentru etapa 2.
- **Onboarding** (`onboarding.module.css`, `@media (max-width: 860px)`):
  - panoul întunecat devine o bară subțire cu logo și rol;
  - formularul ocupă tot ecranul;
  - grilele cu 2–3 coloane trec pe o coloană;
  - butoanele Back / Continue sunt lipite jos, ținând cont de zona de jos a iPhone-ului;
  - câmpurile „Other” au font de 16px, ca iOS să nu facă zoom.

**Fișiere:**
- `src/components/dashboard/shared/DashboardLayoutClient.tsx`
- `NotificationBell.tsx`
- `messages/MessagesPageContent.tsx`
- `src/app/onboarding/onboarding.module.css`

**Testat:**
- `tsc` trece; eslint fără erori.
- În browser, la 375px, ca Ana (expert):
  - pe Browse și Messages nimic nu depășește lățimea ecranului;
  - sertarul se deschide (264px), navighează la Portfolio și se închide singur.
- Onboarding la 375px: bara de sus și formularul pe toată lățimea.
- La 768px meniul e fix, iar butonul ☰ e ascuns.

**Neverificat:**
- Pașii 1–6 ai onboarding-ului, cu butoanele lipite jos, nu au fost parcurși pe telefon (contul de test e deja înscris).
- Nu a fost testat pe un telefon real (iOS Safari).
- Paginile investitorului și startup-ului folosesc același schelet, dar nu au fost deschise separat.

---

## 2026-12-10 · Setări complete pentru toate rolurile + răspunsuri de onboarding recuperate

**Scop:** tot ce completează omul la onboarding se poate modifica în setări, pentru startup, expert și investitor. Neschimbabile: emailul, rolul și „How did you hear about us”.

**Ce s-a făcut:**
- **Componente comune de setări** (`src/components/dashboard/shared/settings/ui.tsx`):
  - secțiuni și câmpuri;
  - `ChipGroup`, alegere multiplă din listă, cu valori proprii;
  - `ChoiceSelect`, alegere unică, cu „Other…” și text liber;
  - `CountrySelect`;
  - bara fixă „Discard / Save changes”, cu „You have unsaved changes”;
  - hook-ul `useSettingsForm` (stare, „dirty”, reset, PATCH).
- **Listele de opțiuni din onboarding** sunt mutate în `src/lib/profile-options.ts`, ca setările să ofere exact aceleași alegeri.
- **Validare comună pe server** (`src/lib/settings/validation.ts`):
  - text, linkuri și numere;
  - etichetele curățate, taxonomia salvată în coduri, țările unificate.
- **Expert:** `Profile Settings` (`/dashboard/expert/profile`), care până acum arăta „Coming soon”. API: `PATCH /api/expert/settings`. Secțiuni:
  - identitate;
  - expertiză (categorie, competențe, sectoare);
  - tarif și disponibilitate, etape preferate;
  - mod de lucru, NDA, preaviz;
  - credențiale.
  - Tariful exact e opțional. Dacă lipsește, se folosește limita de jos a intervalului, pentru filtrul „< $X/h”.
- **Investitor:** `Settings` (`/dashboard/investor/settings`), care până acum arăta „Coming soon”. API: `PATCH /api/investor/settings`. Secțiuni:
  - profil și tip de investitor (cu „Other”);
  - teză (sectoare, etape, regiuni);
  - capital: tichet min/max, cu intervalele de la onboarding ca scurtături, plus risc și frecvență;
  - valori, board, co-investiții, implicare.
- **Startup:** formular rescris pe componentele comune, cu toate câmpurile din onboarding. Câmpuri noi: metrica principală, equity, evaluarea pre-money, venitul, background-ul fondatorilor, tracțiunea, finanțarea anterioară, modelul de colaborare și bugetul pentru experți. Listele cu virgulă au devenit chip-uri.
- **Defect reparat: răspunsuri de onboarding care nu ajungeau în profil**, pentru că numele câmpurilor nu se potriveau. Rămâneau doar în `User.onboardingPayload`.
  - Migrarea `20261210100000_profile_settings_fields` adaugă coloanele noi. Sunt doar coloane noi, opționale, compatibile cu codul vechi.
  - `onboarding-persist.ts` citește acum câmpurile corecte: `fundUse`, `minInvestment`, `categoriesOther`, „Other” cu flag-urile `*IsOther`, tichetul ca interval.
  - Intervalele („4–10”, „1 (Solo founder)”) se salvează ca limita de jos; înainte deveneau `null`.
- **Script de recuperare** `npm run db:backfill-profile-fields`:
  - recalculează profilul din payload-ul de onboarding;
  - completează doar câmpurile încă goale, deci nu suprascrie editările;
  - implicit e dry run; cu `-- --apply` scrie.
- `onboarding-persist.ts` și taxonomia folosesc importuri relative, ca să poată fi rulate din scripturile `prisma/`.

**Fișiere:**
- noi:
  - `src/components/dashboard/shared/settings/ui.tsx`
  - `src/lib/profile-options.ts`
  - `src/lib/settings/validation.ts`
  - `src/lib/dashboard/get-expert-settings.ts`, `get-investor-settings.ts`
  - `src/app/api/expert/settings/route.ts`, `src/app/api/investor/settings/route.ts`
  - `ExpertSettingsForm.tsx`, `InvestorSettingsForm.tsx`
  - `prisma/backfill-profile-fields.ts`
  - migrarea de mai sus
- modificate:
  - `prisma/schema.prisma`
  - `src/lib/onboarding-persist.ts`
  - `src/lib/dashboard/get-startup-settings.ts`
  - `src/app/api/startup/settings/route.ts`
  - `StartupSettingsForm.tsx`
  - paginile `/dashboard/expert/profile` și `/dashboard/investor/settings`
  - `package.json`

**Testat:**
- `tsc` trece; eslint fără erori.
- Migrarea e aplicată pe Neon.
- API, pentru fiecare rol: salvare reușită, linkuri invalide refuzate, tichet min > max refuzat, alt rol refuzat (403).
- Normalizarea la salvare:
  - „Climate science” rămâne ca text liber;
  - „🤖 AI / ML” devine `ai`;
  - „românia” devine „Romania”;
  - „syndicate lead” devine `other` + „Syndicate lead”.
- Valorile conturilor de test au fost readuse după test.
- În browser, ca Ana: secțiunile se încarcă, chip-urile se bifează, „unsaved changes” și „Discard” funcționează, consola nu are erori.
- Recuperarea, aplicată la cererea utilizatorului: 8 profiluri, 45 de câmpuri completate. Rulată din nou, nu mai are nimic de completat, deci e idempotentă.

**Neverificat / de făcut:**
- Paginile investitorului și startup-ului au fost verificate prin curl și API, nu vizual.
- `next build` nu a fost rulat.
- Preferințele de notificări din pasul 6 al onboarding-ului nu sunt încă editabile.

---

## 2026-12-08 · Date de profil unificate: taxonomie comună + script de curățare

**Problema:** aceeași valoare era salvată în mai multe forme: „Angel” / „angel”, „Pre-seed” / „pre-seed”, „🤖 AI / ML” / „AI”, „România” / „Romania”. Filtrele afișau dubluri (`Angel, angel, corp, family, pe`) și sortau greșit.

**Ce s-a făcut:**
- **Taxonomie comună** în `src/lib/taxonomy/index.ts`, cu cod + etichetă + iconiță + aliasuri pentru: tip investitor, sectoare (o singură listă pentru toate rolurile), etape, regiuni, risc, frecvență, categorie expert, disponibilitate. Mai conține:
  - `canonicalCountry` pentru țări;
  - `cleanLabel` / `cleanLabels` pentru textul liber: fără emoji, prima literă mare, acronimele corectate („ui/ux” → „UI/UX”). Nu face Title Case, ca să nu strice „PostgreSQL” sau „Node.js”.
- **În DB se salvează codul** (`angel`, `pre-seed`, `fintech`). Eticheta se pune doar la afișare. Valorile „Other” rămân text liber, curățat.
- **Scrieri normalizate:** onboarding (`onboarding-persist.ts`), setările startup-ului (API + formular), seed-ul.
- **Opțiunile din onboarding** (sectoare, etape, regiuni) vin din taxonomie, deci etichetele sunt identice peste tot. La experți s-a adăugat categoria „Design & Product”.
- **Setări startup:** „Industries” e acum o listă de chip-uri din taxonomie, nu text separat prin virgulă.
- **Filtre și carduri:** loader-ele transformă codurile în etichete. Filtrele arată doar valorile prezente, în ordine logică (Pre-Seed → Seed → Series A…). Funcționează și pe date încă necurățate.
- **Defecte reparate pe drum:**
  - etapele preferate ale experților nu se salvau deloc (erau citite din pasul 5, dar se aleg la pasul 3);
  - „Other” la categoria / disponibilitatea expertului și la etapa startup-ului pierdea textul scris.
- **Script de curățare** `npm run db:normalize-taxonomy`:
  - implicit e dry run: arată fiecare modificare și valorile fără cod;
  - cu `-- --apply` scrie în DB;
  - e idempotent.

**Fișiere:**
- nou: `src/lib/taxonomy/index.ts`, `prisma/normalize-taxonomy.ts`;
- modificate: `src/lib/onboarding-persist.ts`, `src/app/api/startup/settings/route.ts`, `StartupSettingsForm.tsx`, `InvestorStep3`, `StartupStep2`, `ExpertStep2`, `ExpertStep3`, loader-ele din `src/lib/dashboard/` (investors-for-startup, expert-directory, startup-directory, startups-for-investor, investment-interests, received-interests, applications, investor-overview, expert-overview), `src/lib/marketing/get-expert-categories.ts`, `InvestorBrowseSection`, `StartupBrowseSection`, `ExpertDirectorySection`, `prisma/seed.ts`, `package.json`.

**Testat:**
- `tsc` trece. Eslint nu are erori noi (cele 2 din `ExpertStep1` / `InvestorStep1` existau deja).
- Normalizarea, rulată pe toate valorile reale din DB. Builder-ele de onboarding, rulate cu payload-uri care includ „Other”.
- `PATCH /api/startup/settings` salvează coduri.
- Filtrele, verificate prin curl. „Investor type” arată acum: Angel Investor, Family Office, Private Equity, Corporate Investor.
- Browse Startups, verificat în browser.
- Dry run: 18 profiluri, 62 de câmpuri de actualizat. Valori fără cod: regiunile „Moldova” și „Romania”, frecvența „2–4 per year”, sectorul „Investments”.

**Curățarea DB (aplicată, la cererea utilizatorului):**
- `--apply` a actualizat 17 profiluri, 60 de câmpuri. Plativo fusese deja normalizat la testul de setări.
- Dry run-ul rulat după aceea: 0 modificări, deci scriptul e idempotent.
- Filtrele și Browse Startups, reverificate după curățare.

**Neverificat / de făcut:**
- Dacă Vercel folosește aceeași bază Neon, site-ul publicat (cod vechi) afișează acum codurile brute („angel”, „pre-seed”) până la push + deploy.
- `next build` nu a fost rulat.
- Ciornele de onboarding salvate cu etichetele vechi („🤖 Artificial Intelligence”) se salvează corect, dar chip-ul nu apare bifat la revenire.

---

## 2026-12-08 · Mesagerie — faza 3: timp real, fișiere, mențiuni, bază mai solidă

**Decizii:** hosting pe Vercel, timp real prin Ably, fișiere în Cloudflare R2.

**Ce s-a făcut:**
- **Timp real (Ably):**
  - serverul publică după commit, cu `after()`: mesaje noi/editate/șterse, citiri („Seen” instant), schimbări de membri;
  - fiecare utilizator are un canal personal pentru listă, badge și clopoțel;
  - token de 10 min doar pentru conversațiile în care e membru activ, cu `clientId` = userId;
  - indicator „X is typing…”;
  - la reconectare se resincronizează din DB.
  - **Fără `ABLY_API_KEY` totul merge pe polling, ca înainte.**
- **Client rescris, mai stabil și mai rapid:**
  - trimitere optimistă (mesajul apare imediat), cu 3 reîncercări automate și apoi „Retry / Discard”;
  - `clientNonce` unic per expeditor: o retrimitere nu dublează mesajul;
  - cache per conversație: comutarea între conversații e instantă;
  - editare și ștergere optimiste, cu revenire la eroare;
  - buton „New messages / Latest” când nu ești jos în fir;
  - linkurile http(s) sunt clicabile;
  - componenta de 837 de linii e spartă în module: `ConversationList`, `Thread`, `MessageList`, `Composer`, `use-thread`, `use-uploads`, `realtime-client`, `ui`.
- **Server mai rapid:**
  - lista de conversații: 3 query-uri în paralel (ultimele mesaje printr-un singur `LATERAL`), în loc de câte unul per conversație;
  - prima încărcare a unei conversații: mesaje, antet și „Seen” în paralel;
  - notificările se scriu în lot (`createMany` / `updateMany`).
- **Fișiere atașate:**
  - max 5 per mesaj, 10 MB fiecare; imagini, PDF, Office, TXT, CSV (fără SVG, arhive, executabile);
  - încărcare directă în stocare cu URL semnat, cu bară de progres; din buton, paste sau drag & drop;
  - imaginile se afișează în fir, restul ca fișiere de descărcat;
  - descărcarea trece prin `/api/attachments/[id]`, care verifică accesul și face redirect la un URL semnat de 5 min;
  - mesaj șters → fișierele lui se șterg din stocare și nu mai pot fi descărcate;
  - local, fără chei R2, fișierele stau în `.uploads/` (ignorat de git).
- **Mențiuni:**
  - `@` în canalele de grup deschide lista membrilor; navigare cu săgeți, Enter/Tab alege;
  - serverul păstrează doar membrii activi al căror `@Nume` apare în text;
  - notificare separată `MESSAGE_MENTION`, iar cel menționat nu mai primește și cea obișnuită;
  - mențiunea ta e evidențiată în galben.
- Deschiderea conversației marchează citite și notificările de mențiune.

**Fișiere:**
- migrarea `20261208120000_messaging_phase3`: `clientNonce`, `mentionIds`, tabela `MessageAttachment`, tipul `MESSAGE_MENTION`. Doar adaugă; aplicată cu `migrate deploy`;
- noi:
  - `src/lib/realtime/{channels,server}.ts`, `src/lib/storage/index.ts`;
  - `src/lib/messaging/{mentions,realtime-sync}.ts`;
  - `src/app/api/realtime/token`, `src/app/api/conversations/[id]/attachments`, `src/app/api/attachments/[id]`, `src/app/api/uploads/local`;
  - componentele din `src/components/dashboard/shared/messages/`;
  - `docs/realtime-and-storage-setup.md`;
- modificate:
  - rutele de mesaje, citire, editare/ștergere și conversație directă;
  - rutele de invitații, final de colaborare și interese;
  - `notify.ts`, `server.ts`, `constants.ts`, `types.ts`;
  - badge-ul și clopoțelul;
  - `.gitignore`, `package.json` (`ably`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`).

**Testat:**
- API:
  - tip interzis → 400, prea mare → 400;
  - trimitere înainte de încărcare → 400, Content-Type greșit la încărcare → 400;
  - atașamentul altcuiva → 400;
  - neatașat, văzut de alt utilizator → 404;
  - același nonce de 2 ori → același mesaj (201, apoi 200);
  - descărcare pentru membri → 302 → 200, cu numele fișierului corect (diacritice);
  - mesaj șters → fișierul dă 404;
  - mențiune → `MESSAGE_MENTION` pentru Ana, notificare obișnuită pentru investitor;
  - mențiunea unui non-membru e ignorată;
  - lista arată „📎 Attachment”;
  - fără cheie Ably, token-ul dă 404.
- Browser (Ana):
  - lista de mențiuni și alegerea cu Enter, evidențierea;
  - trimiterea optimistă („Sending…” → confirmat);
  - imagine prin drag & drop: previzualizare locală, apoi servită de server;
  - rețea căzută → „Retry”, după revenire → trimis o singură dată (verificat în DB);
  - lista se actualizează.
- `tsc`, eslint (doar 3 avertismente vechi, din alte fișiere) și `next build` trec.

**Neverificat:**
- Timpul real cu Ably și stocarea în R2 nu sunt verificate, pentru că lipsesc cheile. Codul de rezervă (polling și `.uploads/`) e cel testat. Pașii de configurare sunt în `docs/realtime-and-storage-setup.md`.

**Observații:**
- Fișierele încărcate, dar netrimise rămân orfane în stocare; curățarea lor e planificată în faza 4.
- Mesaje de test „P3 TEST…” în General și Experts · Plativo.

---

## 2026-12-07 · Mesagerie — canalul „Doar investitori”

**Ce s-a făcut:**
- Canal nou per startup, **Investors**: fondatorul + investitorii cu interes acceptat, fără experți.
  - Se creează la primul investitor acceptat, deci fondatorii fără investitori nu au un canal gol.
  - La acceptarea unui interes, investitorul intră acum în General **și** în Investors, plus conversația privată cu fondatorul (ca înainte).
  - Un interes acceptat e definitiv (nu există tranziție din ACCEPTED), deci nu există ieșire din canal.
- În listă, canalele unui startup apar în ordinea General → Experts → Investors.
- Notificările din acest canal au titlul „New messages in #investors · Firma”.
- Backfill rulat pentru investitorii deja acceptați: 4 interese → 14 conversații, 32 de participanți în total.
- `package.json`: scriptul `db:backfill-conversations` nu pornea; argumentul JSON pentru ts-node își pierdea ghilimelele. Acum e pus între ghilimele simple.

**Fișiere:**
- `prisma/schema.prisma` + migrarea `20261208110000_add_investors_channel` (doar adaugă valoarea `STARTUP_INVESTORS` în enum; aplicată cu `migrate deploy`);
- `src/lib/messaging/membership.ts`, `src/lib/messaging/server.ts`;
- `src/lib/notifications/notify.ts`;
- `src/components/dashboard/shared/messages/MessagesPageContent.tsx`;
- `prisma/backfill-conversations.ts` (comentariu), `package.json`;
- `docs/messenger-plan.md`.

**Testat (API):**
- investitorul Andrei vede canalele Investors ale Plativo și AgroSense;
- fondatorul Plativo vede Investors;
- expertul Ana nu-l vede: GET și POST → 404;
- un mesaj al investitorului → 201 și notificarea fondatorului „New messages in #investors · Plativo”;
- antetul arată 2 membri.
- `tsc` și eslint trec.

**Observații:**
- Nu e verificat vizual în browser: browserul e logat ca expert, iar canalul nu îi e vizibil.
- Mesaj de test „P2 TEST investitori” în canalul Investors · Plativo.

---

## 2026-12-07 · Mesagerie — faza 2 implementată

**Ce s-a făcut:**
- **Notificare pentru mesaje noi** (`MESSAGE_RECEIVED`):
  - cel mult o notificare necitită per conversație; un mesaj nou o actualizează (text + oră) în loc să creeze alta;
  - titlu „New message from X” în privat sau „New messages in #general · Firma” în canale; textul e un rezumat de max 140 de caractere;
  - se marchează citită automat la deschiderea conversației, iar clopoțelul se reîncarcă imediat;
  - dacă mesajul e editat sau șters cât notificarea e necitită, rezumatul se actualizează („Message deleted”), ca textul șters să nu rămână vizibil.
- **Editare și ștergere** a propriilor mesaje, în primele 15 minute:
  - `PATCH` / `DELETE /api/messages/[id]`;
  - mesajul altcuiva → 404, deja șters → 409, după 15 minute → 403, conversație doar-citire → 403;
  - ștergerea e „soft”: ceilalți văd „Message deleted”;
  - în interfață: butoane creion/coș la hover, editare pe loc (Enter salvează, Esc anulează), eticheta „edited”.
- **Sincronizare:** polling-ul trimite `since` și primește și mesajele editate/șterse între timp, deci celălalt vede modificările fără reîncărcare.
- **„Sent” / „Seen”** sub ultimul meu mesaj în conversațiile private, după `lastReadAt` al celuilalt.
- **Bug reparat din faza 1:** într-o conversație goală polling-ul nu pornea; acum serverul acceptă `after` gol.

**Fișiere:**
- `prisma/schema.prisma` + migrarea `20261208100000_add_message_notification` (doar adaugă valoarea în enum; aplicată cu `migrate deploy`);
- `src/lib/notifications/notify.ts` (`notifyMessageReceived`, `refreshMessagePreview`);
- `src/lib/messaging/constants.ts` (nou), `src/lib/messaging/server.ts`;
- `src/app/api/conversations/[id]/messages/route.ts`, `src/app/api/conversations/[id]/read/route.ts`;
- `src/app/api/messages/[id]/route.ts` (nou);
- `src/components/dashboard/shared/messages/MessagesPageContent.tsx`, `src/components/dashboard/shared/NotificationBell.tsx`.

**Testat:**
- API (curl, fondator Plativo + expert Ana): 2 mesaje → o singură notificare; citirea o marchează; edit/delete propriu → 200; repetarea ștergerii → 409; editarea mesajului altcuiva → 404; text gol → 400; polling-ul celuilalt primește modificările în `changed`; `otherReadAt` se actualizează după citire; rezumatul notificării urmează editarea și ștergerea.
- Browser (Ana): trimitere, „Seen” după ce fondatorul citește, editare pe loc, ștergere.
- `tsc` și eslint trec.

**Observații:**
- Canalul „Doar investitori” a fost făcut separat (intrarea de mai sus).
- Au rămas mesaje de test („P2 TEST…”) în conversația privată Elena Bors ↔ Ana Rusu.

---

## 2026-12-07 · Mesagerie — faza 1 implementată

**Ce s-a făcut:** mesageria de bază, după `docs/messenger-plan.md`.

- **Baza de date:** modelele `Conversation`, `ConversationParticipant`, `Message` și enumurile `ConversationType` și `MessageKind`. Migrarea `20261207120000_add_messaging` (doar adaugă tabele) e aplicată cu `migrate deploy`, fără reset.
- **Membrii se actualizează automat**, în aceeași tranzacție cu acțiunea:
  - invitație/aplicație acceptată → expertul intră în General + Experts;
  - colaborare încheiată → expertul iese din ambele canale, dacă nu mai are altă colaborare vie cu startup-ul;
  - interes acceptat → investitorul intră în General și se deschide conversația privată cu fondatorul;
  - la fiecare intrare/ieșire apare un mesaj automat în canal.
- **Reguli pentru conversațiile private**, verificate la fiecare mesaj:
  - permise: fondator ↔ expert, fondator ↔ investitor, expert ↔ expert din același startup;
  - interzise: expert ↔ investitor;
  - după finalul colaborării, conversația devine doar citire.
- **API:** `GET /api/conversations`, `GET|POST /api/conversations/[id]/messages` (paginare `before`, polling `after`), `POST /api/conversations/[id]/read`, `POST /api/conversations/direct`, `GET /api/conversations/unread-count`. Mesaj de max 4000 de caractere; limită de 30 de mesaje pe minut.
- **Interfața:** pagina Messages pentru startup, expert și investitor:
  - lista conversațiilor, grupate pe startup + secțiunea „Direct messages”;
  - firul de mesaje, cu zile, grupare pe expeditor și mesaje automate;
  - lista de membri, cu buton de mesaj privat unde e permis;
  - bara „doar citire”;
  - polling la 4 s în conversația deschisă și la 30 s pentru listă și badge; se oprește când tab-ul e ascuns.
- **Meniu:** intrarea „Messages” e nouă la startup și investitor, iar la expert a înlocuit „coming soon”. Lângă ea apare un badge cu numărul de necitite.
- **Butoane „Message”** pe: colaborările active (startup ↔ expert), portofoliul expertului, interesele acceptate (ambele părți).
- **Backfill:** `npm run db:backfill-conversations` creează canalele pentru relațiile existente; e idempotent. Rulat o dată → 8 conversații, 18 participanți.
- `src/lib/prisma.ts`: timeout-ul tranzacțiilor e mărit la 20 s, din cauza latenței către Neon.

**Fișiere noi:**
- `src/lib/messaging/` (`db`, `names`, `access`, `membership`, `server`, `types`);
- `src/app/api/conversations/**`;
- `src/components/dashboard/shared/messages/**`;
- `src/app/dashboard/{startup,expert,investor}/messages/page.tsx`;
- `prisma/backfill-conversations.ts`;
- migrarea.

**Fișiere modificate:**
- `prisma/schema.prisma`, `src/lib/prisma.ts`, `package.json`;
- cele 3 rute API de accept/final;
- configurațiile meniului și `DashboardLayoutClient.tsx`;
- 4 loadere (`get-startup-collaborations`, `get-expert-collaborations`, `get-startup-investment-interests`, `get-investor-received-interests`) și 4 carduri.

**Testat:**
- `tsc` și `eslint` trec; au rămas doar 3 avertismente, care existau dinainte.
- API cu conturile seed: trimitere și listare; necitite corecte; investitorul primește 404 pe canalul Experts; expert → investitor privat dă 403; un startup străin primește 404; polling cu `after`; marcare ca citit; mesaj gol → 400; fără login → 401.
- Final de colaborare și reintrare: testate într-o tranzacție anulată. Expertul iese din canale, conversația privată devine doar citire, apar mesajele automate; la reintrare redevine membru.
- În browser (expert Ana): lista, firul, trimiterea cu Enter, lista de membri, badge-ul; fără erori în consolă.

**Observații:**
- În conversațiile Plativo au rămas mesajele de test (conțin „TEST”).
- Pe mobil, meniul lateral al dashboard-ului are lățime fixă și strivește conținutul. Problema exista dinainte, pe toate paginile dashboard-ului.
- `next dev` trebuie repornit după `prisma generate`, altfel modelele noi lipsesc (eroare 500).

---

## 2026-12-07 · Plan: mesageria platformei (fără cod)

**Ce s-a făcut:** am scris planul concret al mesageriei în `docs/messenger-plan.md`, după deciziile discutate:
- **Canale per startup:** General (fondator + experți + investitori) și Experți (fondator + experți).
- **Conversații private:** fondator ↔ expert, fondator ↔ investitor (deschisă automat când se acceptă interesul), expert ↔ expert din același startup. **Fără** expert ↔ investitor.
- **La final de colaborare:** expertul iese din canalele de grup, iar conversațiile private devin doar citire. Nimic nu se șterge.
- **Tehnic:** polling la început, timp real mai târziu; un badge de necitite, nu o notificare pentru fiecare mesaj.
- **Implementare în 4 faze;** faza 1 = schema, sincronizarea automată a membrilor, API-ul, pagina de mesaje pentru cele 3 roluri.

**Fișiere:** nou `docs/messenger-plan.md`. Nicio schimbare de cod.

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
