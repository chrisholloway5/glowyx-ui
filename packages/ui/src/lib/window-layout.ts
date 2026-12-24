/**
 * What DialogContent, DrawerContent and BottomSheetContent tell the parts in them. The bodies are in
 * files of their own and read it too, so it isn't in a component's file. Kept free of "use client" so
 * any module can import it.
 */
import { createContext } from "react";

export interface WindowLayout {
  /** Whether only the body scrolls, so that the head, the body and the foot each have a padding. */
  framed: boolean;
  /** Whether the window's own close button stands in the corner of the head. */
  closeButton: boolean;
}

/** Outside a window, and in one that scrolls as a whole, the parts have no padding of their own. */
export const WindowLayoutContext = createContext<WindowLayout>({
  framed: false,
  closeButton: false,
});
