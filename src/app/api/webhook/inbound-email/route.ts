import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { extractJobFromText } from "@/lib/gemini";

/** Postmark inbound webhook payload (relevant fields). */
type PostmarkInbound = {
  From?: string;
  FromFull?: { Email?: string; Name?: string };
  TextBody?: string;
  HtmlBody?: string;
  Subject?: string;
  MessageID?: string;
};

function getSenderEmail(payload: PostmarkInbound): string | null {
  const fromFullEmail = payload.FromFull?.Email;
  if (typeof fromFullEmail === "string" && fromFullEmail.includes("@")) return fromFullEmail.trim().toLowerCase();
  const from = payload.From;
  if (typeof from === "string") {
    const match = from.match(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/i);
    if (match) return match[0].toLowerCase();
    if (from.includes("@")) return from.trim().toLowerCase();
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    let body: PostmarkInbound;
    try {
      body = (await request.json()) as PostmarkInbound;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON body" },
        { status: 400 }
      );
    }

    const senderEmail = getSenderEmail(body);
    const textToParse = (body.TextBody ?? body.HtmlBody ?? "").trim();

    if (!senderEmail) {
      return NextResponse.json(
        textToParse
          ? { error: "Could not determine sender email", from: body.From, fromFull: body.FromFull }
          : { ok: true, skipped: "Test or empty request; no sender or body" },
        { status: textToParse ? 400 : 200 }
      );
    }
    if (!textToParse) {
      return NextResponse.json(
        { ok: true, skipped: "No text or HTML body to parse" },
        { status: 200 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id")
      .eq("email", senderEmail.toLowerCase())
      .single();

    if (profileError || !profile) {
      return NextResponse.json(
        { error: "No profile found for sender email" },
        { status: 404 }
      );
    }

    const extracted = await extractJobFromText(textToParse);

    const { data: app, error: insertError } = await supabase
      .from("applications")
      .insert({
        user_id: profile.id,
        company: extracted.company,
        job_title: extracted.job_title,
        industry: extracted.industry,
        raw_body: textToParse.slice(0, 50000),
      })
      .select("id")
      .single();

    if (insertError) {
      console.error("Insert application error:", insertError);
      return NextResponse.json(
        { error: "Failed to save application" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      application_id: app?.id,
      extracted: extracted,
    });
  } catch (e) {
    console.error("Inbound email webhook error:", e);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
