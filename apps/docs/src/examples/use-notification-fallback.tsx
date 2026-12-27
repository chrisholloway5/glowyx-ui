"use client";

import { Button, toast, useNotification } from "glowyx-ui";

export default function UseNotificationFallback() {
  const { notify } = useNotification();

  const arrive = async () => {
    const isTaken = await notify("Nora Lindqvist", {
      body: "Can you look at the plan before noon?",
      tag: "chat-nora",
    });
    // People see the page, or don't want messages of the system.
    if (!isTaken) toast("Nora Lindqvist: Can you look at the plan before noon?");
  };

  return (
    <Button variant="outline" onClick={() => setTimeout(arrive, 3000)}>
      A message in three seconds
    </Button>
  );
}
