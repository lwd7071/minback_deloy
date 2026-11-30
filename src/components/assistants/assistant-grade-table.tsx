"use client";
import { useState } from "react";

type Criterion = { name: string; weight: number };
type Student = { id: string; mssv: string; full_name: string };
type Evaluation = {
  id: string;
  student_id: string;
  score: number | null;
  feedback: string;
  status: string;
  criteria_scores: Array<{ name: string; score: number }>;
};
export function AssistantGradeTable({
  assignmentId,
  maxScore,
  criteria,
  students,
  evaluations,
}: {
  assignmentId: string;
  maxScore: number;
  criteria: Criterion[];
  students: Student[];
  evaluations: Evaluation[];
}) {
  return (
    <div className="stack">
      {students.map((student) => (
        <GradeRow
          key={student.id}
          assignmentId={assignmentId}
          maxScore={maxScore}
          criteria={criteria}
          student={student}
          initial={evaluations.find((item) => item.student_id === student.id)}
        />
      ))}
    </div>
  );
}

function GradeRow({
  assignmentId,
  maxScore,
  criteria,
  student,
  initial,
}: {
  assignmentId: string;
  maxScore: number;
  criteria: Criterion[];
  student: Student;
  initial?: Evaluation;
}) {
  const [score, setScore] = useState(initial?.score?.toString() ?? "");
  const [feedback, setFeedback] = useState(initial?.feedback ?? "");
  const [criterionValues, setCriterionValues] = useState<
    Record<string, string>
  >(
    Object.fromEntries(
      (initial?.criteria_scores ?? []).map((item) => [
        item.name,
        String(item.score),
      ]),
    ),
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = initial?.status === "returned";
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(
        `/api/v1/assistant/assignments/${assignmentId}/students/${student.id}/draft`,
        {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            score: criteria.length ? null : Number(score),
            feedback,
            criteriaScores: criteria.map((item) => ({
              name: item.name,
              score: Number(criterionValues[item.name]),
            })),
          }),
        },
      );
      const body = await response.json();
      setMessage(
        response.ok ? "Đã lưu nháp" : (body.error?.message ?? "Không thể lưu"),
      );
    } catch {
      setMessage("Không thể lưu");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="card stack" onSubmit={(event) => void save(event)}>
      <strong>
        {student.mssv} — {student.full_name}
      </strong>
      {locked ? (
        <p>
          Đã công bố: {initial?.score}/{maxScore} — {initial?.feedback}
        </p>
      ) : (
        <>
          {criteria.length ? (
            criteria.map((item) => (
              <label key={item.name}>
                {item.name} ({item.weight}%)
                <input
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  required
                  value={criterionValues[item.name] ?? ""}
                  onChange={(event) =>
                    setCriterionValues({
                      ...criterionValues,
                      [item.name]: event.target.value,
                    })
                  }
                />
              </label>
            ))
          ) : (
            <label>
              Điểm / {maxScore}
              <input
                type="number"
                min="0"
                max={maxScore}
                step="0.1"
                required
                value={score}
                onChange={(event) => setScore(event.target.value)}
              />
            </label>
          )}
          <label>
            Feedback
            <textarea
              maxLength={5000}
              value={feedback}
              onChange={(event) => setFeedback(event.target.value)}
            />
          </label>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Lưu chưa công bố
          </button>
          {message && <p role="status">{message}</p>}
        </>
      )}
    </form>
  );
}
