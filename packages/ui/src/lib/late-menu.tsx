import {
  type ComponentProps,
  cloneElement,
  type ForwardedRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import type { MenuContent as Content, MenuProps } from "../components/ui/menu.js";
import { type LateParts, useLateParts } from "./late-parts.js";

type MenuParts = typeof import("../components/ui/menu.js");
type ButtonAttributes = HTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>;

const menu: LateParts<MenuParts> = { load: () => import("../components/ui/menu.js") };

export interface LateMenuProps
  extends Omit<ComponentProps<typeof Content>, "children" | "ref">,
    Pick<MenuProps, "open" | "onOpenChange"> {
  /** The button that opens it. Its `onClick` is called as the menu opens. */
  trigger: ReactElement<ButtonAttributes>;
  /** Gets the button, whichever of the two it is. */
  triggerRef?: ForwardedRef<HTMLButtonElement> | undefined;
  /** The lines of the menu, made of its parts. */
  children: (parts: MenuParts) => ReactNode;
}

/**
 * A button with a Menu, for pieces that few people open one in. Menu weighs more than the rest of most pieces, so
 * it comes after the page, and only where there is such a button. Only client components import it, so it has
 * no "use client" of its own.
 */
export function LateMenu({
  trigger,
  triggerRef,
  open,
  onOpenChange,
  children,
  ...content
}: LateMenuProps) {
  const { parts, ref, standIn } = useLateParts(menu, triggerRef);
  if (!parts) return cloneElement(trigger, { ...standIn, "aria-haspopup": "menu" });
  const { Menu, MenuContent, MenuTrigger } = parts;
  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger ref={ref} render={trigger} />
      <MenuContent {...content}>{children(parts)}</MenuContent>
    </Menu>
  );
}
