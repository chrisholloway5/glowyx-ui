"use client";

import { CodeBlock as Block } from "glowyx-ui";

/** A block of code with its colours, a button to copy it, and folded when it is long. */
export function CodeBlock({ code, language }: { code: string; language?: string }) {
  return <Block code={code} language={language} maxLines={24} surface="muted" />;
}
