import { SizeGuide } from "glowyx-ui";

const measures = [
  { id: "chest", label: "Chest" },
  { id: "waist", label: "Waist" },
  { id: "sleeve", label: "Sleeve" },
];

const shirts = [
  { id: "s", labels: { Size: "S" }, measures: { chest: [88, 95], waist: [76, 83], sleeve: 64 } },
  { id: "m", labels: { Size: "M" }, measures: { chest: [96, 103], waist: [84, 91], sleeve: 65 } },
  { id: "l", labels: { Size: "L" }, measures: { chest: [104, 111], waist: [92, 99], sleeve: 66 } },
  { id: "xl", labels: { Size: "XL" }, measures: { chest: [112, 119], waist: [100, 107] } },
] as const;

export default function SizeGuideBasic() {
  return <SizeGuide sizes={shirts} measures={measures} className="max-w-lg" />;
}
