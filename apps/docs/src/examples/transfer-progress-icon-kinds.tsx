import { TransferProgressIcon } from "glowyx-ui";

const kinds = [
  { kind: "download", name: "Download" },
  { kind: "upload", name: "Upload" },
  { kind: "cloud", name: "From the cloud" },
] as const;

export default function TransferProgressIconKinds() {
  return (
    <ul className="grid gap-4 text-sm">
      {kinds.map(({ kind, name }) => (
        <li key={kind} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="w-full sm:w-28">{name}</span>
          <TransferProgressIcon kind={kind} size={32} />
          <TransferProgressIcon kind={kind} size={32} state="waiting" />
          <TransferProgressIcon kind={kind} size={32} state="running" value={0.4} inside="arrow" />
          <TransferProgressIcon kind={kind} size={32} state="done" />
        </li>
      ))}
    </ul>
  );
}
