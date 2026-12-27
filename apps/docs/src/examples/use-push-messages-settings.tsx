"use client";

import { Switch, usePushMessages } from "glowyx-ui";
import { useId } from "react";

const words = {
  unknown: "On this device",
  unsupported: "This browser has none",
  blocked: "Blocked in the settings of your browser",
  off: "On this device",
  on: "On this device, also while the site is closed",
};

const later = () => new Promise((resolve) => setTimeout(resolve, 600));

export default function UsePushMessagesSettings() {
  const id = useId();
  const { status, pending, error, subscribe, unsubscribe } = usePushMessages({
    publicKey:
      "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
    // Your server keeps it and forgets it here.
    save: later,
    remove: later,
  });
  const isOut = status === "unsupported" || status === "blocked";

  return (
    <ul className="w-full max-w-md divide-y divide-border rounded-xl border border-border bg-card text-card-foreground text-sm">
      <li className="flex items-center justify-between gap-4 p-4">
        <span>
          <label htmlFor={id} className="font-medium">
            Push messages
          </label>
          <span role="status" id={`${id}-words`} className="block text-muted-foreground">
            {error ? error.message : pending ? "One moment" : words[status]}
          </span>
        </span>
        <Switch
          id={id}
          aria-describedby={`${id}-words`}
          checked={status === "on"}
          disabled={isOut}
          onCheckedChange={(on) => (on ? subscribe() : unsubscribe())}
        />
      </li>
      <li className="flex items-center justify-between gap-4 p-4">
        <span>
          <span className="block font-medium">Email</span>
          <span className="text-muted-foreground">A summary, each Monday</span>
        </span>
        <Switch aria-label="Email, a summary each Monday" defaultChecked />
      </li>
    </ul>
  );
}
