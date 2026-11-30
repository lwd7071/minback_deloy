import { z } from "zod";
import { assertSameOrigin } from "@/lib/api/origin";
import { errorResponse, successResponse } from "@/lib/api/response";
import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import { computeTotal } from "@/lib/evaluation-criteria";
import {
  requireAssistant,
  requireAssistantClass,
} from "@/server/services/assistants/assistant-service";

const schema = z.object({
  score: z.number().min(0).nullable(),
  feedback: z.string().max(5000),
  criteriaScores: z
    .array(z.object({ name: z.string(), score: z.number().min(0).max(10) }))
    .optional(),
});
type Context = { params: Promise<{ assignmentId: string; studentId: string }> };

export async function PUT(request: Request, { params }: Context) {
  try {
    assertSameOrigin(request);
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success)
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Điểm hoặc feedback không hợp lệ",
      );
    const { assignmentId, studentId } = await params;
    const { supabase } = await requireAssistant();
    const { data: assignment } = await supabase
      .from("assignments")
      .select("id, class_section_id, max_score, criteria")
      .eq("id", assignmentId)
      .maybeSingle();
    if (!assignment)
      throw new ApiError(
        404,
        API_ERROR_CODES.notFound,
        "Không tìm thấy bài tập",
      );
    await requireAssistantClass(assignment.class_section_id);
    const { data: student } = await supabase
      .from("students")
      .select("id")
      .eq("id", studentId)
      .eq("class_section_id", assignment.class_section_id)
      .maybeSingle();
    if (!student)
      throw new ApiError(
        404,
        API_ERROR_CODES.notFound,
        "Không tìm thấy sinh viên",
      );
    const { data: existing } = await supabase
      .from("evaluations")
      .select("id, status")
      .eq("assignment_id", assignmentId)
      .eq("student_id", studentId)
      .maybeSingle();
    if (existing?.status === "returned")
      throw new ApiError(
        403,
        API_ERROR_CODES.forbidden,
        "Chỉ giảng viên được sửa điểm đã công bố",
      );

    const criteria = Array.isArray(assignment.criteria)
      ? (assignment.criteria as Array<{ name: string; weight: number }>)
      : [];
    let score = parsed.data.score;
    let criteriaScores: Array<{
      name: string;
      weight: number;
      score: number;
    }> | null = null;
    if (criteria.length) {
      if (parsed.data.criteriaScores?.length !== criteria.length)
        throw new ApiError(
          400,
          API_ERROR_CODES.validation,
          "Cần chấm đủ tiêu chí",
        );
      criteriaScores = criteria.map((criterion) => {
        const value = parsed.data.criteriaScores!.find(
          (item) => item.name === criterion.name,
        );
        if (!value)
          throw new ApiError(
            400,
            API_ERROR_CODES.validation,
            "Tiêu chí không hợp lệ",
          );
        return { ...criterion, score: value.score };
      });
      score = computeTotal(criteriaScores, Number(assignment.max_score));
    }
    if (
      score === null ||
      score > Number(assignment.max_score) ||
      !Number.isInteger(score * 10)
    )
      throw new ApiError(400, API_ERROR_CODES.validation, "Điểm không hợp lệ");
    const payload = {
      score,
      feedback: parsed.data.feedback,
      status: "graded",
      criteria_scores: criteriaScores,
    };
    const result = existing
      ? await supabase
          .from("evaluations")
          .update(payload)
          .eq("id", existing.id)
          .select("id")
          .single()
      : await supabase
          .from("evaluations")
          .insert({
            ...payload,
            student_id: studentId,
            assignment_id: assignmentId,
          })
          .select("id")
          .single();
    if (result.error)
      throw new ApiError(
        403,
        API_ERROR_CODES.forbidden,
        "Không thể lưu điểm nháp",
      );
    return successResponse({ id: result.data.id });
  } catch (error) {
    return errorResponse(error);
  }
}
