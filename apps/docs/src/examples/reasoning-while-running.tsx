"use client";

import {
  Button,
  Message,
  MessageContent,
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
  useInterval,
} from "glowyx-ui";
import { useState } from "react";

const thoughts =
  "They ask for a cake without eggs. Eggs bind and lift, so I need something for each. Mashed banana binds, but it can be tasted. Yoghurt binds as well and stays out of the way. For the lift, baking soda with a little vinegar is enough. The oven should be a bit cooler, or the top cracks before the middle is done. Yoghurt is wet too, so they need a spoon less of milk. If the flour has baking powder in it already, half the soda will do. I'll give amounts for one egg, since I don't know how many their recipe has.";
const answer =
  "Use 60 g of yoghurt for each egg, and half a teaspoon of baking soda with a teaspoon of vinegar. Take a spoon less of milk, and bake it at 170 °C.";

// The words that have come so far. Stands in for your model.
const words = `${thoughts} ${answer}`.split(" ");
const count = thoughts.split(" ").length;

export default function ReasoningWhileRunning() {
  const [run, setRun] = useState<{ startedAt: number; endedAt?: number } | null>(null);
  const [length, setLength] = useState(words.length);
  useInterval(
    () => {
      if (length === count) setRun((last) => last && { ...last, endedAt: Date.now() });
      setLength(length + 1);
    },
    length < words.length ? 70 : null,
  );

  const isThinking = run !== null && run.endedAt === undefined;
  return (
    <div className="flex min-h-72 w-full max-w-xl flex-col items-start gap-4">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setRun({ startedAt: Date.now() });
          setLength(0);
        }}
      >
        Ask again
      </Button>
      <Message from="assistant" status={length < words.length ? "running" : "done"}>
        <Reasoning
          autoOpen="while-running"
          status={isThinking ? "running" : "done"}
          startedAt={run?.startedAt}
          endedAt={run?.endedAt}
          duration={run ? undefined : 5400}
        >
          <ReasoningTrigger />
          <ReasoningContent maxHeight="6rem">
            {words.slice(0, Math.min(length, count)).join(" ")}
          </ReasoningContent>
        </Reasoning>
        {length > count && <MessageContent>{words.slice(count, length).join(" ")}</MessageContent>}
      </Message>
    </div>
  );
}
