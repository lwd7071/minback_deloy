import "server-only";

import type { User } from "@supabase/supabase-js";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const teacherDomain = "hcmute.edu.vn";
const googleUserInfoSchema = z.object({
  sub: z.string().min(1),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  email_verified: z.literal(true),
  hd: z.literal(teacherDomain),
  name: z.string().optional(),
});

export async function activateGoogleTeacher(user: User, providerToken: string) {
  const response = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: { Authorization: `Bearer ${providerToken}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    },
  );
  if (!response.ok) throw new Error("Google UserInfo request failed");

  const profile = googleUserInfoSchema.safeParse(await response.json());
  if (!profile.success) return false;

  const [localPart, domain] = profile.data.email.split("@");
  const ownsGoogleIdentity = user.identities?.some(
    (identity) =>
      identity.provider === "google" &&
      identity.identity_data?.sub === profile.data.sub,
  );
  if (domain !== teacherDomain || !ownsGoogleIdentity) return false;

  const { error } = await createAdminClient()
    .from("teachers")
    .upsert(
      {
        id: user.id,
        display_name: (profile.data.name?.trim() || localPart).slice(0, 100),
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
  if (error) throw new Error("Teacher provisioning failed");

  return true;
}
