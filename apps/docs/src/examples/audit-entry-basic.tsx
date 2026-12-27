import { AuditEntry } from "glowyx-ui";

export default function AuditEntryBasic() {
  return (
    <AuditEntry
      className="w-full max-w-xl"
      locale="en-US"
      timeZone="Europe/Lisbon"
      entry={{
        id: "8f21",
        at: "2026-12-24T10:40:12Z",
        action: "Changed the price",
        actor: { name: "Ana Silva", detail: "Shop manager" },
        subject: { label: "Winter coat", href: "#winter-coat" },
        place: { town: "Porto", address: "203.0.113.7" },
        client: "Back office 4.2",
        changes: [
          { label: "Price", before: "80 €", after: "64 €" },
          { label: "Payment key", hidden: true },
        ],
        raw: { id: "8f21", type: "product.price", old: 8000, new: 6400 },
      }}
    />
  );
}
