"use client";

import { Button, Kbd, useHotkey } from "glowyx-ui";
import { useRef, useState } from "react";

const start = ["Invoice for March", "Lunch on Thursday?", "Your parcel is here", "Minutes, 12 May"];

export default function UseHotkeyScoped() {
  const [mails, setMails] = useState(start);
  const list = useRef<HTMLUListElement>(null);
  const undo = useRef<HTMLButtonElement>(null);

  function archive(mail: string) {
    const buttons = [...(list.current?.querySelectorAll("button") ?? [])];
    const at = mails.indexOf(mail);
    // The focus goes on to the next mail, or it would be lost with this one.
    (buttons[at + 1] ?? buttons[at - 1] ?? undo.current)?.focus();
    setMails(mails.filter((other) => other !== mail));
  }

  // Only while the focus is in the list: elsewhere E is just a letter.
  useHotkey(
    "e",
    () => {
      const mail = document.activeElement?.getAttribute("data-mail");
      if (mail) archive(mail);
    },
    { target: list },
  );

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <p className="text-muted-foreground text-sm">
        Press an email to archive it, or go to it and press <Kbd>E</Kbd>.
      </p>
      <ul ref={list} aria-label="Mails" className="w-full empty:hidden">
        {mails.map((mail) => (
          <li key={mail}>
            <Button
              variant="ghost"
              className="w-full justify-start"
              data-mail={mail}
              aria-label={`Archive “${mail}”`}
              aria-keyshortcuts="E"
              onClick={() => archive(mail)}
            >
              {mail}
            </Button>
          </li>
        ))}
      </ul>
      <Button ref={undo} variant="outline" size="sm" onClick={() => setMails(start)}>
        Bring them all back
      </Button>
    </div>
  );
}
