import { forwardRef } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { type LayoutItemOwnProps, layoutItemStyle } from "../../lib/layout-props.js";

export interface LayoutItemProps
  extends Omit<PartProps<"div">, keyof LayoutItemOwnProps>,
    LayoutItemOwnProps {}

/**
 * A child of a Stack or a Grid that hugs its content, fills the room or keeps a size. With `render` it
 * lends that to another component without an element more: `render={<Card />}`.
 */
export const LayoutItem = forwardRef<HTMLElement, LayoutItemProps>(function LayoutItem(props, ref) {
  const { className, style, rest } = layoutItemStyle(props);
  return usePart("div", "layout-item", className, rest, ref, { style });
});
