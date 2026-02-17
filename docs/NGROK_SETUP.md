# ngrok configuration – step-by-step (JobTracker local testing)

Use ngrok to expose your local JobTracker app so Postmark can send inbound email webhooks to it. This gives you a public HTTPS URL that forwards to `http://localhost:3000`.

---

## Step 1: Create a free ngrok account

1. Go to **[https://dashboard.ngrok.com/signup](https://dashboard.ngrok.com/signup)**.
2. Sign up with email, or use **Sign in with Google** / **GitHub**.
3. Confirm your email if required.
4. Log in at **[https://dashboard.ngrok.com](https://dashboard.ngrok.com)**.

---

## Step 2: Get your authtoken

1. In the ngrok dashboard, go to **Your Authtoken** (or **Setup & Installation** → **Connect your account**).
2. Copy your **authtoken** (long string). You’ll use it in Step 4.

---

## Step 3: Install ngrok

**macOS (Homebrew):**

```bash
brew install ngrok
```

**macOS / Linux (direct download):**

1. Go to [https://ngrok.com/download](https://ngrok.com/download).
2. Download the package for your OS, then install (e.g. unzip and move `ngrok` to your PATH).

**Windows:**

- Install from [Microsoft Store](https://www.microsoft.com/store/apps/9M4J8Q7N2R0P), or use the download from [ngrok.com/download](https://ngrok.com/download).

**Verify:**

```bash
ngrok version
```

You should see a version number.

---

## Step 4: Add your authtoken

Run once (replace with your actual token from Step 2):

```bash
ngrok config add-authtoken YOUR_AUTHTOKEN
```

Example:

```bash
ngrok config add-authtoken 2abc123XYZ_your_token_here
```

You should see a message that the authtoken was saved. You don’t need to run this again unless you get a new token.

---

## Step 5: Start your JobTracker app

In a terminal, from the JobTracker project folder:

```bash
cd /path/to/JobTracker
npm run dev
```

Leave this running. The app should be at `http://localhost:3000`.

---

## Step 6: Start the ngrok tunnel

Open a **second** terminal and run:

```bash
ngrok http 3000
```

- **3000** is the port your Next.js app uses by default.
- ngrok will show a screen with session and tunnel details.

---

## Step 7: Copy your public webhook URL

In the ngrok terminal you’ll see something like:

```text
Forwarding   https://a1b2c3d4.ngrok-free.app -> http://localhost:3000
```

1. Copy the **HTTPS** URL (e.g. `https://a1b2c3d4.ngrok-free.app`).  
   Do **not** use the `http://` line.
2. Your **webhook URL for Postmark** is that URL plus the path:
   ```text
   https://a1b2c3d4.ngrok-free.app/api/webhook/inbound-email
   ```

**Note:** On the free plan, the URL changes each time you restart ngrok (unless you use a reserved domain on a paid plan). So you’ll need to update the webhook URL in Postmark whenever you start a new tunnel.

---

## Step 8: Set the webhook URL in Postmark

1. Go to [account.postmarkapp.com](https://account.postmarkapp.com) → your **Server** → **Message Streams** → **Inbound** → **Settings**.
2. In **Webhook URL**, paste:
   ```text
   https://<your-ngrok-host>/api/webhook/inbound-email
   ```
   (Use the URL from Step 7, e.g. `https://a1b2c3d4.ngrok-free.app/api/webhook/inbound-email`.)
3. Save.

Postmark will now send inbound email payloads to your local app via ngrok.

---

## Step 9: Test the flow

1. From **bjksn7@gmail.com** (or another address in your `profiles` table), send an email to your Postmark inbound address, or use the curl example from `docs/POSTMARK_SETUP.md`.
2. In the ngrok terminal you should see an HTTP request (e.g. `POST /api/webhook/inbound-email`).
3. Open **http://localhost:3000/admin** and confirm a new application row.

---

## Quick reference

| What | Value |
|------|--------|
| Local app | `http://localhost:3000` |
| ngrok command | `ngrok http 3000` |
| Webhook path | `/api/webhook/inbound-email` |
| Full webhook URL | `https://<ngrok-host>/api/webhook/inbound-email` |

---

## Troubleshooting

- **“ngrok not found”** – Install ngrok (Step 3) and ensure it’s on your PATH.
- **“ERR_NGROK_108” / auth errors** – Run `ngrok config add-authtoken YOUR_TOKEN` again with your token from the dashboard.
- **Postmark still can’t reach the URL** – Confirm you’re using the **HTTPS** Forwarding URL from ngrok and that you added `/api/webhook/inbound-email` to it. Leave both `npm run dev` and `ngrok http 3000` running.
- **URL changed** – Restarting ngrok gives a new URL. Update the Webhook URL in Postmark (Step 8) with the new one.

When you’re done testing locally, set Postmark’s webhook URL back to your production URL (e.g. your Vercel app).
