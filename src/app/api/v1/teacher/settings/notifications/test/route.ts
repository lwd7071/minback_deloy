import { z } from "zod";

import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import { errorResponse, successResponse } from "@/lib/api/response";
import { sendNotificationTestEmail } from "@/server/services/notifications/notification-settings-service";
import { assertSameOrigin } from "@/lib/api/origin";

const testEmailSchema = z.object({
  recipientEmail: z.string().trim().max(254).pipe(z.email()),
});

export async function POST(request: Request) {
  try {
    // CSRF check: phải là bước đầu tiên theo engineering-rules §5.4 và §6.3
    assertSameOrigin(request);
    const rawBody = await request.text();
    if (rawBody === "") {
      return successResponse(await sendNotificationTestEmail());
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      body = undefined;
    }
    const parsed = testEmailSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Địa chỉ email nhận thử nghiệm không hợp lệ",
      );
    }

    return successResponse(
      await sendNotificationTestEmail(parsed.data.recipientEmail),
    );
  } catch (error) {
    return errorResponse(error);
  }
}
