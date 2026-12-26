import { TransferList } from "glowyx-ui";

const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((letter) => ({
  value: letter.toLowerCase(),
  label: `Letter ${letter}`,
}));
const many = Array.from({ length: 2000 }, (_, i) => ({ value: `${i + 1}`, label: `Row ${i + 1}` }));

export function Lists() {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ width: 640 }}>
        <TransferList aria-label="Letters" items={letters} defaultValue={["a", "z"]} searchable />
      </div>
      <div style={{ width: 300 }}>
        <TransferList aria-label="Narrow" items={letters} height={120} />
      </div>
      <div style={{ width: 200 }}>
        <TransferList aria-label="Tiny" items={letters} height={120} searchable />
      </div>
      <div style={{ width: 640 }}>
        <TransferList aria-label="Many" items={many} />
      </div>
      <div style={{ height: 2000 }} />
    </div>
  );
}
