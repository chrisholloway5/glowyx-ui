import { createContext, type ElementType, type ReactElement, type ReactNode } from "react";

/**
 * What a ShareMenu tells the ShareActions in it: how to stand in a menu. It has a file of its own so that a
 * row of buttons doesn't load the menu. Kept free of "use client" so any module can import it.
 */
export interface ShareFrame {
  /** A row of the menu that does something, and one that is a link. */
  Item: ElementType;
  LinkItem: ElementType;
  /** The button and the menu that it opens. */
  draw: (trigger: ReactElement, rows: ReactNode) => ReactNode;
}

export const ShareFrameContext = createContext<ShareFrame | null>(null);
