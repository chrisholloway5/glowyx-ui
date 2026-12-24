import { Truncate } from "glowyx-ui";
import { FileText } from "lucide-react";

const files = [
  { name: "minutes-of-the-spring-meeting-draft-2.pdf", size: "214 kB" },
  { name: "minutes-of-the-spring-meeting-final.pdf", size: "198 kB" },
  { name: "budget.xlsx", size: "36 kB" },
];

export default function TruncateFileNames() {
  return (
    <ul className="w-full max-w-xs space-y-2 text-sm">
      {files.map(({ name, size }) => (
        <li key={name} className="flex items-center gap-2">
          <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <Truncate at="middle" keepEnd="extension">
            {name}
          </Truncate>
          <span className="ms-auto shrink-0 text-muted-foreground tabular-nums">{size}</span>
        </li>
      ))}
    </ul>
  );
}
