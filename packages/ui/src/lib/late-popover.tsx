import {
  type ComponentProps,
  cloneElement,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type { PopoverContent as Content } from "../components/ui/popover.js";

type PopoverParts = typeof import("../components/ui/popover.js");
type ButtonAttributes = HTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>;

/** Popover, once a piece on the page has needed it. */
let popoverParts: PopoverParts | undefined;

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
  const [parts, setParts] = useState(popoverParts);
  const button = useRef<HTMLButtonElement>(null);
  const isPressed = useRef(false);
  const isHere = useRef(false);

  const load = useCallback(() => {
    import("../components/ui/popover.js").then(
      (loaded) => {
        popoverParts = loaded;
        if (!isHere.current) return;
        const { current } = button;
        // Asked of its own tree: in a shadow root, the document knows only the host.
        const tree = current?.getRootNode() as Document | ShadowRoot | undefined;
        const hadFocus = current !== null && current === tree?.activeElement;
        // Popover's own button takes the place of ours, and gets what was done to it before.
        flushSync(() => setParts(loaded));
        if (hadFocus) button.current?.focus({ preventScroll: true });
        if (isPressed.current) button.current?.click();
      },
      // As without a network: the next press tries again.
      () => {
        isPressed.current = false;
      },
    );
  }, []);

  useEffect(() => {
    isHere.current = true;
    if (!parts) load();
    return () => {
      isHere.current = false;
    };
  }, [parts, load]);

  if (!parts) {
    return cloneElement(trigger, {
      ref: button,
      "aria-haspopup": "dialog",
      "aria-expanded": false,
      onClick: () => {
        if (isPressed.current) return;
        isPressed.current = true;
        load();
      },
    });
  }
  const { Popover, PopoverContent, PopoverTrigger } = parts;
  return (
    <Popover>
      <PopoverTrigger ref={button} render={trigger} />
      <PopoverContent {...content}>{children}</PopoverContent>
    </Popover>
  );
}
