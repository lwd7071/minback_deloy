import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { ApiError } from "@/lib/api/errors";
import { requireTeacher } from "@/server/auth/teacher-auth";
import { WorkspaceHeader } from "@/components/layout/workspace-header";
import { ClassListNavigationProvider } from "@/components/class-sections/teacher/class-list-navigation";
export default async function ProtectedAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  let displayName: string;
  try {
    const { teacher } = await requireTeacher();
    displayName = teacher.displayName;
  } catch (error) {
    if (error instanceof ApiError && error.code === "UNAUTHENTICATED")
      redirect("/admin/login");
    throw error;
  }
  return (
    <div className="workspace-page teacher-workspace">
      <ClassListNavigationProvider>
        <WorkspaceHeader role="teacher" displayName={displayName} />
        <main className="workspace-main">{children}</main>
      </ClassListNavigationProvider>
    </div>
  );
}
