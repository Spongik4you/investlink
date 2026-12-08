# Configurare: timp real (Ably) și fișiere (Cloudflare R2)

Mesageria funcționează și fără ele: local, fișierele se salvează în `.uploads/`, iar mesajele vin prin polling (la 4 s). Pentru producție pe Vercel ai nevoie de ambele servicii. Cheile se pun în `.env` (local) și în **Vercel → Project → Settings → Environment Variables** (producție). Nu le pune niciodată în cod sau în git.

---

## 1. Ably (mesaje în timp real)

1. Creează-ți cont pe [ably.com](https://ably.com). Planul gratuit e suficient (6M mesaje/lună, 200 de conexiuni simultane).
2. **Create new app**, de exemplu „investlink”.
3. Deschide **API Keys** → **Create a new API key**:
   - nume: `investlink-server`;
   - capabilities: bifează **Publish** și **Subscribe**, restul nu e nevoie;
   - resource: `*`.
4. Copiază cheia (arată ca `xxxx.yyyy:zzzzzzzz`) și adaug-o în `.env`:

   ```
   ABLY_API_KEY="xxxx.yyyy:zzzzzzzz"
   ```

5. Repornește `npm run dev`. În pagina Messages dispare iconița „fără conexiune live” din antetul conversației.

Cheia rămâne doar pe server. Browserul primește de la `/api/realtime/token` un token de 10 minute, valabil doar pentru conversațiile utilizatorului.

---

## 2. Cloudflare R2 (fișiere atașate)

1. Creează-ți cont pe [dash.cloudflare.com](https://dash.cloudflare.com). R2 are 10 GB gratuit și nu taxează descărcările. Cloudflare cere un card la activarea R2, dar nu taxează sub limita gratuită.
2. **R2 Object Storage** → **Create bucket**:
   - nume: `investlink-attachments`;
   - locație: Automatic;
   - **nu** activa accesul public. Fișierele se servesc doar prin URL-uri semnate, după verificarea accesului.
3. Bucket → **Settings** → **CORS policy** → **Add CORS policy**:

   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000", "https://DOMENIUL-TĂU"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

   Înlocuiește `https://DOMENIUL-TĂU` cu adresa de pe Vercel, de exemplu `https://investlink.vercel.app`.
4. **R2** → **Manage R2 API Tokens** → **Create API token**:
   - permissions: **Object Read & Write**;
   - specify bucket: doar `investlink-attachments`;
   - copiază **Access Key ID** și **Secret Access Key**. Secretul se vede o singură dată.
5. **Account ID** e în dreapta paginii R2. Adaugă totul în `.env`:

   ```
   R2_ACCOUNT_ID="..."
   R2_ACCESS_KEY_ID="..."
   R2_SECRET_ACCESS_KEY="..."
   R2_BUCKET="investlink-attachments"
   ```

6. Repornește `npm run dev`. Fișierele noi merg în R2. Cele din `.uploads/` rămân doar local.

**Fără cheile R2 în producție, atașamentele sunt oprite**: butonul de agrafă nu apare.

---

## Ce se întâmplă cu fișierele

- Limite: max 5 fișiere per mesaj, 10 MB fiecare.
- Tipuri permise: imagini (PNG, JPG, WebP, GIF), PDF, Word, Excel, PowerPoint, TXT, CSV.
- Un fișier încărcat, dar netrimis (utilizatorul a închis pagina), rămâne în bucket fără mesaj. Curățarea automată a acestor fișiere e planificată în faza 4.
- Un mesaj șters își șterge și fișierele din R2.
