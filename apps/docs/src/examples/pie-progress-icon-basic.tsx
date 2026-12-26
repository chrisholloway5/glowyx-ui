import { PieProgressIcon } from "glowyx-ui";

const values = [
  [0, "Not started"],
  [0.25, "A quarter done"],
  [0.5, "Half done"],
  [0.75, "Three quarters done"],
  [1, "Done"],
] as const;

export default function PieProgressIconBasic() {
  return (
    <ul className="grid gap-3 text-sm">
      {values.map(([value, words]) => (
        <li key={value} className="flex items-center gap-2">
          <PieProgressIcon value={value} />
          {words}
        </li>
      ))}
    </ul>
  );
}
