"use client";

import { NativeSelect } from "glowyx-ui";
import { useEffect, useId, useState } from "react";
import { pretendWords } from "@/content/till-words";
import type { Trouble } from "@/lib/pretend";
import { isPretend } from "@/lib/server";
import { useTill } from "./till";

const words = pretendWords.shop;

/**
 * For whoever tries the shop out: what if everything is dearer by the time of the till, or sold out, or nobody answers?
 * It goes away by itself with the last thing in lib/server.ts that only pretends.
 */
export function TryOut({ className }: { className?: string }) {
  const { ask } = useTill();
  const id = useId();
  const [trouble, setTrouble] = useState<Trouble>("none");
  useEffect(() => {
    if (isPretend) void import("@/lib/pretend").then((shop) => setTrouble(shop.troubleNow()));
  }, []);
  if (!isPretend) return null;

  const choose = async (next: Trouble) => {
    setTrouble(next);
    const shop = await import("@/lib/pretend");
    shop.setTrouble(next);
    ask();
  };
  return (
    <aside
      aria-label={words.title}
      className={`rounded-md border border-input border-dashed p-4 text-sm noscript:hidden print:hidden ${className ?? ""}`}
    >
      <p className="m-0">
        <strong>{words.title}</strong> {words.codes}
      </p>
      <label htmlFor={id} className="mt-3 mb-1 block">
        {words.text}
      </label>
      <NativeSelect
        id={id}
        size="sm"
        className="w-auto max-w-full"
        value={trouble}
        onValueChange={(next) => void choose(next as Trouble)}
      >
        {Object.entries(words.troubles).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </NativeSelect>
    </aside>
  );
}
