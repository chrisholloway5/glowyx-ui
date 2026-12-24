"use client";

import {
  PreferenceMatrix,
  type PreferenceMatrixCell,
  type PreferenceMatrixProps,
  type PreferenceMatrixValue,
} from "glowyx-ui";
import { Bell, Mail, MessageSquare } from "lucide-react";
import { useState } from "react";

const channels = [
  { id: "email", label: "Email", icon: <Mail aria-hidden="true" /> },
  { id: "push", label: "Push", icon: <Bell aria-hidden="true" /> },
  {
    id: "sms",
    label: "Text",
    icon: <MessageSquare aria-hidden="true" />,
    disabled: true,
    reason: "Add a phone number first",
  },
];

const events = [
  {
    id: "tasks",
    label: "Tasks",
    rows: [
      { id: "assigned", label: "Somebody gives me a task" },
      { id: "comments", label: "Comments on my tasks" },
      { id: "due", label: "A task is due tomorrow" },
    ],
  },
  {
    id: "account",
    label: "Account",
    rows: [
      { id: "sign-ins", label: "New sign-ins", description: "From a device we don't know" },
      { id: "invoices", label: "Invoices", without: ["push", "sms"] },
    ],
  },
  {
    id: "news",
    label: "News",
    rows: [{ id: "digest", label: "Weekly summary", without: ["sms"] }],
  },
];

/** Stands in for your server. It refuses one of them, to show what happens. */
async function save(cells: readonly PreferenceMatrixCell[]) {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (cells.includes("digest:push")) throw new Error("Not saved");
}

export default function PreferenceMatrixNotifications() {
  const [value, setValue] = useState<PreferenceMatrixValue>({
    assigned: { email: true, push: true, sms: true },
    comments: { push: true },
    due: { email: true },
    "sign-ins": { email: true, push: true },
    invoices: { email: true },
  });
  const [pending, setPending] = useState<readonly PreferenceMatrixCell[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const change: PreferenceMatrixProps["onValueChange"] = async (next, { row, column, ...did }) => {
    if (!row || !column) return;
    const { cells, checked } = did;
    setValue(next);
    setErrors(({ [row]: _, ...others }) => others);
    setPending((before) => [...before, ...cells]);
    try {
      await save(cells);
    } catch {
      // Only this one goes back: others may have changed meanwhile.
      setValue((now) => ({ ...now, [row]: { ...now[row], [column]: !checked } }));
      setErrors((before) => ({ ...before, [row]: "That wasn't saved. Try again." }));
    }
    setPending((before) => before.filter((cell) => !cells.includes(cell)));
  };

  return (
    <PreferenceMatrix
      label="What we tell you about"
      className="max-w-2xl"
      columns={channels}
      groups={events}
      value={value}
      onValueChange={change}
      pending={pending}
      errors={errors}
      locks={{ "sign-ins:email": "Always on, so that nobody gets into your account unnoticed." }}
    />
  );
}
