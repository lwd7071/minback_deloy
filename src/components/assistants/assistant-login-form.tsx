"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function AssistantLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function login(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/v1/assistant/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      setError("Không đăng nhập được tài khoản trợ giảng");
      return;
    }
    router.replace("/assistant/classes");
    router.refresh();
  }
  async function loginGoogle() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/assistant/auth/confirm`,
      },
    });
    if (error) setError("Không đăng nhập được bằng Google");
  }
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      <form className="login-form" onSubmit={(event) => void login(event)}>
        <label>
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Mật khẩu
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <button className="btn btn-primary" type="submit">
          Đăng nhập
        </button>
      </form>
      <button className="btn" type="button" onClick={() => void loginGoogle()}>
        Đăng nhập với Google
      </button>
    </div>
  );
}
