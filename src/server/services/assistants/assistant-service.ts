import "server-only";

import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getServerEnv } from "@/lib/env/server";
import { requireTeacher } from "@/server/auth/teacher-auth";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function requireOwnedClass(classId: string) {
  const { teacher } = await requireTeacher();
  const { data, error } = await createAdminClient()
    .from("class_sections")
    .select("id")
    .eq("id", classId)
    .eq("teacher_id", teacher.id)
    .maybeSingle();
  if (error)
    throw new ApiError(500, API_ERROR_CODES.internal, "Không thể kiểm tra lớp");
  if (!data)
    throw new ApiError(404, API_ERROR_CODES.notFound, "Không tìm thấy lớp");
  return teacher.id;
}

export async function listClassAssistants(classId: string) {
  await requireOwnedClass(classId);
  const { data, error } = await createAdminClient()
    .from("class_teaching_assistants")
    .select("assistant_id, teaching_assistants(email, display_name)")
    .eq("class_section_id", classId);
  if (error)
    throw new ApiError(
      500,
      API_ERROR_CODES.internal,
      "Không thể tải trợ giảng",
    );
  return (data ?? []).map((row) => ({
    assistant_id: row.assistant_id,
    teaching_assistants: Array.isArray(row.teaching_assistants)
      ? (row.teaching_assistants[0] ?? null)
      : row.teaching_assistants,
  }));
}

export async function addClassAssistant(classId: string, rawEmail: string) {
  const teacherId = await requireOwnedClass(classId);
  const email = rawEmail.trim().toLowerCase();
  if (!emailPattern.test(email) || email.length > 254)
    throw new ApiError(400, API_ERROR_CODES.validation, "Email không hợp lệ");

  const admin = createAdminClient();
  const { data: existingId, error: lookupError } = await admin.rpc(
    "find_auth_user_by_email",
    { target_email: email },
  );
  if (lookupError)
    throw new ApiError(
      500,
      API_ERROR_CODES.internal,
      "Không thể tra cứu tài khoản",
    );

  let assistantId = existingId as string | null;
  let newlyInvited = false;
  if (!assistantId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(email);
    if (error || !data.user)
      throw new ApiError(
        502,
        API_ERROR_CODES.emailDeliveryFailed,
        "Không gửi được lời mời",
      );
    assistantId = data.user.id;
    newlyInvited = true;
  }

  const { error: profileError } = await admin
    .from("teaching_assistants")
    .upsert(
      { id: assistantId, email, display_name: email.split("@")[0] },
      { onConflict: "id", ignoreDuplicates: true },
    );
  if (profileError)
    throw new ApiError(
      500,
      API_ERROR_CODES.internal,
      "Không thể tạo trợ giảng",
    );
  const { error: assignmentError } = await admin
    .from("class_teaching_assistants")
    .insert({
      class_section_id: classId,
      assistant_id: assistantId,
      assigned_by: teacherId,
    });
  if (assignmentError) {
    if (assignmentError.code === "23505")
      throw new ApiError(
        409,
        API_ERROR_CODES.conflict,
        "Trợ giảng đã được phân công",
      );
    throw new ApiError(
      500,
      API_ERROR_CODES.internal,
      "Không thể phân công trợ giảng",
    );
  }

  if (!newlyInvited) {
    const { error } = await admin.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        emailRedirectTo: new URL(
          "/assistant/auth/confirm",
          getServerEnv().APP_URL,
        ).toString(),
      },
    });
    if (error) return { email, emailSent: false };
  }
  return { email, emailSent: true };
}

export async function removeClassAssistant(
  classId: string,
  assistantId: string,
) {
  await requireOwnedClass(classId);
  const { error } = await createAdminClient()
    .from("class_teaching_assistants")
    .delete()
    .eq("class_section_id", classId)
    .eq("assistant_id", assistantId);
  if (error)
    throw new ApiError(500, API_ERROR_CODES.internal, "Không thể gỡ trợ giảng");
}

export async function requireAssistant() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user)
    throw new ApiError(401, API_ERROR_CODES.unauthenticated, "Chưa đăng nhập");
  const { data: assistant, error: profileError } = await supabase
    .from("teaching_assistants")
    .select("id, display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError)
    throw new ApiError(
      500,
      API_ERROR_CODES.internal,
      "Không thể xác thực trợ giảng",
    );
  if (!assistant)
    throw new ApiError(
      403,
      API_ERROR_CODES.forbidden,
      "Không có quyền trợ giảng",
    );
  return { supabase, assistant };
}

export async function requireAssistantClass(classId: string) {
  const context = await requireAssistant();
  const { data, error } = await context.supabase
    .from("class_teaching_assistants")
    .select("class_section_id")
    .eq("class_section_id", classId)
    .eq("assistant_id", context.assistant.id)
    .maybeSingle();
  if (error)
    throw new ApiError(
      500,
      API_ERROR_CODES.internal,
      "Không thể kiểm tra quyền",
    );
  if (!data)
    throw new ApiError(404, API_ERROR_CODES.notFound, "Không tìm thấy lớp");
  return context;
}
