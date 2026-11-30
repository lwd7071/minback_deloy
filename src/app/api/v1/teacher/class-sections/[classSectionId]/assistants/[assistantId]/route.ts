import { assertSameOrigin } from "@/lib/api/origin";
import { errorResponse, successResponse } from "@/lib/api/response";
import { removeClassAssistant } from "@/server/services/assistants/assistant-service";

type Context = {
  params: Promise<{ classSectionId: string; assistantId: string }>;
};
export async function DELETE(request: Request, { params }: Context) {
  try {
    assertSameOrigin(request);
    const { classSectionId, assistantId } = await params;
    await removeClassAssistant(classSectionId, assistantId);
    return successResponse({ removed: true });
  } catch (error) {
    return errorResponse(error);
  }
}
