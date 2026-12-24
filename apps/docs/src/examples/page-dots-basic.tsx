"use client";

import { Button, PageDots } from "glowyx-ui";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

const notes = [
  { by: "Ines, baker", text: "The dough forgives you a warm kitchen, but never a cold one." },
  { by: "Tomasz, joiner", text: "Measure the wall, not the plan. The wall is never straight." },
  { by: "Aoife, gardener", text: "Water in the evening, and leave the slugs their one lettuce." },
  { by: "Davi, luthier", text: "I tap the wood and listen. It tells you when it is thin enough." },
];

export default function PageDotsBasic() {
  const [at, setAt] = useState(0);
  const note = notes[at];
  return (
    <section
      aria-label="Notes from the workshop"
      className="w-full max-w-md rounded-xl border border-border bg-card p-6"
    >
      <figure aria-live="polite" className="min-h-28">
        <blockquote className="text-lg">{note?.text}</blockquote>
        <figcaption className="mt-2 text-muted-foreground text-sm">{note?.by}</figcaption>
      </figure>
      <div className="mt-4 flex items-center justify-between">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous note"
          disabled={at === 0}
          focusableWhenDisabled
          onClick={() => setAt(at - 1)}
        >
          <ChevronLeft className="rtl:rotate-180" />
        </Button>
        <PageDots label="Notes" count={notes.length} value={at} onValueChange={setAt} />
        <Button
          variant="outline"
          size="icon"
          aria-label="Next note"
          disabled={at === notes.length - 1}
          focusableWhenDisabled
          onClick={() => setAt(at + 1)}
        >
          <ChevronRight className="rtl:rotate-180" />
        </Button>
      </div>
    </section>
  );
}
