import { createContext } from "react";

export interface ToggleOwnProps {
  /** `"default"` has no border until pressed; `"outline"` has an input-coloured border. Default `"default"`. */
  variant?: "default" | "outline" | undefined;
  /** Height: sm 32px, md 40px, lg 44px. An icon-only toggle is square. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
}

/** Lets a ToggleGroup set the variant and size of the toggles inside it. */
export const ToggleStyleContext = createContext<ToggleOwnProps>({});
