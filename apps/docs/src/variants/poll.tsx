import { Poll } from "glowyx-ui";
import { useEffect, useRef } from "react";
import type { CombinationOf } from "../content/item.ts";
import type poll from "../content/items/poll.ts";

const days = [
  { id: "wed", label: "Wednesday", votes: 9 },
  { id: "thu", label: "Thursday", votes: 17 },
  { id: "fri", label: "Friday", votes: 15 },
];

export default function PollVariant({ surface, size, answers, state }: CombinationOf<typeof poll>) {
  const box = useRef<HTMLDivElement>(null);
  const several = answers === "several";

  // Only a vote that was sent can fail.
  useEffect(() => {
    if (state !== "failed") return;
    const timer = setTimeout(() => {
      box.current?.querySelector<HTMLElement>("[role=radio]")?.click();
      setTimeout(() => box.current?.querySelector<HTMLElement>("button:not([role])")?.click());
    });
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <Poll
      ref={box}
      // Until the vote has failed, this is all that tells it from the one still to be sent.
      data-fails={state === "failed" ? "" : undefined}
      question="Which day?"
      options={state === "no-votes" ? days.map((day) => ({ ...day, votes: 0 })) : days}
      multiple={several}
      total={several && state !== "no-votes" ? 24 : undefined}
      defaultValue={state === "voted" ? (several ? ["wed", "thu"] : ["thu"]) : []}
      closed={state === "closed" || state === "no-votes"}
      onVote={() => (state === "failed" ? Promise.reject(new Error("offline")) : undefined)}
      locale="en-US"
      className="w-64"
      {...{ surface, size }}
    />
  );
}
