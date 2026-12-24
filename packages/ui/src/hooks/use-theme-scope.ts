"use client";

import { useContext } from "react";
import { ThemeScopeContext } from "../lib/theme-scope-context.js";

/**
 * The classes of the Theme Scope around, for the outermost element of a portal of your own: what stands
 * in it then looks as the part it was opened from. `undefined` where there is no scope, and where its
 * popups look like the page. The popups of this library do it by themselves.
 */
export function useThemeScope(): string | undefined {
  const scope = useContext(ThemeScopeContext);
  return scope?.popups === "inherit" ? scope.classes : undefined;
}
