import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { errorResponse, successResponse } from "@/lib/api/response";
import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import { createClient } from "@/lib/supabase/server";
import { requireAssistant } from "@/server/services/assistants/assistant-service";

const schema = z.object({ email: z.email(), password: z.string().min(1) });
export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Dữ liệu đăng nhập không hợp lệ",
      );
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error)
      throw new ApiError(
        401,
        API_ERROR_CODES.invalidCredentials,
        "Thông tin đăng nhập không hợp lệ",
      );
    try {
      const { assistant } = await requireAssistant();
      return successResponse({ assistant });
    } catch (error) {
      await supabase.auth.signOut();
      throw error;
    }
  } catch (error) {
    return errorResponse(error);
  }
}
