import { ExpandingButton } from "glowyx-ui";
import { Download } from "lucide-react";

const files = [
  { name: "Harbour at dawn, seen from the old customs house.jpg", size: "4.2 MB" },
  { name: "Tide table for March.pdf", size: "310 KB" },
  { name: "Boat list.csv", size: "12 KB" },
];

export default function ExpandingButtonReserve() {
  return (
    <ul className="w-full max-w-md divide-y divide-border rounded-xl border border-border bg-card">
      {files.map(({ name, size }) => (
        <li key={name} className="flex items-center gap-2 py-2 ps-4 pe-2">
          <span className="min-w-0 flex-1 text-sm">
            <span className="block truncate font-medium">{name}</span>
            <span className="text-muted-foreground">{size}</span>
          </span>
          <ExpandingButton
            icon={<Download />}
            label="Download"
            variant="ghost"
            side="start"
            reserve
          />
        </li>
      ))}
    </ul>
  );
}
