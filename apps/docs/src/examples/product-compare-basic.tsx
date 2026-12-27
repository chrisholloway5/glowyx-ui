import { Price, ProductCompare } from "glowyx-ui";

const price = (value: string) => <Price value={value} currency="EUR" locale="en-IE" />;

const lamps = [
  { id: "arlo", name: "Arlo", detail: price("89.00") },
  { id: "bern", name: "Bern", detail: price("129.00") },
  { id: "calla", name: "Calla", detail: price("64.00") },
];

const groups = [
  {
    rows: [
      {
        label: "Brightness",
        help: "How much light it gives in all. A reading lamp needs 400 lumens or more.",
        values: { arlo: "450 lm", bern: "800 lm", calla: "320 lm" },
      },
      { label: "Dimmer", values: { arlo: true, bern: true, calla: false } },
      {
        label: "Weight",
        better: "low" as const,
        format: { style: "unit", unit: "kilogram" } as const,
        values: { arlo: 1.4, bern: 2.1, calla: 0.9 },
      },
      { label: "Cable", values: { arlo: "2 m", bern: "2 m", calla: "2 m" } },
      { label: "Repairable", values: { arlo: true, bern: null, calla: true } },
    ],
  },
];

export default function ProductCompareBasic() {
  return (
    <ProductCompare
      label="Three desk lamps"
      items={lamps}
      groups={groups}
      locale="en-IE"
      className="max-w-3xl"
    />
  );
}
