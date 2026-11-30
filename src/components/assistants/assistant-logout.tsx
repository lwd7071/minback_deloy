"use client";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export function AssistantLogout() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() =>
        void createClient()
          .auth.signOut()
          .then(() => {
            router.replace("/assistant/login");
            router.refresh();
          })
      }
    >
      Đăng xuất
    </button>
  );
}
