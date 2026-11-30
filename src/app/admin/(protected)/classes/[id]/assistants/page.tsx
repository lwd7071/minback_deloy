import { ClassAssistants } from "@/components/assistants/class-assistants";
import { listClassAssistants } from "@/server/services/assistants/assistant-service";
export default async function ClassAssistantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const assistants = await listClassAssistants(id);
  return (
    <div className="stack">
      <h1>Trợ giảng của lớp</h1>
      <ClassAssistants classId={id} initialRows={assistants} />
    </div>
  );
}
