import { IntentPrefetchLink as Link } from "@/components/ui/intent-prefetch-link";
import { requireAssistantClass } from "@/server/services/assistants/assistant-service";
export default async function AssistantClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAssistantClass(id);
  const [{ data: section }, { data: students }, { data: assignments }] =
    await Promise.all([
      supabase
        .from("class_sections")
        .select("code, name")
        .eq("id", id)
        .single(),
      supabase
        .from("students")
        .select("id, mssv, full_name")
        .eq("class_section_id", id)
        .order("mssv"),
      supabase
        .from("assignments")
        .select("id, title")
        .eq("class_section_id", id)
        .order("created_at", { ascending: false }),
    ]);
  return (
    <div className="stack">
      <h1>
        {section?.code} — {section?.name}
      </h1>
      <h2>Bài tập</h2>
      {assignments?.map((item) => (
        <Link
          key={item.id}
          href={`/assistant/classes/${id}/assignments/${item.id}`}
        >
          {item.title} — Chấm điểm
        </Link>
      ))}
      <Link href={`/assistant/classes/${id}/gradebook`}>
        Xem bảng điểm của lớp
      </Link>
      <h2>Sinh viên</h2>
      <ul>
        {students?.map((item) => (
          <li key={item.id}>
            {item.mssv} — {item.full_name}
          </li>
        ))}
      </ul>
    </div>
  );
}
