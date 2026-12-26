"use client";

import dynamic from "next/dynamic";
import { createContext, useContext } from "react";

interface CodeProps {
  code: string;
  language?: string;
}

const Plain = createContext("");

/** The code before its colours are there, in the same lines and the same room. */
function Waiting() {
  return (
    <pre className="max-h-[calc(24*1.25rem+1.5rem)] overflow-clip whitespace-pre rounded-lg border border-border bg-muted px-4 py-3 font-mono text-[0.8125rem] leading-5">
      {useContext(Plain)}
    </pre>
  );
}

/** Colours, copying and folding come along with the first answer that has code in it. */
const CodeBlock = dynamic(() => import("./code-block").then((file) => file.CodeBlock), {
  loading: Waiting,
});

export function Code({ code, language }: CodeProps) {
  return (
    <Plain.Provider value={code}>
      <CodeBlock code={code} language={language} />
    </Plain.Provider>
  );
}
