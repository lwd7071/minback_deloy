import type { CriterionScore } from "@/lib/evaluation-criteria";

export type EvaluationStatus = "pending" | "graded" | "returned";

export type EvaluationDto = {
  id: string;
  studentId: string;
  assignmentId: string;
  score: number | null;
  feedback: string;
  status: EvaluationStatus;
  criteriaScores?: CriterionScore[];
  createdAt: string;
  updatedAt: string;
};

export type EvaluationWithStudentDto = EvaluationDto & {
  student: {
    id: string;
    mssv: string;
    fullName: string;
    nickname: string;
  };
};

export type TeacherGradingSnapshotDto = {
  snapshotVersion: string;
  assignment: import("./assignment").AssignmentDto;
  students: import("./student").StudentAdminDto[];
  studentMeta: { page: number; pageSize: number; total: number };
  evaluations: EvaluationWithStudentDto[];
  gradingCounts: {
    totalStudents: number;
    gradedCount: number;
    returnedCount: number;
    evaluatedCount: number;
    missingCount: number;
  };
};

// ─── Evaluation History ───────────────────────────────────────────────────────

export type EvaluationHistoryRow = {
  id: string;
  evaluation_id: string;
  old_score: number | null;
  old_feedback: string;
  old_status: "pending" | "graded" | "returned";
  changed_at: string;
  changed_by: string; // auth user ID of teacher or teaching assistant
};

export type EvaluationHistoryDto = {
  id: string;
  evaluationId: string;
  oldScore: number | null;
  oldFeedback: string;
  oldStatus: "pending" | "graded" | "returned";
  changedAt: string;
  changedBy: {
    id: string;
    displayName: string;
  };
};
