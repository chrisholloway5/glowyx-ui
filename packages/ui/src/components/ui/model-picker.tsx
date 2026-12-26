"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { cn } from "cn";
import { ChevronDownIcon, LockIcon, TriangleAlertIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useContext,
  useId,
  useMemo,
  useState,
} from "react";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useKeyboardInset } from "../../hooks/use-keyboard-inset.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import { dialogClasses } from "../../lib/dialog-frame.js";
import { formatTokens } from "../../lib/format-usage.js";
import { mergeClassName } from "../../lib/merge-class-name.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Badge } from "./badge.js";
import { Button, type ButtonProps } from "./button.js";
import {
  Combobox,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  type ComboboxGroupProps,
  ComboboxItem,
  type ComboboxItemProps,
  ComboboxList,
  type ComboboxListProps,
  type ComboboxProps,
} from "./combobox.js";
import { InlineMessage } from "./inline-message.js";
import { ModelMark } from "./model-mark.js";
import {
  ComboboxFooter,
  ComboboxSearch,
  type ComboboxSearchProps,
  ComboboxTrigger,
} from "./searchable-select.js";
import {
  SegmentedControl,
  SegmentedControlItem,
  type SegmentedControlProps,
} from "./segmented-control.js";
import { Skeleton } from "./skeleton.js";

type Size = "sm" | "md" | "lg";

export interface ModelPickerModel {
  /** What your service calls it. It is the value, and what a form gets. */
  id: string;
  name: string;
  /** The heading it stands under. Models without one come first in a group of their own. */
  group?: string | undefined;
  /** What it is good at, in a line. */
  description?: string | undefined;
  /** Short words beside the name, such as "Fast". The search finds them too. */
  tags?: readonly string[] | undefined;
  /** A drawing for its mark, such as a logo you may use. Default: letters from the name. */
  mark?: ReactNode | undefined;
  /** It stays in the list and can't be chosen. Default `false`. */
  disabled?: boolean | undefined;
  /** Why it can't be chosen, in words: "Needs the Team plan". */
  disabledReason?: string | undefined;
  /** How many tokens it can hold at once. */
  contextSize?: number | undefined;
}

export interface ModelPickerLabels {
  /** What is chosen here. Default `"Model"`. */
  title: string;
  /** The trigger's name for screen readers. Default "Model: Nova 3". */
  trigger: (model: string) => string;
  /** While nothing is chosen. Default `"Choose a model"`. */
  placeholder: string;
  /** Where the chosen model isn't in the list. Default "nova-2 is no longer available". */
  withdrawn: (id: string) => string;
  /** The search. Default `"Search models"`. */
  search: string;
  /** Said after a search. Default "3 models". */
  results: (count: number) => string;
  /** Default `"No model matches."` */
  noResults: string;
  /** Default `"There are no models."` */
  empty: string;
  /** Default `"Loading models"`. */
  loading: string;
  /** How much a model holds. Default "200K context". */
  context: (tokens: string) => string;
}

const englishLabels: ModelPickerLabels = {
  title: "Model",
  trigger: (model) => `Model: ${model}`,
  placeholder: "Choose a model",
  withdrawn: (id) => `${id} is no longer available`,
  search: "Search models",
  results: (count) => (count === 1 ? "1 model" : `${count} models`),
  noResults: "No model matches.",
  empty: "There are no models.",
  loading: "Loading models",
  context: (tokens) => `${tokens} context`,
};

export interface ModelPickerOwnProps {
  models: readonly ModelPickerModel[];
  /** The id of the chosen model, when you keep it yourself. `null` for none. */
  value?: string | null | undefined;
  /** What it starts with, and goes back to when its form resets. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Called when somebody chooses. */
  onValueChange?: ((value: string, model: ModelPickerModel) => void) | undefined;
  /** Whether the models are on their way. Default `false`. */
  loading?: boolean | undefined;
  /** Whether the search can be seen. Typing searches without it too. Default: from eight models up. */
  showSearch?: boolean | undefined;
  /** The words it writes itself, for a page in another language. */
  labels?: Partial<ModelPickerLabels> | undefined;
  /** The language of numbers. Default: the reader's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The parts. Default a ModelPickerTrigger and a ModelPickerContent. */
  children?: ReactNode | undefined;
}

export type ModelPickerProps = ModelPickerOwnProps &
  Pick<
    ComboboxProps<string>,
    "open" | "defaultOpen" | "onOpenChange" | "name" | "form" | "required" | "disabled" | "readOnly"
  >;

interface Picker {
  models: readonly ModelPickerModel[];
  find: (id: string | null) => ModelPickerModel | undefined;
  loading: boolean;
  showSearch: boolean;
  labels: ModelPickerLabels;
  locale: Intl.LocalesArgument;
  /** What was chosen in ModelPickerEffort, which goes with the list when it closes. */
  effort: string | undefined;
  setEffort: (effort: string) => void;
}

const PickerContext = createContext<Picker | null>(null);

function usePicker(part: string): Picker {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`Glowyx UI: ${part} has to stand inside a ModelPicker.`);
  return picker;
}

/** What two spellings of a name have in common: "Nova 3", "nova-3" and "NOVA3". */
const keyOf = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^\p{L}\p{N}]+/gu, "");

function matches({ name, id, group = "", tags = [] }: ModelPickerModel, query: string): boolean {
  const words = [name, id, group, ...tags].map(keyOf);
  const has = (part: string) => words.some((word) => word.includes(part));
  return has(keyOf(query)) || query.split(/\s+/).every((part) => has(keyOf(part)));
}

/** Ids under their heading, as Combobox takes them. */
interface IdGroup {
  label: string | undefined;
  items: string[];
}

function groupsOf(models: readonly ModelPickerModel[]): IdGroup[] {
  const groups = new Map<string | undefined, string[]>([[undefined, []]]);
  for (const { id, group } of models) groups.set(group, [...(groups.get(group) ?? []), id]);
  return [...groups].flatMap(([label, items]) => (items.length > 0 ? [{ label, items }] : []));
}

/**
 * Chooses the model that answers. Without children it draws its trigger and its list. For more, such
 * as how hard the model should think, give it the parts.
 */
export function ModelPicker({
  models,
  value,
  defaultValue = null,
  onValueChange,
  loading = false,
  showSearch = models.length >= 8,
  labels,
  locale: ownLocale,
  children = (
    <>
      <ModelPickerTrigger />
      <ModelPickerContent />
    </>
  ),
  ...props
}: ModelPickerProps) {
  const locale = useFormatLocale(ownLocale);
  const [effort, setEffort] = useState<string>();
  const groups = useMemo(() => groupsOf(models), [models]);
  const picker = useMemo<Picker>(() => {
    const byId = new Map(models.map((model) => [model.id, model]));
    return {
      models,
      find: (id) => (id === null ? undefined : byId.get(id)),
      loading,
      showSearch,
      labels: { ...englishLabels, ...labels },
      locale,
      effort,
      setEffort,
    };
  }, [models, loading, showSearch, labels, locale, effort]);
  const { find } = picker;
  const phone = useMediaQuery("(max-width: 39.99rem)");
  return (
    <PickerContext.Provider value={picker}>
      <Combobox<string>
        // On a phone it is a sheet, and the page behind it rests.
        modal={phone}
        {...props}
        items={groups as unknown as string[]}
        value={value}
        defaultValue={defaultValue}
        itemToStringLabel={(id) => find(id)?.name ?? id}
        filter={(id, query) => {
          const model = find(id);
          return model !== undefined && matches(model, query);
        }}
        onValueChange={(id) => {
          const model = find(id);
          if (model) onValueChange?.(model.id, model);
        }}
      >
        {children}
      </Combobox>
    </PickerContext.Provider>
  );
}

export interface ModelPickerTriggerOwnProps {
  /** Default `"ghost"`. */
  variant?: "ghost" | "outline" | undefined;
  /** The height, as Button's. Default `"sm"`, which fits a prompt's toolbar. */
  size?: Size | undefined;
  /** Shows the mark alone. The name stays for screen readers. Default `false`. */
  iconOnly?: boolean | undefined;
}

export type ModelPickerTriggerProps = ModelPickerTriggerOwnProps &
  Omit<ButtonProps, keyof ModelPickerTriggerOwnProps | "children" | "render" | "loading">;

const triggerSizes: Record<Size, string> = {
  sm: "gap-1.5 ps-1.5 pe-2",
  md: "gap-2 ps-2 pe-2.5",
  lg: "gap-2 ps-2.5 pe-3",
};
const iconSizes = { sm: "icon-sm", md: "icon", lg: "icon-lg" } as const;

/** The button that shows the chosen model and opens the list. */
export const ModelPickerTrigger = forwardRef<HTMLButtonElement, ModelPickerTriggerProps>(
  function ModelPickerTrigger(
    { variant = "ghost", size = "sm", iconOnly = false, className, ...props },
    ref,
  ) {
    const { find, loading, labels } = usePicker("ModelPickerTrigger");
    const nameId = useId();
    return (
      <BaseCombobox.Value>
        {(id: string | null) => {
          const model = find(id);
          const waits = loading && !model;
          const gone = id !== null && !model && !loading;
          const name = waits
            ? labels.loading
            : gone
              ? labels.withdrawn(id)
              : (model?.name ?? labels.placeholder);
          const mark = gone ? (
            <TriangleAlertIcon
              aria-hidden="true"
              data-slot="model-picker-warning"
              className="text-warning-text"
            />
          ) : waits ? (
            <Skeleton className="size-5 rounded-[33%]" />
          ) : (
            (model || iconOnly) && (
              <ModelMark name={model?.name} size={size === "sm" ? "xs" : "sm"} className="size-5">
                {model?.mark}
              </ModelMark>
            )
          );
          return (
            <ComboboxTrigger
              ref={ref}
              className={cn(
                "min-w-0 max-w-[min(100%,16rem)] shrink",
                !iconOnly && triggerSizes[size],
                className,
              )}
              {...props}
              render={(own) => {
                // A Field's label says what is chosen here, and would leave out which one.
                const labelledBy = own["aria-labelledby"];
                return (
                  <Button
                    variant={variant}
                    size={iconOnly ? iconSizes[size] : size}
                    {...(own as ButtonProps)}
                    aria-label={labelledBy ? undefined : gone ? name : labels.trigger(name)}
                    aria-labelledby={labelledBy ? `${labelledBy} ${nameId}` : undefined}
                  />
                );
              }}
            >
              {mark}
              {!iconOnly && (
                <span
                  data-slot="model-picker-value"
                  className={cn("truncate", !model && "text-muted-foreground")}
                >
                  {gone ? id : name}
                </span>
              )}
              <span id={nameId} hidden data-slot="model-picker-name">
                {name}
              </span>
              {!iconOnly && (
                <ChevronDownIcon
                  aria-hidden="true"
                  data-slot="model-picker-arrow"
                  className="size-3.5 text-muted-foreground"
                />
              )}
            </ComboboxTrigger>
          );
        }}
      </BaseCombobox.Value>
    );
  },
);

export type ModelPickerContentProps = BaseCombobox.Popup.Props &
  Pick<
    BaseCombobox.Positioner.Props,
    "side" | "sideOffset" | "align" | "alignOffset" | "collisionPadding"
  > &
  Pick<BaseCombobox.Portal.Props, "container">;

const contentClasses = {
  // Base UI writes the place beside the trigger into `style`.
  positioner:
    "max-sm:fixed! max-sm:inset-x-0! max-sm:top-auto! max-sm:bottom-[var(--glowyx-keyboard-inset,0px)]! max-sm:w-auto! max-sm:transform-none!",
  popup: [
    "flex max-h-[min(var(--available-height),var(--glowyx-model-picker-list-height,26rem))] w-(--glowyx-model-picker-list-width,--spacing(80)) flex-col",
    // Above the trigger it keeps its height while people search, or the search would move from under their eyes.
    "sm:data-[side=top]:min-h-[min(var(--combobox-height,0px),var(--available-height),var(--glowyx-model-picker-list-height,26rem))]",
    "max-sm:max-h-[calc(85dvh-var(--glowyx-keyboard-inset,0px))] max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:rounded-t-xl max-sm:border-x-0 max-sm:border-b-0 max-sm:pb-[max(0.25rem,env(safe-area-inset-bottom))]",
    "max-sm:transition-transform max-sm:data-ending-style:translate-y-full max-sm:data-ending-style:scale-100 max-sm:data-ending-style:opacity-100 max-sm:data-starting-style:translate-y-full max-sm:data-starting-style:scale-100 max-sm:data-starting-style:opacity-100",
  ].join(" "),
};

/**
 * What opens: beside the trigger, or on a phone as a sheet from the bottom. Without children it holds
 * the search and all models. With children, a ModelPickerSearch has to be among them.
 */
export const ModelPickerContent = forwardRef<HTMLDivElement, ModelPickerContentProps>(
  function ModelPickerContent(
    {
      className,
      side,
      sideOffset = 6,
      align = "start",
      alignOffset,
      collisionPadding,
      container,
      children = (
        <>
          <ModelPickerSearch />
          <ModelPickerList />
        </>
      ),
      ...props
    },
    ref,
  ) {
    const { labels } = usePicker("ModelPickerContent");
    const { ref: keyboard } = useKeyboardInset();
    return (
      <BaseCombobox.Portal container={container} className={useThemeScope()}>
        <BaseCombobox.Backdrop
          data-slot="model-picker-backdrop"
          className={cn(dialogClasses.backdrop, "sm:hidden")}
        />
        <BaseCombobox.Positioner
          ref={keyboard}
          data-slot="model-picker-positioner"
          className={cn(popupClasses.positioner, contentClasses.positioner)}
          {...{ side, sideOffset, align, alignOffset, collisionPadding }}
        >
          <BaseCombobox.Popup
            ref={ref}
            // The name by which ComboboxSearch finds it.
            data-slot="combobox-content"
            aria-label={labels.title}
            className={mergeClassName(cn(popupClasses.surface, contentClasses.popup), className)}
            {...props}
          >
            {children}
          </BaseCombobox.Popup>
        </BaseCombobox.Positioner>
      </BaseCombobox.Portal>
    );
  },
);

export type ModelPickerSearchProps = ComboboxSearchProps;

/**
 * The search, and what the arrow keys work through. With few models it is there and can't be seen: the
 * keys do the same, and no phone opens its keyboard.
 */
export const ModelPickerSearch = forwardRef<HTMLInputElement, ModelPickerSearchProps>(
  function ModelPickerSearch({ className, ...props }, ref) {
    const { showSearch, labels } = usePicker("ModelPickerSearch");
    return (
      <ComboboxSearch
        ref={ref}
        aria-label={labels.search}
        placeholder={labels.search}
        resultsLabel={labels.results}
        inputMode={showSearch ? undefined : "none"}
        className={cn(
          !showSearch &&
            "absolute -m-px h-px w-px overflow-hidden border-0 p-0 [clip-path:inset(50%)] pointer-coarse:h-px",
          className,
        )}
        {...props}
      />
    );
  },
);

/** Models that stand together. */
export interface ModelPickerModelGroup {
  /** Its heading, if it has one. */
  label: string | undefined;
  models: readonly ModelPickerModel[];
}

export interface ModelPickerListOwnProps {
  /** Draws a group of those that match. Default a ModelPickerGroup. */
  children?: ((group: ModelPickerModelGroup) => ReactNode) | undefined;
}

export type ModelPickerListProps = ModelPickerListOwnProps &
  Omit<ComboboxListProps, keyof ModelPickerListOwnProps>;

/** The models, under their headings. */
export const ModelPickerList = forwardRef<HTMLDivElement, ModelPickerListProps>(
  function ModelPickerList(
    { children = (group) => <ModelPickerGroup group={group} />, className, ...props },
    ref,
  ) {
    const { models, find, loading, labels } = usePicker("ModelPickerList");
    const waits = loading && models.length === 0;
    return (
      <>
        <BaseCombobox.Value>
          {(id: string | null) =>
            id !== null &&
            !find(id) &&
            !loading && (
              <InlineMessage
                tone="warning"
                data-slot="model-picker-withdrawn"
                className="wrap-anywhere mx-2 my-1.5"
              >
                {labels.withdrawn(id)}
              </InlineMessage>
            )
          }
        </BaseCombobox.Value>
        {waits && (
          <div data-slot="model-picker-loading" role="status" className="relative">
            <span data-slot="model-picker-loading-text" className="sr-only">
              {labels.loading}
            </span>
            {["w-24", "w-32", "w-20"].map((width) => (
              <div
                key={width}
                data-slot="model-picker-loading-row"
                className="flex items-center gap-2.5 p-2"
              >
                <Skeleton className="size-6 shrink-0" />
                <div data-slot="model-picker-loading-lines" className="flex flex-1 flex-col gap-2">
                  <Skeleton className={cn("h-3", width)} />
                  <Skeleton className="h-2.5 w-4/5" />
                </div>
              </div>
            ))}
          </div>
        )}
        <ComboboxEmpty className="px-3 py-6 text-center">
          {waits ? null : models.length > 0 ? labels.noResults : labels.empty}
        </ComboboxEmpty>
        <ComboboxList
          ref={ref}
          aria-label={labels.title}
          className={mergeClassName("scroll-py-1", className)}
          {...props}
        >
          {({ label, items }: IdGroup) => (
            <Fragment key={label ?? ""}>
              {children({ label, models: items.flatMap((id) => find(id) ?? []) })}
            </Fragment>
          )}
        </ComboboxList>
      </>
    );
  },
);

export interface ModelPickerGroupOwnProps {
  /** What the function in ModelPickerList is given. */
  group: ModelPickerModelGroup;
  /** Draws a model. Default a ModelPickerItem. */
  children?: ((model: ModelPickerModel) => ReactNode) | undefined;
}

export type ModelPickerGroupProps = ModelPickerGroupOwnProps &
  Omit<ComboboxGroupProps, keyof ModelPickerGroupOwnProps | "items">;

/** A heading with its models. */
export const ModelPickerGroup = forwardRef<HTMLDivElement, ModelPickerGroupProps>(
  function ModelPickerGroup(
    { group, children = (model) => <ModelPickerItem model={model} />, ...props },
    ref,
  ) {
    return (
      <ComboboxGroup ref={ref} {...props}>
        {group.label !== undefined && <ComboboxGroupLabel>{group.label}</ComboboxGroupLabel>}
        {group.models.map((model) => (
          <Fragment key={model.id}>{children(model)}</Fragment>
        ))}
      </ComboboxGroup>
    );
  },
);

export interface ModelPickerItemOwnProps {
  /** The model it stands for. */
  model: ModelPickerModel;
  /** What stands below its description. */
  children?: ReactNode | undefined;
}

export type ModelPickerItemProps = ModelPickerItemOwnProps &
  Omit<ComboboxItemProps, keyof ModelPickerItemOwnProps | "value" | "disabled">;

/** One model: its mark, name and tags, and below them what it is good at or why it can't be chosen. */
export const ModelPickerItem = forwardRef<HTMLDivElement, ModelPickerItemProps>(
  function ModelPickerItem({ model, className, children, ...props }, ref) {
    const { labels, locale } = usePicker("ModelPickerItem");
    const id = useId();
    const { name, mark, tags = [], description, disabled = false, disabledReason } = model;
    const reason = disabled ? disabledReason : undefined;
    const details = [
      ...tags,
      ...(model.contextSize === undefined
        ? []
        : [labels.context(formatTokens(model.contextSize, { locale }))]),
    ];
    return (
      <ComboboxItem
        ref={ref}
        value={model.id}
        disabled={disabled}
        aria-labelledby={`${id}-name`}
        aria-describedby={
          cn(details.length > 0 && `${id}-tags`, (description || reason) && `${id}-about`) ||
          undefined
        }
        className={mergeClassName(
          // Its reason has to be readable, so only the mark and the name step back.
          "items-start gap-2.5 py-2 data-disabled:opacity-100 max-sm:py-2.5",
          className,
        )}
        {...props}
      >
        <ModelMark name={name} size="sm" className={cn(disabled && "opacity-50")}>
          {mark}
        </ModelMark>
        <span data-slot="model-picker-text" className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            data-slot="model-picker-heading"
            className="flex flex-wrap items-center gap-x-2 gap-y-1"
          >
            <span
              id={`${id}-name`}
              data-slot="model-picker-item-name"
              className={cn("font-medium", disabled && "text-muted-foreground")}
            >
              {name}
            </span>
            <span
              id={`${id}-tags`}
              data-slot="model-picker-tags"
              className="flex flex-wrap items-center gap-1 empty:hidden"
            >
              {details.map((tag, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: two tags may say the same
                <Fragment key={i}>
                  {i > 0 && " "}
                  <Badge
                    variant="outline"
                    className="px-1.5 py-0 font-normal text-[0.6875rem] text-muted-foreground"
                  >
                    {tag}
                  </Badge>
                </Fragment>
              ))}
            </span>
          </span>
          <span
            id={`${id}-about`}
            data-slot="model-picker-about"
            className="flex flex-col gap-0.5 text-muted-foreground text-xs/relaxed empty:hidden"
          >
            {description && <span data-slot="model-picker-description">{description}</span>}
            {description && reason && " "}
            {reason && (
              <span data-slot="model-picker-reason" className="flex items-center gap-1">
                <LockIcon aria-hidden="true" className="size-3 shrink-0" />
                {reason}
              </span>
            )}
          </span>
          {children}
        </span>
      </ComboboxItem>
    );
  },
);

export interface ModelPickerLevel {
  value: string;
  label: string;
  /** What it means, in a line. That of the chosen one shows below the row. */
  description?: string | undefined;
}

export interface ModelPickerEffortOwnProps {
  /**
   * How hard a model can think, the least first, or a function that says so for each. The row goes
   * where there are none.
   */
  levels:
    | readonly ModelPickerLevel[]
    | ((model: ModelPickerModel) => readonly ModelPickerLevel[] | undefined);
  /** The chosen level, when you keep it yourself. */
  value?: string | undefined;
  defaultValue?: string | undefined;
  /** Called when somebody chooses. The list stays open. */
  onValueChange?: ((value: string) => void) | undefined;
  /** The name of the row. Default `"Effort"`. */
  label?: string | undefined;
}

export type ModelPickerEffortProps = ModelPickerEffortOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof ModelPickerEffortOwnProps | "children" | "onChange">;

/** How hard the model should think: a row at the end, below the list. */
export const ModelPickerEffort = forwardRef<HTMLDivElement, ModelPickerEffortProps>(
  function ModelPickerEffort(
    {
      levels: ownLevels,
      value,
      defaultValue,
      onValueChange,
      label = "Effort",
      className,
      ...props
    },
    ref,
  ) {
    const { find, effort, setEffort } = usePicker("ModelPickerEffort");
    const id = useId();
    return (
      <BaseCombobox.Value>
        {(chosen: string | null) => {
          const model = find(chosen);
          const levels = typeof ownLevels === "function" ? model && ownLevels(model) : ownLevels;
          if (!levels?.length) return null;
          const level =
            value ??
            [effort, defaultValue].find((one) => levels.some((known) => known.value === one));
          return (
            <ComboboxFooter
              ref={ref}
              className={cn("group/effort flex flex-col gap-1.5 px-3 pt-2.5 pb-3", className)}
              {...props}
            >
              <span
                id={`${id}-label`}
                data-slot="model-picker-effort-label"
                className="font-medium text-muted-foreground text-xs"
              >
                {label}
              </span>
              <Levels
                aria-labelledby={`${id}-label`}
                size="sm"
                fullWidth
                value={level ?? ""}
                onValueChange={(next) => {
                  setEffort(next);
                  onValueChange?.(next);
                }}
              >
                {levels.map(({ value, label, description }) => (
                  <SegmentedControlItem
                    key={value}
                    value={value}
                    aria-describedby={description && `${id}-${value}`}
                    className="px-1.5"
                  >
                    {label}
                  </SegmentedControlItem>
                ))}
              </Levels>
              {levels.map(
                ({ value, description }) =>
                  description && (
                    <span
                      key={value}
                      id={`${id}-${value}`}
                      data-slot="model-picker-effort-description"
                      hidden={value !== level}
                      className="text-muted-foreground text-xs/relaxed"
                    >
                      {description}
                    </span>
                  ),
              )}
            </ComboboxFooter>
          );
        }}
      </BaseCombobox.Value>
    );
  },
);

const Levels = SegmentedControl as (
  props: SegmentedControlProps<string> & RefAttributes<HTMLDivElement>,
) => ReactElement;
