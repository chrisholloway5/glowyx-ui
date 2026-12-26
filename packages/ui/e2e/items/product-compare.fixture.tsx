import { ProductCompare, type ProductCompareProps } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

const names = ["Arlo", "Bern", "Cleo", "Dora", "Emil"];
const all = names.map((name) => ({ id: name.toLowerCase(), name }));

const values = (of: (index: number) => ReactNode) =>
  Object.fromEntries(all.map(({ id }, index) => [id, of(index)]));

const groups = [
  {
    label: "Light",
    rows: Array.from({ length: 24 }, (_, row) => ({
      label: `Row ${row + 1}`,
      values: values((index) => `${names[index]} ${row + 1}`),
    })),
  },
  { label: "Body", rows: [{ label: "Repairable", values: values((index) => index % 2 === 0) }] },
];

function Lamps({
  count = 3,
  width,
  ...props
}: Partial<ProductCompareProps> & { count?: number; width?: number }) {
  const [kept, setKept] = useState(all.slice(0, count));
  return (
    <div style={{ width }}>
      <ProductCompare
        label="Lamps"
        items={kept}
        groups={groups}
        onRemove={(id) => setKept(kept.filter((item) => item.id !== id))}
        {...props}
      />
    </div>
  );
}

export const Wide = () => <Lamps width={760} />;

export const Narrow = () => <Lamps width={270} />;

export const Two = () => <Lamps count={2} width={270} />;

export const Many = () => <Lamps count={5} width={620} />;

/** Large text on a phone. */
export const Large = () => (
  <>
    <style>{"html { font-size: 200% }"}</style>
    <Lamps width={400} />
  </>
);

/** Below an app's own bar, which stays at the top. */
export const UnderBar = () => (
  <div style={{ "--glowyx-inset-top": "50px" } as CSSProperties}>
    <div style={{ position: "sticky", top: 0, height: 50, zIndex: 30, background: "white" }}>
      Bar
    </div>
    <Lamps width={760} />
  </div>
);
