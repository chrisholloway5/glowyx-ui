import { SortIcon } from "glowyx-ui";

const kinds = ["arrows", "chevrons", "bars", "letters"] as const;
const directions = ["none", "ascending", "descending"] as const;

export default function SortIconBasic() {
  return (
    <ul className="flex w-full max-w-md flex-col gap-4 text-sm">
      {kinds.map((kind) => (
        <li key={kind} className="flex items-center justify-between gap-4">
          <span className="capitalize">{kind}</span>
          <span className="flex gap-6">
            {directions.map((direction) => (
              <SortIcon key={direction} kind={kind} direction={direction} size="lg" />
            ))}
          </span>
        </li>
      ))}
    </ul>
  );
}
