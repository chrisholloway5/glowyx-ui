import { DocumentStateIcon } from "glowyx-ui";

const states = ["draft", "review", "signed", "published", "archived"] as const;
const looks = [
  { name: "Small, light", size: "sm", weight: "light" },
  { name: "Medium, regular", size: "md", weight: "regular" },
  { name: "Large, bold", size: "lg", weight: "bold" },
  { name: "32 px, regular", size: 32, weight: "regular" },
] as const;

export default function DocumentStateIconSizes() {
  return (
    <ul className="grid gap-4 text-sm">
      {looks.map(({ name, size, weight }) => (
        <li key={name} className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="w-32">{name}</span>
          <span className="flex items-center gap-3">
            {states.map((state) => (
              <DocumentStateIcon key={state} state={state} size={size} weight={weight} />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
