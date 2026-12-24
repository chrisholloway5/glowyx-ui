"use client";

import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import type { ThemeClass } from "./class-file.ts";
import { Swatch } from "./swatch";

type Shown = Pick<ThemeClass, "name" | "sample">;

/** Every class of a style on what shows it, sorted as its file is. A press copies the name, and plays what moves. */
export function ClassGrid({
  groups,
}: {
  groups: readonly { title: string; classes: readonly Shown[] }[];
}) {
  const [pressed, setPressed] = useState({ name: "", said: "", times: 0 });
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);

  async function copy(name: string) {
    clearTimeout(reset.current);
    let said = "Copied";
    try {
      await navigator.clipboard.writeText(name);
    } catch {
      said = "Couldn't copy";
    }
    setPressed(({ times }) => ({ name, said, times: times + 1 }));
    reset.current = setTimeout(() => setPressed((last) => ({ ...last, said: "" })), 2000);
  }

  return (
    <div className="flex flex-col gap-10">
      <p role="status" className="sr-only">
        {pressed.said ? `${pressed.said}: ${pressed.name}` : ""}
      </p>
      {groups.map(({ title, classes }) => (
        <div key={title} className="flex flex-col gap-4">
          {title ? <h3 className="font-semibold text-lg">{title}</h3> : null}
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] gap-x-3 gap-y-4">
            {classes.map(({ name, sample }) => {
              const mine = pressed.name === name;
              return (
                <li key={name} className="flex min-w-0">
                  <button
                    type="button"
                    onClick={() => copy(name)}
                    aria-label={`Copy ${name}`}
                    className="flex min-w-0 flex-1 cursor-copy flex-col gap-2 rounded-lg text-start focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    {/* Clipped, so that a wide shadow keeps to its own plate. */}
                    <span className="flex h-32 items-center justify-center overflow-hidden rounded-lg bg-muted px-7 py-8 has-[.fills]:p-0">
                      <Swatch
                        key={mine ? pressed.times : 0}
                        name={name}
                        sample={sample}
                        className={cn(
                          "size-full",
                          (sample === "fill" || sample === "glass") && "fills",
                        )}
                      />
                    </span>
                    <span className="wrap-anywhere font-mono text-code">
                      {mine && pressed.said ? pressed.said : name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
