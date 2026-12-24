"use client";

import { Button, Status } from "glowyx-ui";
import { useEffect, useState } from "react";

const steps = [
  { tone: "default", word: "Waiting", pulse: false },
  { tone: "progress", word: "Building", pulse: true },
  { tone: "success", word: "Done", pulse: false },
] as const;

export default function StatusLive() {
  const [step, setStep] = useState(0);
  const { tone, word, pulse } = steps[step] ?? steps[0];

  // Stands in for news from your server.
  useEffect(() => {
    if (step !== 1) return;
    const timer = setTimeout(() => setStep(2), 4000);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Button variant="outline" disabled={step === 1} onClick={() => setStep(1)}>
        Build the site
      </Button>
      {/* live: a screen reader says "Building", and later "Done". */}
      <Status live variant="soft" tone={tone} pulse={pulse}>
        {word}
      </Status>
    </div>
  );
}
