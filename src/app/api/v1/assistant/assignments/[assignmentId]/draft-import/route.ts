import { assertSameOrigin } from "@/lib/api/origin";
import { errorResponse, successResponse } from "@/lib/api/response";
import { API_ERROR_CODES, ApiError } from "@/lib/api/errors";
import { computeTotal, extractCriteria } from "@/lib/evaluation-criteria";
import {
  parseEvaluationCsv,
  resolveEvaluationColumns,
} from "@/server/services/evaluations/parsers/evaluation-file-parser";
import {
  requireAssistant,
  requireAssistantClass,
} from "@/server/services/assistants/assistant-service";

type Context = { params: Promise<{ assignmentId: string }> };
export async function POST(request: Request, { params }: Context) {
  try {
    assertSameOrigin(request);
    const { assignmentId } = await params;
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
    const form = await request.formData();
    const file = form.get("file");
    if (
      !(file instanceof File) ||
      !file.name.toLowerCase().endsWith(".csv") ||
      file.size > 5_000_000
    )
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Chọn tệp CSV tối đa 5 MB",
      );
    const [header, ...dataRows] = parseEvaluationCsv(await file.text());
    if (!header || dataRows.length < 1 || dataRows.length > 100)
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Mỗi lần nhập cần từ 1 đến 100 sinh viên",
      );
    const { mssvIndex, nameIndex, scoreIndex, feedbackIndex } =
      resolveEvaluationColumns(header.cells);
    const rubric = Array.isArray(assignment.criteria)
      ? (assignment.criteria as Array<{ name: string; weight: number }>)
      : [];
    const fileCriteria = extractCriteria(
      header.cells,
      Math.max(mssvIndex, nameIndex) + 1,
      scoreIndex,
    );
    if (
      rubric.length !== fileCriteria.criteria.length ||
      rubric.some(
        (criterion, index) =>
          criterion.name !== fileCriteria.criteria[index]?.name ||
          criterion.weight !== fileCriteria.criteria[index]?.weight,
      )
    )
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Tiêu chí trong tệp không khớp bài tập",
      );
    const { data: students, error: studentsError } = await supabase
      .from("students")
      .select("id, mssv")
      .eq("class_section_id", assignment.class_section_id);
    if (studentsError)
      throw new ApiError(
        500,
        API_ERROR_CODES.internal,
        "Không tải được sinh viên",
      );
    const roster = new Map(
      (students ?? []).map((student) => [
        student.mssv.toLowerCase(),
        student.id,
      ]),
    );
    const seen = new Set<string>();
    const rows = dataRows.map((row) => {
      const mssv = (row.cells[mssvIndex] ?? "").trim().toLowerCase();
      const studentId = roster.get(mssv);
      if (!studentId || seen.has(mssv))
        throw new ApiError(
          400,
          API_ERROR_CODES.validation,
          `MSSV không hợp lệ hoặc trùng ở dòng ${row.row}`,
        );
      seen.add(mssv);
      const feedback = (row.cells[feedbackIndex] ?? "").trim();
      const rawScore = (row.cells[scoreIndex] ?? "").trim();
      if (!rawScore)
        throw new ApiError(
          400,
          API_ERROR_CODES.validation,
          `Thiếu điểm ở dòng ${row.row}`,
        );
      let score = Number(rawScore.replace(",", "."));
      const criteriaScores = rubric.map((criterion, index) => {
        const raw = (row.cells[fileCriteria.indexes[index]] ?? "").trim();
        return {
          ...criterion,
          score: raw ? Number(raw.replace(",", ".")) : NaN,
        };
      });
      if (rubric.length) {
        if (
          criteriaScores.some(
            (item) =>
              !Number.isFinite(item.score) || item.score < 0 || item.score > 10,
          )
        )
          throw new ApiError(
            400,
            API_ERROR_CODES.validation,
            `Điểm tiêu chí không hợp lệ ở dòng ${row.row}`,
          );
        score = computeTotal(criteriaScores, Number(assignment.max_score));
      }
      if (
        !Number.isFinite(score) ||
        score < 0 ||
        score > Number(assignment.max_score) ||
        !Number.isInteger(score * 10) ||
        feedback.length > 5000
      )
        throw new ApiError(
          400,
          API_ERROR_CODES.validation,
          `Điểm hoặc feedback không hợp lệ ở dòng ${row.row}`,
        );
      return {
        studentId,
        score,
        feedback,
        ...(rubric.length ? { criteriaScores } : {}),
      };
    });
    const { data, error } = await supabase.rpc("assistant_bulk_save_drafts", {
      p_assignment_id: assignmentId,
      p_rows: rows,
    });
    if (error)
      throw new ApiError(
        400,
        API_ERROR_CODES.validation,
        "Không thể lưu: có điểm đã công bố hoặc dữ liệu không hợp lệ",
      );
    return successResponse({ saved: data });
  } catch (error) {
    return errorResponse(error);
  }
}
