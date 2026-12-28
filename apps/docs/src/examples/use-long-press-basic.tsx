"use client";

import { Checkbox, useLongPress } from "glowyx-ui";
import { useState } from "react";

const mails = [
  { id: 1, from: "Library", subject: "Two books are due on Friday" },
  { id: 2, from: "Marta", subject: "Photos from the lake" },
  { id: 3, from: "Dentist", subject: "Your appointment on 4 March" },
];

interface MailProps {
  from: string;
  subject: string;
  chosen: boolean;
  onChoose: () => void;
  onOpen: () => void;
}

function Mail({ from, subject, chosen, onChoose, onOpen }: MailProps) {
  const [held, setHeld] = useState(false);
  const pressProps = useLongPress(
    () => {
      setHeld(false);
      onChoose();
    },
    { onStart: () => setHeld(true), onCancel: () => setHeld(false) },
  );

  return (
    <li
      className={`relative isolate flex items-center overflow-hidden rounded-md ${chosen ? "bg-primary/10" : ""}`}
    >
      {/* Fills from the middle while the row is held. */}
      <span
        aria-hidden="true"
        className={`-z-10 absolute inset-0 bg-primary/10 motion-reduce:transition-none ${
          held ? "scale-x-100 transition-transform duration-500 ease-linear" : "scale-x-0"
        }`}
      />
      {/* The plain way to do the same. */}
      <Checkbox
        className="ms-3 me-1"
        aria-label={`Choose “${subject}”`}
        checked={chosen}
        onCheckedChange={onChoose}
      />
      <button
        type="button"
        {...pressProps}
        onClick={onOpen}
        className="min-w-0 flex-1 cursor-pointer rounded-md px-3 py-2.5 text-start text-sm focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset"
      >
        <span className="block font-medium">{from}</span>
        <span className="block text-muted-foreground">{subject}</span>
      </button>
    </li>
  );
}

export default function UseLongPressBasic() {
  const [chosen, setChosen] = useState<number[]>([]);
  const [open, setOpen] = useState("");

  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <ul aria-label="Mails" className="flex flex-col gap-1">
        {mails.map(({ id, from, subject }) => (
          <Mail
            key={id}
            from={from}
            subject={subject}
            chosen={chosen.includes(id)}
            onChoose={() =>
              setChosen((now) =>
                now.includes(id) ? now.filter((other) => other !== id) : [...now, id],
              )
            }
            onOpen={() => setOpen(subject)}
          />
        ))}
      </ul>
      <p role="status" className="min-h-10 px-3 text-muted-foreground text-sm">
        {chosen.length > 0
          ? `${chosen.length} chosen. `
          : "Press an email to open it, hold it to choose it. "}
        {open && `Opened “${open}”.`}
      </p>
    </div>
  );
}
