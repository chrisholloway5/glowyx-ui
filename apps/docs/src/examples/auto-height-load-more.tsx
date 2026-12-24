"use client";

import { AutoHeight, Button } from "glowyx-ui";
import { useState } from "react";

const messages = [
  "Invoice 1042 is paid",
  "Ada joined the team",
  "Backup finished",
  "Invoice 1041 is paid",
  "Your plan renews on 1 March",
  "Password changed",
  "Invoice 1040 is paid",
  "Grace joined the team",
];

export default function AutoHeightLoadMore() {
  const [all, setAll] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <AutoHeight>
        <ul className="divide-y divide-border text-sm">
          {(all ? messages : messages.slice(0, 3)).map((message) => (
            <li key={message} className="py-2.5">
              {message}
            </li>
          ))}
        </ul>
      </AutoHeight>
      <Button variant="outline" className="self-start" onClick={() => setAll(!all)}>
        {all ? "Show fewer" : "Show 5 more"}
      </Button>
    </div>
  );
}
