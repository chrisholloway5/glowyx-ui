import { createContext } from "react";

export interface ToggleOwnProps {
  /** `"default"` has no border until pressed; `"outline"` has an input-coloured border. Default `"default"`. */
  variant?: "default" | "outline" | undefined;
  /**
   * Height: sm 32px, md 40px, lg 44px. For a toggle with only an icon, `"icon-sm"`, `"icon"` and
   * `"icon-lg"` are squares of the same heights. Default `"md"`.
   */
  size?: "sm" | "md" | "lg" | "icon-sm" | "icon" | "icon-lg" | undefined;
}

/** Lets a ToggleGroup set the variant and size of the toggles inside it. */
export const ToggleStyleContext = createContext<ToggleOwnProps>({});
