import { FileTypeIcon } from "glowyx-ui";

const files = ["engine.qzx", "Scan 12.raw", "Letter to Ana", "backup.sparsebundle"];

export default function FileTypeIconUnknown() {
  return (
    <ul className="flex flex-col gap-3 text-sm">
      {files.map((name) => (
        <li key={name} className="flex items-center gap-3">
          <FileTypeIcon name={name} />
          <span className="wrap-anywhere min-w-0">{name}</span>
        </li>
      ))}
    </ul>
  );
}
