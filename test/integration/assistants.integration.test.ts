import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { CookieJar, fetchApi } from "./setup";

const classA = "f1000000-0000-0000-0000-000000000001";
const classB = "f1000000-0000-0000-0000-000000000002";
const studentA = "f2000000-0000-0000-0000-000000000001";

async function login(
  jar: CookieJar,
  email: string,
  password: string,
  assistant = false,
) {
  const response = await fetchApi(
    assistant ? "/api/v1/assistant/auth/login" : "/api/v1/teacher/auth/login",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    },
    jar,
  );
  expect(response.status).toBe(200);
}

describe("class teaching assistants", () => {
  it("invites a new email without creating a Teacher", async () => {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!,
      {
        auth: { autoRefreshToken: false, persistSession: false },
      },
    );
    const email = `invited-ta-${crypto.randomUUID()}@minback.local`;
    const teacher = new CookieJar();
    await login(teacher, "teacher-a@minback.local", "DemoTeacherA123!");
    const response = await fetchApi(
      `/api/v1/teacher/class-sections/${classA}/assistants`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      },
      teacher,
    );
    expect(response.status).toBe(201);
    expect((await response.json()).data.emailSent).toBe(true);
    const { data: profile } = await admin
      .from("teaching_assistants")
      .select("id")
      .eq("email", email)
      .single();
    expect(profile?.id).toBeTruthy();
    const { data: teacherProfile } = await admin
      .from("teachers")
      .select("id")
      .eq("id", profile!.id)
      .maybeSingle();
    expect(teacherProfile).toBeNull();
    if (profile?.id) await admin.auth.admin.deleteUser(profile.id);
  });

  it("shares one account across two teachers, grades drafts, and loses access after removal", async () => {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!,
      {
        auth: { autoRefreshToken: false, persistSession: false },
      },
    );
    const email = `ta-${crypto.randomUUID()}@minback.local`;
    const password = "DemoAssistant123!";
    const { data: created, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    expect(error).toBeNull();
    const assistantId = created.user?.id;
    const assignmentId = crypto.randomUUID();
    expect(assistantId).toBeTruthy();
    const teacherA = new CookieJar();
    const teacherB = new CookieJar();
    const assistant = new CookieJar();
    try {
      const { error: assignmentError } = await admin
        .from("assignments")
        .insert({
          id: assignmentId,
          class_section_id: classA,
          title: "Assistant integration assignment",
          assigned_date: "2026-08-01",
          due_date: "2026-08-31",
          status: "published",
          max_score: 10,
        });
      expect(assignmentError).toBeNull();
      await login(teacherA, "teacher-a@minback.local", "DemoTeacherA123!");
      await login(teacherB, "teacher-b@minback.local", "DemoTeacherB123!");
      for (const [jar, classId] of [
        [teacherA, classA],
        [teacherB, classB],
      ] as const) {
        const response = await fetchApi(
          `/api/v1/teacher/class-sections/${classId}/assistants`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ email }),
          },
          jar,
        );
        expect(response.status).toBe(201);
      }
      await login(assistant, email, password, true);
      const classes = await fetchApi("/assistant/classes", {}, assistant);
      expect(classes.status).toBe(200);
      const html = await classes.text();
      expect(html).toContain("DEMO_A");
      expect(html).toContain("DEMO_B");

      const draftPath = `/api/v1/assistant/assignments/${assignmentId}/students/${studentA}/draft`;
      const saved = await fetchApi(
        draftPath,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ score: 8, feedback: "TA draft" }),
        },
        assistant,
      );
      expect(saved.status).toBe(200);
      const csv = new FormData();
      csv.set(
        "file",
        new File(
          ["MSSV,Họ tên,Điểm,Feedback\nDEMO001,Demo Student A,9,Nhập CSV\n"],
          "grades.csv",
          { type: "text/csv" },
        ),
      );
      const imported = await fetchApi(
        `/api/v1/assistant/assignments/${assignmentId}/draft-import`,
        {
          method: "POST",
          body: csv,
        },
        assistant,
      );
      expect(imported.status).toBe(200);
      expect((await imported.json()).data.saved).toBe(1);
      const publishAttempt = await admin
        .from("evaluations")
        .select("id")
        .eq("assignment_id", assignmentId)
        .eq("student_id", studentA)
        .single();
      expect(publishAttempt.data?.id).toBeTruthy();
      const history = await fetchApi(
        `/api/v1/teacher/evaluations/${publishAttempt.data!.id}/history`,
        {},
        teacherA,
      );
      expect(history.status).toBe(200);
      expect((await history.json()).data[0].changedBy).toMatchObject({
        id: assistantId,
        displayName: email.split("@")[0],
      });

      const removed = await fetchApi(
        `/api/v1/teacher/class-sections/${classA}/assistants/${assistantId}`,
        { method: "DELETE" },
        teacherA,
      );
      expect(removed.status).toBe(200);
      const blocked = await fetchApi(
        draftPath,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ score: 9, feedback: "Should fail" }),
        },
        assistant,
      );
      expect(blocked.status).toBe(404);
      const remaining = await fetchApi("/assistant/classes", {}, assistant);
      expect(await remaining.text()).toContain("DEMO_B");
    } finally {
      await admin
        .from("evaluations")
        .delete()
        .eq("assignment_id", assignmentId);
      await admin.from("assignments").delete().eq("id", assignmentId);
      await admin
        .from("class_teaching_assistants")
        .delete()
        .eq("assistant_id", assistantId);
      if (assistantId) await admin.auth.admin.deleteUser(assistantId);
    }
  });
});
