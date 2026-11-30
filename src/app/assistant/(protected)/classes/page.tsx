import { IntentPrefetchLink as Link } from "@/components/ui/intent-prefetch-link";
import { requireAssistant } from "@/server/services/assistants/assistant-service";
export default async function AssistantClassesPage() {
  const { supabase, assistant } = await requireAssistant();
  const { data: assignments, error } = await supabase
    .from("class_teaching_assistants")
    .select("class_section_id, class_sections(id, code, name)")
    .eq("assistant_id", assistant.id);
  if (error) throw error;
  return (
    <div className="stack">
      <h1>Lớp được phân công</h1>
      {assignments?.length ? (
        assignments.map((row) => {
          const section = row.class_sections as unknown as {
            id: string;
            code: string;
            name: string;
          } | null;
          return (
            section && (
              <Link
                key={row.class_section_id}
                className="card"
                href={`/assistant/classes/${section.id}`}
              >
                <strong>{section.code}</strong> — {section.name}
              </Link>
            )
          );
        })
      ) : (
        <p>Chưa được phân công lớp nào.</p>
      )}
    </div>
  );
}
