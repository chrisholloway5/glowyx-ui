import { List, ListItem } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type list from "../content/items/list.ts";

export default function ListVariant({ marker, spacing, size, tone }: CombinationOf<typeof list>) {
  return (
    <List marker={marker} spacing={spacing} size={size} tone={tone}>
      <ListItem>Bread</ListItem>
      <ListItem>Olives</ListItem>
      <ListItem>Cheese</ListItem>
    </List>
  );
}
