import { FileItem } from "glowyx-ui";

const files = [
  { name: "Lease 2026.pdf", bytes: 248_000, detail: "Changed yesterday" },
  { name: "Costs for the new kitchen, second draft.xlsx", bytes: 86_400, detail: "By Mina" },
  { name: "Walk through the flat.mp4", bytes: 48_200_000, detail: "3 December" },
  { name: "Keys.zip", detail: "3 December", state: "missing" },
] as const;

export default function FileItemList() {
  return (
    <ul className="flex w-full max-w-md flex-col gap-2">
      {files.map((file) => (
        <FileItem key={file.name} {...file} href={`#${file.name}`} render={<li />} />
      ))}
    </ul>
  );
}
