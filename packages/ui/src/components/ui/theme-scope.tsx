"use client";

import { cn } from "cn";
import { type ForwardedRef, forwardRef, useContext, useMemo } from "react";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { ThemeScopeContext } from "../../lib/theme-scope-context.js";
import { type ThemeSettings, themeClasses, themeSettings } from "../../lib/theme-settings.js";

export { useThemeScope } from "../../hooks/use-theme-scope.js";

export type ThemeScopeOwnProps = ThemeSettings & {
  /** `"inherit"` stays as it is around the part, and follows it. Default `"inherit"`. */
  mode?: "light" | "dark" | "inherit" | undefined;
  /**
   * How a menu, a dialog or a tooltip looks that is opened inside: `"inherit"` as the part does, `"page"`
   * as the page does. Default: as in the scope around, or `"inherit"`.
   */
  popups?: "inherit" | "page" | undefined;
};
export type ThemeScopeProps = ThemeScopeOwnProps & PartProps<"div">;

type ScopeSettings = ThemeSettings & { mode?: "light" | "dark" | undefined };

/** These change what the background and the text are. */
const repainting = ["mode", "theme", "gray", "night", "contrast", "wireframe"] as const;

/** A theme gives these itself, so what a scope outside it says of them ends there. */
const ofTheme = ["brand", "gray", "corners", "depth"] as const;

/** Only what gives a class: `wireframe={false}` can't take a part out of a wireframe around it. */
const effective = (settings: ScopeSettings): ScopeSettings =>
  Object.fromEntries(
    Object.entries(settings).filter(([key, value]) => themeClasses({ [key]: value })),
  );

/**
 * Gives a part of a page its own theme, mode, density or any other setting. What is left out is as it is
 * around it, and what opens from inside, such as a menu, looks like the part.
 *
 * A theme and most settings need their file from `glowyx-ui/themes/`. A part whose colours change gets the
 * background and the text colour that go with them; `className` replaces either.
 */
export const ThemeScope = forwardRef<HTMLDivElement, ThemeScopeProps>(function ThemeScope(
  { mode, popups, ...rest },
  ref,
) {
  const outer = useContext(ThemeScopeContext);
  const given: Record<string, unknown> = mode === "inherit" ? {} : { mode };
  const props: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(rest)) {
    const isSetting = name === "theme" || Object.hasOwn(themeSettings, name);
    (isSetting ? given : props)[name] = value;
  }

  // As text, because the settings are another object in each render.
  const own = JSON.stringify(effective(given));
  const inherited = popups ?? outer?.popups ?? "inherit";
  const scope = useMemo(() => {
    const settings: ScopeSettings = JSON.parse(own);
    const around = { ...outer?.settings };
    if (settings.theme) for (const key of ofTheme) delete around[key];
    const all = { ...around, ...settings };
    return { settings: all, classes: themeClasses(all) || undefined, popups: inherited };
  }, [outer, own, inherited]);

  const settings: ScopeSettings = JSON.parse(own);
  const element = usePart(
    "div",
    "theme-scope",
    cn(
      themeClasses(settings),
      repainting.some((key) => settings[key]) && "bg-background text-foreground",
    ),
    props,
    ref as ForwardedRef<HTMLElement>,
  );
  return <ThemeScopeContext.Provider value={scope}>{element}</ThemeScopeContext.Provider>;
});
