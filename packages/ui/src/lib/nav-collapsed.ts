import { createContext } from "react";

/**
 * Whether the lists of links inside are folded to their icons. A sidebar that folds says so here, and
 * Nav List follows, unless its own `collapsed` is set.
 * Kept free of "use client" so any module can import it.
 */
export const NavCollapsedContext = createContext(false);
