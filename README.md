# JobTracker MVP

Email-to-dashboard job application tracking: forward confirmation emails to a Postmark inbound address; the app parses them with Gemini and logs to Supabase for the Admin dashboard.

## Folder structure

```
JobTracker/
├── spec.md
├── package.json
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.mjs
├── tsconfig.json
├── .env.local.example
├── next-env.d.ts
├── README.md
├── supabase/
│   └── migrations/
│       └── 20250208000000_initial_schema.sql   # profiles + applications
└── src/
    ├── app/
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── globals.css
    │   ├── admin/
    │   │   └── page.tsx                        # Admin dashboard
    │   └── api/
    │       └── webhook/
    │           └── inbound-email/
    │               └── route.ts                # Postmark webhook handler
    └── lib/
        ├── supabase.ts                         # Supabase admin client + types
        └── gemini.ts                           # Gemini extraction (company, title, industry)
```

## Setup

1. **Env**  
   Copy `.env.local.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`

2. **Database**  
   In Supabase SQL Editor (or `supabase db push`), run:
   - `supabase/migrations/20250208000000_initial_schema.sql`  
   Then insert at least one profile so the webhook can match senders:
   - `insert into public.profiles (id, email, full_name) values (gen_random_uuid(), 'user@example.com', 'User Name');`

3. **Postmark**  
   In Postmark → Inbound → Settings, set the webhook URL to:
   - `https://your-domain.com/api/webhook/inbound-email`

4. **Run**  
   - `npm install && npm run dev`  
   - Open `/` for home, `/admin` for the dashboard.

## API: `POST /api/webhook/inbound-email`

- Expects Postmark inbound JSON (e.g. `From`, `FromFull`, `TextBody`).
- Resolves sender from `FromFull.Email` or `From` and looks up `profiles.email`.
- Sends `TextBody` (or `HtmlBody`) to Gemini to extract `company`, `job_title`, `industry`.
- Inserts one row into `applications` with `user_id`, extracted fields, and `raw_body`.
- Returns `200` with `{ ok, application_id, extracted }` or `4xx/5xx` with `{ error }`.

## Admin dashboard (`/admin`)

- **Summary cards:** Total Applications, Unique Industries.
- **Users table:** Each user (from `profiles`) with their application count.
- **Applications table:** All applications with date, user, company, job title, industry.
