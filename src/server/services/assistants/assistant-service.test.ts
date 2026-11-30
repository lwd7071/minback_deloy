import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: vi.fn() }));

import { createClient } from "@/lib/supabase/server";
import { requireAssistantClass } from "./assistant-service";

describe("assistant class authorization", () => {
  beforeEach(() => vi.resetAllMocks());

  function client(assigned: boolean) {
    return {
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: { id: "assistant-1" } },
          error: null,
        }),
      },
      from: vi.fn((table: string) => ({
        select: () => ({
          eq: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: assigned ? { class_section_id: "class-1" } : null,
                error: null,
              }),
            }),
            maybeSingle: async () => ({
              data:
                table === "teaching_assistants"
                  ? { id: "assistant-1", display_name: "TA" }
                  : null,
              error: null,
            }),
          }),
        }),
      })),
    };
  }

  it("hides a class without a current assignment", async () => {
    vi.mocked(createClient).mockResolvedValue(client(false) as never);
    await expect(requireAssistantClass("class-1")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
    });
  });

  it("accepts a currently assigned class", async () => {
    vi.mocked(createClient).mockResolvedValue(client(true) as never);
    await expect(requireAssistantClass("class-1")).resolves.toMatchObject({
      assistant: { id: "assistant-1" },
    });
  });
});
