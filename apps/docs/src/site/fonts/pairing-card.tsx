"use client";

import { Button } from "glowyx-ui";
import { type ReactNode, useEffect, useState } from "react";
import { showFonts } from "../theme/apply";
import { Faced } from "./faced";
import { type Row, useGallery } from "./gallery-context";

/** The visitor's words, or these until there are some. */
export function YourWords({ own }: { own: string }) {
  return useGallery().text || own;
}

/** A pairing in the gallery: gone when the filters say so. */
export function PairingItem({
  row,
  fonts,
  children,
}: {
  row: Row;
  fonts: readonly string[];
  children: ReactNode;
}) {
  const { shown, tell } = useGallery();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a row stays what it is
  useEffect(() => tell(row), [tell]);
  return (
    <li hidden={shown !== null && !shown.has(row.id)} className="min-w-0">
      <Faced fonts={fonts} className="flex h-full flex-col gap-3">
        {children}
      </Faced>
    </li>
  );
}

/** Sets the whole site in a pairing, and keeps it. */
export function UseFonts({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  const [said, setSaid] = useState("");
  async function use() {
    try {
      await showFonts(on ? null : id);
      setOn(!on);
      setSaid(on ? "The site has its own fonts again." : `The site is now set in ${title}.`);
    } catch {
      setSaid("These fonts couldn't be loaded. Try again in a moment.");
    }
  }
  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        data-needs-script=""
        size="sm"
        variant="outline"
        aria-pressed={on}
        aria-label={`Use ${title} on this site`}
        onClick={use}
      >
        {on ? "In use on this site" : "Use on this site"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {said}
      </p>
    </div>
  );
}
