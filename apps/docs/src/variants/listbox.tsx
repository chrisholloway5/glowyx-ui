import { Listbox, ListboxItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type listbox from "../content/items/listbox.ts";

const multiples = { one: false, several: true, extended: "extended" } as const;

export default function ListboxVariant({
  variant,
  size,
  choice,
  mark,
  orientation,
  state,
}: CombinationOf<typeof listbox>) {
  const multiple = multiples[choice];
  return (
    <Listbox
      aria-label="Fruit"
      variant={variant}
      size={size}
      mark={mark}
      orientation={orientation}
      multiple={multiple}
      defaultValue={multiple ? ["Apple"] : "Apple"}
      disabled={state === "disabled"}
      aria-invalid={state === "invalid" || undefined}
      className={orientation === "horizontal" ? "w-auto" : "w-36"}
    >
      {state !== "empty" &&
        ["Apple", "Pear"].map((fruit) => (
          <ListboxItem key={fruit} value={fruit}>
            {fruit}
          </ListboxItem>
        ))}
    </Listbox>
  );
}
