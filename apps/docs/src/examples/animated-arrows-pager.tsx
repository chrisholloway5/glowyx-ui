"use client";

import { AnimatedArrowLeftIcon, AnimatedArrowRightIcon, Button } from "glowyx-ui";
import { useState } from "react";

const last = 8;

export default function AnimatedArrowsPager() {
  const [page, setPage] = useState(3);
  return (
    <div className="flex flex-wrap items-center justify-center gap-4">
      <Button
        variant="outline"
        // The button keeps the focus when it leads no further.
        focusableWhenDisabled
        disabled={page === 1}
        onClick={() => setPage(page - 1)}
      >
        <AnimatedArrowLeftIcon /> Previous
      </Button>
      <p role="status" className="text-sm tabular-nums">
        Page {page} of {last}
      </p>
      <Button
        variant="outline"
        focusableWhenDisabled
        disabled={page === last}
        onClick={() => setPage(page + 1)}
      >
        Next <AnimatedArrowRightIcon />
      </Button>
    </div>
  );
}
