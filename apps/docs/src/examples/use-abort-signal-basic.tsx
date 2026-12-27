"use client";

import { Input, Label, useAbortSignal } from "glowyx-ui";
import { useId, useState } from "react";

const places = ["Aarhus", "Aberdeen", "Bergen", "Bremen", "Brest", "Gdansk", "Genoa", "Ghent"];

/** Stands for your server. The shorter the text, the longer it takes: a late answer would win. */
function find(text: string, signal: AbortSignal): Promise<string[]> {
  return new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
    const found = places.filter((place) => place.toLowerCase().startsWith(text.toLowerCase()));
    setTimeout(() => resolve(found), 1200 / text.length);
  });
}

export default function UseAbortSignalBasic() {
  const id = useId();
  const { next, abort } = useAbortSignal();
  const [found, setFound] = useState<string[]>();
  const [ended, setEnded] = useState(0);

  const search = async (text: string) => {
    if (!text) {
      abort();
      setFound(undefined);
      return;
    }
    const signal = next();
    try {
      setFound(await find(text, signal));
    } catch (error) {
      if (!signal.aborted) throw error;
      setEnded((before) => before + 1);
    }
  };

  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <Label htmlFor={id}>Search harbours</Label>
      <Input
        id={id}
        placeholder="Type Bre"
        autoComplete="off"
        onChange={(event) => search(event.target.value)}
      />
      <p role="status" className="min-h-5 text-sm">
        {found && (found.join(", ") || "Nothing found.")}
      </p>
      <p className="text-muted-foreground text-sm">Requests ended early: {ended}</p>
    </div>
  );
}
