"use client";

import {
  Button,
  SetupChecklist,
  SetupChecklistAction,
  SetupChecklistContent,
  SetupChecklistHeader,
  SetupChecklistItem,
} from "glowyx-ui";
import { useState } from "react";

const steps = [
  {
    id: "logo",
    title: "Add your logo",
    text: "It stands on every invoice and in the emails to your customers.",
    action: "Upload a logo",
  },
  {
    id: "team",
    title: "Invite your team",
    text: "Up to five people work with you at no extra cost. You choose what each of them may see.",
    action: "Invite people",
  },
  {
    id: "bank",
    title: "Connect your bank",
    text: "Payments then find their invoice by themselves.",
    action: "Choose a bank",
  },
  {
    id: "invoice",
    title: "Send your first invoice",
    text: "Send one to yourself, to see what your customers get.",
    action: "Write an invoice",
  },
  {
    id: "app",
    title: "Get the app",
    text: "Take a picture of a receipt, and it is in your books.",
    action: "Show the code",
    optional: true,
  },
];

export default function SetupChecklistBasic() {
  const [done, setDone] = useState(["logo"]);

  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-4">
      <SetupChecklist className="w-full" value={done}>
        <SetupChecklistHeader>Get ready for your first invoice</SetupChecklistHeader>
        {steps.map(({ id, title, text, action, optional }) => (
          <SetupChecklistItem key={id} id={id} title={title} optional={optional}>
            <SetupChecklistContent>
              <p>{text}</p>
              {/* In your app it leads to the place, which then tells you that it is done. */}
              <SetupChecklistAction onClick={() => setDone([...done, id])}>
                {action}
              </SetupChecklistAction>
            </SetupChecklistContent>
          </SetupChecklistItem>
        ))}
      </SetupChecklist>
      <Button variant="ghost" size="sm" onClick={() => setDone([])}>
        Start again
      </Button>
    </div>
  );
}
