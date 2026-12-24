"use client";

import { Button, confirm, DialogHost } from "glowyx-ui";
import { Trash2 } from "lucide-react";
import { useState } from "react";

export default function ConfirmDestructive() {
  const [answer, setAnswer] = useState("");

  async function remove() {
    const { confirmed, checked } = await confirm({
      variant: "destructive",
      icon: <Trash2 />,
      title: "Delete the workspace?",
      description: "Its 12 projects go with it, and its members lose access at once.",
      requireText: "harbour-studio",
      checkbox: "Also delete the backups",
      action: "Delete workspace",
      cancel: "Keep it",
    });
    if (!confirmed) setAnswer("Nothing was deleted.");
    else setAnswer(checked ? "Deleted, with the backups." : "Deleted. The backups are kept.");
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button variant="destructive" onClick={remove}>
        Delete workspace
      </Button>
      <output className="text-muted-foreground text-sm">{answer}</output>
      <DialogHost />
    </div>
  );
}
