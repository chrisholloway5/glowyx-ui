"use client";

import { diffProse, InlineAssist, InlineAssistTrigger, Textarea } from "glowyx-ui";
import { type ReactNode, useRef } from "react";

/** The new text, with what goes struck through and what comes underlined. */
function Changes({ before, after }: { before: string; after: string }) {
  const parts: ReactNode[] = [];
  let at = 0;
  for (const change of diffProse(before, after)) {
    parts.push(before.slice(at, change.start));
    if (change.before) parts.push(<del key={`${change.id}-del`}>{change.before}</del>);
    if (change.after) parts.push(<ins key={`${change.id}-ins`}>{change.after}</ins>);
    at = change.start + change.before.length;
  }
  return (
    <p className="[&_del]:text-destructive [&_ins]:font-medium [&_ins]:text-success">
      {parts}
      {before.slice(at)}
    </p>
  );
}

export default function InlineAssistChanges() {
  const field = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="flex w-full max-w-lg items-start gap-2">
      <Textarea
        ref={field}
        aria-label="Notice"
        defaultValue="The libary is closed on friday. Please bring back you're books on thursday."
      />
      <InlineAssist
        field={field}
        commands={[{ value: "spelling", label: "Fix spelling" }]}
        // Your own request goes here.
        onRequest={() =>
          "The library is closed on Friday. Please bring back your books on Thursday."
        }
        renderSuggestion={(text, { before, streaming }) =>
          streaming ? text : <Changes before={before} after={text} />
        }
      >
        <InlineAssistTrigger />
      </InlineAssist>
    </div>
  );
}
