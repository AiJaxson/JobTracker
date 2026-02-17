import { GoogleGenerativeAI } from "@google/generative-ai";

const EXTRACTION_PROMPT = `You are parsing the body of an email that is a job application confirmation (e.g. "We received your application for...").
Extract exactly three fields from the email text. Return ONLY valid JSON in this exact shape, no other text:
{"company": "string or null", "job_title": "string or null", "industry": "string or null"}
If a value cannot be determined, use null. Use short, clear strings (e.g. company name, job title, industry like "Technology" or "Healthcare").`;

export type ExtractedJob = {
  company: string | null;
  job_title: string | null;
  industry: string | null;
};

export async function extractJobFromText(text: string): Promise<ExtractedJob> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set");
  }
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  const result = await model.generateContent(`${EXTRACTION_PROMPT}\n\nEmail text:\n${text}`);
  const response = result.response;
  const raw = response.text()?.trim() ?? "";
  // Handle markdown code block if present
  const jsonStr = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "");
  const parsed = JSON.parse(jsonStr) as ExtractedJob;
  return {
    company: parsed.company ?? null,
    job_title: parsed.job_title ?? null,
    industry: parsed.industry ?? null,
  };
}
