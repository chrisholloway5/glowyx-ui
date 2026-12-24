"use client";

import { Button, SplitText } from "glowyx-ui";
import { useState } from "react";

export default function SplitTextOnScroll() {
  const [plays, setPlays] = useState(0);

  return (
    <div className="flex flex-col items-center gap-6">
      <h4 className="text-center font-extrabold font-stretch-expanded text-3xl tracking-tight">
        {/* Another key makes a new one, which plays from its start. */}
        <SplitText key={plays}>Seen for the first time</SplitText>
      </h4>
      <Button
        variant="outline"
        size="sm"
        className="motion-reduce:hidden"
        onClick={() => setPlays(plays + 1)}
      >
        Play again
      </Button>
    </div>
  );
}
