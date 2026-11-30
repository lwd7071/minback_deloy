"use client";
import { useCallback, useState } from "react";

type AssistantRow = {
  assistant_id: string;
  teaching_assistants: { email: string; display_name: string } | null;
};
export function ClassAssistants({
  classId,
  initialRows,
}: {
  classId: string;
  initialRows: AssistantRow[];
}) {
  const [rows, setRows] = useState<AssistantRow[]>(initialRows);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch(
      `/api/v1/teacher/class-sections/${classId}/assistants`,
    );
    const body = await response.json();
    if (response.ok) setRows(body.data ?? []);
    else setMessage(body.error?.message ?? "Không tải được trợ giảng");
  }, [classId]);
  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const response = await fetch(
      `/api/v1/teacher/class-sections/${classId}/assistants`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      },
    );
    const body = await response.json();
    setMessage(
      response.ok
        ? body.data?.emailSent
          ? "Đã phân công và gửi email."
          : "Đã phân công; chưa gửi được email."
        : (body.error?.message ?? "Không thể phân công"),
    );
    if (response.ok) {
      setEmail("");
      await load();
    }
    setBusy(false);
  }
  async function remove(id: string) {
    if (!window.confirm("Gỡ quyền trợ giảng khỏi lớp này?")) return;
    const response = await fetch(
      `/api/v1/teacher/class-sections/${classId}/assistants/${id}`,
      { method: "DELETE" },
    );
    if (response.ok) {
      setMessage("Đã gỡ quyền.");
      await load();
    } else setMessage("Không thể gỡ trợ giảng.");
  }
  return (
    <div className="stack">
      <form className="stack" onSubmit={(event) => void add(event)}>
        <label>
          Email trợ giảng
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <button className="btn btn-primary" disabled={busy} type="submit">
          Mời trợ giảng
        </button>
      </form>
      {message && <p role="status">{message}</p>}
      {rows.length ? (
        <ul>
          {rows.map((row) => (
            <li key={row.assistant_id}>
              {row.teaching_assistants?.email ?? row.assistant_id}{" "}
              <button
                type="button"
                onClick={() => void remove(row.assistant_id)}
              >
                Gỡ
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Chưa có trợ giảng.</p>
      )}
    </div>
  );
}
