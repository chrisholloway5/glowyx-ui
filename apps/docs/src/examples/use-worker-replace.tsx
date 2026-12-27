"use client";

import { Field, FieldLabel, Input, useWorker } from "glowyx-ui";
import { useState } from "react";

interface Found {
  rows: string[];
  count: number;
}

/**
 * In your app this is a file of its own, in which `answerCalls` does all the sending. Here it is a
 * text, so that the example stays in one file.
 */
const file = `
const rows = Array.from({ length: 300000 }, (_, at) => "Parcel " + (at * 7919).toString(36));
self.onmessage = ({ data: { id, input } }) => {
  const found = rows.filter((row) => row.toLowerCase().includes(input));
  const output = { rows: found.slice(0, 5), count: found.length };
  self.postMessage({ glowyx: "answer", id, output });
};
`;

let address: string | undefined;
const start = () => {
  address ??= URL.createObjectURL(new Blob([file], { type: "text/javascript" }));
  return new Worker(address);
};

export default function UseWorkerReplace() {
  const { run, cancel, error } = useWorker<string, Found>(start);
  const [found, setFound] = useState<Found | null>(null);

  const search = async (words: string) => {
    if (!words) {
      cancel();
      setFound(null);
      return;
    }
    // A new letter ends the search of the one before, whose answer never comes.
    const result = await run(words.toLowerCase());
    if (result.ok) setFound(result.data);
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Find a parcel among 300,000</FieldLabel>
        <Input
          type="search"
          autoComplete="off"
          placeholder="Such as 2z"
          onChange={(event) => search(event.target.value.trim())}
        />
      </Field>
      <p role="status" className="min-h-5 text-muted-foreground text-sm">
        {error
          ? "The worker couldn't do it."
          : found && `${found.count.toLocaleString("en-GB")} found`}
      </p>
      <ul className="grid gap-2 text-sm">
        {found?.rows.map((row) => (
          <li key={row}>{row}</li>
        ))}
      </ul>
    </div>
  );
}
