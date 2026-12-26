import { RecurrenceEditor } from "glowyx-ui";

export default function RecurrenceEditorLimits() {
  return (
    <RecurrenceEditor
      aria-label="Delivery"
      className="max-w-md"
      size="sm"
      locale="en-GB"
      start="2026-12-31"
      frequencies={["weekly", "monthly"]}
      maxUntil="2027-12-31"
      required
      preview={2}
      defaultValue="FREQ=MONTHLY;BYMONTHDAY=31;UNTIL=20271231"
    />
  );
}
