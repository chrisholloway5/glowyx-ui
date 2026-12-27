"use client";

import { ContactLog } from "glowyx-ui";
import { useState } from "react";

const kinds = [
  {
    id: "visit",
    label: "Visit",
    outcomes: [
      { id: "offer", label: "Wants an offer", wantsNext: true },
      { id: "no", label: "Not now" },
    ],
  },
];

export default function ContactLogNextStep() {
  const [saved, setSaved] = useState<string>();
  return (
    <div className="flex w-full max-w-md flex-col gap-2">
      <ContactLog
        kinds={kinds}
        people={[{ id: "kim", name: "Kim Adler" }]}
        defaultValue={{ kind: "visit", people: ["kim"], outcome: "offer", note: "" }}
        locale="en-US"
        onSave={(entry) => setSaved(entry.next?.what)}
      />
      {saved && <p>Next: {saved}</p>}
    </div>
  );
}
