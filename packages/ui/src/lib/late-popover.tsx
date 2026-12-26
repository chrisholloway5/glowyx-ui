import {
  type ComponentProps,
  cloneElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import type { PopoverContent as Content } from "../components/ui/popover.js";
import { type LateParts, useLateParts } from "./late-parts.js";

type ButtonAttributes = HTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>;

const popover: LateParts<typeof import("../components/ui/popover.js")> = {
  load: () => import("../components/ui/popover.js"),
};

export interface LatePopoverProps extends Omit<ComponentProps<typeof Content>, "children" | "ref"> {
  /** The button that opens it. */
  trigger: ReactElement<ButtonAttributes>;
  children: ReactNode;
}

/**
 * A button with a Popover, for pieces that few pages open one in. Setting something beside something else weighs
 * more than most pieces, so it comes after the page, and only where there is such a button. Only client
 * components import it, so it has no "use client" of its own.
 */
export function LatePopover({ trigger, children, ...content }: LatePopoverProps) {
  const { parts, ref, standIn } = useLateParts(popover);
  if (!parts) return cloneElement(trigger, { ...standIn, "aria-haspopup": "dialog" });
  const { Popover, PopoverContent, PopoverTrigger } = parts;
  return (
    <Popover>
      <PopoverTrigger ref={ref} render={trigger} />
      <PopoverContent {...content}>{children}</PopoverContent>
    </Popover>
  );
}
