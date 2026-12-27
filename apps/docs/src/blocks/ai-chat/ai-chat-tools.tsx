"use client";

import {
  CodeBlock,
  type CodeBlockProps,
  ToolCall,
  ToolCallContent,
  ToolCallError,
  ToolCallInput,
  ToolCallOutput,
  ToolCallTrigger,
} from "glowyx-ui";
import type { Labels } from "./ai-chat-data";
import type { ToolPart } from "./ai-chat-types";

/** Code with its colours and a button to copy it. */
export function Code(props: Pick<CodeBlockProps, "language" | "labels"> & { code: string }) {
  return <CodeBlock {...props} size="sm" />;
}

export interface ToolProps {
  part: ToolPart;
  locale: string;
  labels: Labels;
}

/** What was looked up or worked out: a line that opens to show what went in and what came out. */
export function Tool({
  part: { name, title, summary, status, input, output, error },
  locale,
  labels,
}: ToolProps) {
  return (
    <ToolCall
      name={name}
      status={status}
      variant="line"
      labels={{ ...labels.tool, status: (state) => labels.tool.status[state] }}
    >
      <ToolCallTrigger title={title} summary={summary} locale={locale} />
      <ToolCallContent>
        {input !== undefined && <ToolCallInput value={input} />}
        {output !== undefined && <ToolCallOutput value={output} />}
        {error && <ToolCallError message={error} />}
      </ToolCallContent>
    </ToolCall>
  );
}
