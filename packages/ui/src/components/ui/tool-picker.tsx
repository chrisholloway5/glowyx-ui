"use client";

import { Popover as BasePopover } from "@base-ui/react/popover";
import { cn } from "cn";
import { ChevronDownIcon, TriangleAlertIcon, WrenchIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import {
  Collapsible,
  CollapsibleContent,
  type CollapsibleProps,
  CollapsibleTrigger,
} from "./collapsible.js";
import { IconButton, type IconButtonProps } from "./icon-button.js";
import { IconTile } from "./icon-tile.js";
import { InlineMessage } from "./inline-message.js";
import { Popover, type PopoverContentProps, type PopoverProps, PopoverTrigger } from "./popover.js";
import { Switch } from "./switch.js";
import { Tag, TagGroup } from "./tag.js";

type Size = "sm" | "md";

export interface ToolPickerLabels {
  /** The name of the list. Default `"Tools"`. */
  title: string;
  /** The name of the trigger, from how many are on. Default: "Tools, 3 on". */
  trigger: (count: number) => string;
  /** The name of the checkbox of a group. Default: "All of Search". */
  all: (group: string) => string;
  /** The name of the button that shows the parts of an app. Default: "What Calendar may do". */
  parts: (title: string) => string;
  /** How many parts of an app are on. Default: "2 of 5 on". */
  some: (on: number, all: number) => string;
  /** Stands beside a tool that changes things. Default `"Can change"`. */
  writes: string;
  /** Default `"Connect"`. */
  connect: string;
  /** The same button after it has failed or run out. Default `"Connect again"`. */
  connectAgain: string;
  /** Said where a tool is on whose connection has ended. Default `"The connection has ended."`. */
  expired: string;
  /** Said when connecting didn't work, unless the item has an `error`. Default `"Couldn't connect."`. */
  failed: string;
  /** Why no more can be switched on. Default: "At most 3 can be on. Switch one off first." */
  full: (max: number) => string;
  /** Said while an answer runs. Default `"Changes count from the next answer on."`. */
  running: string;
  /** The name of the row of chips. Default `"Tools that are on"`. */
  chips: string;
  /** The name of the cross of a chip. Default: "Switch off Search". */
  remove: (title: string) => string;
  /** Said when that is done. Default: "Search is off". */
  removed: (title: string) => string;
  /** The name of the button that shows the rest of the chips. Default: "4 more". */
  more: (count: number) => string;
}

const englishLabels: ToolPickerLabels = {
  title: "Tools",
  trigger: (count) => (count > 0 ? `Tools, ${count} on` : "Tools, none on"),
  all: (group) => `All of ${group}`,
  parts: (title) => `What ${title} may do`,
  some: (on, all) => `${on} of ${all} on`,
  writes: "Can change",
  connect: "Connect",
  connectAgain: "Connect again",
  expired: "The connection has ended.",
  failed: "Couldn't connect.",
  full: (max) => `At most ${max} can be on. Switch one off first.`,
  running: "Changes count from the next answer on.",
  chips: "Tools that are on",
  remove: (title) => `Switch off ${title}`,
  removed: (title) => `${title} is off`,
  more: (count) => `${count} more`,
};

export interface ToolPickerChangeDetails {
  /**
   * What did it: a switch of the list, the checkbox of an app or a group, the cross of a chip, or a
   * connection that somebody asked for and that came about.
   */
  reason: "item" | "all" | "chip" | "connect";
}

export interface ToolPickerOwnProps {
  /** The ids of what is on. An app with parts counts by them: its own id is never in here. */
  value?: readonly string[] | undefined;
  /** What is on to begin with. */
  defaultValue?: readonly string[] | undefined;
  /** Called when something is switched. Ids that aren't offered at the moment stay in the value. */
  onValueChange?: ((value: string[], details: ToolPickerChangeDetails) => void) | undefined;
  /** How many can be on at once. Default: any number. */
  max?: number | undefined;
  /** `sm` for a small prompt. Default `"md"`. */
  size?: Size | undefined;
  /** Whether an answer runs now. The list then says that changes count from the next one. Default `false`. */
  running?: boolean | undefined;
  /** Nothing can be switched. The list still opens, to be read. Default `false`. */
  disabled?: boolean | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<ToolPickerLabels> | undefined;
  children?: ReactNode | undefined;
}

export type ToolPickerProps = ToolPickerOwnProps &
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange">;

/** What an item tells the picker of itself, for the count, the chips and the checkbox of its group. */
interface Offer {
  title: string;
  icon: ReactNode;
  /** What it switches: itself, or its parts. */
  ids: readonly string[];
  group: string | null;
  /** Whether it can be switched on now. */
  able: boolean;
  /** Whether it has no connection. */
  broken: boolean;
}

interface PickerState {
  isOn: (id: string) => boolean;
  /** Switches as many of them on as there is room for, or all of them off. */
  set: (ids: readonly string[], on: boolean, reason: ToolPickerChangeDetails["reason"]) => void;
  /** Switches the rest on, and all off when nothing is left or there is no room. */
  toggleAll: (ids: readonly string[]) => void;
  offers: ReadonlyMap<string, Offer>;
  register: (key: string, offer: Offer) => void;
  unregister: (key: string) => void;
  count: number;
  max: number;
  full: boolean;
  /** The id of the words that say why no more can be switched on. */
  fullId: string;
  size: Size;
  running: boolean;
  disabled: boolean;
  labels: ToolPickerLabels;
}

const PickerContext = createContext<PickerState | null>(null);
const GroupContext = createContext<string | null>(null);

function usePicker(part: string): PickerState {
  const state = useContext(PickerContext);
  if (!state) throw new Error(`Glowyx UI: ${part} must be used inside a ToolPicker.`);
  return state;
}

/**
 * Holds which tools the assistant may use. Put a ToolPickerTrigger in it, and a ToolPickerContent with
 * the tools.
 */
export function ToolPicker({
  value,
  defaultValue = [],
  onValueChange,
  max = Number.POSITIVE_INFINITY,
  size = "md",
  running = false,
  disabled = false,
  labels: ownLabels,
  children,
  ...popover
}: ToolPickerProps) {
  const [held, change] = useControllableState<readonly string[], [ToolPickerChangeDetails]>({
    value,
    defaultValue,
    onValueChange: (next, details) => onValueChange?.([...next], details),
  });
  const [offers, setOffers] = useState<ReadonlyMap<string, Offer>>(new Map());
  const fullId = useId();

  const register = useCallback((key: string, offer: Offer) => {
    setOffers((last) => new Map(last).set(key, offer));
  }, []);
  const unregister = useCallback((key: string) => {
    setOffers((last) => {
      const next = new Map(last);
      next.delete(key);
      return next;
    });
  }, []);

  const offered = new Set([...offers.values()].flatMap(({ ids }) => ids));
  const countOf = (ids: readonly string[]) =>
    // A server knows of no items yet, and takes all for offered.
    offers.size === 0 ? ids.length : ids.filter((id) => offered.has(id)).length;
  const count = countOf(held);
  const full = count >= max;

  const set: PickerState["set"] = (ids, on, reason) =>
    change(
      (last) => {
        if (!on)
          return ids.some((id) => last.includes(id))
            ? last.filter((id) => !ids.includes(id))
            : last;
        const added = ids
          .filter((id) => !last.includes(id))
          .slice(0, Math.max(0, max - countOf(last)));
        return added.length > 0 ? [...last, ...added] : last;
      },
      { reason },
    );

  const state: PickerState = {
    isOn: (id) => held.includes(id),
    set,
    toggleAll: (ids) => set(ids, !full && ids.some((id) => !held.includes(id)), "all"),
    offers,
    register,
    unregister,
    count,
    max,
    full,
    fullId,
    size,
    running,
    disabled,
    labels: { ...englishLabels, ...ownLabels },
  };
  return (
    <PickerContext.Provider value={state}>
      <Popover {...popover}>{children}</Popover>
    </PickerContext.Provider>
  );
}

export interface ToolPickerTriggerOwnProps {
  /** `"icon"` shows how many are on, `"chips"` shows which, each with a cross. Default `"icon"`. */
  variant?: "icon" | "chips" | undefined;
  /** So many chips are shown, and a button for the rest. Default `4`. */
  maxChips?: number | undefined;
  /** The icon. Default a spanner. */
  children?: ReactNode | undefined;
}

/** Every prop but these is for the button, also when there are chips beside it. */
export type ToolPickerTriggerProps = ToolPickerTriggerOwnProps &
  Partial<Omit<IconButtonProps, "variant" | "size" | "badge" | "badgeMax" | "badgeLabel">>;

/** Opens the list. */
export const ToolPickerTrigger = forwardRef<HTMLButtonElement, ToolPickerTriggerProps>(
  function ToolPickerTrigger(
    { variant = "icon", maxChips = 4, children = <WrenchIcon />, label, tooltip, ...props },
    ref,
  ) {
    const { count, offers, isOn, set, size, disabled, labels } = usePicker("ToolPickerTrigger");
    const button = (
      <PopoverTrigger
        ref={ref}
        render={
          <IconButton
            data-slot="tool-picker-trigger"
            size={size}
            badge={variant === "icon" ? count : undefined}
            // The name says it already.
            badgeLabel={() => ""}
            {...props}
            label={label ?? labels.trigger(count)}
            tooltip={tooltip}
          />
        }
      >
        {children}
      </PopoverTrigger>
    );
    if (variant === "icon") return button;

    const chips = [...offers.entries()].filter(([, { ids }]) => ids.some(isOn));
    return (
      <span
        data-slot="tool-picker-chips"
        className="relative inline-flex min-w-0 max-w-full flex-wrap items-center gap-1.5"
      >
        {button}
        <TagGroup
          label={labels.chips}
          empty={null}
          max={maxChips}
          size={size === "sm" ? "md" : "lg"}
          labels={{ removed: labels.removed, more: labels.more }}
          // Still there to say that the last one has gone, without a gap for nothing.
          className={cn("max-w-full", chips.length === 0 && "absolute")}
        >
          {chips.map(([key, { title, icon, ids, broken }]) => {
            const on = ids.filter(isOn).length;
            return (
              <Tag
                key={key}
                tone={broken ? "warning" : "brand"}
                icon={broken ? <TriangleAlertIcon /> : icon}
                disabled={disabled}
                removeLabel={labels.remove(title)}
                onRemove={() => set(ids, false, "chip")}
                className="rounded-full"
              >
                {title}
                {on < ids.length && (
                  <span
                    data-slot="tool-picker-chip-count"
                    className="ms-1.5 text-muted-foreground tabular-nums"
                  >
                    {`${on}/${ids.length}`}
                  </span>
                )}
                {broken && (
                  <span data-slot="tool-picker-chip-state" className="sr-only">
                    {` ${labels.expired}`}
                  </span>
                )}
              </Tag>
            );
          })}
        </TagGroup>
      </span>
    );
  },
);

export type ToolPickerContentProps = PopoverContentProps;

/** The list. It stays open while things are switched, since people change several. */
export const ToolPickerContent = forwardRef<HTMLDivElement, ToolPickerContentProps>(
  function ToolPickerContent(
    {
      className,
      side = "top",
      sideOffset = 4,
      align = "start",
      alignOffset,
      collisionPadding,
      anchor,
      container,
      children,
      ...props
    },
    ref,
  ) {
    const { full, fullId, max, running, labels } = usePicker("ToolPickerContent");
    return (
      // In the page while it is closed: the trigger has its words from the items.
      <BasePopover.Portal container={container} className={useThemeScope()} keepMounted>
        <BasePopover.Positioner
          data-slot="tool-picker-positioner"
          className={popupClasses.positioner}
          {...{ side, sideOffset, align, alignOffset, collisionPadding, anchor }}
        >
          <BasePopover.Popup
            ref={ref}
            data-slot="tool-picker-content"
            aria-label={labels.title}
            className={mergeClassName(
              [
                popupClasses.surface,
                "relative w-(--glowyx-tool-picker-list-width,--spacing(80)) max-h-(--available-height) scroll-py-12 overflow-y-auto overscroll-contain [scrollbar-color:var(--input)_transparent]",
              ],
              className,
            )}
            {...props}
          >
            <div
              data-slot="tool-picker-notes"
              // It stays in sight above a long list, as the reason for switches that don't move.
              className={cn(
                "sticky -top-1 z-1 -mx-1 -mt-1 flex flex-col gap-1 bg-popover",
                (full || running) && "border-border border-b px-3 py-2",
              )}
            >
              {running && <InlineMessage tone="info">{labels.running}</InlineMessage>}
              <InlineMessage id={fullId} live="polite">
                {full ? labels.full(max) : ""}
              </InlineMessage>
            </div>
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    );
  },
);

/** The place of a switch or a checkbox at the end of a row, so that all stand below each other. */
const endClasses = "flex min-w-10 shrink-0 items-center justify-end";

const rowSizes: Record<Size, string> = {
  sm: "min-h-9 gap-2 px-2 py-1 text-[0.8125rem]/5",
  md: "min-h-11 gap-2.5 px-2 py-1.5 text-sm/5",
};

export interface ToolPickerGroupOwnProps {
  /** Its name, which stands above it. */
  title: string;
  /** Whether its name has a checkbox for all of it. It needs two tools. Default `true`. */
  showAll?: boolean | undefined;
}

export type ToolPickerGroupProps = ToolPickerGroupOwnProps &
  Omit<PartProps<"div">, keyof ToolPickerGroupOwnProps>;

/** Tools that belong together. */
export const ToolPickerGroup = forwardRef<HTMLElement, ToolPickerGroupProps>(
  function ToolPickerGroup({ title, showAll = true, children, ...props }, ref) {
    const { offers, isOn, toggleAll, full, fullId, disabled, labels } =
      usePicker("ToolPickerGroup");
    const id = useId();
    const ids = [...offers.values()].flatMap((offer) =>
      offer.group === id && offer.able ? offer.ids : [],
    );
    const on = ids.filter(isOn).length;
    const hasAll = showAll && ids.length > 1;
    const Name = hasAll ? "label" : "span";
    return usePart(
      "div",
      "tool-picker-group",
      [
        "[:is([data-slot=tool-picker-group],[data-slot=tool-picker-item])+&]:mt-1 [:is([data-slot=tool-picker-group],[data-slot=tool-picker-item])+&]:pt-1",
        "[:is([data-slot=tool-picker-group],[data-slot=tool-picker-item])+&]:border-border [:is([data-slot=tool-picker-group],[data-slot=tool-picker-item])+&]:border-t",
      ].join(" "),
      {
        ...props,
        children: (
          <GroupContext.Provider value={id}>
            <div data-slot="tool-picker-group-header" className="flex items-center gap-2 pe-2">
              <Name
                id={`${id}-title`}
                data-slot="tool-picker-group-title"
                htmlFor={hasAll ? `${id}-all` : undefined}
                className={cn(popupClasses.groupLabel, "min-w-0 grow")}
              >
                {title}
              </Name>
              {hasAll && (
                <span className={endClasses} data-slot="tool-picker-end">
                  <Checkbox
                    id={`${id}-all`}
                    aria-label={labels.all(title)}
                    aria-describedby={on === 0 && full ? fullId : undefined}
                    checked={on === ids.length}
                    indeterminate={on > 0 && on < ids.length}
                    disabled={disabled || (on === 0 && full)}
                    onCheckedChange={() => toggleAll(ids)}
                  />
                </span>
              )}
            </div>
            {children}
          </GroupContext.Provider>
        ),
      },
      ref,
      { role: "group", "aria-labelledby": `${id}-title` },
    );
  },
);

/** One thing that a connected app can do. */
export interface ToolPickerPart {
  /** The id that goes into the value. */
  value: string;
  title: string;
  description?: string | undefined;
  /** Whether it changes something, and doesn't only read. */
  writes?: boolean | undefined;
}

export interface ToolPickerItemOwnProps {
  /** The id that goes into the value, unless it has `tools`. */
  value: string;
  title: string;
  /** What it is for, in a line. */
  description?: ReactNode | undefined;
  icon?: ReactNode | undefined;
  /**
   * Whether it can be used. `"connect"`: somebody has to connect it first, or again. `"connecting"`:
   * that is on its way. `"error"`: it didn't work. Default `"ready"`.
   */
  status?: "ready" | "connect" | "connecting" | "error" | undefined;
  /** What went wrong, in words, for the status `"error"`. */
  error?: string | undefined;
  /**
   * Called to connect. Set `status` to `"ready"` once it has worked, and the tool is switched on by
   * itself. Return `false`, or a promise that gives `false` or rejects, when it didn't.
   */
  onConnect?: (() => unknown) | undefined;
  /** The parts of a connected app, each with a switch of its own. */
  tools?: readonly ToolPickerPart[] | undefined;
  /** Whether it changes something, and doesn't only read. Default `false`. */
  writes?: boolean | undefined;
  /** It can't be switched. Default `false`. */
  disabled?: boolean | undefined;
}

export type ToolPickerItemProps = ToolPickerItemOwnProps &
  Omit<
    CollapsibleProps,
    keyof ToolPickerItemOwnProps | "children" | "open" | "defaultOpen" | "onOpenChange"
  >;

/** What somebody has asked for by pressing Connect, until it has come about or failed. */
function useConnect(
  { status, onConnect }: Pick<ToolPickerItemOwnProps, "status" | "onConnect">,
  onConnected: () => void,
) {
  const asked = useRef(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const last = useRef(status);
  const connected = useStableCallback(onConnected);

  const [shown, setShown] = useState(status);
  if (status !== shown) {
    setShown(status);
    if (status === "ready" || status === "connecting") setFailed(false);
  }

  useEffect(() => {
    const before = last.current;
    last.current = status;
    if (before === status) return;
    if (status === "ready" && asked.current) connected();
    // Given up, as when somebody closes the window of the app.
    if (status !== "connecting" && before === "connecting") asked.current = false;
    if (status === "ready") asked.current = false;
  }, [status, connected]);

  const fail = () => {
    asked.current = false;
    setFailed(true);
  };
  const connect = () => {
    setFailed(false);
    asked.current = true;
    const result = onConnect?.();
    if (result === false) fail();
    if (typeof (result as PromiseLike<unknown> | undefined)?.then !== "function") return;
    setWaiting(true);
    Promise.resolve(result).then(
      (answer) => {
        setWaiting(false);
        if (answer === false) fail();
      },
      (error: unknown) => {
        setWaiting(false);
        fail();
        // As without us: whoever watches for errors that nobody caught hears of it.
        throw error;
      },
    );
  };
  return { connect, connecting: waiting || status === "connecting", failed };
}

/** A tool with a switch, or an app with parts. */
export const ToolPickerItem = forwardRef<HTMLDivElement, ToolPickerItemProps>(
  function ToolPickerItem(
    {
      value,
      title,
      description,
      icon,
      status = "ready",
      error,
      onConnect,
      tools,
      writes = false,
      disabled: ownDisabled = false,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const picker = usePicker("ToolPickerItem");
    const { isOn, set, toggleAll, register, unregister, full, fullId, size, labels } = picker;
    const group = useContext(GroupContext);
    const id = useId();
    const [expanded, setExpanded] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(root, forwardedRef);

    const ids = useMemo(() => tools?.map((tool) => tool.value) ?? [value], [tools, value]);
    const on = ids.filter(isOn).length;
    const disabled = picker.disabled || ownDisabled;

    const { connect, connecting, failed } = useConnect({ status, onConnect }, () => {
      if (on > 0) return;
      // What changes things waits for a decision of its own, so the parts are shown.
      const first = tools ? tools.filter((tool) => !tool.writes).map((tool) => tool.value) : ids;
      set(first, true, "connect");
      if (tools) setExpanded(true);
    });
    /** An error without a way to connect is only told. */
    const broken = status !== "ready" && !(status === "error" && !onConnect);
    const message =
      failed || status === "error"
        ? (error ?? labels.failed)
        : broken && on > 0 && !connecting
          ? labels.expired
          : "";

    const able = !broken && !ownDisabled;
    // Apart from what tells of a change, or a tool that changes would go to the end of the chips.
    useIsomorphicLayoutEffect(() => () => unregister(id), [unregister, id]);
    useIsomorphicLayoutEffect(
      () => register(id, { title, icon, ids, group, able, broken }),
      [register, id, title, icon, ids, group, able, broken],
    );

    // What is on can be switched off, connected or not.
    const hasToggle = !broken || on > 0;
    useFocusHandover(root, hasToggle, () =>
      root.current?.querySelector<HTMLElement>("[data-tool-control]"),
    );

    const describedBy = (isDisabled: boolean) =>
      [`${id}-about`, `${id}-message`, isDisabled && full && fullId].filter(Boolean).join(" ");
    const blocked = disabled || (on === 0 && full);
    const toggle = {
      id: `${id}-control`,
      "data-tool-control": "",
      "aria-labelledby": `${id}-title`,
      "aria-describedby": describedBy(blocked),
      disabled: blocked,
      checked: on === ids.length && on > 0,
    };
    const connectButton = (again: boolean) => (
      <Button
        id={`${id}-connect`}
        variant="outline"
        size="sm"
        data-tool-control={hasToggle ? undefined : ""}
        aria-labelledby={`${id}-connect ${id}-title`}
        aria-describedby={`${id}-about ${id}-message`}
        loading={connecting}
        disabled={disabled}
        onClick={connect}
      >
        {again ? labels.connectAgain : labels.connect}
      </Button>
    );

    const Words = hasToggle ? "label" : "span";
    return (
      <Collapsible
        ref={ref}
        data-slot="tool-picker-item"
        data-size={size}
        data-status={status}
        data-disabled={disabled ? "" : undefined}
        open={expanded}
        onOpenChange={setExpanded}
        className={mergeClassName("min-w-0 rounded-md", className)}
        {...props}
      >
        <div data-slot="tool-picker-row" className={cn("flex items-center", rowSizes[size])}>
          <Words
            data-slot="tool-picker-words"
            htmlFor={hasToggle ? `${id}-control` : undefined}
            className={cn(
              "flex min-w-0 grow items-center gap-[inherit]",
              disabled && "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
            )}
          >
            {icon &&
              (size === "md" ? (
                <IconTile size="sm" tone="default">
                  {icon}
                </IconTile>
              ) : (
                <span
                  aria-hidden="true"
                  data-slot="tool-picker-icon"
                  className="flex shrink-0 [&_svg:not([class*='size-'])]:size-4"
                >
                  {icon}
                </span>
              ))}
            <span data-slot="tool-picker-text" className="wrap-anywhere flex min-w-0 flex-col">
              <span
                data-slot="tool-picker-heading"
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5"
              >
                <span id={`${id}-title`} data-slot="tool-picker-title" className="font-medium">
                  {title}
                </span>
                {writes && !tools && <Writes />}
              </span>
              <span
                id={`${id}-about`}
                data-slot="tool-picker-description"
                className="text-muted-foreground text-xs/4.5 empty:hidden"
              >
                {description}
                {on > 0 && on < ids.length && (
                  <span data-slot="tool-picker-some" className="block tabular-nums">
                    {labels.some(on, ids.length)}
                  </span>
                )}
              </span>
            </span>
          </Words>
          {tools && !(broken && on === 0) && (
            <CollapsibleTrigger
              render={
                <IconButton size="xs" label={labels.parts(title)} data-slot="tool-picker-more">
                  <ChevronDownIcon
                    data-slot="tool-picker-chevron"
                    className={cn(
                      "transition-transform duration-150 motion-reduce:transition-none",
                      expanded && "rotate-180",
                    )}
                  />
                </IconButton>
              }
            />
          )}
          <span data-slot="tool-picker-end" className={endClasses}>
            {!hasToggle ? (
              connectButton(failed || status === "error")
            ) : tools ? (
              // A switch has no state for "some".
              <Checkbox
                {...toggle}
                indeterminate={on > 0 && on < ids.length}
                onCheckedChange={() => (broken ? set(ids, false, "all") : toggleAll(ids))}
              />
            ) : (
              <Switch {...toggle} onCheckedChange={(next) => set(ids, next, "item")} />
            )}
          </span>
        </div>
        <div
          data-slot="tool-picker-trouble"
          className={cn(
            "relative flex flex-wrap items-center gap-x-3 gap-y-1.5",
            message && "px-2 pb-2",
          )}
        >
          <InlineMessage
            id={`${id}-message`}
            live="polite"
            tone={failed || status === "error" ? "error" : "warning"}
          >
            {message}
          </InlineMessage>
          {broken && hasToggle && onConnect && connectButton(true)}
        </div>
        {tools && (
          <CollapsibleContent>
            <div
              data-slot="tool-picker-parts"
              className={cn("ms-6 border-border border-s ps-2", size === "sm" && "ms-4")}
            >
              {tools.map((tool) => (
                <PartRow key={tool.value} tool={tool} disabled={disabled} broken={broken} />
              ))}
            </div>
          </CollapsibleContent>
        )}
      </Collapsible>
    );
  },
);

/** Says that a tool changes things. */
function Writes() {
  return <Badge variant="outline">{usePicker("ToolPickerItem").labels.writes}</Badge>;
}

function PartRow({
  tool,
  disabled,
  broken,
}: {
  tool: ToolPickerPart;
  disabled: boolean;
  broken: boolean;
}) {
  const { isOn, set, full, fullId, size } = usePicker("ToolPickerItem");
  const id = useId();
  const on = isOn(tool.value);
  const noRoom = !on && full;
  return (
    <div data-slot="tool-picker-part" className={cn("flex items-center", rowSizes[size])}>
      <label
        htmlFor={id}
        data-slot="tool-picker-words"
        className={cn(
          "wrap-anywhere flex min-w-0 grow flex-col",
          disabled && "opacity-50 forced-colors:text-[GrayText] forced-colors:opacity-100",
        )}
      >
        <span
          data-slot="tool-picker-heading"
          className="flex flex-wrap items-center gap-x-2 gap-y-0.5"
        >
          <span id={`${id}-title`} data-slot="tool-picker-title">
            {tool.title}
          </span>
          {tool.writes && <Writes />}
        </span>
        <span
          id={`${id}-about`}
          data-slot="tool-picker-description"
          className="text-muted-foreground text-xs/4.5 empty:hidden"
        >
          {tool.description}
        </span>
      </label>
      <span data-slot="tool-picker-end" className={endClasses}>
        <Switch
          id={id}
          aria-labelledby={`${id}-title`}
          aria-describedby={noRoom ? `${id}-about ${fullId}` : `${id}-about`}
          checked={on}
          disabled={disabled || noRoom || (broken && !on)}
          onCheckedChange={(next) => set([tool.value], next, "item")}
        />
      </span>
    </div>
  );
}
