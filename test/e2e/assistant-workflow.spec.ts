import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import {
  expect,
  test,
  type APIRequestContext,
} from "@playwright/test";

const SUPABASE_URL = "http://127.0.0.1:54321";
const SUPABASE_SECRET_KEY = "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz";
const MAILPIT_URL = "http://127.0.0.1:54324";
const TEACHER_ID = "f0000000-0000-0000-0000-000000000001";
const TEACHER_EMAIL = "teacher-a@minback.local";
const TEACHER_PASSWORD = "DemoTeacherA123!";
const ASSISTANT_PASSWORD = "DemoAssistant123!";

type MailSummary = {
  ID: string;
  To: Array<{ Address: string }>;
};

async function waitForInvite(
  request: APIRequestContext,
  email: string,
): Promise<string> {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const response = await request.get(
      `${MAILPIT_URL}/api/v1/messages?limit=100`,
    );
    expect(response.ok()).toBe(true);
    const body = (await response.json()) as { messages: MailSummary[] };
    const message = body.messages.find((item) =>
      item.To.some((recipient) => recipient.Address === email),
    );
    if (message) {
      const detailResponse = await request.get(
        `${MAILPIT_URL}/api/v1/message/${message.ID}`,
      );
      expect(detailResponse.ok()).toBe(true);
      const detail = (await detailResponse.json()) as { HTML: string };
      const link = detail.HTML.match(
        /href="([^"]*\/admin\/set-password\?token_hash=[^"]+)"/,
      )?.[1];
      if (!link) throw new Error("Invite email did not include its setup link");
      return link.replaceAll("&amp;", "&");
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`No local invitation email arrived for ${email}`);
}

async function removeFixture(
  assistantEmail: string,
  classId: string,
  studentId: string,
  assignmentId: string,
) {
  const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  await admin.from("evaluations").delete().eq("assignment_id", assignmentId);
  await admin.from("assignments").delete().eq("id", assignmentId);
  await admin.from("student_sessions").delete().eq("student_id", studentId);
  await admin.from("students").delete().eq("id", studentId);
  await admin.from("class_sections").delete().eq("id", classId);
  const { data: assistant } = await admin
    .from("teaching_assistants")
    .select("id")
    .eq("email", assistantEmail)
    .maybeSingle();
  if (assistant?.id) await admin.auth.admin.deleteUser(assistant.id);
}

test("teacher assigns an assistant, assistant drafts, teacher publishes, student sees the result", async ({
  browser,
  page: teacherPage,
  request,
}) => {
  test.setTimeout(120_000);
  const configuredBaseUrl =
    process.env.PLAYWRIGHT_BASE_URL ??
    process.env.PLAYWRIGHT_TEST_BASE_URL ??
    "http://127.0.0.1:3100";
  test.skip(
    !["localhost", "127.0.0.1"].includes(new URL(configuredBaseUrl).hostname),
    "Assistant E2E uses local Supabase fixtures and Mailpit only",
  );

  const admin = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const suffix = randomUUID().slice(0, 8).toUpperCase();
  const classId = randomUUID();
  const studentId = randomUUID();
  const assignmentId = randomUUID();
  const classCode = `TA${suffix}`;
  const assignmentTitle = `E2E Assistant ${suffix}`;
  const assistantEmail = `assistant-${suffix.toLowerCase()}@minback.local`;
  const studentToken = randomBytes(32).toString("base64url");
  const assistantContext = await browser.newContext();
  const studentContext = await browser.newContext();

  try {
    const { error: classError } = await admin.from("class_sections").insert({
      id: classId,
      code: classCode,
      name: `Assistant E2E ${suffix}`,
      teacher_id: TEACHER_ID,
    });
    expect(classError).toBeNull();

    const { error: studentError } = await admin.from("students").insert({
      id: studentId,
      class_section_id: classId,
      mssv: `E2E${suffix}`,
      full_name: `Student ${suffix}`,
      nickname: `student-${suffix.toLowerCase()}`,
      pin_hash: "not-used-by-session-fixture",
      must_change_nickname: false,
      must_change_pin: false,
    });
    expect(studentError).toBeNull();

    const { error: assignmentError } = await admin.from("assignments").insert({
      id: assignmentId,
      class_section_id: classId,
      title: assignmentTitle,
      assigned_date: "2026-01-01",
      due_date: "2026-12-31",
      status: "published",
      max_score: 10,
    });
    expect(assignmentError).toBeNull();

    const { error: sessionError } = await admin
      .from("student_sessions")
      .insert({
        student_id: studentId,
        token_hash: createHash("sha256").update(studentToken).digest("hex"),
        access_level: "full",
        last_activity_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      });
    expect(sessionError).toBeNull();

    await teacherPage.goto("/admin/login");
    await teacherPage.locator("#teacher-email").fill(TEACHER_EMAIL);
    await teacherPage.locator("#teacher-password").fill(TEACHER_PASSWORD);
    const teacherLoginResponse = teacherPage.waitForResponse(
      (response) =>
        response.url().includes("/api/v1/teacher/auth/login") &&
        response.request().method() === "POST",
    );
    await teacherPage.locator('button[type="submit"]').click();
    const loginResponse = await teacherLoginResponse;
    expect(loginResponse.status(), await loginResponse.text()).toBe(200);
    await expect(teacherPage).toHaveURL(/\/admin\/classes/);

    await teacherPage.goto(`/admin/classes/${classId}/assistants`);
    await teacherPage.getByLabel("Email trợ giảng").fill(assistantEmail);
    await teacherPage.getByRole("button", { name: "Mời trợ giảng" }).click();
    await expect(teacherPage.getByRole("status")).toContainText(
      "Đã phân công và gửi email.",
    );

    const inviteLink = await waitForInvite(request, assistantEmail);
    const inviteUrl = new URL(inviteLink);
    const appOrigin = new URL(teacherPage.url()).origin;
    const assistantPage = await assistantContext.newPage();
    await assistantPage.goto(
      `${appOrigin}${inviteUrl.pathname}${inviteUrl.search}`,
    );
    await assistantPage
      .locator("#teacher-new-password")
      .fill(ASSISTANT_PASSWORD);
    await assistantPage
      .locator("#teacher-password-confirmation")
      .fill(ASSISTANT_PASSWORD);
    const setPasswordResponse = assistantPage.waitForResponse(
      (response) =>
        response.url().includes("/api/v1/teacher/auth/set-password") &&
        response.request().method() === "POST",
    );
    await assistantPage
      .getByRole("button", { name: "Hoàn tất thiết lập" })
      .click();
    const passwordResponse = await setPasswordResponse;
    expect(passwordResponse.status(), await passwordResponse.text()).toBe(200);
    await expect(assistantPage).toHaveURL(/\/assistant\/classes$/);
    await expect(assistantPage.getByText(classCode)).toBeVisible();
    await assistantPage
      .getByRole("link", { name: new RegExp(classCode) })
      .click();
    await assistantPage.getByRole("link", { name: assignmentTitle }).click();

    await assistantPage.getByLabel("Điểm / 10").fill("8.5");
    await assistantPage.getByLabel("Feedback").fill("Bài làm tốt");
    await assistantPage
      .getByRole("button", { name: "Lưu chưa công bố" })
      .click();
    await expect(assistantPage.getByRole("status")).toContainText(
      "Đã lưu nháp",
    );

    await studentContext.addCookies([
      {
        name: "minback_student_session",
        value: studentToken,
        url: appOrigin,
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);
    const studentPage = await studentContext.newPage();
    await studentPage.goto(`/class/${classCode}/grades`);
    await expect(
      studentPage.getByText("Chưa có kết quả được công bố."),
    ).toBeVisible();
    await expect(studentPage.getByText("8.5", { exact: true })).toHaveCount(0);

    await teacherPage.goto(
      `/admin/classes/${classId}/assignments/${assignmentId}/grade`,
    );
    await teacherPage
      .getByRole("button", { name: "Công bố 1 kết quả" })
      .click();
    const confirmDialog = teacherPage.getByRole("alertdialog");
    await expect(confirmDialog).toBeVisible();
    const publishResponsePromise = teacherPage.waitForResponse(
      (response) =>
        response
          .url()
          .includes(`/assignments/${assignmentId}/evaluations/import`) &&
        response.request().method() === "POST",
      { timeout: 30_000 },
    );
    await confirmDialog
      .getByRole("button", { name: "Xác nhận công bố" })
      .click();
    const publishResponse = await publishResponsePromise;
    expect(publishResponse.status(), await publishResponse.text()).toBe(200);
    await expect(confirmDialog).toBeHidden();

    await studentPage.reload();
    const resultRow = studentPage.locator("button.workspace-assignment-row");
    await expect(resultRow).toContainText("8.5 / 10 điểm");
    await resultRow.click();
    await expect(studentPage.locator(".student-result-score")).toContainText(
      "8.5 / 10",
    );
    await expect(studentPage.locator("div.form-notice")).toContainText(
      "Bài làm tốt",
    );

    await teacherPage.goto(`/admin/classes/${classId}/assistants`);
    const assistantRow = teacherPage
      .getByRole("listitem")
      .filter({ hasText: assistantEmail });
    teacherPage.once("dialog", (dialog) => dialog.accept());
    await assistantRow.getByRole("button", { name: "Gỡ" }).click();
    await expect(teacherPage.getByRole("status")).toContainText("Đã gỡ quyền.");

    const denied = await assistantPage.evaluate(
      async ({ assignmentId, studentId }) =>
        fetch(
          `/api/v1/assistant/assignments/${assignmentId}/students/${studentId}/draft`,
          {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ score: 9, feedback: "Revoked" }),
          },
        ).then((response) => response.status),
      { assignmentId, studentId },
    );
    expect(denied).toBe(404);
  } finally {
    await assistantContext.close();
    await studentContext.close();
    await removeFixture(assistantEmail, classId, studentId, assignmentId);
  }
});
