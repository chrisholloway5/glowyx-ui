"use client";

import { createContext, useContext } from "react";
import type { ThemeSettings } from "../lib/theme-settings.js";

export interface ThemeScopeValue {
  /** What the scopes around have set, the inner ones over the outer ones. */
  settings: ThemeSettings & { mode?: "light" | "dark" | undefined };
  /** Those settings as classes. */
  classes: string | undefined;
  popups: "inherit" | "page";
}

/** A file of its own, so that a popup needn't bring Theme Scope with it. */
export const ThemeScopeContext = createContext<ThemeScopeValue | null>(null);

/**
 * The classes of the Theme Scope around, for the outermost element of a portal of your own: what stands
 * in it then looks as the part it was opened from. `undefined` where there is no scope, and where its
 * popups look like the page. The popups of this library do it by themselves.
 */
export function useThemeScope(): string | undefined {
  const scope = useContext(ThemeScopeContext);
  return scope?.popups === "inherit" ? scope.classes : undefined;
}
