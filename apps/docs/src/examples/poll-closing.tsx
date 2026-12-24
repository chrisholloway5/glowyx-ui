"use client";

import { Button, Poll } from "glowyx-ui";
import { useState } from "react";

const names = [
  { id: "ada", label: "Ada", votes: 52 },
  { id: "pixel", label: "Pixel", votes: 52 },
  { id: "biscuit", label: "Biscuit", votes: 31 },
];

export default function PollClosing() {
  const [closesAt, setClosesAt] = useState<number>();

  return (
    <div className="flex w-full max-w-md flex-col items-start gap-4">
      <Poll
        key={closesAt}
        question="What shall we call the office dog?"
        options={names}
        closesAt={closesAt}
        className="w-full"
      />
      <Button variant="outline" size="sm" onClick={() => setClosesAt(Date.now() + 10_000)}>
        Close it in ten seconds
      </Button>
    </div>
  );
}
