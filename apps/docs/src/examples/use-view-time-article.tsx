"use client";

import { Button, useViewTime } from "glowyx-ui";
import { useRef, useState } from "react";

function Article({ onTime }: { onTime: (ms: number) => void }) {
  const article = useRef<HTMLElement>(null);
  useViewTime(article, { onTime });

  return (
    <article ref={article} className="flex flex-col gap-3 leading-7">
      <h3 className="font-medium">Tomatoes on a balcony</h3>
      <p>
        Tomatoes want warmth at their roots before anything else. Wait until the nights stay above
        ten degrees, then plant them deeper than they stood in the pot.
      </p>
      <p>Water in the morning, and only the soil: leaves that stay wet at night fall ill.</p>
    </article>
  );
}

export default function UseViewTimeArticle() {
  const [open, setOpen] = useState(true);
  const [sent, setSent] = useState<number | null>(null);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-4">
      {/* In your app this goes to your server. */}
      {open && <Article onTime={setSent} />}
      <Button variant="outline" size="sm" onClick={() => setOpen(!open)}>
        {open ? "Close the article" : "Open the article"}
      </Button>
      <p role="status" className="text-muted-foreground text-sm">
        {sent === null
          ? "Close the article, or go to another tab and come back."
          : `Sent: ${(sent / 1000).toFixed(1)} seconds.`}
      </p>
    </div>
  );
}
