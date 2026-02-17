# Project: JobTracker MVP (Email-to-Dashboard)

## Overview
A system where users forward job application confirmation emails to a unique address. The system parses the email using AI, identifies the user, and logs the job details (Title, Company, Industry) into a database for Admin tracking.

## Tech Stack
- **Framework:** Next.js 14+ (App Router)
- **Database/Auth:** Supabase (Postgres)
- **Email Inbound:** Postmark Inbound Webhook logic
- **AI Extraction:** Gemini API (google-generative-ai)
- **Styling:** Tailwind CSS + Shadcn UI

## Database Schema
### 1. `profiles`
- `id`: uuid (references auth.users)
- `email`: text (unique)
- `full_name`: text

### 2. `applications`
- `id`: uuid (primary key)
- `user_id`: uuid (references profiles.id)
- `company`: text
- `job_title`: text
- `industry`: text
- `raw_body`: text
- `created_at`: timestamp

## The Logic Flow
1. **POST /api/webhook/inbound-email**: Receives JSON from Postmark.
2. **Identification**: Extract "From" email from payload. Match it to a `profile`.
3. **Extraction**: Send `TextBody` to Gemini API.
   - Prompt: "Extract Job Title, Company, and Industry. Return JSON."
4. **Storage**: Save extracted data to `applications` table.
5. **Dashboard**: Admin view showing total counts, industry charts, and user activity lists.