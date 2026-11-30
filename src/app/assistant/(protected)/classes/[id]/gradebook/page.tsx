import { requireAssistantClass } from "@/server/services/assistants/assistant-service";
export default async function AssistantGradebookPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAssistantClass(id);
  const [{ data: students }, { data: assignments }] = await Promise.all([
    supabase
      .from("students")
      .select("id, mssv, full_name")
      .eq("class_section_id", id)
      .order("mssv"),
    supabase
      .from("assignments")
      .select("id, title, max_score")
      .eq("class_section_id", id)
      .order("created_at"),
  ]);
  const assignmentIds = (assignments ?? []).map((item) => item.id);
  const { data: evaluations } = assignmentIds.length
    ? await supabase
        .from("evaluations")
        .select("student_id, assignment_id, score, status")
        .in("assignment_id", assignmentIds)
    : { data: [] };
  return (
    <div className="stack">
      <h1>Bảng điểm</h1>
      <p>Chỉ giảng viên cấu hình điểm tổng kết và công bố kết quả.</p>
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>Sinh viên</th>
              {assignments?.map((item) => (
                <th key={item.id}>
                  {item.title} / {Number(item.max_score)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {students?.map((student) => (
              <tr key={student.id}>
                <th>
                  {student.mssv} — {student.full_name}
                </th>
                {assignments?.map((assignment) => {
                  const evaluation = evaluations?.find(
                    (row) =>
                      row.student_id === student.id &&
                      row.assignment_id === assignment.id,
                  );
                  return (
                    <td key={assignment.id}>
                      {evaluation?.score ?? "—"}
                      {evaluation?.status === "returned"
                        ? " ✓"
                        : evaluation
                          ? " (nháp)"
                          : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
