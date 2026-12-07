# Mesagerie InvestLink — plan concret

Status: **fazele 1 și 2 implementate** (2026-12-07), inclusiv canalul „Doar investitori”. Fazele 3–4 nu sunt începute.

---

## 1. Reguli (deciziile luate)

Totul se organizează în jurul **startup-ului**. Un expert care lucrează cu trei startup-uri are trei spații separate.

### Canale de grup (unul de fiecare tip per startup)

| Canal | Membri | Se creează când |
|---|---|---|
| **General** | fondatorul + experții cu colaborare activă + investitorii cu interes acceptat | apare primul colaborator (expert sau investitor) |
| **Experți** | fondatorul + experții cu colaborare activă | e acceptat primul expert |
| **Investitori** | fondatorul + investitorii cu interes acceptat (fără experți) | e acceptat primul investitor |

### Conversații private (1 la 1)

| Pereche | Permis? |
|---|---|
| fondator ↔ expert (colaborare activă) | da |
| fondator ↔ investitor (interes acceptat) | da; se deschide automat la acceptare |
| expert ↔ expert (colaborează activ cu același startup) | da |
| expert ↔ investitor | **nu** |
| investitor ↔ investitor | nu (nu s-a cerut) |

### Ce se întâmplă la final de colaborare

- Expertul **iese** din General și din Experți: nu mai vede mesajele noi.
- Conversațiile lui private **rămân vizibile, dar devin doar citire**. Nimic nu se șterge.
- Dacă expertul revine mai târziu (colaborare nouă), redevine membru, iar istoricul scris cât a fost membru îi rămâne vizibil.

### Ce înseamnă „colaborare activă”

Statusurile `ACTIVE`, `BUSY` și `PAUSED` înseamnă colaborare activă; `COMPLETED` și `CANCELLED` înseamnă încheiată. Un expert e membru dacă are **cel puțin o** colaborare activă cu startup-ul. Același criteriu se aplică pentru conversațiile private expert ↔ expert.

---

## 2. Modelul de date (Prisma)

```prisma
enum ConversationType {
  STARTUP_GENERAL   // fondator + experți + investitori
  STARTUP_EXPERTS   // fondator + experți
  STARTUP_INVESTORS // fondator + investitori (adăugat în faza 2)
  DIRECT            // 1 la 1
}

model Conversation {
  id               String           @id @default(cuid())
  type             ConversationType
  /// Setat pentru canalele de grup. Pentru DIRECT e null (perechea e globală).
  startupProfileId String?
  /// Doar pentru DIRECT: "<userIdMic>:<userIdMare>" — o singură conversație per pereche.
  directKey        String?          @unique
  lastMessageAt    DateTime?        // pentru sortarea listei de conversații
  createdAt        DateTime         @default(now())

  startupProfile StartupProfile? @relation(...)
  participants   ConversationParticipant[]
  messages       Message[]

  @@unique([startupProfileId, type])  // un singur General / Experți per startup
  @@index([lastMessageAt])
}

model ConversationParticipant {
  id             String    @id @default(cuid())
  conversationId String
  userId         String
  joinedAt       DateTime  @default(now())
  /// null = membru activ. Setat = a ieșit (colaborare încheiată) → doar citire.
  leftAt         DateTime?
  /// Ultimul mesaj văzut — baza pentru „necitite”.
  lastReadAt     DateTime?

  @@unique([conversationId, userId])
  @@index([userId, leftAt])
}

enum MessageKind {
  USER     // scris de un om
  SYSTEM   // „Ana s-a alăturat echipei”, „Colaborarea cu Mihai s-a încheiat”
}

model Message {
  id             String      @id @default(cuid())
  conversationId String
  senderId       String?     // null pentru SYSTEM
  kind           MessageKind @default(USER)
  body           String      // max 4000 caractere, validat cu Zod
  editedAt       DateTime?
  deletedAt      DateTime?   // ștergere „soft”: afișăm „mesaj șters”
  createdAt      DateTime    @default(now())

  @@index([conversationId, createdAt])
}
```

**De ce `@@unique([startupProfileId, type])`:** Postgres consideră `NULL` distinct, deci conversațiile `DIRECT` (cu `startupProfileId = null`) nu se lovesc de constrângere. Canalele de grup rămân unice per startup.

**Vizibilitatea pentru un participant care a ieșit:** vede mesajele cu `createdAt` între `joinedAt` și `leftAt`, nu și pe cele de după.

**Ce poate vedea cineva într-un canal de grup:** tot istoricul canalului, inclusiv mesajele de dinainte să intre, ca să aibă context. *(Dacă preferi să vadă doar de la intrare încolo, e o schimbare de o linie în query.)*

---

## 3. Sincronizarea automată a membrilor

Un singur modul, `src/lib/messaging/membership.ts`, apelat **în aceeași tranzacție** cu acțiunea, la fel ca la notificări:

| Eveniment (rută existentă) | Ce face |
|---|---|
| Invitație/aplicație acceptată (`api/invitations/[id]`, ramura ACCEPT) | creează General și Experți dacă lipsesc; adaugă expertul în ambele (sau îi șterge `leftAt`); mesaj SYSTEM „X s-a alăturat echipei” |
| Colaborare încheiată (`api/collaborations/[id]/end`) | dacă expertul nu mai are **nicio** colaborare activă cu startup-ul: `leftAt = now` în General și Experți; mesaj SYSTEM |
| Interes investitor acceptat (`api/investment-interests/[id]`, accept) | creează General dacă lipsește; adaugă investitorul; deschide conversația DIRECT fondator ↔ investitor |

Funcții: `ensureStartupChannels(tx, startupProfileId)`, `addToStartupChannels(tx, startupProfileId, userId, { experts: boolean })`, `removeExpertFromStartupChannels(tx, startupProfileId, userId)`, `getOrCreateDirect(tx, userA, userB)`.

**Date existente:** un script de backfill (`prisma/backfill-conversations.ts`) creează canalele pentru colaborările active și interesele acceptate care există deja.

### Permisiunea pentru conversațiile private

`canMessageDirect(userA, userB)` se calculează **la fiecare mesaj trimis**, nu doar la creare. Dacă relația nu mai există, conversația devine doar citire. Regula e exact tabelul din secțiunea 1.

---

## 4. API

Toate rutele derivă utilizatorul din sesiune; nu primesc niciodată `userId` din body.

| Metodă și rută | Ce face |
|---|---|
| `GET /api/conversations` | lista conversațiilor mele, grupate pe startup, cu ultimul mesaj și numărul de necitite |
| `GET /api/conversations/[id]/messages?before=<cursor>` | mesajele, paginate (50 pe pagină), filtrate după intervalul meu de membru |
| `GET /api/conversations/[id]/messages?after=<cursor>` | doar mesajele noi (folosit de polling) |
| `POST /api/conversations/[id]/messages` | trimite: verifică `leftAt == null` și, pentru DIRECT, `canMessageDirect` |
| `POST /api/conversations/[id]/read` | setează `lastReadAt = now` |
| `POST /api/conversations/direct` `{ otherUserId }` | deschide sau găsește conversația privată, dacă e permisă |
| `GET /api/conversations/unread-count` | numărul total, pentru badge-ul din meniu |
| `PATCH` / `DELETE /api/messages/[id]` | editare/ștergere doar a mesajelor proprii, în primele 15 minute *(faza 2)* |

Limită de rată simplă: maximum 30 de mesaje pe minut per utilizator.

---

## 5. Interfața

O componentă comună, `MessagesPageContent`, folosită de toate cele trei dashboard-uri:

- **Stânga:** lista conversațiilor, grupate pe startup (fondatorul are un singur grup), cu badge de necitite. Canalele apar ca `# General` și `# Experți`, conversațiile private cu numele persoanei.
- **Dreapta:** firul de mesaje, câmpul de scriere și numele membrilor (din antet). Conversațiile doar-citire arată bara „Colaborarea s-a încheiat — conversația e doar pentru citire.”
- **Mobil:** lista și firul ocupă pe rând tot ecranul.
- Butonul **„Trimite mesaj”** apare pe cardurile de colaborare (startup ↔ expert), pe interesele acceptate (startup ↔ investitor) și în lista membrilor unui canal (expert ↔ expert).

Rute noi sau înlocuite:
- `/dashboard/expert/messages` (înlocuiește `ComingSoonPage`)
- `/dashboard/startup/messages` (nou, plus intrare în meniu)
- `/dashboard/investor/messages` (nou, plus intrare în meniu)
- toate acceptă `?c=<conversationId>` pentru a deschide direct o conversație

**Polling:** la 4 secunde pentru conversația deschisă, la 30 de secunde pentru lista și badge-ul din meniu. Se oprește când tab-ul nu e vizibil (`document.visibilityState`).

---

## 6. Notificări

Nu se trimite o notificare pentru fiecare mesaj. Adăugăm `MESSAGE_RECEIVED` în `NotificationType`. Notificarea se creează **doar dacă** destinatarul nu are deja una necitită pentru aceeași conversație, iar linkul duce la `/messages?c=<id>`. Badge-ul din meniu vine din numărul de necitite, nu din notificări.

---

## 7. Fazele de implementare

### Faza 1: baza (scopul: se poate vorbi)
1. Schema și migrarea (`Conversation`, `ConversationParticipant`, `Message`, enumuri).
2. `membership.ts` + legarea în cele 3 rute existente + mesaje SYSTEM.
3. Scriptul de backfill pentru datele existente; date de test în `seed.ts`.
4. API-ul de citire/trimitere/necitite + `canMessageDirect`.
5. Interfața: pagina de mesaje pentru cele 3 roluri, intrări în meniu, badge.
6. Butoanele „Trimite mesaj” din cardurile existente.
7. Teste: un expert iese la final de colaborare; un expert ↔ investitor e respins; necititele se numără corect.

### Faza 2: confort (implementată)
- Notificarea `MESSAGE_RECEIVED`.
- Editare/ștergere în primele 15 minute.
- Indicator „văzut” în conversațiile private (din `lastReadAt` al celuilalt).
- Canal separat **Doar investitori** (fondator + investitori). *Decis: da.*

### Faza 3: bogat
- Fișiere atașate (necesită stocare: Vercel Blob, S3 sau Supabase Storage).
- Mențiuni `@nume`, cu notificare.
- Timp real (Pusher / Ably / Supabase Realtime) în locul polling-ului.

### Faza 4: scală
- Căutare în mesaje.
- Raportare de mesaje/abuz și blocarea unui utilizator.

---

## 8. Întrebări deschise (nu blochează faza 1)

1. Un membru nou al unui canal de grup vede tot istoricul sau doar de la intrare? *(Propunere: tot.)*
2. ~~Canalul „Doar investitori”: îl facem în faza 2?~~ *Decis: da, făcut.*
3. Mesajele sunt doar în engleză în UI, ca restul dashboard-ului? *(Propunere: da.)*
