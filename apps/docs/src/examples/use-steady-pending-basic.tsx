"use client";

import { Button, Spinner, useSteadyPending } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const answers = [
  { name: "50 ms", ms: 50 },
  { name: "300 ms", ms: 300 },
  { name: "2 seconds", ms: 2000 },
];

export default function UseSteadyPendingBasic() {
  const [pending, setPending] = useState(false);
  const visible = useSteadyPending(pending);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function load(ms: number) {
    clearTimeout(timer.current);
    setPending(true);
    timer.current = setTimeout(() => setPending(false), ms);
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p id="answer-after" className="text-sm">
        Load orders, with an answer after
      </p>
      <fieldset aria-labelledby="answer-after" className="flex flex-wrap gap-2">
        {answers.map(({ name, ms }) => (
          <Button key={ms} variant="outline" onClick={() => load(ms)}>
            {name}
          </Button>
        ))}
      </fieldset>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="flex min-h-20 flex-col justify-between gap-2 rounded-lg border border-border p-3">
          <dt>Plain</dt>
          <dd className="h-5">
            {pending ? <Spinner label="Loading, by the plain flag" /> : "Ready"}
          </dd>
        </div>
        <div
          aria-busy={pending}
          className="flex min-h-20 flex-col justify-between gap-2 rounded-lg border border-border p-3"
        >
          <dt>Steady</dt>
          <dd className="h-5">{visible ? <Spinner /> : "Ready"}</dd>
        </div>
      </dl>
    </div>
  );
}
