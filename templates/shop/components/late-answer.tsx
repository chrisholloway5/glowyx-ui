"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { pages } from "@/content/pages";
import { checkOrder } from "@/lib/server";
import { useOrdering } from "@/lib/use-ordering";
import { useTill } from "./till";

const LateNote = dynamic(() => import("./late-note"));

/** So long the page of the till waits by itself. Asked sooner, an order that is only slow would be called off. */
const WAIT = 60_000;

/**
 * An order went off, and no answer came: the network was gone, or somebody has closed the page. This asks later, on
 * whichever page they are, and says whether it has arrived. On the page of the till, the till asks itself.
 */
export function LateAnswer() {
  const till = useTill();
  const { late, setLate } = till;
  const { sent, settle } = useOrdering(till);
  const path = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${usePathname()}`;
  const isAtTill = path.startsWith(pages.checkout.href);

  // biome-ignore lint/correctness/useExhaustiveDependencies: once for each order, and again on another page
  useEffect(() => {
    if (!sent || isAtTill) return;
    const ask = async () => {
      try {
        const answer = settle(await checkOrder(sent.id), sent);
        if ("number" in answer) setLate({ number: answer.number });
        // Whoever has left the till thinks that it is ordered.
        else if ("error" in answer) setLate({ error: answer.error });
      } catch {
        // Nobody answers. The next page asks again.
      }
    };
    const timer = setTimeout(ask, Math.max(0, sent.at + WAIT - Date.now()));
    return () => clearTimeout(timer);
  }, [sent?.id, path]);

  // The place is there from the start, so that a screen reader says what comes into it.
  return (
    <div role="status">
      {late && !isAtTill && <LateNote order={late} onClose={() => setLate(undefined)} />}
    </div>
  );
}
