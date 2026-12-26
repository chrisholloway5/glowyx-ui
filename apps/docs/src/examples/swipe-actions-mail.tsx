"use client";

import { SwipeAction, SwipeActions } from "glowyx-ui";
import { ArchiveIcon, MailIcon, MailOpenIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

const letters = [
  { id: "ana", from: "Ana Silva", text: "The boat is in the water, come and see", isNew: true },
  { id: "ben", from: "Ben Okafor", text: "Two tickets left for Thursday", isNew: false },
  { id: "chloe", from: "Chloé Martin", text: "Your parcel stands at the front desk", isNew: true },
];

export default function SwipeActionsMail() {
  const [mail, setMail] = useState(letters);
  const take = (id: string) => setMail((mail) => mail.filter((one) => one.id !== id));
  const turn = (id: string) =>
    setMail((mail) => mail.map((one) => (one.id === id ? { ...one, isNew: !one.isNew } : one)));
  return (
    <ul className="w-full max-w-md divide-y divide-border overflow-hidden rounded-xl border border-border">
      {mail.map(({ id, from, text, isNew }) => (
        <SwipeActions
          key={id}
          render={<li />}
          label={`Message from ${from}`}
          start={
            <SwipeAction
              full
              tone="brand"
              icon={isNew ? <MailOpenIcon /> : <MailIcon />}
              label={isNew ? "Read" : "Unread"}
              onAction={() => turn(id)}
            />
          }
          end={
            <>
              <SwipeAction
                removes
                icon={<ArchiveIcon />}
                label="Archive"
                onAction={() => take(id)}
              />
              <SwipeAction
                full
                removes
                tone="error"
                icon={<Trash2Icon />}
                label="Delete"
                onAction={() => take(id)}
              />
            </>
          }
        >
          <div className="px-4 py-3">
            <p className={isNew ? "font-semibold" : ""}>
              {from}
              {isNew && <span className="sr-only">, new</span>}
            </p>
            <p className="truncate text-muted-foreground text-sm">{text}</p>
          </div>
        </SwipeActions>
      ))}
    </ul>
  );
}
