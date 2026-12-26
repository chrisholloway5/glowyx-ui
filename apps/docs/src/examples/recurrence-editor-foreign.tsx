import { RecurrenceEditor } from "glowyx-ui";

export default function RecurrenceEditorForeign() {
  return (
    <RecurrenceEditor
      className="max-w-md"
      locale="en-GB"
      start="2026-12-24"
      defaultValue="FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"
    />
  );
}
