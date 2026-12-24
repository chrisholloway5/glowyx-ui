import { ExpandingButton } from "glowyx-ui";
import { PenLine } from "lucide-react";

const letters = [
  { from: "Mara", about: "The key to the greenhouse" },
  { from: "Jonas", about: "Photos from the regatta" },
  { from: "The library", about: "Your book is here" },
];

export default function ExpandingButtonWrite() {
  return (
    <div className="relative w-full max-w-sm rounded-xl border border-border bg-card pb-16">
      <ul className="divide-y divide-border">
        {letters.map(({ from, about }) => (
          <li key={about} className="px-4 py-3 text-sm">
            <span className="block font-medium">{from}</span>
            <span className="text-muted-foreground">{about}</span>
          </li>
        ))}
      </ul>
      <div className="absolute end-4 bottom-4">
        <ExpandingButton icon={<PenLine />} label="Write a letter" side="start" size="lg" />
      </div>
    </div>
  );
}
