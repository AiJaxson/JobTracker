# Step-by-step: Postmark → ngrok → Cursor (run the application)

This guide gets JobTracker working end-to-end with your **current configuration**: app in Cursor, ngrok for local webhook URL, and Postmark for inbound email.

---

## Prerequisites (one-time)

Before the steps below, ensure:

- [ ] **Supabase** – Project created; `supabase/setup_sql_editor.sql` run (tables + profile for `bjksn7@gmail.com`).
- [ ] **Env** – `.env.local` has `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`.
- [ ] **Postmark** – Account and a Server with an **Inbound** stream (see `docs/POSTMARK_SETUP.md` if needed).
- [ ] **ngrok** – Installed and authtoken added (`ngrok config add-authtoken YOUR_TOKEN`).

---

## Part 1: Start the app in Cursor

1. **Open the project in Cursor**  
   Open the `JobTracker` folder (e.g. `File → Open Folder → JobTracker`).

2. **Install dependencies (if needed)**  
   In the integrated terminal:
   ```bash
   npm install
   ```

3. **Start the Next.js dev server**  
   In the terminal:
   ```bash
   npm run dev
   ```
   Leave this terminal open. You should see something like:
   ```text
   ▲ Next.js 14.x.x
   - Local:        http://localhost:3000
   ```

4. **Quick check**  
   In a browser, open **http://localhost:3000**. You should see the JobTracker home page.  
   Open **http://localhost:3000/admin** – you should see the dashboard (may show 0 applications).

---

## Part 2: Start ngrok (second terminal)

1. **Open a second terminal in Cursor**  
   In the terminal panel: click **+** or split so you have a new tab. Keep `npm run dev` running in the first.

2. **Start the tunnel**  
   In the new terminal:
   ```bash
   ngrok http 3000
   ```
   Leave it running. You’ll see the ngrok TUI with session info.

3. **Get your public webhook URL**  
   In the ngrok terminal, find the **Forwarding** line, e.g.:
   ```text
   Forwarding   https://xxxx-xx-xx-xx.ngrok-free.dev -> http://localhost:3000
   ```
   Your **webhook URL** is that HTTPS base + path:
   ```text
   https://<your-ngrok-host>/api/webhook/inbound-email
   ```
   Example: `https://halfway-nonunderstood-scot.ngrok-free.dev/api/webhook/inbound-email`

   **Optional:** To print the URL from another terminal:
   ```bash
   curl -s http://127.0.0.1:4040/api/tunnels | grep -o '"public_url":"[^"]*"' | head -1
   ```
   Then add `/api/webhook/inbound-email` to that URL.

---

## Part 3: Configure Postmark (webhook URL)

1. **Log in to Postmark**  
   Go to [https://account.postmarkapp.com](https://account.postmarkapp.com).

2. **Open Inbound settings**  
   - Click your **Server**.  
   - Go to **Message Streams** (or **Inbound**).  
   - Open the **Inbound** stream.  
   - Open **Settings**.

3. **Set the Webhook URL**  
   - Find **Webhook URL** (or “Inbound webhook”).  
   - Paste your ngrok webhook URL from Part 2, Step 3:
     ```text
     https://<your-ngrok-host>/api/webhook/inbound-email
     ```
   - Click **Save** or **Update**.

4. **Note your Inbound email address**  
   On the same Settings page, find **Inbound email address** (e.g. `xxxx@inbound.postmarkapp.com`).  
   This is the address to **forward job confirmation emails to** (e.g. from bjksn7@gmail.com).

---

## Part 4: Test the full flow

1. **Send a test email**  
   From **bjksn7@gmail.com** (or another email that exists in the `profiles` table):
   - **To:** your Postmark inbound address (from Part 3, Step 4).
   - **Subject:** e.g. “Test application”.
   - **Body:** e.g.:
     ```text
     We have received your application for the position of Software Engineer at Acme Corp. Our team will review and get back to you. Industry: Technology.
     ```
   Send the email.

2. **Verify in ngrok**  
   In the ngrok terminal, you should see an HTTP request, e.g. `POST /api/webhook/inbound-email` with status 200.

3. **Verify in the app**  
   - Open **http://localhost:3000/admin** in your browser.  
   - You should see a new row in **Applications** with company (e.g. Acme Corp), job title (e.g. Software Engineer), industry (e.g. Technology), and your user email.

4. **Optional: Test with curl (no Postmark)**  
   To hit the webhook directly (same as Postmark would):
   ```bash
   curl -X POST "https://<your-ngrok-host>/api/webhook/inbound-email" \
     -H "Content-Type: application/json" \
     -d '{"From":"bjksn7@gmail.com","FromFull":{"Email":"bjksn7@gmail.com","Name":"Test"},"TextBody":"We received your application for Senior Developer at TechCo. Industry: Technology."}'
   ```
   Replace `<your-ngrok-host>` with your actual ngrok host. Then refresh `/admin` – you should see another application.

---

## Flow summary

```text
1. Cursor:  npm run dev          →  App runs at http://localhost:3000
2. Cursor:  ngrok http 3000      →  Public URL https://<ngrok-host>
3. Postmark: Webhook URL =       →  https://<ngrok-host>/api/webhook/inbound-email
4. User:  Forwards email to      →  Postmark Inbound address
5. Postmark:  POST to webhook    →  ngrok → localhost:3000/api/webhook/inbound-email
6. App:  Parse (Gemini), save   →  Supabase applications table
7. You:  View at                →  http://localhost:3000/admin
```

---

## If something breaks

| Issue | What to check |
|-------|-------------------------------|
| Postmark returns 400 | Webhook now returns 200 for test/empty requests; if 400 on real email, check app logs for “Could not determine sender email” and that the sender is in `profiles`. |
| No row in /admin | Confirm sender email is in `profiles`; check terminal for errors (Supabase, Gemini API key); confirm ngrok and `npm run dev` are both running. |
| ngrok URL changed | Each time you restart `ngrok http 3000` the URL can change. Get the new Forwarding URL and update Postmark **Webhook URL** (Part 3, Step 3). |
| “No profile found” | Run the SQL from `supabase/setup_sql_editor.sql` so `bjksn7@gmail.com` (and any other senders) exist in `profiles`. |

---

## Stopping and running again later

1. Stop ngrok (Ctrl+C in the ngrok terminal).  
2. Stop the dev server (Ctrl+C in the `npm run dev` terminal).  
3. Next time: run **Part 1** (Cursor: `npm run dev`), then **Part 2** (ngrok), then **Part 3** only if the ngrok URL changed (update Postmark if needed).

Once this is done, your **current configuration** (Postmark → ngrok → Cursor) is functioning end-to-end.
