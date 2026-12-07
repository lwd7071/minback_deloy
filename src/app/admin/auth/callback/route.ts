import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { activateGoogleTeacher } from "@/server/auth/teacher-google-auth";

export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const loginUrl = new URL("/admin/login", url.origin);
  loginUrl.searchParams.set("googleError", "oauth");
  if (!code || url.searchParams.has("error")) {
    return NextResponse.redirect(loginUrl);
  }

  // Send the new session cookies only after Teacher provisioning succeeds.
  const success = NextResponse.redirect(new URL("/admin/classes", url.origin));
  let supabase: Awaited<ReturnType<typeof createClient>> | undefined;
  let exchanged = false;
  try {
    supabase = await createClient(success);
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.session) return NextResponse.redirect(loginUrl);

    exchanged = true;
    const token = data.session.provider_token;
    if (data.user && token) {
      if (await activateGoogleTeacher(data.user, token)) return success;
      loginUrl.searchParams.set("googleError", "ineligible");
    }
  } catch {
    loginUrl.searchParams.set("googleError", "unavailable");
  }

  if (exchanged) {
    await supabase?.auth.signOut({ scope: "local" }).catch(() => undefined);
  }
  return NextResponse.redirect(loginUrl);
}
