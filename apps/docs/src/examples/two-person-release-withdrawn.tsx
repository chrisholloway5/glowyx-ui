import { TwoPersonRelease } from "glowyx-ui";

export default function TwoPersonReleaseWithdrawn() {
  return (
    <TwoPersonRelease
      className="max-w-lg"
      locale="en-US"
      self="ben"
      state="withdrawn"
      decidedBy={{ name: "Mara Holt", at: "2026-05-03T08:00:00Z", note: "Wrong account." }}
      change={{
        id: "bank-6",
        title: "Change the bank account of Harel & Sons",
        maker: { id: "mara", name: "Mara Holt" },
        at: "2026-05-02T09:12:00Z",
        fields: [{ name: "holder", label: "Holder", before: "Harel & Sons", after: "Harel Ltd" }],
      }}
    />
  );
}
