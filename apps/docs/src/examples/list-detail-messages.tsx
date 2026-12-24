"use client";

import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
} from "glowyx-ui";
import { MailOpen } from "lucide-react";
import { useState } from "react";

const messages = [
  {
    id: "berth",
    from: "Harbour office",
    subject: "Your berth in June",
    text: "We have kept number 14 for you from the third to the tenth. Water and power are on the quay.",
  },
  {
    id: "photos",
    from: "Nadia",
    subject: "Photos from the crossing",
    text: "Here are the best forty. The one with the lighthouse should hang in the hall.",
  },
  {
    id: "sail",
    from: "Sail repair",
    subject: "Ready to collect",
    text: "The new seam holds. You can fetch the sail any day before six.",
  },
];

export default function ListDetailMessages() {
  const [id, setId] = useState<string | null>(null);
  const message = messages.find((each) => each.id === id);
  return (
    <div className="h-80 w-full max-w-3xl overflow-hidden rounded-lg border border-border">
      <ListDetail
        open={message !== undefined}
        onOpenChange={(open) => {
          if (!open) setId(null);
        }}
        listWidth="16rem"
        narrowBelow="sm"
      >
        <ListDetailList label="Messages">
          <ul className="p-1.5 text-sm">
            {messages.map(({ id: each, from, subject }) => (
              <li key={each}>
                <button
                  type="button"
                  aria-current={each === id}
                  onClick={() => setId(each)}
                  className="w-full rounded-md p-2.5 text-start hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-current:bg-muted forced-colors:aria-current:underline"
                >
                  <span className="block font-medium">{from}</span>
                  <span className="block text-muted-foreground">{subject}</span>
                </button>
              </li>
            ))}
          </ul>
        </ListDetailList>
        <ListDetailContent label="Message" restoreKey={id ?? undefined}>
          {message ? (
            <article className="p-5">
              <ListDetailBack label="Messages" className="-ms-2 mb-3" />
              <h3 className="font-semibold text-lg">{message.subject}</h3>
              <p className="text-muted-foreground text-sm">{message.from}</p>
              <p className="mt-4 leading-7">{message.text}</p>
            </article>
          ) : (
            <ListDetailEmpty>
              <MailOpen aria-hidden="true" />
              Choose a message to read it here.
            </ListDetailEmpty>
          )}
        </ListDetailContent>
      </ListDetail>
    </div>
  );
}
