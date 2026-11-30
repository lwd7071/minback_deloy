"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
export function AssistantBulkImport({
  assignmentId,
}: {
  assignmentId: string;
}) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch(
        `/api/v1/assistant/assignments/${assignmentId}/draft-import`,
        {
          method: "POST",
          body: form,
        },
      );
      const body = await response.json();
      setMessage(
        response.ok
          ? `Đã lưu nháp ${body.data.saved} sinh viên.`
          : (body.error?.message ?? "Không thể nhập tệp"),
      );
      if (response.ok) router.refresh();
    } catch {
      setMessage("Không thể nhập tệp");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="card stack" onSubmit={(event) => void submit(event)}>
      <h2>Nhập điểm hàng loạt</h2>
      <p>
        CSV tối đa 100 sinh viên/lần, gồm cột MSSV, Họ tên, Điểm, Feedback. Nếu
        bài có tiêu chí, thêm các cột tiêu chí giống cấu hình bài tập trước cột
        Điểm. Chỉ lưu chưa công bố.
      </p>
      <input
        aria-label="Tệp điểm CSV"
        name="file"
        type="file"
        accept=".csv,text/csv"
        required
      />
      <button className="btn btn-primary" type="submit" disabled={busy}>
        Nhập và lưu nháp
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
