import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { requireAssistant } from "@/server/services/assistants/assistant-service";
import { AssistantLogout } from "@/components/assistants/assistant-logout";
import { IntentPrefetchLink as Link } from "@/components/ui/intent-prefetch-link";
export default async function AssistantLayout({
  children,
}: {
  children: ReactNode;
}) {
  try {
    await requireAssistant();
  } catch {
    redirect("/assistant/login");
  }
  return (
    <main className="workspace-main">
      <nav>
        <Link href="/assistant/classes">Lớp được phân công</Link>{" "}
        <AssistantLogout />
      </nav>
      {children}
    </main>
  );
}
