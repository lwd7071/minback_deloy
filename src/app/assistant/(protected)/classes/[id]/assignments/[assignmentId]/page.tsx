import { requireAssistantClass } from "@/server/services/assistants/assistant-service";
import { AssistantGradeTable } from "@/components/assistants/assistant-grade-table";
import { AssistantBulkImport } from "@/components/assistants/assistant-bulk-import";
import { IntentPrefetchLink as Link } from "@/components/ui/intent-prefetch-link";

export default async function AssistantGradePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; assignmentId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id, assignmentId } = await params;
  const query = await searchParams;
  const page = Math.max(1, Number.parseInt(query.page ?? "1", 10) || 1);
  const { supabase } = await requireAssistantClass(id);
  const { data: assignment } = await supabase
    .from("assignments")
    .select("id, title, max_score, criteria")
    .eq("id", assignmentId)
    .eq("class_section_id", id)
    .maybeSingle();
  if (!assignment) return <p>Không tìm thấy bài tập.</p>;
  const { data: students, count } = await supabase
    .from("students")
    .select("id, mssv, full_name", { count: "exact" })
    .eq("class_section_id", id)
    .order("mssv")
    .range((page - 1) * 100, page * 100 - 1);
  const studentIds = (students ?? []).map((student) => student.id);
  const { data: evaluations } = studentIds.length
    ? await supabase
        .from("evaluations")
        .select("id, student_id, score, feedback, status, criteria_scores")
        .eq("assignment_id", assignmentId)
        .in("student_id", studentIds)
    : { data: [] };
  return (
    <div className="stack">
      <h1>{assignment.title}</h1>
      <p>
        Điểm tối đa: {Number(assignment.max_score)}. Kết quả đã công bố chỉ
        giảng viên được sửa.
      </p>
      <AssistantGradeTable
        assignmentId={assignmentId}
        maxScore={Number(assignment.max_score)}
        criteria={
          Array.isArray(assignment.criteria)
            ? (assignment.criteria as Array<{ name: string; weight: number }>)
            : []
        }
        students={students ?? []}
        evaluations={(evaluations ?? []).map((row) => ({
          ...row,
          score: row.score === null ? null : Number(row.score),
          criteria_scores: Array.isArray(row.criteria_scores)
            ? (row.criteria_scores as Array<{ name: string; score: number }>)
            : [],
        }))}
      />
      <AssistantBulkImport assignmentId={assignmentId} />
      <nav aria-label="Trang sinh viên">
        {page > 1 && <Link href={`?page=${page - 1}`}>Trang trước</Link>}
        <span>
          {" "}
          Trang {page} / {Math.max(1, Math.ceil((count ?? 0) / 100))}{" "}
        </span>
        {page * 100 < (count ?? 0) && (
          <Link href={`?page=${page + 1}`}>Trang sau</Link>
        )}
      </nav>
    </div>
  );
}
