"use client";

import { Button, Heading, RouteAnnouncer } from "glowyx-ui";
import { useState } from "react";

const steps = ["Your address", "How it gets to you", "Payment"];

export default function RouteAnnouncerMessage() {
  const [step, setStep] = useState(0);
  const [said, setSaid] = useState("");
  const title = steps[step] ?? "";
  return (
    <div className="w-full max-w-md overflow-hidden rounded-lg border border-border">
      <RouteAnnouncer
        path={`/order/${step + 1}`}
        announce
        title={title}
        message={(name) => {
          const text = `${name}, step ${step + 1} of ${steps.length}`;
          setSaid(text);
          return text;
        }}
      />
      <div className="grid gap-4 p-5">
        <Heading level={1} size="title-md">
          {title}
        </Heading>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep(step - 1)}
          >
            Back
          </Button>
          <Button size="sm" disabled={step === 2} onClick={() => setStep(step + 1)}>
            Next
          </Button>
        </div>
      </div>
      <p className="border-border border-t bg-muted px-5 py-2 font-mono text-muted-foreground text-xs">
        Read out: {said || "nothing yet"}
      </p>
    </div>
  );
}
