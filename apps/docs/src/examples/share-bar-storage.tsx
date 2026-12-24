import { ShareBar } from "glowyx-ui";

const files = [
  { kind: "Photos", size: 96 },
  { kind: "Films", size: 58 },
  { kind: "Mail", size: 21 },
  { kind: "Documents", size: 9 },
];

export default function ShareBarStorage() {
  return (
    <ShareBar
      data={files}
      index="kind"
      series={{ key: "size", label: "Size" }}
      total={256}
      format={{ style: "unit", unit: "gigabyte" }}
      label="Storage"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
