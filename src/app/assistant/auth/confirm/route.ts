import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireAssistant } from "@/server/services/assistants/assistant-service";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const supabase = await createClient();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" })
      : { error: new Error("Missing token") };
  if (!result.error) {
    try {
      await requireAssistant();
      return NextResponse.redirect(new URL("/assistant/classes", url.origin));
    } catch {
      /* reject accounts without a current assignment */
    }
  }
  await supabase.auth.signOut();
  return NextResponse.redirect(
    new URL("/assistant/login?error=invalid", url.origin),
  );
}
