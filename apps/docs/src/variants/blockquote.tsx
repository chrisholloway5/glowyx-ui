import { Blockquote, BlockquoteSource, BlockquoteText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type blockquote from "../content/items/blockquote.ts";

export default function BlockquoteVariant({
  variant,
  size,
  align,
}: CombinationOf<typeof blockquote>) {
  return (
    <div className="w-72 max-w-full">
      <Blockquote variant={variant} size={size} align={align}>
        <BlockquoteText>The door knows, and so do we.</BlockquoteText>
        <BlockquoteSource>Caretaker of a rowing club</BlockquoteSource>
      </Blockquote>
    </div>
  );
}
