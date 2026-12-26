import { InlineAssist, InlineAssistTrigger } from "glowyx-ui";
import { useRef, useState } from "react";

const commands = [
  { value: "shorter", label: "Shorter" },
  { value: "spelling", label: "Fix spelling" },
];

export function InTextarea({
  width = 420,
  rtl = false,
  limit,
}: {
  width?: number;
  rtl?: boolean;
  limit?: number;
}) {
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("One two three");
  return (
    <div dir={rtl ? "rtl" : undefined} style={{ width, padding: 10 }}>
      <textarea
        ref={field}
        aria-label="Note"
        maxLength={limit}
        style={{ width: "100%", height: 80 }}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <InlineAssist
        field={field}
        insertable
        commands={commands}
        onRequest={({ text }) => text.toUpperCase()}
      >
        <InlineAssistTrigger />
      </InlineAssist>
      <output>{text}</output>
    </div>
  );
}

export const Limited = () => <InTextarea limit={14} />;

export const Narrow = () => <InTextarea width={260} rtl />;
