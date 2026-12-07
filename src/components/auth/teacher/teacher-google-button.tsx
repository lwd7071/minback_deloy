"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const oauthMessages: ReadonlyMap<string, string> = new Map([
  ["oauth", "Đăng nhập Google bị hủy hoặc thất bại. Vui lòng thử lại."],
  [
    "ineligible",
    "Vui lòng chọn tài khoản Google Workspace giảng viên có email @hcmute.edu.vn.",
  ],
  ["unavailable", "Hiện chưa thể đăng nhập bằng Google. Vui lòng thử lại sau."],
]);

export function TeacherGoogleButton({
  label,
  oauthError,
}: {
  label: string;
  oauthError?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const errorMessage = startFailed
    ? oauthMessages.get("unavailable")
    : oauthMessages.get(oauthError ?? "");

  async function startGoogleSignIn() {
    setLoading(true);
    setStartFailed(false);
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/admin/auth/callback`,
          scopes: "openid email profile",
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      setLoading(false);
      setStartFailed(true);
    }
  }

  return (
    <>
      {errorMessage && <Alert variant="error">{errorMessage}</Alert>}
      <Button
        type="button"
        variant="secondary"
        loading={loading}
        onClick={() => void startGoogleSignIn()}
      >
        {label}
      </Button>
    </>
  );
}
