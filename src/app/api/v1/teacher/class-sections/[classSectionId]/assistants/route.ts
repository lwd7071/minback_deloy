import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { errorResponse, successResponse } from "@/lib/api/response";
import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import {
  addClassAssistant,
  listClassAssistants,
} from "@/server/services/assistants/assistant-service";

type Context = { params: Promise<{ classSectionId: string }> };
const inputSchema = z.object({ email: z.email() });

export async function GET(_request: Request, { params }: Context) {
  try {
    const { classSectionId } = await params;
    return successResponse(await listClassAssistants(classSectionId));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request, { params }: Context) {
  try {
    assertSameOrigin(request);
    const body = await request.json().catch(() => null);
    const parsed = inputSchema.safeParse(body);
    if (!parsed.success)
      throw new ApiError(400, API_ERROR_CODES.validation, "Email không hợp lệ");
    const { classSectionId } = await params;
    return successResponse(
      await addClassAssistant(classSectionId, parsed.data.email),
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
