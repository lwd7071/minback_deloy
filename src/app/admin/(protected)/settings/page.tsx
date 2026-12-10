import { NotificationSettingsForm } from "@/components/notifications/teacher/notification-settings-form";
import { requireTeacher } from "@/server/auth/teacher-auth";
import { handleTeacherPageError } from "@/server/navigation/page-errors";
import { getNotificationSettings } from "@/server/services/notifications/notification-settings-service";

export default async function AdminSettingsPage() {
  let settings;
  let userEmail;
  try {
    ({ userEmail } = await requireTeacher());
    settings = await getNotificationSettings();
  } catch (error) {
    return handleTeacherPageError(error);
  }
  return (
    <div className="stack">
      <div className="page-head">
        <h1>Thông báo</h1>
        <p className="muted">Quản lý email phản hồi gửi tới sinh viên.</p>
      </div>
      <section className="card">
        <NotificationSettingsForm
          initialSettings={settings}
          defaultRecipientEmail={userEmail ?? ""}
        />
      </section>
    </div>
  );
}
