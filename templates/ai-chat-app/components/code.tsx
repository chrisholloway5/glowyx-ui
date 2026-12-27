"use client";

import { later } from "./later";

interface CodeProps {
  code: string;
  language?: string;
}

/** The code before its colours are there, in the same lines and the same room. */
function Waiting({ code }: CodeProps) {
  return (
    <pre className="max-h-[calc(24*1.25rem+1.5rem)] overflow-clip whitespace-pre rounded-lg border border-border bg-muted px-4 py-3 font-mono text-[0.8125rem] leading-5">
      {code}
    </pre>
  );
}

/** Colours, copying and folding come along with the first answer that has code in it. */
export const Code = later<CodeProps>(
  () => import("./code-block").then((file) => file.CodeBlock),
  Waiting,
);
