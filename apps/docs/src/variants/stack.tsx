import { Stack } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type stack from "../content/items/stack.ts";

const box = "rounded-md border border-primary/30 bg-primary/10 px-2";
// Sizes of their own, so that every alignment shows.
const boxes = [
  { name: "One", className: `${box} py-1 text-xs` },
  { name: "Two", className: `${box} py-3 text-sm` },
  { name: "Three", className: `${box} py-1 text-lg` },
];

export default function StackVariant({
  direction,
  align,
  justify,
  wrap,
}: CombinationOf<typeof stack>) {
  // A row that wraps has more in it than fits in one line.
  const shown = wrap ? [...boxes, { name: "Four", className: `${box} py-2 text-sm` }] : boxes;
  return (
    <Stack
      direction={direction}
      align={align}
      justify={justify}
      wrap={wrap}
      gap={2}
      padding={2}
      width="13.5rem"
      height="11rem"
      className="rounded-lg border border-border border-dashed"
    >
      {shown.map(({ name, className }) => (
        <div key={name} className={className}>
          {name}
        </div>
      ))}
    </Stack>
  );
}
