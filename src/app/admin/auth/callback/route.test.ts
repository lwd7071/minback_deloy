import { NextRequest, type NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { exchange, signOut, upsert } = vi.hoisted(() => ({
  exchange: vi.fn(),
  signOut: vi.fn(),
  upsert: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: (success: NextResponse) => ({
    auth: {
      exchangeCodeForSession: async (code: string) => {
        success.cookies.set("auth-test", "new-session");
        return exchange(code);
      },
      signOut,
    },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ upsert }) }),
}));

import { GET } from "./route";

const profile = {
  sub: "google-subject",
  email: "Teacher@HCMUTE.EDU.VN",
  email_verified: true,
  hd: "hcmute.edu.vn",
  name: "  Giảng viên HCMUTE  ",
};

function callback(query = "code=oauth-code") {
  return GET(
    new NextRequest(`http://localhost:3000/admin/auth/callback?${query}`),
  );
}

function googleUserInfo(overrides: Partial<typeof profile> = {}) {
  const fetchMock = vi
    .fn()
    .mockImplementation(async () =>
      Response.json({ ...profile, ...overrides }),
    );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("Teacher Google callback", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    exchange.mockResolvedValue({
      data: {
        session: { provider_token: "provider-token" },
        user: {
          id: "auth-user-id",
          identities: [
            { provider: "google", identity_data: { sub: profile.sub } },
          ],
        },
      },
      error: null,
    });
    upsert.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: null });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("provisions the authenticated user and returns the Teacher session", async () => {
    const fetchMock = googleUserInfo({
      email: "teacher@gmail.com",
      hd: undefined,
    });
    const response = await callback();

    expect(exchange).toHaveBeenCalledWith("oauth-code");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://openidconnect.googleapis.com/v1/userinfo",
      expect.objectContaining({
        headers: { Authorization: "Bearer provider-token" },
      }),
    );
    expect(upsert).toHaveBeenCalledWith(
      { id: "auth-user-id", display_name: "Giảng viên HCMUTE" },
      { onConflict: "id", ignoreDuplicates: true },
    );
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/classes",
    );
    expect(response.cookies.get("auth-test")?.value).toBe("new-session");
    expect(signOut).not.toHaveBeenCalled();
  });

  it.each([
    ["teacher@hcmute.edu.vn", "hcmute.edu.vn"],
    ["teacher@university.example", "university.example"],
    ["student@student.hcmute.edu.vn", "student.hcmute.edu.vn"],
  ])("accepts verified Google Workspace email %s", async (email, hd) => {
    googleUserInfo({ email, hd });
    const response = await callback();

    expect(upsert).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/classes",
    );
  });

  it.each([
    { email: "invalid-email" },
    { email_verified: false },
    { sub: "different-google-subject" },
  ])("rejects ineligible Google profile %j", async (overrides) => {
    googleUserInfo(overrides);
    const response = await callback();

    expect(upsert).not.toHaveBeenCalled();
    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/login?googleError=ineligible",
    );
    expect(response.cookies.get("auth-test")).toBeUndefined();
  });

  it("returns to Teacher login when Google OAuth is canceled", async () => {
    const response = await callback("error=access_denied");

    expect(exchange).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/login?googleError=oauth",
    );
  });

  it("discards staged cookies even if provisioning and sign-out both fail", async () => {
    googleUserInfo();
    upsert.mockResolvedValue({ error: { message: "private database detail" } });
    signOut.mockRejectedValue(new Error("Auth network error"));
    const response = await callback();

    expect(signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/admin/login?googleError=unavailable",
    );
    expect(response.cookies.get("auth-test")).toBeUndefined();
  });
});
