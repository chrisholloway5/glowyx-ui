import { CommandPalette, CommandPaletteContent, CommandPaletteTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type commandPalette from "../content/items/command-palette.ts";

export default function CommandPaletteVariant({
  variant,
  size,
}: CombinationOf<typeof commandPalette>) {
  return (
    <CommandPalette>
      <CommandPaletteTrigger variant={variant} size={size} />
      <CommandPaletteContent size={size} items={["Projects", "Calendar", "Settings"]} />
    </CommandPalette>
  );
}
