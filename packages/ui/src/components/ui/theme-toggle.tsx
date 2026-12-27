"use client";

import { type ForwardedRef, forwardRef, useRef, useState } from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { changeDetails } from "../../lib/change-details.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { ThemeIcon } from "../icons/theme-icon.js";
import { Button, type ButtonProps } from "./button.js";
import { IconButton, type IconButtonOwnProps } from "./icon-button.js";
import {
  Menu,
  MenuContent,
  type MenuContentProps,
  type MenuProps,
  MenuRadioGroup,
  type MenuRadioGroupProps,
  MenuRadioItem,
  MenuTrigger,
} from "./menu.js";

type Mode = "light" | "dark";
type Choice = Mode | "system";

/** What comes with a new theme. */
export interface ThemeChangeDetails {
  /** What led to the change, in Base UI's words. */
  reason: string;
  event: Event;
  /** The button, also when the theme was chosen in the menu: for `useThemeReveal`, say. */
  trigger: HTMLElement | null;
  /** Leaves the theme as it is, where the button keeps it itself. */
  cancel: () => void;
  readonly isCanceled: boolean;
}

/** What the two buttons share. */
interface LookProps {
  /** Shows the label beside the icon, in place of a tooltip. Default `false`. */
  showLabel?: boolean | undefined;
  /** How much the button stands out. Default `"ghost"`. */
  variant?: "ghost" | "outline" | "secondary" | undefined;
  /** The height: `sm` 32px, `md` 40px, `lg` 44px. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The corners of a square follow `--radius`. Default `"circle"`. */
  shape?: "circle" | "square" | undefined;
  /** The side the tooltip shows on. Default `"top"`. */
  tooltipSide?: IconButtonOwnProps["tooltipSide"] | undefined;
}

export interface ThemeToggleOwnProps extends LookProps {
  /**
   * The theme one sees. As long as your app doesn't know it, leave it `undefined`: the icon then
   * follows the page around it.
   */
  value?: Mode | undefined;
  /** The theme at first, when the button keeps it itself. */
  defaultValue?: Mode | undefined;
  /** Called with the other theme when it is pressed. */
  onValueChange?: ((value: Mode, details: ThemeChangeDetails) => void) | undefined;
  /** Its name, which stays the same in both themes, and the words of its tooltip. Default `"Dark theme"`. */
  label?: string | undefined;
}

type OtherProps = Omit<
  ButtonProps,
  keyof ThemeToggleOwnProps | "aria-label" | "aria-pressed" | "children" | "loading"
>;

export type ThemeToggleProps = OtherProps & ThemeToggleOwnProps;

/** The words of the three choices. */
export interface ThemeMenuLabels {
  /** Default `"Light"`. */
  light: string;
  /** Default `"Dark"`. */
  dark: string;
  /** Default `"System"`. */
  system: string;
}

export interface ThemeMenuOwnProps
  extends LookProps,
    Pick<MenuProps, "open" | "defaultOpen" | "onOpenChange">,
    Pick<MenuContentProps, "side" | "align"> {
  /** What was chosen. While it is `undefined`, the icon follows the page and nothing is marked. */
  value?: Choice | undefined;
  /** The choice at first, when the menu keeps it itself. */
  defaultValue?: Choice | undefined;
  /** Called when another theme is chosen. */
  onValueChange?: ((value: Choice, details: ThemeChangeDetails) => void) | undefined;
  /** The button's name, and the words of its tooltip. Default `"Theme"`. */
  label?: string | undefined;
  /** The words of the choices, for another language. What is left out stays English. */
  labels?: Partial<ThemeMenuLabels> | undefined;
}

export type ThemeMenuProps = Omit<
  OtherProps,
  keyof ThemeMenuOwnProps | "focusableWhenDisabled" | "nativeButton" | "render"
> &
  ThemeMenuOwnProps;

/** A Button has no square for an icon with a word. These are the corners of an IconButton. */
const squareCorners = {
  sm: "rounded-[calc(var(--radius)*0.5)]",
  md: "rounded-[calc(var(--radius)*0.625)]",
  lg: "rounded-[calc(var(--radius)*0.75)]",
};

/** The button of both: an icon with a tooltip, or an icon and its word. */
const ThemeButton = forwardRef<
  HTMLElement,
  Omit<ButtonProps, keyof LookProps> & LookProps & { theme: Choice | undefined; label: string }
>(function ThemeButton(
  {
    theme,
    label,
    showLabel = false,
    variant = "ghost",
    size = "md",
    shape = "circle",
    tooltipSide,
    className,
    ...props
  },
  ref,
) {
  const icon = <ThemeIcon theme={theme} />;
  if (!showLabel) {
    return (
      <IconButton ref={ref} {...{ label, variant, size, shape, tooltipSide, className }} {...props}>
        {icon}
      </IconButton>
    );
  }
  return (
    <Button
      ref={ref}
      variant={variant}
      size={size}
      className={mergeClassName(shape === "square" ? squareCorners[size] : "", className)}
      {...props}
    >
      {icon}
      <span data-slot="theme-toggle-label">{label}</span>
    </Button>
  );
});

/**
 * The theme, and what asks for another. Not useControllableState: here `undefined` isn't "yours to
 * keep" but "not known yet", which gives way to a value as soon as the app has one.
 */
function useThemeValue<T extends Choice>(
  value: T | undefined,
  defaultValue: T | undefined,
  onValueChange: ((value: T, details: ThemeChangeDetails) => void) | undefined,
) {
  // Many a theme package reads the browser's storage in its first render, where the server had nothing.
  // So a page that wakes up begins as the server drew it, and has the theme right after.
  const hydrated = useHydrated();
  const [own, setOwn] = useState(defaultValue);
  const change = (next: T, details: ThemeChangeDetails) => {
    onValueChange?.(next, details);
    if (value === undefined && defaultValue !== undefined && !details.isCanceled) setOwn(next);
  };
  return [(hydrated ? value : undefined) ?? own, change] as const;
}

/** What the icon shows while it follows the page: its own variable says so, else the class around it. */
function looksDark(button: Element) {
  const icon = button.querySelector("[data-slot=theme-icon]");
  const shown = icon && getComputedStyle(icon).getPropertyValue("--glowyx-icon-on").trim();
  return shown ? Number(shown) > 0 : button.closest(".dark") !== null;
}

/**
 * A button for light and dark. It says what was asked for and changes nothing on the page: pass
 * `onValueChange` what does, such as `setMode` of `useTheme`. For a third choice there is ThemeMenu.
 */
export const ThemeToggle = forwardRef<HTMLElement, ThemeToggleProps>(function ThemeToggle(
  { value, defaultValue, onValueChange, label = "Dark theme", onClick, ...props },
  ref,
) {
  const [theme, change] = useThemeValue(value, defaultValue, onValueChange);
  const handleClick: ButtonProps["onClick"] = (event) => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const trigger = event.currentTarget;
    const dark = theme ? theme === "dark" : looksDark(trigger);
    change(dark ? "light" : "dark", changeDetails("none", event.nativeEvent, { trigger }));
  };
  return (
    <ThemeButton
      ref={ref}
      data-slot="theme-toggle"
      {...props}
      theme={theme}
      label={label}
      // Without a theme it is left out: "not pressed" would say that the page is light.
      aria-pressed={theme && theme === "dark"}
      onClick={handleClick}
    />
  );
});

const choices = ["light", "dark", "system"] as const;
const words: ThemeMenuLabels = { light: "Light", dark: "Dark", system: "System" };

/**
 * A button that opens a menu with light, dark and the system's theme, for people who want their device
 * to decide. Like ThemeToggle it only says what was chosen.
 */
export const ThemeMenu = forwardRef<HTMLElement, ThemeMenuProps>(function ThemeMenu(
  {
    value,
    defaultValue,
    onValueChange,
    label = "Theme",
    labels,
    showLabel,
    variant,
    size,
    shape,
    tooltipSide,
    open,
    defaultOpen,
    onOpenChange,
    side,
    align = "end",
    ...props
  },
  ref,
) {
  const [theme, change] = useThemeValue<Choice>(value, defaultValue, onValueChange);
  const button = useRef<HTMLElement | null>(null);
  const merged = useMergedRefs(ref, button);

  const choose: MenuRadioGroupProps<Choice>["onValueChange"] = (next, details) => {
    // Base UI knows no trigger here, since each entry is an element of its own.
    if (next !== theme) change(next, Object.assign(details, { trigger: button.current }));
  };

  return (
    <Menu open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <MenuTrigger
        ref={merged as ForwardedRef<HTMLButtonElement>}
        data-slot="theme-menu"
        {...props}
        render={<ThemeButton {...{ theme, label, showLabel, variant, size, shape, tooltipSide }} />}
      />
      <MenuContent side={side} align={align}>
        {/* It needs no name: the menu has the button's. */}
        <MenuRadioGroup<Choice | null>
          value={theme ?? null}
          onValueChange={choose as MenuRadioGroupProps<Choice | null>["onValueChange"]}
        >
          {choices.map((choice) => (
            <MenuRadioItem key={choice} value={choice} closeOnClick>
              <ThemeIcon theme={choice} />
              <span>{labels?.[choice] ?? words[choice]}</span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
});
