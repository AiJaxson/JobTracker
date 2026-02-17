# Postmark configuration – step-by-step (JobTracker)

Configure Postmark so JobTracker receives forwarded job confirmation emails and sends them to your webhook.

---

## Prerequisites

- A Postmark account ([sign up](https://postmarkapp.com/sign_up)).
- Your JobTracker app deployed and reachable over HTTPS (e.g. Vercel), **or** a tunnel (e.g. ngrok) for local testing.
- The webhook URL you will use:  
  **`https://<your-app-host>/api/webhook/inbound-email`**

---

## Step 1: Open (or create) a Postmark server

1. Log in at [https://account.postmarkapp.com](https://account.postmarkapp.com).
2. In the left sidebar, click **Servers**.
3. Either:
   - **Use an existing server** – click its name, or  
   - **Create a new server** – click **Add Server**, name it (e.g. “JobTracker”), choose a color, then **Create Server**.

You only need one server for JobTracker. That server can also send outbound email if you want.

---

## Step 2: Open the Inbound stream and get the inbound address

1. With your server selected, in the left sidebar click **Message Streams** (or **Inbound**).
2. Open the **Inbound** stream (there is one per server).
3. Go to **Settings** (or the stream’s settings).
4. Find **Inbound email address** (or “Inbound hash”). It looks like:
   - **`xxxxxxxx@inbound.postmarkapp.com`**  
   (the part before `@` is your server’s inbound hash.)

**This is the address users (e.g. bjksn7@gmail.com) will forward job emails to.** Copy or note it; you’ll share it with them.

---

## Step 3: Set the webhook URL

1. Still in the **Inbound** stream **Settings**.
2. Find the **Webhook URL** (or “Inbound webhook”) field.
3. Enter your JobTracker webhook URL:
   ```text
   https://<your-app-host>/api/webhook/inbound-email
   ```
   Examples:
   - Production: `https://jobtracker.vercel.app/api/webhook/inbound-email`
   - Local testing: get a tunnel URL (see **Where to find the webhook URL for local testing** below), e.g. `https://a1b2c3.ngrok-free.app/api/webhook/inbound-email`
4. Save (e.g. **Save** or **Update**).

Postmark will send a `POST` request with the inbound email as JSON to this URL whenever someone sends an email to your inbound address.

---

## Step 4: (Optional) Use a friendlier address with Gmail forwarding

If you don’t want to give out `xxxx@inbound.postmarkapp.com`, you can forward from Gmail (e.g. bjksn7@gmail.com) to that address:

1. In Gmail: **Settings (gear) → See all settings → Forwarding and POP/IMAP**.
2. Add a forwarding address and enter your Postmark inbound address (`xxxx@inbound.postmarkapp.com`).
3. Confirm the forwarding (Postmark may send a verification email).
4. Users can then:
   - Forward job confirmations **from** bjksn7@gmail.com **to** the same Postmark address, or  
   - Use a Gmail filter: “Forward to” → your Postmark inbound address when the message matches “job application” / “we received your application”, etc.

The **From** address in the webhook will still be the Gmail address (e.g. bjksn7@gmail.com), so JobTracker will match the profile correctly.

---

## Step 5: Confirm the sender is in `profiles`

JobTracker only accepts inbound emails when the **From** address exists in the **profiles** table.

- You should already have **bjksn7@gmail.com** in **profiles** (from `supabase/setup_sql_editor.sql`).
- If you use another address (e.g. a different Gmail), add it to **profiles** in the Supabase SQL Editor:
  ```sql
  insert into public.profiles (email, full_name)
  values ('your-other@gmail.com', 'Your Name')
  on conflict (email) do nothing;
  ```

---

## Step 6: Test the flow

### Option A: Send a real email

1. From **bjksn7@gmail.com** (or another address in **profiles**), send an email **to** your Postmark inbound address (`xxxx@inbound.postmarkapp.com`).
2. In the body, paste a short job confirmation-style message, for example:
   ```text
   We have received your application for the position of Software Engineer at Acme Corp. Our team will review and get back to you. Good luck!
   ```
3. Wait a few seconds, then open your app’s **Admin** dashboard (`/admin`). You should see a new row in **Applications** with company/title/industry parsed by Gemini.

### Option B: Test the webhook with curl (no email)

Use this to confirm the endpoint and Postmark payload shape. Replace `<your-webhook-url>` with your full webhook URL (e.g. `https://your-app.vercel.app/api/webhook/inbound-email`):

```bash
curl -X POST "<your-webhook-url>" \
  -H "Content-Type: application/json" \
  -d '{
    "From": "bjksn7@gmail.com",
    "FromFull": { "Email": "bjksn7@gmail.com", "Name": "Test" },
    "TextBody": "We received your application for Senior Developer at TechCo. Industry: Technology."
  }'
```

- If the profile exists and Gemini/Supabase are configured, you should get a `200` response and a new row in **applications**.
- If you get `404` “No profile found”, ensure **bjksn7@gmail.com** is in **profiles** (Step 5).

---

## Local development (optional)

Postmark can’t call `http://localhost:3000`. Use a tunnel:

1. Run your app: `npm run dev`.
2. Start a tunnel, e.g. [ngrok](https://ngrok.com/):  
   `ngrok http 3000`
3. Copy the HTTPS URL (e.g. `https://abc123.ngrok.io`).
4. In Postmark (Step 3), set the webhook URL to:  
   `https://abc123.ngrok.io/api/webhook/inbound-email`
5. Forward an email (or use the curl above with the ngrok URL).  
Remember to switch the webhook back to your production URL when you’re done testing.

---

## Where to find the webhook URL for local testing

You don’t have a real domain when running on your computer. The **webhook URL for local testing** is a **tunnel URL** that exposes your localhost to the internet.

1. **Pick a tunnel service** (one of these):
   - **ngrok** – [ngrok.com](https://ngrok.com), sign up (free), then run: `ngrok http 3000`
   - **Cloudflare Tunnel** – run: `cloudflared tunnel --url http://localhost:3000`
   - **localtunnel** – no signup: `npx localtunnel --port 3000`
2. **Start your app** in another terminal: `npm run dev`
3. **Find the URL** in the tunnel’s terminal output:
   - ngrok: copy the **Forwarding** line (e.g. `https://a1b2c3.ngrok-free.app`)
   - Cloudflare: copy the `*.trycloudflare.com` URL
   - localtunnel: use the printed URL (e.g. `https://xyz.loca.lt`)
4. **Your webhook URL** = that URL + path:  
   `https://<tunnel-host>/api/webhook/inbound-email`  
   Example: `https://a1b2c3.ngrok-free.app/api/webhook/inbound-email`
5. Paste that into Postmark **Inbound → Settings → Webhook URL**. When you’re done testing, set it back to your production URL.

---

## Checklist

- [ ] Postmark server created or selected.
- [ ] Inbound stream opened; inbound address (`xxxx@inbound.postmarkapp.com`) copied.
- [ ] Webhook URL set to `https://<your-app-host>/api/webhook/inbound-email`.
- [ ] bjksn7@gmail.com (and any other senders) added to **profiles** in Supabase.
- [ ] Test: forward an email or send a curl POST; confirm a new row on `/admin`.

Once these are done, Postmark is configured for JobTracker and bjksn7@gmail.com can forward job confirmations to your inbound address to log applications.
