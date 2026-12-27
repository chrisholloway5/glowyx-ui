"use client";

import { cn } from "cn";
import { ArrowLeftIcon, SearchIcon, XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useMemo,
  useRef,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useHotkey } from "../../hooks/use-hotkey.js";
import { useHydrated } from "../../hooks/use-hydrated.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { buttonVariants } from "../../lib/button-variants.js";
import { hotkeyAria, hotkeyParts, isApple } from "../../lib/hotkey.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { Button, type ButtonProps } from "./button.js";
import {
  Command,
  CommandEmpty,
  CommandInput,
  type CommandItemGroup,
  CommandList,
  type CommandProps,
} from "./command.js";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  type DialogTriggerProps,
} from "./dialog.js";
import { Kbd } from "./kbd.js";

type Size = "sm" | "md" | "lg";
type Hotkey = string | readonly string[] | null;

export interface CommandPaletteOpenChangeDetails {
  /** What opened or closed it: `"hotkey"`, `"item-press"`, `"trigger-press"`, `"escape-key"`, `"outside-press"` and so on. */
  reason: string;
  event: Event;
  /** Leaves it as it is. */
  cancel: () => void;
  readonly isCanceled: boolean;
}

export interface CommandPaletteProps {
  /** Whether it is open, when you hold that yourself. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  onOpenChange?: ((open: boolean, details: CommandPaletteOpenChangeDetails) => void) | undefined;
  /**
   * The keys that open it from anywhere, a text field too, and close it again: `"mod+k"` is Command
   * on Apple's systems and Ctrl elsewhere. `null` for none. Default `"mod+k"`.
   */
  hotkey?: Hotkey | undefined;
  /** The `value` of the CommandPalettePage that shows, or `null` for the first list. */
  page?: string | null | undefined;
  /** The page it begins with, at each opening. Default `null`. */
  defaultPage?: string | null | undefined;
  onPageChange?: ((page: string | null) => void) | undefined;
  children?: ReactNode | undefined;
}

interface Palette {
  hotkey: Hotkey;
  popup: RefObject<HTMLDivElement | null>;
  page: string | null;
  goTo: (page: string) => void;
  goBack: () => void;
  close: (event: Event) => void;
  /** The list that shows says here how to empty a query that the caller holds. */
  setClear: (clear: () => void) => void;
}
const PaletteContext = createContext<Palette | null>(null);
const SizeContext = createContext<Size>("md");

function usePalette(): Palette {
  const palette = useContext(PaletteContext);
  if (!palette) throw new Error("The parts of a CommandPalette go inside a <CommandPalette>.");
  return palette;
}

/** Holds whether it is open and which page shows, and listens for its keys. */
export function CommandPalette({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  hotkey = "mod+k",
  page: pageProp,
  defaultPage = null,
  onPageChange,
  children,
}: CommandPaletteProps) {
  const popup = useRef<HTMLDivElement>(null);
  const clear = useRef<(() => void) | null>(null);
  /** The pages one came through. */
  const trail = useRef<(string | null)[]>([]);
  const [open, setOpen] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
    name: "open",
  });
  const [page, setPage] = useControllableState<string | null>({
    value: pageProp,
    defaultValue: defaultPage,
    onValueChange: onPageChange,
    name: "page",
  });

  const change = (next: boolean, details: CommandPaletteOpenChangeDetails) => {
    onOpenChange?.(next, details);
    if (!details.isCanceled) setOpen(next);
  };
  const ask = useStableCallback((next: boolean, reason: string, event: Event) => {
    let canceled = false;
    change(next, {
      reason,
      event,
      cancel: () => {
        canceled = true;
      },
      get isCanceled() {
        return canceled;
      },
    });
  });
  useHotkey(open ? null : hotkey, (event) => ask(true, "hotkey", event));
  // With the palette as its target, or a modal dialog would keep it from being heard.
  useHotkey(open ? hotkey : null, (event) => ask(false, "hotkey", event), { target: popup });

  const goTo = useStableCallback((next: string) => {
    clear.current?.();
    trail.current.push(page);
    setPage(next);
  });
  const goBack = useStableCallback(() => {
    clear.current?.();
    setPage(trail.current.pop() ?? null);
  });
  const palette = useMemo(
    () => ({
      hotkey,
      popup,
      page,
      goTo,
      goBack,
      close: (event: Event) => ask(false, "item-press", event),
      setClear: (next: () => void) => {
        clear.current = next;
      },
    }),
    [hotkey, page, goTo, goBack, ask],
  );
  return (
    <PaletteContext.Provider value={palette}>
      <Dialog
        open={open}
        onOpenChange={change}
        // Only now, and not before one's eyes.
        onOpenChangeComplete={(next) => {
          if (next) return;
          clear.current?.();
          clear.current = null;
          trail.current = [];
          setPage(defaultPage);
        }}
      >
        {children}
      </Dialog>
    </PaletteContext.Provider>
  );
}

export interface CommandPaletteTriggerOwnProps {
  /** `field` looks like a search field and shows the keys, `button` is a Button, `icon` only the icon. Default `"field"`. */
  variant?: "field" | "button" | "icon" | undefined;
  /** The height, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: Size | undefined;
  /** Its name, and the text in it unless it has children. Default `"Search"`. */
  label?: string | undefined;
}
export type CommandPaletteTriggerProps = CommandPaletteTriggerOwnProps & DialogTriggerProps;

const listOf = (keys: string | readonly string[]) => (typeof keys === "string" ? [keys] : keys);

/** The keys of both systems lie on top of each other, so the button is as wide before one is known. */
function TriggerKeys({ hotkey }: { hotkey: string }) {
  const hydrated = useHydrated();
  const own = hydrated ? (isApple() ? "apple" : "other") : null;
  return (
    <span
      aria-hidden="true"
      data-slot="command-palette-trigger-keys"
      // Where there is only a finger there are no keys to press.
      className="ms-auto grid justify-items-end ps-2 not-any-pointer-fine:hidden"
    >
      {(["other", "apple"] as const).map((system) => (
        <span
          key={system}
          dir="ltr"
          data-slot="command-palette-trigger-system"
          className={cn("flex gap-1 [grid-area:1/1]", system !== own && "invisible")}
        >
          {hotkey
            .split(/ then /i)
            .flatMap((step) => hotkeyParts(step, system))
            .map((part, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: "g then g" has the same key twice, and they never move
              <Kbd key={i}>{part}</Kbd>
            ))}
        </span>
      ))}
    </span>
  );
}

const triggerSizes = {
  sm: "gap-2 rounded-(--glowyx-command-palette-trigger-radius,--theme(--radius-md)) px-2.5",
  md: "gap-2 rounded-(--glowyx-command-palette-trigger-radius,--theme(--radius-md)) px-3",
  lg: "gap-2.5 rounded-(--glowyx-command-palette-trigger-radius,--theme(--radius-md)) px-3.5",
};
const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

/** Opens the palette, for those who don't know its keys and for fingers. */
export const CommandPaletteTrigger = forwardRef<HTMLButtonElement, CommandPaletteTriggerProps>(
  function CommandPaletteTrigger(
    { variant = "field", size = "md", label = "Search", className, children, ...props },
    ref,
  ) {
    const { hotkey } = usePalette();
    const keys = hotkey === null ? [] : listOf(hotkey);
    const isIcon = variant === "icon";
    return (
      <DialogTrigger
        ref={ref}
        data-slot="command-palette-trigger"
        data-variant={variant}
        data-size={size}
        aria-label={isIcon ? label : undefined}
        aria-keyshortcuts={keys.map(hotkeyAria).join(" ") || undefined}
        className={mergeClassName(
          cn(
            buttonVariants({
              variant: isIcon ? "ghost" : "outline",
              size: isIcon ? iconSizes[size] : size,
            }),
            variant === "field" && [
              "w-64 min-w-0 max-w-full shrink justify-start font-normal text-muted-foreground",
              triggerSizes[size],
            ],
          ),
          className,
        )}
        {...props}
      >
        <SearchIcon aria-hidden="true" />
        {isIcon ? null : (
          <span data-slot="command-palette-trigger-text" className="truncate">
            {children ?? label}
          </span>
        )}
        {variant === "field" && keys[0] ? <TriggerKeys hotkey={keys[0]} /> : null}
      </DialogTrigger>
    );
  },
);

/** What a list in the palette has beside Command's own props. */
export interface CommandPaletteListOwnProps<Item> {
  /** The hint in the field, when the parts are left to the palette. Default `"Type a command or search"`, and on a page its title. */
  placeholder?: string | undefined;
  /** Whether it stays open after a choice: for all items, or a function of the item. Default `false`. */
  keepOpen?: boolean | ((item: Item) => boolean) | undefined;
  /** The page that an item leads to, by its `value`. The palette then goes there and stays open. */
  itemToPage?: ((item: Item) => string | null | undefined) | undefined;
  /** Command's parts: an input, a list, what is said when nothing is found. Without them the palette draws its own. */
  children?: ReactNode | undefined;
}
type ListProps<Item> = CommandPaletteListOwnProps<Item> &
  Omit<
    CommandProps<Item>,
    keyof CommandPaletteListOwnProps<Item> | "label" | "size" | "variant" | "title"
  >;

/** One Command, which closes the palette when something is chosen. */
function Panel({
  title,
  icon,
  placeholder,
  keepOpen = false,
  itemToPage,
  onItemClick,
  children,
  ...props
}: ListProps<unknown> & { title: string; icon?: ReactNode }) {
  const { goTo, close, setClear } = usePalette();
  const size = useContext(SizeContext);
  const { query, onQueryChange } = props;
  useIsomorphicLayoutEffect(() => {
    setClear(() => {
      if (query) onQueryChange?.("");
    });
  }, [setClear, query, onQueryChange]);
  return (
    <Command
      {...props}
      label={title}
      size={size}
      onItemClick={(item, event) => {
        onItemClick?.(item, event);
        const page = itemToPage?.(item);
        if (typeof page === "string") {
          goTo(page);
          return;
        }
        if (typeof keepOpen === "function" ? keepOpen(item) : keepOpen) return;
        // Whoever opens a link in a new tab may want the next one too.
        const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey;
        if (elsewhere && (event.target as Element).closest("a[href]")) return;
        close(event.nativeEvent);
      }}
    >
      {children ?? (
        <>
          <CommandInput placeholder={placeholder} {...(icon !== undefined && { icon })} />
          <CommandList />
          <CommandEmpty />
        </>
      )}
    </Command>
  );
}

export interface CommandPaletteContentOwnProps<Item> extends CommandPaletteListOwnProps<Item> {
  /** The hidden name of the dialog, and of its field and list. Default `"Search and commands"`. */
  title?: string | undefined;
  /** The width, 32, 40 or 48rem, and with it the height of the field and the rows. Default `"md"`. */
  size?: Size | undefined;
  /** The CommandPalettePages that its items lead to. */
  pages?: ReactNode | undefined;
  /** The name of the button that closes it. It shows only when it has the focus. Default `"Close"`. */
  closeLabel?: string | undefined;
  /** The element it is rendered into. Default `document.body`. */
  container?:
    | HTMLElement
    | ShadowRoot
    | null
    | RefObject<HTMLElement | ShadowRoot | null>
    | undefined;
  /** Classes for the panel. The other props go to the Command in it. */
  className?: string | undefined;
}
export type CommandPaletteContentProps<Item = unknown> = CommandPaletteContentOwnProps<Item> &
  Omit<ListProps<Item>, keyof CommandPaletteContentOwnProps<Item>>;

const widths: Record<Size, string> = {
  sm: "max-w-(--glowyx-command-palette-width,--theme(--container-lg))",
  md: "max-w-(--glowyx-command-palette-width,40rem)",
  lg: "max-w-(--glowyx-command-palette-width,--theme(--container-3xl))",
};

const inputOf = (popup: Element | null) =>
  popup?.querySelector<HTMLElement>("[data-slot=command-input]");

/** Another page has another field, which takes the focus from the one that has gone. */
function FollowPage() {
  const { page, popup } = usePalette();
  const before = useRef(page);
  useIsomorphicLayoutEffect(() => {
    if (before.current === page) return;
    before.current = page;
    inputOf(popup.current)?.focus();
  }, [page, popup]);
  return null;
}

function ContentRoot(
  {
    title = "Search and commands",
    size = "md",
    pages,
    closeLabel = "Close",
    container,
    className,
    placeholder = "Type a command or search",
    ...props
  }: CommandPaletteContentProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { popup, page } = usePalette();
  const merged = useMergedRefs<HTMLDivElement>(ref, popup as RefObject<HTMLDivElement>);
  return (
    <DialogContent
      ref={merged}
      container={container}
      // Above a phone's keyboard, and its upper edge stays while the list gets shorter.
      scroll="body"
      position="top"
      showCloseButton={false}
      // For a finger too, where a dialog would take it itself: who opens this wants to type.
      initialFocus={() => inputOf(popup.current) ?? true}
      data-slot="command-palette-content"
      data-size={size}
      className={cn("overflow-hidden", widths[size], className)}
    >
      {/* Its light, behind the upper edge, in dark mode only. */}
      <span
        aria-hidden="true"
        data-slot="command-palette-glow"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_oklab,var(--primary)_calc(22%*var(--glow-dark,0)),transparent),transparent)] forced-colors:hidden"
      />
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <SizeContext.Provider value={size}>
        {page === null ? <Panel title={title} placeholder={placeholder} {...props} /> : pages}
      </SizeContext.Provider>
      <FollowPage />
      {/* Somebody with a screen reader and no keyboard has no Escape. */}
      <DialogClose
        data-slot="command-palette-close"
        aria-label={closeLabel}
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-sm" }),
          "absolute end-2 top-2 bg-popover not-focus:sr-only",
        )}
      >
        <XIcon aria-hidden="true" />
      </DialogClose>
    </DialogContent>
  );
}

interface CommandPaletteContentComponent {
  <Item>(
    props: Omit<CommandPaletteContentProps<Item>, "items"> & {
      items: readonly CommandItemGroup<Item>[];
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
  <Item>(
    props: Omit<CommandPaletteContentProps<Item>, "items"> & {
      items: readonly Item[];
    } & RefAttributes<HTMLDivElement>,
  ): ReactElement;
}

/**
 * The palette itself, over the page. It takes the items and everything else that Command takes, and
 * Command's parts as children, or draws them itself.
 */
export const CommandPaletteContent = forwardRef(
  ContentRoot,
) as unknown as CommandPaletteContentComponent;

export interface CommandPalettePageOwnProps<Item> extends CommandPaletteListOwnProps<Item> {
  /** What `itemToPage` returns to come here, and what `page` is while it shows. */
  value: string;
  /** What the page is about. Its field and its list are named so. */
  title: string;
  /** The name of the button that goes back, when the parts are left to the palette. Default `"Back"`. */
  backLabel?: string | undefined;
}
export type CommandPalettePageProps<Item = unknown> = CommandPalettePageOwnProps<Item> &
  Omit<ListProps<Item>, keyof CommandPalettePageOwnProps<Item>>;

interface CommandPalettePageComponent {
  <Item>(
    props: Omit<CommandPalettePageProps<Item>, "items"> & {
      items: readonly CommandItemGroup<Item>[];
    },
  ): ReactElement | null;
  <Item>(
    props: Omit<CommandPalettePageProps<Item>, "items"> & { items: readonly Item[] },
  ): ReactElement | null;
}

/**
 * A list behind an item, with a search of its own. It goes into `pages` of CommandPaletteContent.
 * Backspace in the empty field goes back.
 */
export const CommandPalettePage = function CommandPalettePage({
  value,
  title,
  placeholder = title,
  backLabel,
  onKeyDown,
  ...props
}: CommandPalettePageProps) {
  const { page, goBack } = usePalette();
  if (page !== value) return null;
  return (
    <Panel
      // A page after a page is another list, with an empty field.
      key={value}
      title={title}
      placeholder={placeholder}
      icon={<CommandPaletteBack aria-label={backLabel} />}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        const field = event.target as HTMLInputElement;
        // Held down it only empties the field, or one would be out of the page before one knows.
        if (event.key !== "Backspace" || event.repeat || event.defaultPrevented) return;
        if (event.nativeEvent.isComposing || field.dataset.slot !== "command-input") return;
        if (field.value !== "") return;
        event.preventDefault();
        goBack();
      }}
      {...props}
    />
  );
} as CommandPalettePageComponent;

export type CommandPaletteBackProps = ButtonProps;

/** Goes back to the list one came from. For `icon` of the CommandInput of a page. */
export const CommandPaletteBack = forwardRef<HTMLElement, CommandPaletteBackProps>(
  function CommandPaletteBack({ className, children, onClick, ...props }, ref) {
    const { goBack } = usePalette();
    return (
      <Button
        ref={ref}
        variant="ghost"
        size="icon-sm"
        data-slot="command-palette-back"
        {...props}
        aria-label={props["aria-label"] ?? (children ? undefined : "Back")}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) goBack();
        }}
        className={mergeClassName("-ms-2 size-7", className)}
      >
        {children ?? <ArrowLeftIcon aria-hidden="true" className="glowyx rtl:rotate-180" />}
      </Button>
    );
  },
);
