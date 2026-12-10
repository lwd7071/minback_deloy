import { TeacherLoginForm } from "@/components/auth/teacher/teacher-login-form";
import { TeacherGoogleButton } from "@/components/auth/teacher/teacher-google-button";
import { AuthCard } from "@/components/auth/auth-card";
import { IntentPrefetchLink } from "@/components/ui/intent-prefetch-link";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ googleError?: string }>;
}) {
  const { googleError } = await searchParams;
  return (
    <main className="public-shell">
      <AuthCard
        back={{
          fallbackHref: "/",
          ariaLabel: "Quay lại trang chủ",
          forceFallback: true,
        }}
        title="Đăng nhập"
        footer={
          <IntentPrefetchLink
            className="auth-card-footer-link"
            href="/admin/register"
          >
            Đăng ký giảng viên
          </IntentPrefetchLink>
        }
      >
        <div className="login-form">
          <TeacherGoogleButton
            label="Đăng nhập bằng Google"
            oauthError={googleError}
          />
          <TeacherLoginForm />
        </div>
      </AuthCard>
    </main>
  );
}
