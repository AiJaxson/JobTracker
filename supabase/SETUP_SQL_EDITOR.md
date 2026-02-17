# Supabase SQL Editor – Step-by-Step Setup

Use this to create the JobTracker tables and register **bjksn7@gmail.com** as an email that can forward job confirmation emails.

---

## Step-by-step process

### 1. Open Supabase and the SQL Editor

1. Go to [https://supabase.com/dashboard](https://supabase.com/dashboard) and sign in.
2. Open your project (or create one).
3. In the left sidebar, click **SQL Editor**.

### 2. Run the setup script

1. Click **New query** (or the **+** to create a new query).
2. Open the file **`supabase/setup_sql_editor.sql`** from this repo and copy its entire contents.
3. Paste into the SQL Editor.
4. Click **Run** (or press Cmd/Ctrl + Enter).

### 3. Confirm it worked

1. In the left sidebar, go to **Table Editor**.
2. You should see:
   - **profiles** – one row with `email = bjksn7@gmail.com`.
   - **applications** – empty (rows appear when emails are forwarded and processed).
3. Optional: run this in a **new** SQL Editor query to double-check the profile:

   ```sql
   select id, email, full_name, created_at from public.profiles where email = 'bjksn7@gmail.com';
   ```

   You should get exactly one row.

### 4. Wire up the app and Postmark

1. In Supabase: **Settings → API** – copy **Project URL** and **service_role** key into your `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL  
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key  

2. In Postmark: set your **Inbound** webhook URL to:
   - `https://<your-app-host>/api/webhook/inbound-email`

3. When **bjksn7@gmail.com** forwards a job confirmation email to your Postmark inbound address, the webhook will:
   - Find the profile by that email.
   - Parse the body with Gemini.
   - Insert a row into **applications**.

---

## Add more allowed senders later

Run in SQL Editor (one row per user):

```sql
insert into public.profiles (email, full_name)
values ('another@example.com', 'Another User')
on conflict (email) do nothing;
```

Replace `another@example.com` and `Another User` as needed.
