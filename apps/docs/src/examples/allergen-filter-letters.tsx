import { AllergenKey, AllergenMarks } from "glowyx-ui";

const breads = [
  { name: "Rye loaf", contains: ["gluten"], traces: ["sesame"] },
  { name: "Walnut baguette", contains: ["gluten", "nuts"], traces: ["milk"] },
  { name: "Milk roll", contains: ["gluten", "milk", "eggs"] },
  { name: "Seed cracker", contains: ["sesame"], traces: ["gluten", "nuts", "soya"] },
];

export default function AllergenFilterLetters() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <ul className="flex flex-col gap-2">
        {breads.map(({ name, ...facts }) => (
          <li key={name} className="flex items-center justify-between gap-4">
            <span>{name}</span>
            <AllergenMarks {...facts} view="letters" className="justify-end" />
          </li>
        ))}
      </ul>
      <AllergenKey size="sm" className="border-border border-t pt-4" />
    </div>
  );
}
