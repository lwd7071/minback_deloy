import { AuthCard } from "@/components/auth/auth-card";
import { TeacherGoogleButton } from "@/components/auth/teacher/teacher-google-button";

export default function AdminRegisterPage() {
  return (
    <main className="public-shell">
      <AuthCard
        back={{
          fallbackHref: "/admin/login",
          ariaLabel: "Quay lại đăng nhập",
          forceFallback: true,
        }}
        title="Đăng ký giảng viên"
        context={
          <p className="auth-card-description">
            Dùng tài khoản Google Workspace của trường với email @hcmute.edu.vn.
          </p>
        }
      >
        <div className="login-form">
          <TeacherGoogleButton label="Đăng ký bằng Google" />
        </div>
      </AuthCard>
    </main>
  );
}
