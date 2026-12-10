import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { NotificationSettingsForm } from "./notification-settings-form";

afterEach(() => vi.unstubAllGlobals());

it("prefills the account email and sends the test to the edited address", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(Response.json({ data: { success: true } }));
  vi.stubGlobal("fetch", fetchMock);

  render(
    <NotificationSettingsForm
      initialSettings={{
        emailEnabled: true,
        brevoConfigured: true,
        senderEmail: "sender@example.com",
        senderName: "MinBack",
      }}
      defaultRecipientEmail="teacher@example.edu"
    />,
  );

  const recipient = screen.getByRole("textbox", {
    name: "Email nhận thử nghiệm",
  });
  expect(recipient).toHaveValue("teacher@example.edu");
  fireEvent.change(recipient, { target: { value: "personal@gmail.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Gửi email thử nghiệm" }));

  expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
    "/api/v1/teacher/settings/notifications/test",
    expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ recipientEmail: "personal@gmail.com" }),
    }),
  );
  expect(
    await screen.findByText("Đã gửi email thử nghiệm tới personal@gmail.com."),
  ).toBeVisible();
});
