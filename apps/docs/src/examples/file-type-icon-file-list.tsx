import { FileTypeIcon } from "glowyx-ui";

const files = [
  { name: "Photos", kind: "folder", detail: "128 files" },
  { name: "Lease for Hill Street 4.pdf", detail: "2.4 MB" },
  { name: "Opening day.jpg", detail: "5.1 MB" },
  { name: "Suppliers and prices.xlsx", detail: "48 KB" },
  { name: "Radio interview.mp3", detail: "18 MB" },
] as const;

export default function FileTypeIconFileList() {
  return (
    <ul className="flex w-full max-w-md flex-col divide-y divide-border rounded-lg border border-border bg-card text-card-foreground text-sm">
      {files.map(({ name, detail, ...file }) => (
        <li key={name} className="flex items-center gap-3 px-4 py-3">
          <FileTypeIcon name={name} {...file} />
          <span className="wrap-anywhere min-w-0 flex-1">{name}</span>
          <span className="shrink-0 text-muted-foreground tabular-nums">{detail}</span>
        </li>
      ))}
    </ul>
  );
}
