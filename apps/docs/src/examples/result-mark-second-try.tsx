"use client";

import { Button, ResultMark } from "glowyx-ui";
import { useState } from "react";

export default function ResultMarkSecondTry() {
  const [sent, setSent] = useState(false);

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <ResultMark result={sent ? "success" : "error"} />
      <p role="status" className="font-medium">
        {sent ? "Your message is sent" : "Your message wasn't sent"}
      </p>
      <Button variant="outline" onClick={() => setSent(!sent)}>
        {sent ? "Start over" : "Try again"}
      </Button>
    </div>
  );
}
