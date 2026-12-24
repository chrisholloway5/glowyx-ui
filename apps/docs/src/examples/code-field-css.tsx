"use client";

import {
  CodeField,
  codeTokenClasses,
  Field,
  FieldDescription,
  FieldLabel,
  highlightCode,
} from "glowyx-ui";

const start = `/* Shown on your public page */
.banner {
  padding: 1.5rem 2rem;
  border-radius: 12px;
  color: #1f2937;
}

.banner a:hover {
  text-decoration: underline;
}`;

// Every character has to come back, the line ends too.
function colored(text: string) {
  return highlightCode(text, "css").map((line, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: a line is its place
    <span key={i}>
      {i > 0 && "\n"}
      {line.map(({ text: part, kind }, k) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a part is its place
        <span key={k} className={codeTokenClasses[kind]}>
          {part}
        </span>
      ))}
    </span>
  ));
}

export default function CodeFieldCss() {
  return (
    <Field className="w-full max-w-lg">
      <FieldLabel>Your own styles</FieldLabel>
      <CodeField defaultValue={start} highlight={colored} wrap />
      <FieldDescription>They come after ours, so they win.</FieldDescription>
    </Field>
  );
}
