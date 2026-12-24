import { PaymentMark } from "glowyx-ui";

const saved = [
  { id: "1", initials: "NC", name: "Northern Card", detail: "Ends in 4242", until: "09/28" },
  { id: "2", initials: "VBK", name: "Valley Bank", detail: "Ends in 0019", until: "02/27" },
];

export default function PaymentMarkSavedCard() {
  return (
    <ul className="w-full max-w-sm divide-y divide-border rounded-lg border border-border bg-card">
      {saved.map(({ id, initials, name, detail, until }) => (
        <li key={id} className="flex items-center gap-3 px-4 py-3 text-sm">
          <PaymentMark initials={initials} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{name}</p>
            <p className="text-muted-foreground tabular-nums">{detail}</p>
          </div>
          <p className="text-muted-foreground text-xs tabular-nums">{until}</p>
        </li>
      ))}
    </ul>
  );
}
