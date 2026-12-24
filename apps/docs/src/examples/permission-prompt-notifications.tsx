"use client";

import { PermissionPrompt } from "glowyx-ui";

export default function PermissionPromptNotifications() {
  return (
    <PermissionPrompt
      permission="notifications"
      title="Know when your order leaves"
      description="We send one message when it is on its way, and one when it is at your door."
      rememberAs="order-notifications"
      onGranted={() => new Notification("We'll tell you when it leaves")}
      className="max-w-md"
    >
      <p className="text-muted-foreground text-sm">You get a message when your order leaves.</p>
    </PermissionPrompt>
  );
}
