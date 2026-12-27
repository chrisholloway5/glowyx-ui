import { FieldHistory } from "glowyx-ui";

const entries = [
  { id: "3", value: "1,500 €", by: "Ana Ruiz", at: "2026-05-09T10:00:00Z" },
  {
    id: "2",
    value: "1,200 €",
    by: "Ben Ode",
    at: "2026-05-03T09:30:00Z",
    reason: "Offer for the autumn",
  },
  { id: "1", value: "", by: "Ana Ruiz", at: "2025-11-02T08:00:00Z" },
];

export default function FieldHistoryBasic() {
  return (
    <p className="flex items-center gap-2">
      <span>Price: 1,500 €</span>
      <FieldHistory label="Price" entries={entries} locale="en-US" timeZone="UTC" />
    </p>
  );
}
