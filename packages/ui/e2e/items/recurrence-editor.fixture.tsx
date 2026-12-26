import {
  Field,
  FieldLabel,
  RecurrenceEditor,
  type RecurrenceEditorProps,
  RecurrenceSelect,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";

const start = "2026-12-24";

function Sent({ width, children }: { width: number; children: ReactNode }) {
  const [sent, setSent] = useState<string[]>([]);
  return (
    <form
      style={{ width, padding: 10 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent([...sent, String(new FormData(event.currentTarget).get("rule"))]);
      }}
    >
      {children}
      <button type="submit">Send</button>
      <output>{sent.join(" | ")}</output>
    </form>
  );
}

const Editor = ({ width = 440, ...props }: Partial<RecurrenceEditorProps> & { width?: number }) => (
  <Sent width={width}>
    <RecurrenceEditor
      {...({ start, locale: "en-GB", name: "rule", ...props } as RecurrenceEditorProps)}
    />
  </Sent>
);

export const Until = () => <Editor defaultValue="FREQ=DAILY;UNTIL=20270124" />;

export const Weekly = () => <Editor defaultValue="FREQ=WEEKLY;INTERVAL=2" />;

export const Narrow = () => <Editor width={240} defaultValue="FREQ=WEEKLY;COUNT=12" />;

export const Short = () => (
  <Sent width={300}>
    <Field name="rule">
      <FieldLabel nativeLabel={false} render={<div />}>
        Shift
      </FieldLabel>
      <RecurrenceSelect start={start} locale="en-GB" />
    </Field>
  </Sent>
);
