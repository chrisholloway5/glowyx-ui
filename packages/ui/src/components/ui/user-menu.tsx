"use client";

import { Menu as BaseMenu } from "@base-ui/react/menu";
import { cn } from "cn";
import { ChevronsUpDownIcon, LogOutIcon, PaletteIcon } from "lucide-react";
import {
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useRef,
} from "react";
import { createPartContext } from "../../hooks/part-context.js";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { navItemClasses } from "../../lib/nav-item-classes.js";
import { ThemeIcon } from "../icons/theme-icon.js";
import { Avatar, AvatarFallback, AvatarImage } from "./avatar.js";
import { AvatarMark, type AvatarMarkOwnProps, initialsOf } from "./avatar-extras.js";
import {
  Menu,
  MenuContent,
  type MenuContentProps,
  MenuGroup,
  MenuGroupLabel,
  type MenuGroupLabelProps,
  MenuItem,
  type MenuItemProps,
  type MenuProps,
  MenuRadioGroup,
  type MenuRadioGroupProps,
  MenuTrigger,
  type MenuTriggerProps,
} from "./menu.js";
import { Skeleton } from "./skeleton.js";
import { Spinner } from "./spinner.js";
import type { ThemeChangeDetails, ThemeMenuLabels } from "./theme-toggle.js";
import { Truncate } from "./truncate.js";

// biome-ignore lint/suspicious/noConfusingVoidType: whoever signs out by going to another page gives nothing.
type SignOut = () => void | Promise<unknown>;
type OnError = ((error: unknown) => void) | undefined;

interface UserMenuState {
  name: string;
  email: string;
  image: string | null | undefined;
  mark: AvatarMarkOwnProps["mark"];
  markLabel: AvatarMarkOwnProps["label"];
  label: string;
  loading: boolean;
  signingOut: boolean;
  signOut: (action: SignOut, onError: OnError) => void;
}

const [UserMenuProvider, useUserMenu] = createPartContext<UserMenuState>("UserMenu");

export interface UserMenuOwnProps {
  /** The person's name. Without one the address stands in its place. */
  name?: string | null | undefined;
  /** The address they sign in with, or a user name. */
  email?: string | null | undefined;
  /** The address of a picture. Until it has loaded, and without one, their initials stand there. */
  image?: string | null | undefined;
  /** What stands in the corner of the button's picture: a dot for a status, or a count, as on AvatarMark. */
  mark?: AvatarMarkOwnProps["mark"] | undefined;
  /** What the mark means, read after the name: `"Online"`. For a count, a function that gets it. */
  markLabel?: AvatarMarkOwnProps["label"] | undefined;
  /**
   * What a screen reader hears before the name, and what stands there while neither name nor address is
   * known. Default `"Account"`.
   */
  label?: string | undefined;
  /** While nobody knows yet who is signed in: a grey shape of the button's size. Default `false`. */
  loading?: boolean | undefined;
}

export type UserMenuProps = Omit<MenuProps, keyof UserMenuOwnProps> & UserMenuOwnProps;

/** Holds who is signed in, and the open state of their menu. */
export function UserMenu({
  name,
  email,
  image,
  mark,
  markLabel,
  label = "Account",
  loading = false,
  actionsRef,
  ...props
}: UserMenuProps) {
  const ownActions = useRef<BaseMenu.Root.Actions | null>(null);
  const actions: RefObject<BaseMenu.Root.Actions | null> = actionsRef ?? ownActions;
  // Here and not in the entry, which is gone while the menu is closed: the order goes on all the same.
  const { run, pending } = useAsyncAction<unknown, [SignOut, OnError]>((_, action) => action(), {
    onSuccess: () => actions.current?.close(),
    onError: (error, _, onError) => (onError ?? console.error)(error),
  });
  return (
    <UserMenuProvider
      value={{
        name: name?.trim() ?? "",
        email: email?.trim() ?? "",
        image,
        mark,
        markLabel,
        label,
        loading,
        signingOut: pending,
        signOut: run,
      }}
    >
      <Menu actionsRef={actions} {...props} />
    </UserMenuProvider>
  );
}

const pictureSizes = {
  avatar: {
    sm: "size-(--glowyx-control-sm,--spacing(8))",
    md: "size-(--glowyx-control-md,--spacing(10))",
    lg: "size-(--glowyx-control-lg,--spacing(11))",
  },
  row: { sm: "size-6", md: "size-8", lg: "size-10" },
};

/** The picture, or the initials: of an address those of what stands before the "@". */
function Picture({ size, className }: { size: "xs" | "sm" | "md" | "lg"; className?: string }) {
  const { name, email, image } = useUserMenu("UserMenuHeader");
  const letters = name || email.replace(/@.*$/, "").replace(/[._+-]+/g, " ");
  return (
    <Avatar size={size} aria-hidden="true" className={className}>
      {image && <AvatarImage src={image} alt="" />}
      <AvatarFallback>{initialsOf(letters)}</AvatarFallback>
    </Avatar>
  );
}

/** An address, cut in its middle: the end tells two accounts of one person apart. */
function Address({ children, className }: { children: string; className?: string | undefined }) {
  const at = children.lastIndexOf("@");
  return (
    <Truncate
      data-slot="user-menu-email"
      at="middle"
      // From the "@" on, but never so much that no room is left for the beginning.
      keepEnd={at < 0 ? 8 : Math.min(16, children.length - at)}
      tooltip={false}
      title={children}
      className={className}
    >
      {children}
    </Truncate>
  );
}

const nameClasses = "max-w-full font-medium";

/** The name with the address under it, or what stands in for them. */
function Lines({ wraps = false, short = false }: { wraps?: boolean; short?: boolean }) {
  const { name, email, label } = useUserMenu("UserMenuHeader");
  if (!name && email && !short) return <Address className={nameClasses}>{email}</Address>;
  return (
    <>
      <span
        data-slot="user-menu-name"
        dir="auto"
        className={cn("block", nameClasses, wraps ? "wrap-anywhere" : "truncate")}
      >
        {name || email || label}
      </span>
      {name && email && !short && (
        <>
          {" "}
          <Address className="text-muted-foreground text-xs/4">{email}</Address>
        </>
      )}
    </>
  );
}

export interface UserMenuTriggerOwnProps {
  /** `avatar` is the picture alone, for a header. `row` has the name and the address too. Default `"avatar"`. */
  variant?: "avatar" | "row" | undefined;
  /** The picture is 32, 40 or 44px, the row 40, 48 or 56px high. Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Leaves only the picture of a row. Default: what the Sidebar around it does. */
  collapsed?: boolean | undefined;
}

export type UserMenuTriggerProps = Omit<
  MenuTriggerProps,
  keyof UserMenuTriggerOwnProps | "children"
> &
  UserMenuTriggerOwnProps;

const avatarOf = { sm: "xs", md: "sm", lg: "md" } as const;

const rowClasses = {
  sm: "min-h-10 px-2 py-0.5 pointer-coarse:py-0.5",
  md: "min-h-12 px-2 py-1.5 pointer-coarse:py-1.5",
  lg: "min-h-14 px-2 py-1.5 pointer-coarse:py-1.5",
};

/** The button: the person's picture, or a row for a sidebar. */
export const UserMenuTrigger = forwardRef<HTMLButtonElement, UserMenuTriggerProps>(
  function UserMenuTrigger(
    { variant = "avatar", size = "md", collapsed, className, disabled, ...props },
    ref,
  ) {
    const { name, email, mark, markLabel, label, loading } = useUserMenu("UserMenuTrigger");
    const folded = useContext(NavCollapsedContext);
    const row = variant === "row";
    const narrow = row && (collapsed ?? folded);
    const wide = row && !narrow;
    const picture = pictureSizes[variant][size];
    return (
      <MenuTrigger
        ref={ref}
        data-slot="user-menu-trigger"
        data-variant={variant}
        data-size={size}
        data-collapsed={narrow ? "" : undefined}
        aria-busy={loading || undefined}
        {...props}
        disabled={loading || disabled}
        className={mergeClassName(
          cn(
            "group/user-menu",
            row
              ? [
                  navItemClasses({ size, collapsed: narrow }),
                  "text-foreground data-popup-open:bg-muted",
                  wide && rowClasses[size],
                ]
              : "relative flex shrink-0 cursor-(--glowyx-cursor-action,pointer) rounded-full transition-opacity duration-150 focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 motion-reduce:transition-none",
            loading &&
              "disabled:cursor-default disabled:opacity-100 data-disabled:cursor-default data-disabled:opacity-100",
          ),
          className,
        )}
      >
        {loading ? (
          <>
            <span data-slot="user-menu-label" className="sr-only">
              {label}
            </span>
            <Skeleton render={<span />} className={cn("shrink-0 rounded-full", picture)} />
            {wide && (
              <span data-slot="user-menu-lines" className="flex min-w-0 flex-1 flex-col gap-2">
                <Skeleton render={<span />} className="h-3 w-24 max-w-full" />
                <Skeleton render={<span />} className="h-2.5 w-36 max-w-full" />
              </span>
            )}
          </>
        ) : (
          <>
            {(name || email) && (
              <>
                <span data-slot="user-menu-label" className="sr-only">{`${label}:`}</span>{" "}
              </>
            )}
            <span
              data-slot="user-menu-lines"
              className={wide ? "flex min-w-0 flex-1 flex-col items-start" : "sr-only"}
            >
              <Lines short={!wide} />
            </span>
            {/* After the name for a screen reader, which hears what the mark means then, and before it to the eye. */}
            <AvatarMark mark={mark} label={markLabel} className="-order-1">
              <Picture
                size={row ? avatarOf[size] : size}
                className={cn(
                  "outline-offset-2 transition-[outline-color,box-shadow] duration-150 motion-reduce:transition-none",
                  "group-data-popup-open/user-menu:shadow-[0_0_14px_color-mix(in_oklab,var(--glow-1,transparent)_calc(var(--glow-dark,0)*70%),transparent)] group-data-popup-open/user-menu:outline-2 group-data-popup-open/user-menu:outline-primary",
                  !row &&
                    "group-not-data-popup-open/user-menu:group-not-disabled/user-menu:group-hover/user-menu:outline-2 group-not-data-popup-open/user-menu:outline-input",
                  picture,
                )}
              />
            </AvatarMark>
            {wide && (
              <ChevronsUpDownIcon
                aria-hidden="true"
                data-slot="user-menu-icon"
                className="size-4 text-muted-foreground"
              />
            )}
          </>
        )}
      </MenuTrigger>
    );
  },
);

export type UserMenuContentProps = MenuContentProps;

/** The menu. Its entries are Menu's own: MenuLinkItem, MenuItem, MenuSeparator, MenuSub. */
export const UserMenuContent = forwardRef<HTMLDivElement, UserMenuContentProps>(
  // Further away than other menus, or it would touch the ring round the picture.
  function UserMenuContent({ align = "end", sideOffset = 8, className, children, ...props }, ref) {
    return (
      <MenuContent
        ref={ref}
        data-slot="user-menu-content"
        align={align}
        sideOffset={sideOffset}
        className={mergeClassName(
          "w-[max(var(--glowyx-user-menu-width,15rem),var(--anchor-width,0px))] [:where(&)_:where([role^=menuitem]:not([data-choice])>svg)]:text-muted-foreground",
          className,
        )}
        {...props}
      >
        {/* The header is the name of this group: an entry it can't be, since nothing happens there. */}
        <MenuGroup>{children}</MenuGroup>
      </MenuContent>
    );
  },
);

export interface UserMenuHeaderProps extends MenuGroupLabelProps {
  /** What follows the two lines, such as a Badge with the plan. */
  children?: ReactNode | undefined;
}

/** Who is signed in, at the top of the menu: the name in full, and the address. */
export const UserMenuHeader = forwardRef<HTMLDivElement, UserMenuHeaderProps>(
  function UserMenuHeader({ className, children, ...props }, ref) {
    return (
      <MenuGroupLabel
        ref={ref}
        data-slot="user-menu-header"
        className={mergeClassName(
          "flex items-center gap-2.5 py-2 font-normal text-foreground text-sm/5",
          className,
        )}
        {...props}
      >
        <Picture size="md" />
        {/* What follows goes below the lines before it takes the room of a name from them. */}
        <span
          data-slot="user-menu-who"
          className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1"
        >
          <span
            data-slot="user-menu-lines"
            className="flex min-w-0 flex-1 basis-26 flex-col items-start"
          >
            <Lines wraps />
          </span>
          {children != null && " "}
          {children}
        </span>
      </MenuGroupLabel>
    );
  },
);

type Choice = "light" | "dark" | "system";

export interface UserMenuThemeOwnProps {
  /** What was chosen. While it is `undefined`, nothing is marked. */
  value: Choice | undefined;
  /** Called when another theme is chosen. The menu stays open, so that one can compare. */
  onValueChange: (value: Choice, details: ThemeChangeDetails) => void;
  /** The words before the choices, which also name them. Default `"Theme"`. */
  label?: string | undefined;
  /** The names of the choices, for another language. What is left out stays English. */
  labels?: Partial<ThemeMenuLabels> | undefined;
  /** The icon before the words. `null` leaves it out, for entries without icons. Default: a palette. */
  icon?: ReactNode | undefined;
}

export type UserMenuThemeProps = Omit<
  MenuRadioGroupProps,
  keyof UserMenuThemeOwnProps | "children" | "defaultValue"
> &
  UserMenuThemeOwnProps;

const choices = ["light", "dark", "system"] as const;
const themeWords: ThemeMenuLabels = { light: "Light", dark: "Dark", system: "System" };

/** The arrows sideways within the row, beside those of the menu, which go up and down through all entries. */
function walkSideways(event: KeyboardEvent<HTMLElement>) {
  const { key, currentTarget, target } = event;
  if (key !== "ArrowLeft" && key !== "ArrowRight") return;
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const items = Array.from(
    currentTarget.querySelectorAll<HTMLElement>("[role=menuitemradio]:not([aria-disabled=true])"),
  );
  const from = items.indexOf(target as HTMLElement);
  if (from < 0) return;
  // The menu knows an arrow sideways too: in a submenu it closes that.
  event.preventDefault();
  event.stopPropagation();
  const forward = (key === "ArrowRight") === (getComputedStyle(currentTarget).direction !== "rtl");
  items.at((from + (forward ? 1 : -1)) % items.length)?.focus();
}

/** Light, dark and the system's theme in one row. It says what was chosen, and changes nothing by itself. */
export const UserMenuTheme = forwardRef<HTMLDivElement, UserMenuThemeProps>(function UserMenuTheme(
  {
    value,
    onValueChange,
    label = "Theme",
    labels,
    icon = <PaletteIcon aria-hidden="true" />,
    className,
    onKeyDown,
    ...props
  },
  ref,
) {
  const tray = useRef<HTMLSpanElement>(null);
  return (
    <MenuRadioGroup<Choice | null>
      ref={ref}
      data-slot="user-menu-theme"
      value={value ?? null}
      onValueChange={(next, details) => {
        if (!next || next === value) return;
        const trigger = tray.current?.querySelector(`[data-choice=${next}]`) ?? null;
        onValueChange(next, Object.assign(details, { trigger }) as unknown as ThemeChangeDetails);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (!event.defaultPrevented) walkSideways(event);
      }}
      className={mergeClassName(
        "flex select-none flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1 text-sm [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground forced-colors:[&>svg]:text-inherit",
        className,
      )}
      {...props}
    >
      {icon}
      {/* Never narrower than its longest word: the choices go below it first. */}
      <MenuGroupLabel className="flex-1 p-0 font-normal text-inherit text-sm wrap-break-word">
        {label}
      </MenuGroupLabel>
      <span
        ref={tray}
        data-slot="user-menu-theme-tray"
        className="ms-auto flex shrink-0 rounded-(--glowyx-radius-control,calc(var(--radius)*4)) bg-muted p-[3px] forced-colors:border"
      >
        {choices.map((choice) => {
          const words = labels?.[choice] ?? themeWords[choice];
          return (
            <BaseMenu.RadioItem
              key={choice}
              value={choice}
              data-slot="user-menu-theme-choice"
              data-choice={choice}
              aria-label={words}
              // What typing finds it by.
              label={words}
              className={cn(
                "flex h-6.5 w-8 cursor-(--glowyx-cursor-choice,default) items-center justify-center rounded-(--glowyx-radius-control,calc(var(--radius)*4)) border border-transparent text-muted-foreground outline-none pointer-coarse:h-9 pointer-coarse:w-11",
                "data-checked:border-input data-checked:bg-[color-mix(in_oklab,var(--foreground)_calc(var(--glow-dark,0)*22%),var(--background))] data-checked:text-foreground data-checked:shadow-foreground/6 data-checked:shadow-xs",
                "data-highlighted:text-foreground data-highlighted:ring-2 data-highlighted:ring-ring data-disabled:opacity-50",
                // Forced colours drop the fill and the ring: the chosen one is drawn as a selection.
                "forced-colors:border-[Canvas] forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight] forced-colors:data-checked:text-[HighlightText] forced-colors:data-checked:forced-color-adjust-none",
                "forced-colors:data-highlighted:outline-2 forced-colors:data-highlighted:outline-[CanvasText] forced-colors:data-highlighted:outline-offset-1 forced-colors:data-highlighted:outline-solid",
              )}
            >
              <ThemeIcon theme={choice} className="size-4" />
            </BaseMenu.RadioItem>
          );
        })}
      </span>
    </MenuRadioGroup>
  );
});

export interface UserMenuSignOutOwnProps {
  /**
   * Signs out. While its promise is on its way the menu stays open with a spinner and a second press does
   * nothing. Then the menu closes.
   */
  // biome-ignore lint/suspicious/noConfusingVoidType: as above.
  onSignOut: () => void | Promise<unknown>;
  /**
   * Called with what it threw. The menu stays open, so that one can try again. Without it, the error goes
   * to the console.
   */
  onError?: ((error: unknown) => void) | undefined;
  /** The words while it is on its way, also read aloud. Default `"Signing out"`. */
  pendingLabel?: string | undefined;
}

export type UserMenuSignOutProps = Omit<
  MenuItemProps,
  keyof UserMenuSignOutOwnProps | "closeOnClick"
> &
  UserMenuSignOutOwnProps;

/** The last entry. */
export const UserMenuSignOut = forwardRef<HTMLDivElement, UserMenuSignOutProps>(
  function UserMenuSignOut(
    { onSignOut, onError, pendingLabel = "Signing out", children = "Sign out", onClick, ...props },
    ref,
  ) {
    const { signingOut, signOut } = useUserMenu("UserMenuSignOut");
    const { announce, region } = useAnnounce();
    return (
      <MenuItem
        ref={ref}
        data-slot="user-menu-sign-out"
        closeOnClick={false}
        // Its words, without those that the region says in it.
        aria-label={signingOut ? pendingLabel : undefined}
        aria-busy={signingOut || undefined}
        aria-disabled={signingOut || undefined}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || signingOut) return;
          announce(pendingLabel);
          signOut(onSignOut, onError);
        }}
        {...props}
      >
        {signingOut ? (
          <Spinner decorative />
        ) : (
          <LogOutIcon
            aria-hidden="true"
            data-slot="user-menu-sign-out-icon"
            className="rtl:-scale-x-100"
          />
        )}
        {signingOut ? pendingLabel : children}
        {region}
      </MenuItem>
    );
  },
);
