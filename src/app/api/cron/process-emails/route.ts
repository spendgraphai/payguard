import { NextRequest, NextResponse } from "next/server";
import { processEmailQueue } from "@/lib/services/email-service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  // Verify cron secret
  const authHeader = req.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await processEmailQueue();

    console.log(
      `[CRON] Email queue: ${result.sent} sent, ${result.failed} failed`
    );

    if (result.errors.length > 0) {
      console.error("[CRON] Email errors:", result.errors);
    }

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[CRON] Email processing failed:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Also support GET for Vercel Cron
export async function GET(req: NextRequest) {
  return POST(req);
}
