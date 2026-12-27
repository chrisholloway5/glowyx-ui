"use client";

import { Citation, type CitationSource } from "glowyx-ui";
import { useState } from "react";

const lease: CitationSource[] = [
  { title: "Lease, § 7", host: "Page 4", quote: "Pets up to 10 kg need no permission." },
  { title: "Lease, § 12", host: "Page 6", quote: "Either side gives notice of three months." },
];

export default function CitationOpenBeside() {
  const [shown, setShown] = useState(lease[0]);

  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <p className="leading-relaxed">
        Your cat may move in without asking.
        <Citation index={1} source={lease[0]} onOpenSource={setShown} /> If you want to leave in
        September, write by the end of May.
        <Citation index={2} source={lease[1]} onOpenSource={setShown} />
      </p>
      <section aria-live="polite" className="rounded-xl border border-border bg-card p-4 text-sm">
        <h3 className="font-semibold">{shown?.title}</h3>
        <p className="mt-1 text-muted-foreground">{shown?.host}</p>
        <p className="mt-3">
          <mark className="bg-primary/15 text-inherit">{shown?.quote}</mark>
        </p>
      </section>
    </div>
  );
}
