"use client";

import { CodeBlock, type CodeBlockProps } from "glowyx-ui";

/** Code with its colours and a button to copy it. It comes along with the first answer that has some in it. */
export function Code(props: Pick<CodeBlockProps, "language" | "labels"> & { code: string }) {
  return <CodeBlock {...props} size="sm" />;
}
