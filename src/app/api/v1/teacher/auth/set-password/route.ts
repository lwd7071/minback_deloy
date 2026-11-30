import { assertSameOrigin } from "@/lib/api/origin";
import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import { errorResponse, successResponse } from "@/lib/api/response";
import { teacherSetPasswordSchema } from "@/schemas/teacher-auth";
import { completeTeacherInvitation } from "@/server/auth/teacher-auth";

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Dữ liệu không hợp lệ",
      );
    }

    const parsed = teacherSetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Dữ liệu mật khẩu không hợp lệ",
        parsed.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      );
    }

    const teacher = await completeTeacherInvitation({
      tokenHash: parsed.data.tokenHash,
      password: parsed.data.password,
    });
    return successResponse(
      teacher.role === "assistant" ? { assistant: teacher } : { teacher },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
