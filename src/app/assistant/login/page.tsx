import { AssistantLoginForm } from "@/components/assistants/assistant-login-form";
export default function AssistantLoginPage() {
  return (
    <main className="public-shell">
      <div
        className="card"
        style={{ maxWidth: 420, margin: "3rem auto", padding: 24 }}
      >
        <h1>Đăng nhập trợ giảng</h1>
        <AssistantLoginForm />
      </div>
    </main>
  );
}
