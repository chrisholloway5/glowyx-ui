import { Menubar, MenubarMenu, MenubarTrigger, MenuContent, MenuItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type menubar from "../content/items/menubar.ts";

export default function MenubarVariant({
  variant,
  size,
  orientation,
  state,
}: CombinationOf<typeof menubar>) {
  return (
    <Menubar
      label={`${variant}, ${size}, ${orientation}, ${state}`}
      variant={variant}
      size={size}
      orientation={orientation}
      disabled={state === "disabled"}
    >
      {["File", "Edit", "View"].map((name) => (
        <MenubarMenu key={name}>
          <MenubarTrigger>{name}</MenubarTrigger>
          <MenuContent>
            <MenuItem>{name} something</MenuItem>
          </MenuContent>
        </MenubarMenu>
      ))}
    </Menubar>
  );
}
