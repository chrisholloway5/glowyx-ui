/**
 * What a Theme Scope tells the popups opened inside it. A file of its own, so that a popup needn't bring
 * Theme Scope with it. Kept free of "use client" so any module can import it.
 */
import { createContext } from "react";
import type { ThemeSettings } from "./theme-settings.js";

export interface ThemeScopeValue {
  /** What the scopes around have set, the inner ones over the outer ones. */
  settings: ThemeSettings & { mode?: "light" | "dark" | undefined };
  /** Those settings as classes. */
  classes: string | undefined;
  popups: "inherit" | "page";
}

export const ThemeScopeContext = createContext<ThemeScopeValue | null>(null);
