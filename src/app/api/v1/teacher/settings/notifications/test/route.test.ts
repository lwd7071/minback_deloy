import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api/errors";
import { requireTeacher } from "@/server/auth/teacher-auth";
import { sendTestEmail } from "@/server/services/notifications/email/brevo-email-service";
import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env/server", () => ({
  getServerEnv: () => ({ APP_URL: "http://localhost" }),
}));
vi.mock("@/server/auth/teacher-auth", () => ({ requireTeacher: vi.fn() }));
vi.mock("@/server/services/notifications/email/brevo-email-service", () => ({
  assertBrevoConfigured: vi.fn(),
  sendTestEmail: vi.fn(),
}));

function sendRequest(body?: string, origin = "http://localhost") {
  return POST(
    new Request("http://localhost/api/v1/teacher/settings/notifications/test", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body,
    }),
  );
}

describe("Notification test email route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireTeacher).mockResolvedValue({
      supabase: {} as Awaited<ReturnType<typeof requireTeacher>>["supabase"],
      teacher: {
        id: "teacher-1",
        displayName: "Teacher",
        emailNotificationEnabled: true,
      },
      userEmail: "teacher@example.edu",
    });
  });

  it("sends to the submitted address after trimming it", async () => {
    const response = await sendRequest(
      '{"recipientEmail":" personal@gmail.com "}',
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ data: { success: true } });
    expect(sendTestEmail).toHaveBeenCalledExactlyOnceWith("personal@gmail.com");
  });

  it.each([undefined, ""])(
    "uses the signed-in email when the request body is absent or empty (%s)",
    async (body) => {
      expect((await sendRequest(body)).status).toBe(200);
      expect(sendTestEmail).toHaveBeenCalledExactlyOnceWith(
        "teacher@example.edu",
      );
    },
  );

  it.each(['{"recipientEmail":"invalid-email"}', "{}", "{"])(
    "rejects invalid request bodies without sending email (%s)",
    async (body) => {
      expect((await sendRequest(body)).status).toBe(400);
      expect(sendTestEmail).not.toHaveBeenCalled();
    },
  );

  it("requires a signed-in Teacher to send to a custom address", async () => {
    vi.mocked(requireTeacher).mockRejectedValue(
      new ApiError(401, "UNAUTHENTICATED", "Chưa đăng nhập"),
    );
    expect(
      (await sendRequest('{"recipientEmail":"personal@gmail.com"}')).status,
    ).toBe(401);
    expect(sendTestEmail).not.toHaveBeenCalled();
  });

  it("rejects requests from a different origin", async () => {
    expect((await sendRequest(undefined, "https://example.com")).status).toBe(
      403,
    );
    expect(sendTestEmail).not.toHaveBeenCalled();
  });
});
