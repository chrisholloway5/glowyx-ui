"use client";

import { mergeProps } from "@base-ui/react/merge-props";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { cn } from "cn";
import { CheckIcon } from "lucide-react";
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { changeDetails } from "../../lib/change-details.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { overlayFrameClasses } from "../../lib/overlay-frame.js";
import { typeOf } from "../../lib/unwrap-element.js";
import {
  BottomSheet,
  BottomSheetBody,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetFooter,
  BottomSheetHeader,
  type BottomSheetProps,
  BottomSheetTitle,
  BottomSheetTrigger,
} from "./bottom-sheet.js";
import { Button, type ButtonProps } from "./button.js";
import {
  Menu,
  MenuCheckboxItem,
  type MenuCheckboxItemProps,
  MenuContent,
  type MenuContentProps,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  type MenuProps,
  MenuRadioGroup,
  type MenuRadioGroupProps,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  type MenuTriggerProps,
} from "./menu.js";
import { RadioGroup } from "./radio-group.js";

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

/** Which of the two it is: a menu beside its trigger, or a sheet from the bottom. */
export type ActionSheetMode = "menu" | "sheet";

type DetailsOf<Handler> =
  NonNullable<Handler> extends (value: never, details: infer Details) => void ? Details : never;

/** Why it opened or closed: `reason`, `event`, and `cancel()` to keep it as it is. */
export type ActionSheetChangeDetails =
  DetailsOf<MenuProps["onOpenChange"]> | DetailsOf<BottomSheetProps["onOpenChange"]>;

/** The press that changed a checkbox item, and `cancel()` to leave it as it is. */
export type ActionSheetCheckedChangeDetails = DetailsOf<MenuCheckboxItemProps["onCheckedChange"]>;

/** The press that changed the choice, and `cancel()` to leave it as it is. */
export type ActionSheetValueChangeDetails =
  | DetailsOf<MenuRadioGroupProps["onValueChange"]>
  | DetailsOf<Parameters<typeof RadioGroup>[0]["onValueChange"]>;

interface SheetContext {
  /** `null` while nobody knows the screen: on a server, and until the page is hydrated. */
  mode: ActionSheetMode | null;
  /** Keeps the form it opened in until it has gone. */
  hold: (mode: ActionSheetMode | null) => void;
  /** Whether there is nothing to choose. */
  isEmpty: boolean;
  setEmpty: (isEmpty: boolean) => void;
  /** What names it without a header. */
  triggerId: string | undefined;
  setTriggerId: (id: string | undefined) => void;
  /** A press on an item of the sheet: runs what it is for, and closes the sheet. */
  press: (event: MouseEvent, run: (() => void) | undefined, how: Press) => void;
}
interface Press {
  /** Whether it closes the sheet. */
  closes: boolean;
  /** Whether `run` waits until the sheet has gone. */
  waits?: boolean | undefined;
}
const ActionSheetContext = createContext<SheetContext>({
  mode: null,
  hold: () => {},
  isEmpty: false,
  setEmpty: () => {},
  triggerId: undefined,
  setTriggerId: () => {},
  press: () => {},
});

const useSheet = () => useContext(ActionSheetContext).mode === "sheet";

export interface ActionSheetProps {
  /** Whether it is open. Use with `onOpenChange` to control it. */
  open?: boolean | undefined;
  /** Whether it starts open, when you don't control it. Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Called when it opens or closes, in either form. */
  onOpenChange?: ((open: boolean, details: ActionSheetChangeDetails) => void) | undefined;
  /** Called once it has opened or closed, after the movement. */
  onOpenChangeComplete?: ((open: boolean) => void) | undefined;
  /** The media query of the screens on which it is a menu. Default `"(min-width: 40rem)"`. */
  breakpoint?: string | undefined;
  /** Makes it a menu, or a sheet, on every screen. */
  forceMode?: ActionSheetMode | undefined;
  /** An ActionSheetTrigger and an ActionSheetContent. */
  children?: ReactNode | undefined;
}

/**
 * What can be done with one thing: a Menu on wide screens, and a sheet of large buttons on phones, from
 * one set of parts. The form is settled when it opens and stays until it has closed.
 */
export function ActionSheet({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onOpenChangeComplete,
  breakpoint = "(min-width: 40rem)",
  forceMode,
  children,
}: ActionSheetProps) {
  const wide = useMediaQuery(breakpoint);
  const known = useHydrated();
  const [held, hold] = useState<ActionSheetMode | null>(null);
  const mode = held ?? forceMode ?? (known ? (wide ? "menu" : "sheet") : null);
  const [isEmpty, setEmpty] = useState(false);
  const [triggerId, setTriggerId] = useState<string>();
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const open = openProp ?? ownOpen;

  /** What an item does once the sheet has gone. */
  const waiting = useRef<(() => void) | undefined>(undefined);

  /** One press asks both of them to open. The one that isn't meant says no. */
  function change(form: ActionSheetMode, next: boolean, details: ActionSheetChangeDetails) {
    if (mode !== form) {
      details.cancel();
      return;
    }
    onOpenChange?.(next, details);
    if (details.isCanceled) return;
    waiting.current = undefined;
    setOwnOpen(next);
  }

  const press: SheetContext["press"] = useStableCallback((event, run, { closes, waits }) => {
    // The second press of a double click lands on a sheet that is on its way out. A link isn't followed
    // either: its handler, which may be a router's, hears nothing of this press.
    if (!open) {
      event.preventDefault();
      return;
    }
    const isLate = closes && waits;
    if (!isLate) run?.();
    if (!closes) return;
    const details = changeDetails<ActionSheetChangeDetails>("item-press", event.nativeEvent);
    change("sheet", false, details);
    if (!isLate) return;
    if (details.isCanceled) run?.();
    else waiting.current = run;
  });
  useEffect(() => {
    if (held !== null) return;
    const run = waiting.current;
    waiting.current = undefined;
    run?.();
  }, [held]);

  const value = useMemo(
    () => ({ mode, hold, isEmpty, setEmpty, triggerId, setTriggerId, press }),
    [mode, isEmpty, triggerId, press],
  );

  return (
    <ActionSheetContext.Provider value={value}>
      {/* Both are always there: a root that comes and goes would make the trigger anew, and the focus
          would be lost. */}
      <BottomSheet
        open={open && mode === "sheet"}
        onOpenChange={(next, details) => change("sheet", next, details)}
        onOpenChangeComplete={onOpenChangeComplete}
      >
        <Menu
          open={open && mode === "menu"}
          onOpenChange={(next, details) => change("menu", next, details)}
          onOpenChangeComplete={onOpenChangeComplete}
        >
          {children}
        </Menu>
      </BottomSheet>
    </ActionSheetContext.Provider>
  );
}

export type ActionSheetTriggerProps = Omit<MenuTriggerProps, "handle" | "payload">;

/** What the sheet's trigger says of itself, which is wrong while it is a menu. */
const stateOf = ["aria-expanded", "aria-controls", "aria-haspopup", "data-popup-open"] as const;

/** Opens it. It has no classes of its own: render a Button through `render`. */
export const ActionSheetTrigger = forwardRef<HTMLButtonElement, ActionSheetTriggerProps>(
  function ActionSheetTrigger({ id: ownId, disabled = false, nativeButton, ...props }, ref) {
    const { mode, isEmpty, setTriggerId } = useContext(ActionSheetContext);
    const newId = useId();
    const id = ownId ?? newId;
    useIsomorphicLayoutEffect(() => {
      setTriggerId(id);
      return () => setTriggerId(undefined);
    }, [id, setTriggerId]);
    const shared = { id, disabled: disabled || isEmpty, nativeButton };
    return (
      <BottomSheetTrigger
        {...shared}
        ref={ref}
        render={(sheetProps) => {
          const sheet: Record<string, unknown> = {
            ...sheetProps,
            "data-slot": "action-sheet-trigger",
          };
          if (mode !== "sheet") for (const name of stateOf) delete sheet[name];
          // Merged, or a handler of the caller's would take the place of the one that opens the sheet.
          const all = mergeProps<"button">(sheet, props as ComponentPropsWithoutRef<"button">);
          return <MenuTrigger {...shared} {...all} />;
        }}
      />
    );
  },
);

function warn(message: string): void {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    // No bundler, so no process: nobody is developing here.
    return;
  }
  console.warn(`Glowyx UI: ${message}`);
}

/** Is in the page as long as the menu or the sheet is, its way out included. */
function Inside({ mode, isNamed }: { mode: ActionSheetMode; isNamed: boolean }) {
  const { hold } = useContext(ActionSheetContext);
  useIsomorphicLayoutEffect(() => {
    hold(mode);
    return () => hold(null);
  }, [hold, mode]);
  useEffect(() => {
    if (!isNamed)
      warn(
        "an ActionSheet without a trigger needs an ActionSheetHeader, or an aria-label on its content, to have a name.",
      );
  }, [isNamed]);
  return null;
}

/** Whether there is anything to choose. What a component of the caller's draws counts as something. */
const hasItems = (children: ReactNode): boolean =>
  Children.toArray(children).some((child) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) return false;
    const type = typeOf(child);
    if (type === Fragment || type === ActionSheetGroup || type === ActionSheetRadioGroup)
      return hasItems(child.props.children);
    return !notItems.has(type);
  });

export interface ActionSheetContentOwnProps
  extends Pick<
    MenuContentProps,
    | "side"
    | "sideOffset"
    | "align"
    | "alignOffset"
    | "collisionPadding"
    | "anchor"
    | "container"
    | "finalFocus"
  > {
  /** Accessible name of the sheet's handle, which closes it. Default `"Close"`. */
  closeLabel?: string | undefined;
}

export type ActionSheetContentProps = ActionSheetContentOwnProps & PartProps<"div">;

/**
 * On a low screen, or with large text, a header and a button would leave the items no room. The whole sheet
 * scrolls there, without the piece below it that hides a gap when it is pulled.
 */
const sheetClasses = {
  whole:
    "[@container_overlay-room_(max-height:22rem)]:overflow-y-auto [@container_overlay-room_(max-height:22rem)]:after:hidden",
  body: "scroll-py-1 px-3 py-2 max-sm:px-1 [@container_overlay-room_(max-height:22rem)]:flex-none [@container_overlay-room_(max-height:22rem)]:overflow-visible",
};

/**
 * The menu or the sheet, told apart by `data-mode`. Those props about its place are the menu's. A header
 * and a cancel button go straight into it, since they stay while what is between them scrolls.
 */
export const ActionSheetContent = forwardRef<HTMLDivElement, ActionSheetContentProps>(
  function ActionSheetContent(
    {
      side,
      sideOffset,
      align,
      alignOffset,
      collisionPadding,
      anchor,
      closeLabel = "Close",
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { mode, triggerId, setEmpty } = useContext(ActionSheetContext);
    const isEmpty = !hasItems(children);
    useIsomorphicLayoutEffect(() => {
      setEmpty(isEmpty);
      if (isEmpty)
        warn(
          "an ActionSheetContent has no items, so its trigger is disabled. Leave the whole out where there is nothing to do.",
        );
      return () => setEmpty(false);
    }, [isEmpty, setEmpty]);
    const sheet = useRef<HTMLDivElement>(null);
    const sheetRef = useMergedRefs<HTMLDivElement>(sheet, ref);

    if (mode === null) return null;
    if (mode === "menu") {
      return (
        <MenuContent
          ref={ref}
          data-mode="menu"
          {...{ side, sideOffset, align, alignOffset, collisionPadding, anchor, className }}
          {...props}
        >
          {children}
          <Inside mode="menu" isNamed />
        </MenuContent>
      );
    }
    const parts = Children.toArray(children);
    const isA = (part: ReactNode, type: unknown) => isValidElement(part) && typeOf(part) === type;
    const header = parts.filter((part) => isA(part, ActionSheetHeader));
    const cancel = parts.filter((part) => isA(part, ActionSheetCancel));
    const isNamed = header.length > 0 || Boolean(props["aria-label"] || props["aria-labelledby"]);
    return (
      <BottomSheetContent
        ref={sheetRef}
        data-mode="sheet"
        handleLabels={{ close: closeLabel }}
        initialFocus={sheet}
        // Only when it is needed: it would take the title's place.
        {...(!isNamed && { "aria-labelledby": triggerId })}
        className={cn(sheetClasses.whole, className)}
        {...props}
      >
        {header}
        <BottomSheetBody className={sheetClasses.body}>
          {parts.filter((part) => !header.includes(part) && !cancel.includes(part))}
        </BottomSheetBody>
        {cancel}
        <Inside mode="sheet" isNamed={isNamed || triggerId !== undefined} />
      </BottomSheetContent>
    );
  },
);

export interface ActionSheetHeaderOwnProps {
  /** A picture of it, such as a FileTypeIcon, before the name. */
  icon?: ReactNode | undefined;
  /** A line below the name. */
  description?: ReactNode | undefined;
}

export type ActionSheetHeaderProps = ActionSheetHeaderOwnProps & PartProps<"div">;

/**
 * Says what the actions are about, such as a file's name, and is the name of the sheet. The menu has none:
 * it stands beside the thing itself.
 */
export const ActionSheetHeader = forwardRef<HTMLElement, ActionSheetHeaderProps>(
  function ActionSheetHeader({ icon, description, className, children, ...props }, ref) {
    if (!useSheet()) return null;
    return (
      <BottomSheetHeader
        ref={ref}
        className={cn(
          "flex-row items-center gap-3 [&_svg]:shrink-0",
          overlayFrameClasses.headDivided,
          className,
        )}
        {...props}
      >
        {icon}
        <div data-slot="action-sheet-header-text" className="flex min-w-0 flex-col gap-0.5">
          <BottomSheetTitle className="text-base wrap-anywhere">{children}</BottomSheetTitle>
          {description && <BottomSheetDescription>{description}</BottomSheetDescription>}
        </div>
      </BottomSheetHeader>
    );
  },
);

/** What every kind of item has in common. */
export interface ActionSheetItemTextProps {
  /** An icon before the text. */
  icon?: ReactNode | undefined;
  /** Smaller text below it, for what the first line doesn't say. */
  description?: ReactNode | undefined;
}

/** What stands in a row, in the form it is in. */
function ItemText({
  icon,
  description,
  children,
}: ActionSheetItemTextProps & { children?: ReactNode }) {
  const isSheet = useSheet();
  if (!isSheet && !description)
    return (
      <>
        {icon}
        {children}
      </>
    );
  return (
    <>
      {isSheet && icon ? (
        <span
          aria-hidden="true"
          data-slot="action-sheet-item-icon"
          className="flex shrink-0 text-muted-foreground in-data-[variant=destructive]:text-current forced-colors:text-inherit [&_svg:not([class*='size-'])]:size-5 [&_svg]:shrink-0"
        >
          {icon}
        </span>
      ) : (
        icon
      )}
      <span data-slot="action-sheet-item-text" className="flex min-w-0 flex-col">
        {/* The space is for the name, which would else read the two lines as one word. */}
        <span data-slot="action-sheet-item-label">{children}</span>{" "}
        {description && (
          <span
            data-slot="action-sheet-item-description"
            className={cn(
              "text-muted-foreground forced-colors:text-inherit",
              isSheet ? "text-sm" : "max-w-64 text-xs",
            )}
          >
            {description}
          </span>
        )}
      </span>
    </>
  );
}

/** A row of the sheet. */
const rowClasses = cn(
  "flex min-h-(--glowyx-action-sheet-item-height,--spacing(12)) w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) select-none items-center gap-3 rounded-(--glowyx-action-sheet-item-radius,--theme(--radius-md)) px-3 py-2.5 text-start text-base/6 text-foreground no-underline wrap-anywhere",
  "transition-[background-color] duration-150 hover:bg-muted active:bg-muted motion-reduce:transition-none",
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-inset",
  "aria-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) aria-disabled:bg-transparent aria-disabled:opacity-50",
  "forced-colors:aria-disabled:text-[GrayText] forced-colors:aria-disabled:opacity-100",
);

type RowProps = Omit<PartProps<"div">, "onClick" | "render">;

export interface ActionSheetItemOwnProps extends ActionSheetItemTextProps {
  /** `destructive` is red, for an action that removes something. Default `"default"`. */
  variant?: "default" | "destructive" | undefined;
  /** It can be read, but not pressed. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether a press closes the menu or the sheet. Default `true`. */
  closeOnClick?: boolean | undefined;
  /**
   * For an item that opens a dialog. On a phone `onClick` waits until the sheet has gone, so that only
   * one of them is there at a time. Leave it out for sharing and copying, which browsers allow only in
   * the press itself. Default `false`.
   */
  opensDialog?: boolean | undefined;
  /** Runs on a press, a tap or Enter. */
  onClick?: ((event: MouseEvent<HTMLElement>) => void) | undefined;
}

export type ActionSheetItemProps = ActionSheetItemOwnProps & RowProps;

/** An action: pass `onClick`. For another page use ActionSheetLinkItem. */
export const ActionSheetItem = forwardRef<HTMLElement, ActionSheetItemProps>(
  function ActionSheetItem(
    {
      icon,
      description,
      variant = "default",
      disabled = false,
      closeOnClick = true,
      opensDialog = false,
      onClick,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { mode, press } = useContext(ActionSheetContext);
    const text = <ItemText {...{ icon, description }}>{children}</ItemText>;
    const shared = { "aria-haspopup": opensDialog ? ("dialog" as const) : undefined, ...props };
    if (mode !== "sheet") {
      return (
        <MenuItem
          ref={ref as Ref<HTMLDivElement>}
          {...{ variant, disabled, closeOnClick, onClick, className }}
          {...shared}
        >
          {text}
        </MenuItem>
      );
    }
    return (
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type="button"
        data-slot="action-sheet-item"
        data-variant={variant}
        aria-disabled={disabled || undefined}
        {...(shared as ComponentPropsWithoutRef<"button">)}
        className={cn(rowClasses, variant === "destructive" && "text-destructive", className)}
        onClick={(event) => {
          const how = { closes: closeOnClick, waits: opensDialog };
          if (!disabled) press(event, () => onClick?.(event), how);
        }}
      >
        {text}
      </button>
    );
  },
);

export interface ActionSheetLinkItemOwnProps extends ActionSheetItemTextProps {
  /** Whether a press closes the menu or the sheet. Default `true`. */
  closeOnClick?: boolean | undefined;
}

export type ActionSheetLinkItemProps = ActionSheetLinkItemOwnProps & PartProps<"a">;

/** An item that goes to another page. For your router's link use `render`. */
export const ActionSheetLinkItem = forwardRef<HTMLAnchorElement, ActionSheetLinkItemProps>(
  function ActionSheetLinkItem(
    { icon, description, closeOnClick = true, onClick, children, ...props },
    ref,
  ) {
    const { mode, press } = useContext(ActionSheetContext);
    const text = <ItemText {...{ icon, description }}>{children}</ItemText>;
    const link = usePart(
      "a",
      "action-sheet-link-item",
      rowClasses,
      {
        ...props,
        children: text,
        onClick: (event: MouseEvent<HTMLAnchorElement>) =>
          press(event, () => onClick?.(event), { closes: closeOnClick }),
      },
      ref as ForwardedRef<HTMLElement>,
    );
    if (mode === "sheet") return link;
    return (
      <MenuLinkItem ref={ref} {...{ closeOnClick, onClick }} {...props}>
        {text}
      </MenuLinkItem>
    );
  },
);

export interface ActionSheetCheckboxItemOwnProps extends ActionSheetItemTextProps {
  /** Whether it is ticked. Use with `onCheckedChange` to control it. */
  checked?: boolean | undefined;
  /**
   * Whether it starts ticked. It is forgotten on closing, so keep it yourself where that matters. Default
   * `false`.
   */
  defaultChecked?: boolean | undefined;
  onCheckedChange?:
    | ((checked: boolean, details: ActionSheetCheckedChangeDetails) => void)
    | undefined;
  /** It can be read, but not changed. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether a press closes the menu or the sheet. Default `false`. */
  closeOnClick?: boolean | undefined;
}

export type ActionSheetCheckboxItemProps = ActionSheetCheckboxItemOwnProps & RowProps;

/** An item that turns something on or off. The menu or the sheet stays open. */
export const ActionSheetCheckboxItem = forwardRef<HTMLElement, ActionSheetCheckboxItemProps>(
  function ActionSheetCheckboxItem(
    {
      icon,
      description,
      checked,
      defaultChecked = false,
      onCheckedChange,
      disabled = false,
      closeOnClick = false,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { mode, press } = useContext(ActionSheetContext);
    const [ownChecked, setOwnChecked] = useState(defaultChecked);
    const isOn = checked ?? ownChecked;
    const change = (next: boolean, details: ActionSheetCheckedChangeDetails) => {
      onCheckedChange?.(next, details);
      if (!details.isCanceled) setOwnChecked(next);
    };
    const text = <ItemText {...{ icon, description }}>{children}</ItemText>;
    if (mode !== "sheet") {
      return (
        <MenuCheckboxItem
          ref={ref as Ref<HTMLDivElement>}
          {...{ disabled, closeOnClick, className }}
          checked={isOn}
          onCheckedChange={change}
          {...props}
        >
          {text}
        </MenuCheckboxItem>
      );
    }
    return (
      // biome-ignore lint/a11y/useSemanticElements: the whole row is the checkbox, and an input holds no text
      <button
        ref={ref as Ref<HTMLButtonElement>}
        type="button"
        role="checkbox"
        aria-checked={isOn}
        aria-disabled={disabled || undefined}
        data-slot="action-sheet-checkbox-item"
        {...(props as ComponentPropsWithoutRef<"button">)}
        className={cn(rowClasses, className)}
        onClick={(event) => {
          const { nativeEvent } = event;
          const details = changeDetails<ActionSheetCheckedChangeDetails>("item-press", nativeEvent);
          if (!disabled) press(event, () => change(!isOn, details), { closes: closeOnClick });
        }}
      >
        {text}
        <span
          aria-hidden="true"
          data-slot="action-sheet-item-indicator"
          data-checked={isOn ? "" : undefined}
          data-disabled={disabled ? "" : undefined}
          className={cn(choiceClasses.mark.square, "ms-auto")}
        >
          {isOn && <CheckIcon />}
        </span>
      </button>
    );
  },
);

/** The id of the label that a group has inside, which the label itself tells it. */
const LabelContext = createContext<(id: string | undefined) => void>(() => {});

export type ActionSheetGroupProps = Omit<PartProps<"div">, "render">;

/** Items that belong together. An ActionSheetGroupLabel inside names them. */
export const ActionSheetGroup = forwardRef<HTMLDivElement, ActionSheetGroupProps>(
  function ActionSheetGroup(props, ref) {
    const isSheet = useSheet();
    const [labelId, setLabelId] = useState<string>();
    const group = usePart(
      "div",
      "action-sheet-group",
      "",
      props,
      ref as ForwardedRef<HTMLElement>,
      {
        role: "group",
        "aria-labelledby": labelId,
      },
    );
    if (!isSheet) return <MenuGroup ref={ref} {...props} />;
    return <LabelContext.Provider value={setLabelId}>{group}</LabelContext.Provider>;
  },
);

export type ActionSheetGroupLabelProps = Omit<PartProps<"div">, "render">;

/** The heading of a group. It has to be inside an ActionSheetGroup or an ActionSheetRadioGroup. */
export const ActionSheetGroupLabel = forwardRef<HTMLDivElement, ActionSheetGroupLabelProps>(
  function ActionSheetGroupLabel({ id: ownId, className, ...props }, ref) {
    const isSheet = useSheet();
    const setLabelId = useContext(LabelContext);
    const newId = useId();
    const id = ownId ?? newId;
    useIsomorphicLayoutEffect(() => {
      setLabelId(id);
      return () => setLabelId(undefined);
    }, [id, setLabelId]);
    if (!isSheet) return <MenuGroupLabel ref={ref} {...{ id, className }} {...props} />;
    return (
      <div
        ref={ref}
        id={id}
        data-slot="action-sheet-group-label"
        className={cn("px-3 pt-2 pb-1 font-medium text-muted-foreground text-sm", className)}
        {...props}
      />
    );
  },
);

export interface ActionSheetRadioGroupOwnProps<Value> {
  /** The chosen item's `value`. Use with `onValueChange` to control it. */
  value?: Value | undefined;
  /** The item that starts chosen. It is forgotten on closing, so keep it yourself where that matters. */
  defaultValue?: Value | undefined;
  onValueChange?: ((value: Value, details: ActionSheetValueChangeDetails) => void) | undefined;
  /** Takes all of them out of use. Default `false`. */
  disabled?: boolean | undefined;
}

export type ActionSheetRadioGroupProps<Value = unknown> = ActionSheetRadioGroupOwnProps<Value> &
  Omit<PartProps<"div">, "render" | keyof ActionSheetRadioGroupOwnProps<Value>>;

/** One choice, such as the order of a list. An ActionSheetGroupLabel inside names it. */
export const ActionSheetRadioGroup = forwardRef<HTMLDivElement, ActionSheetRadioGroupProps>(
  function ActionSheetRadioGroup({ children, className, ...props }, ref) {
    const [labelId, setLabelId] = useState<string>();
    if (!useSheet()) {
      return (
        <MenuRadioGroup ref={ref} className={className} {...(props as MenuRadioGroupProps)}>
          {children}
        </MenuRadioGroup>
      );
    }
    return (
      <RadioGroup
        ref={ref}
        aria-labelledby={labelId}
        data-slot="action-sheet-radio-group"
        {...props}
        className={cn("block", className)}
      >
        <LabelContext.Provider value={setLabelId}>{children}</LabelContext.Provider>
      </RadioGroup>
    );
  },
) as {
  <Value = unknown>(
    props: ActionSheetRadioGroupProps<Value> & RefAttributes<HTMLDivElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

export interface ActionSheetRadioItemOwnProps extends ActionSheetItemTextProps {
  /** What the group's `value` is while this one is chosen. */
  value: unknown;
  /** It can be read, but not chosen. Default `false`. */
  disabled?: boolean | undefined;
  /** Whether a press closes the menu or the sheet. The arrow keys never do. Default `false`. */
  closeOnClick?: boolean | undefined;
}

export type ActionSheetRadioItemProps = ActionSheetRadioItemOwnProps & RowProps;

/** One of the items of an ActionSheetRadioGroup. The menu or the sheet stays open. */
export const ActionSheetRadioItem = forwardRef<HTMLElement, ActionSheetRadioItemProps>(
  function ActionSheetRadioItem(
    {
      icon,
      description,
      value,
      disabled = false,
      closeOnClick = false,
      className,
      children,
      ...props
    },
    ref,
  ) {
    const { mode, press } = useContext(ActionSheetContext);
    const text = <ItemText {...{ icon, description }}>{children}</ItemText>;
    if (mode !== "sheet") {
      return (
        <MenuRadioItem
          ref={ref as Ref<HTMLDivElement>}
          {...{ value, disabled, closeOnClick, className }}
          {...props}
        >
          {text}
        </MenuRadioItem>
      );
    }
    return (
      <BaseRadio.Root
        ref={ref}
        data-slot="action-sheet-radio-item"
        {...{ value, disabled }}
        {...(props as ComponentPropsWithoutRef<"span">)}
        className={cn(rowClasses, className)}
        onClick={(event) => {
          if (!disabled) press(event, undefined, { closes: closeOnClick });
        }}
      >
        {text}
        <BaseRadio.Indicator
          keepMounted
          data-slot="action-sheet-item-indicator"
          className={cn(choiceClasses.mark.round, "ms-auto")}
        >
          <span
            aria-hidden="true"
            data-slot="action-sheet-item-dot"
            className="size-2 rounded-full bg-current in-data-unchecked:hidden forced-color-adjust-none"
          />
        </BaseRadio.Indicator>
      </BaseRadio.Root>
    );
  },
);

export type ActionSheetSeparatorProps = Omit<PartProps<"div">, "render">;

/** A thin line between groups. */
export const ActionSheetSeparator = forwardRef<HTMLDivElement, ActionSheetSeparatorProps>(
  function ActionSheetSeparator({ className, ...props }, ref) {
    if (!useSheet()) return <MenuSeparator ref={ref} className={className} {...props} />;
    return (
      <hr
        ref={ref as Ref<HTMLHRElement>}
        data-slot="action-sheet-separator"
        className={cn(
          "mx-3 my-2 h-(--glowyx-line,1px) border-0 bg-border forced-colors:bg-[CanvasText]",
          className,
        )}
        {...props}
      />
    );
  },
);

export type ActionSheetCancelProps = ButtonProps;

/** The last button of the sheet, which only closes it. A menu has none. */
export const ActionSheetCancel = forwardRef<HTMLElement, ActionSheetCancelProps>(
  function ActionSheetCancel({ children = "Cancel", className, ...props }, ref) {
    if (!useSheet()) return null;
    return (
      <BottomSheetFooter>
        <BottomSheetClose
          render={
            <Button
              ref={ref}
              variant="secondary"
              size="lg"
              data-slot="action-sheet-cancel"
              className={mergeClassName("min-h-12 w-full", className)}
              {...props}
            />
          }
        >
          {children}
        </BottomSheetClose>
      </BottomSheetFooter>
    );
  },
);

/** What can stand in it and gives nobody anything to do. */
const notItems = new Set<unknown>([
  ActionSheetHeader,
  ActionSheetCancel,
  ActionSheetSeparator,
  ActionSheetGroupLabel,
]);
