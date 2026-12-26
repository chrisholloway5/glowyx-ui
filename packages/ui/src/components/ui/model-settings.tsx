"use client";

import { cn } from "cn";
import { XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { Button, type ButtonProps } from "./button.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { IconButton } from "./icon-button.js";
import { Input } from "./input.js";
import { NumberField, type NumberFieldProps } from "./number-field.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Slider } from "./slider.js";
import { Switch } from "./switch.js";
import { TagGroup } from "./tag.js";

type Size = "sm" | "md";

interface SettingBase {
  /** Its name in the value, as the model's API calls it: `"temperature"`. */
  id: string;
  /** What people read. */
  label: string;
  /** What it does, in a sentence. It stands below the control. */
  description?: ReactNode | undefined;
  /** Why it can't be set now. The setting is shown with this reason, and isn't in the value. */
  unavailable?: ReactNode | undefined;
  /** The id of a setting that can't go together with this one, or several. It holds both ways. */
  excludes?: string | readonly string[] | undefined;
}

export interface ModelRangeSetting extends SettingBase {
  /** A slider and a number field that agree. */
  type: "range";
  min: number;
  max: number;
  /** Default `1`. */
  step?: number | undefined;
  /** What the model takes when nothing is set. It is shown, and never in the value. */
  default?: number | undefined;
}

export interface ModelNumberSetting extends SettingBase {
  type: "number";
  min?: number | undefined;
  max?: number | undefined;
  /** How far its buttons and arrow keys go. Whatever lies between can be typed. Default `1`. */
  step?: number | undefined;
  default?: number | undefined;
}

export interface ModelSwitchSetting extends SettingBase {
  type: "switch";
  default?: boolean | undefined;
}

export interface ModelChoiceSetting extends SettingBase {
  type: "choice";
  options: readonly { value: string; label: string }[];
  default?: string | undefined;
}

export interface ModelWordsSetting extends SettingBase {
  /** A list of words, such as those that end an answer. */
  type: "words";
  /** How many there can be. */
  max?: number | undefined;
  default?: readonly string[] | undefined;
}

/** One setting of a model, as data. */
export type ModelSettingEntry =
  | ModelRangeSetting
  | ModelNumberSetting
  | ModelSwitchSetting
  | ModelChoiceSetting
  | ModelWordsSetting;

/** Only what was set, by the ids of the settings: a number, a boolean, a string or a list of strings. */
export type ModelSettingsValue = Readonly<Record<string, unknown>>;

export interface ModelSettingsChangeDetails {
  /**
   * Somebody `"set"` one, took one or all back (`"reset"`), or the value and the `settings` that you
   * passed don't fit together.
   */
  reason: "set" | "reset" | "settings";
}

/** Every word the settings write or say. */
export interface ModelSettingsLabels {
  /** Beside a setting nobody has touched. Default `"Default"`. */
  default: string;
  /** What a slider says then. Default `"Default, 1"`. */
  defaultValue: (value: string) => string;
  /** The name of the cross. Default `"Set Temperature back to default"`. */
  reset: (label: string) => string;
  /** Default `"Reset all"`. */
  resetAll: string;
  /** Shown and said when a value is outside the limits. Default `"1.8 is outside the limits, so 1 is used"`. */
  held: (value: { label: string; value: string; used: string }) => string;
  /** Shown and said when a setting was cleared by another. Default `"Top P is back at its default: it can't go together with Temperature"`. */
  cleared: (setting: { label: string; by: string }) => string;
  /** In the box for words. Default `"Type and press Enter"`. */
  addWord: string;
  /** There when no more fit. Default `"4 are the most"`. */
  wordsFull: (max: number) => string;
  /** The name of a word's cross. Default `"Remove END"`. */
  removeWord: (word: string) => string;
  /** Said when it has gone. Default `"END removed"`. */
  removedWord: (word: string) => string;
}

const defaultLabels: ModelSettingsLabels = {
  default: "Default",
  defaultValue: (value) => `Default, ${value}`,
  reset: (label) => `Set ${label} back to default`,
  resetAll: "Reset all",
  held: ({ value, used }) => `${value} is outside the limits, so ${used} is used`,
  cleared: ({ label, by }) => `${label} is back at its default: it can't go together with ${by}`,
  addWord: "Type and press Enter",
  wordsFull: (max) => `${max} are the most`,
  removeWord: (word) => `Remove ${word}`,
  removedWord: (word) => `${word} removed`,
};

// ---- Values.

const clamp = (value: number, min = Number.NEGATIVE_INFINITY, max = Number.POSITIVE_INFINITY) =>
  Math.min(max, Math.max(min, value));

const decimalsOf = (value: number) => {
  const [digits = "", power = "0"] = String(value).split("e");
  return Math.max(0, (digits.split(".")[1]?.length ?? 0) - Number(power));
};

/** The nearest step, counted from the smallest value: 0.55 with steps of 0.1 is 0.6. */
function snap(
  value: number,
  { min = 0, max, step }: Pick<ModelNumberSetting, "min" | "max" | "step">,
) {
  if (!step) return value;
  // A little more, as 1.15 / 0.1 is 11.499999999999998.
  const steps = Math.round((value - min) / step + 1e-9);
  const digits = Math.min(20, Math.max(decimalsOf(step), decimalsOf(min)));
  return clamp(Number((min + steps * step).toFixed(digits)), min, max);
}

/** What becomes of a typed number. A range goes to a step, a plain one only loses decimals it can't have. */
function settled(setting: ModelRangeSetting | ModelNumberSetting, value: number) {
  const { type, min, max, step = 1, default: usual = 0 } = setting;
  const held = clamp(value, min, max);
  if (type === "range") return snap(held, setting);
  const digits = Math.min(20, Math.max(...[step, min ?? 0, usual].map(decimalsOf)));
  return clamp(Number(held.toFixed(digits)), min, max);
}

const isList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.every((word) => typeof word === "string");

/** What a setting makes of a value: the value, the nearest it allows, or nothing if it can't be one. */
function allowed(setting: ModelSettingEntry, value: unknown): unknown {
  switch (setting.type) {
    case "range":
    case "number":
      return typeof value === "number" && Number.isFinite(value)
        ? clamp(value, setting.min, setting.max)
        : undefined;
    case "switch":
      return typeof value === "boolean" ? value : undefined;
    case "choice":
      return setting.options.some((option) => option.value === value) ? value : undefined;
    case "words":
      return isList(value) ? value.slice(0, setting.max) : undefined;
  }
}

/** A `null` or an empty text gives no reason, and so takes nothing away. */
const isUnavailable = ({ unavailable }: ModelSettingEntry) =>
  unavailable != null && unavailable !== false && unavailable !== "";

const defaultLabelOf = ({ options, default: usual }: ModelChoiceSetting) =>
  options.find(({ value }) => value === usual)?.label;

const idsOf = (excludes: SettingBase["excludes"]): readonly string[] =>
  typeof excludes === "string" ? [excludes] : (excludes ?? []);

/** Whether two settings can't go together. It is enough that one of them says so. */
const isEitherOr = (a: ModelSettingEntry, b: ModelSettingEntry) =>
  a.id !== b.id && (idsOf(a.excludes).includes(b.id) || idsOf(b.excludes).includes(a.id));

/** The setting that keeps this one out of the value. */
const holderOf = (
  setting: ModelSettingEntry,
  settings: readonly ModelSettingEntry[],
  value: ModelSettingsValue,
) => settings.find((other) => other.id in value && isEitherOr(other, setting));

/** What the model makes of what was set for one setting: nothing for one that isn't available. */
const usable = (setting: ModelSettingEntry, all: ModelSettingsValue) =>
  isUnavailable(setting) ? undefined : allowed(setting, all[setting.id]);

/** What is sent: only what was set, only what the model has, and only as much as it allows. */
function valueFor(settings: readonly ModelSettingEntry[], all: ModelSettingsValue) {
  const value: Record<string, unknown> = {};
  for (const setting of settings) {
    const own = usable(setting, all);
    // Two that were set for other models can meet here. The first in the order counts.
    if (own !== undefined && !holderOf(setting, settings, value)) value[setting.id] = own;
  }
  return value;
}

/** Those that would be in the value if another weren't, each with that other. */
const waitingIn = (
  settings: readonly ModelSettingEntry[],
  all: ModelSettingsValue,
  value: ModelSettingsValue,
) =>
  settings.flatMap((setting) => {
    if (setting.id in value || usable(setting, all) === undefined) return [];
    const by = holderOf(setting, settings, value);
    return by ? [{ setting, by }] : [];
  });

/**
 * Everything but one setting, and but what waited behind it: nothing comes up again that nobody has
 * asked for.
 */
function without(id: string, settings: readonly ModelSettingEntry[], all: ModelSettingsValue) {
  const rest: Record<string, unknown> = { ...all };
  delete rest[id];
  for (const { setting, by } of waitingIn(settings, all, valueFor(settings, all))) {
    if (by.id === id) delete rest[setting.id];
  }
  return rest;
}

const same = (a: unknown, b: unknown): boolean =>
  Object.is(a, b) ||
  (isList(a) && isList(b) && a.length === b.length && a.every((word, i) => word === b[i]));

function sameValues(a: ModelSettingsValue, b: ModelSettingsValue) {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((id) => id in b && same(a[id], b[id]));
}

/** Everything that was ever set, also what the present model doesn't have or allow. */
interface Memory {
  /** The value of the owner that it has taken in. */
  given: ModelSettingsValue | undefined;
  all: ModelSettingsValue;
}

/** Takes in what the owner has changed, and keeps what is only missing because the model lacks it. */
function takeIn(
  { given, all }: Memory,
  value: ModelSettingsValue,
  settings: readonly ModelSettingEntry[],
): Memory {
  const shown = valueFor(settings, all);
  let next: Record<string, unknown> = { ...all };
  // Only what was shown can have been taken out by them.
  for (const id of Object.keys(shown)) {
    if (given && id in given && !(id in value)) next = without(id, settings, next);
  }
  for (const [id, own] of Object.entries(value)) if (!same(own, shown[id])) next[id] = own;
  return { given: value, all: next };
}

// ---- What the parts share.

interface SettingsState {
  settings: readonly ModelSettingEntry[];
  /** What is sent. */
  value: ModelSettingsValue;
  /** What was set, before the limits. */
  all: ModelSettingsValue;
  /** Which setting has cleared which. */
  cleared: Readonly<Record<string, string>>;
  set: (setting: ModelSettingEntry, value: unknown) => void;
  /** Without an id: all. */
  reset: (id?: string) => void;
  disabled: boolean;
  size: Size;
  labels: ModelSettingsLabels;
  locale: Intl.LocalesArgument;
}

const SettingsContext = createContext<SettingsState | null>(null);

function useSettings(name: string): SettingsState {
  const state = useContext(SettingsContext);
  if (!state) throw new Error(`Glowyx UI: ${name} must be used inside ModelSettings.`);
  return state;
}

const write = (value: number, locale: Intl.LocalesArgument) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 20 }).format(value);

export interface ModelSettingsOwnProps {
  /** What the model can be told, in the order in which it is shown. */
  settings: readonly ModelSettingEntry[];
  /** Only what was set, when you keep it yourself. What nobody has touched isn't in it. */
  value?: ModelSettingsValue | undefined;
  /** Default `{}`: everything at its default. */
  defaultValue?: ModelSettingsValue | undefined;
  /** Called with what to send: also when your `value` and the `settings` don't fit together. */
  onValueChange?:
    | ((value: Record<string, unknown>, details: ModelSettingsChangeDetails) => void)
    | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The height of the controls and the text: 32 or 40px. Default `"md"`. */
  size?: Size | undefined;
  /** One below the other, or in two columns where there is room for them. Default `"list"`. */
  layout?: "list" | "grid" | undefined;
  /** The name of the group, for screen readers. Default `"Model settings"`. */
  label?: string | undefined;
  /** The other words, for another language. */
  labels?: Partial<ModelSettingsLabels> | undefined;
  /** How numbers are written. Default the visitor's own. */
  locale?: Intl.LocalesArgument | undefined;
  /**
   * An arrangement of your own, from ModelSetting and ModelSettingsReset. Without it, all settings are
   * drawn, and the button that takes them back.
   */
  children?: ReactNode | undefined;
}

export type ModelSettingsProps = Omit<PartProps<"div">, keyof ModelSettingsOwnProps> &
  ModelSettingsOwnProps;

/**
 * The settings of a language model. It tells what somebody has set from what is at its default: only the
 * first is in the value, and is sent.
 */
export const ModelSettings = forwardRef<HTMLElement, ModelSettingsProps>(function ModelSettings(
  {
    settings,
    value: valueProp,
    defaultValue = {},
    onValueChange,
    disabled = false,
    size = "md",
    layout = "list",
    label = "Model settings",
    labels: ownLabels,
    locale: ownLocale,
    children,
    ...props
  },
  ref,
) {
  const labels = { ...defaultLabels, ...ownLabels };
  const locale = useFormatLocale(ownLocale);
  const { announce, region } = useAnnounce();

  const [memory, setMemory] = useState<Memory>(() => ({
    given: valueProp,
    all: valueProp ?? defaultValue,
  }));
  let { all } = memory;
  if (valueProp !== undefined && valueProp !== memory.given) {
    const next = takeIn(memory, valueProp, settings);
    ({ all } = next);
    setMemory(next);
  }
  const value = valueFor(settings, all);
  const [cleared, setCleared] = useState<Readonly<Record<string, string>>>({});

  /** What the owner knows of. */
  const told = useRef<ModelSettingsValue>(defaultValue);
  const change = (next: ModelSettingsValue, reason: ModelSettingsChangeDetails["reason"]) => {
    const sent = valueFor(settings, next);
    if (valueProp === undefined) setMemory({ given: undefined, all: next });
    told.current = sent;
    onValueChange?.(sent, { reason });
  };

  const nameOf = (id: string) => settings.find((setting) => setting.id === id)?.label ?? id;
  const waiting = waitingIn(settings, all, value);

  const set = (setting: ModelSettingEntry, own: unknown) => {
    if (same(value[setting.id], own)) return;
    const next = { ...all, [setting.id]: own };
    const others = settings.filter((other) => other.id in value && isEitherOr(other, setting));
    for (const { id } of others) delete next[id];
    if (others.length > 0) {
      setCleared((last) => ({
        ...last,
        ...Object.fromEntries(others.map(({ id }) => [id, setting.id])),
      }));
      announce(others.map(({ label }) => labels.cleared({ label, by: setting.label })).join(". "));
    }
    change(next, "set");
  };

  const reset = (id?: string) => {
    if (id === undefined) {
      setCleared({});
      // Also what waits for another model. The owner's own value goes when they say so.
      if (valueProp !== undefined) setMemory({ given: valueProp, all: value });
      change({}, "reset");
      return;
    }
    change(without(id, settings, all), "reset");
  };

  // Another model has other settings and limits. What is shown and what is sent stay the same thing.
  const limits = JSON.stringify(
    settings.map((setting) => [
      setting.id,
      setting.type,
      isUnavailable(setting),
      "min" in setting && setting.min,
      "max" in setting && setting.max,
      setting.type === "choice" && setting.options.map((option) => option.value),
      idsOf(setting.excludes),
    ]),
  );
  const seen = useRef<string | undefined>(undefined);
  /** What an owner was told doesn't fit. One that keeps it all the same is told once. */
  const refused = useRef<string | undefined>(undefined);
  const settle = useStableCallback(() => {
    const isFirst = seen.current === undefined;
    const isOther = seen.current !== limits;
    seen.current = limits;
    const own = valueProp ?? told.current;
    // What no setting speaks of is taken out with the settings, and else is the owner's.
    const fits = isOther
      ? sameValues(own, value)
      : settings.every(({ id }) => same(own[id], value[id]));
    const asked = JSON.stringify(settings.map(({ id }) => own[id] ?? null));
    if (!fits && (isOther || refused.current !== asked)) {
      told.current = value;
      onValueChange?.(value, { reason: "settings" });
    }
    refused.current = fits ? undefined : asked;
    if (isFirst || !isOther) return;
    const news = [
      ...settings.flatMap((setting) => heldText(setting, { value, all, labels, locale }) ?? []),
      ...waiting.map(({ setting: { label }, by }) => labels.cleared({ label, by: by.label })),
    ];
    if (news.length > 0) announce(news.join(". "));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: it runs when the limits or the owner's value change
  useEffect(() => settle(), [limits, valueProp, settle]);

  // A note goes with its reason: when the setting is set again, or the one that cleared it isn't.
  const notes = Object.fromEntries([
    ...Object.entries(cleared).flatMap(([id, by]) =>
      by in value && !(id in value) ? [[id, nameOf(by)]] : [],
    ),
    ...waiting.map(({ setting, by }) => [setting.id, by.label]),
  ]);

  return usePart(
    "div",
    "model-settings",
    "@container/model-settings relative w-full min-w-0",
    {
      ...props,
      children: (
        <SettingsContext.Provider
          value={{
            settings,
            value,
            all,
            cleared: notes,
            set,
            reset,
            disabled,
            size,
            labels,
            locale,
          }}
        >
          <div
            data-slot="model-settings-body"
            className={cn(
              "grid min-w-0 grid-cols-1",
              size === "sm"
                ? "gap-(--glowyx-model-settings-gap,--spacing(4))"
                : "gap-(--glowyx-model-settings-gap,--spacing(5))",
              layout === "grid" &&
                "@[30rem]/model-settings:grid-cols-2 @[30rem]/model-settings:gap-x-8",
            )}
          >
            {children ?? (
              <>
                {settings.map(({ id }) => (
                  <ModelSetting key={id} id={id} />
                ))}
                <ModelSettingsReset />
              </>
            )}
          </div>
          {region}
        </SettingsContext.Provider>
      ),
    },
    ref,
    {
      role: "group",
      "aria-label": label,
      "data-layout": layout,
      "data-size": size,
      "data-disabled": disabled ? "" : undefined,
    },
  );
});

function heldText(
  setting: ModelSettingEntry,
  { value, all, labels, locale }: Pick<SettingsState, "value" | "all" | "labels" | "locale">,
): string | undefined {
  const [was, used] = [all[setting.id], value[setting.id]];
  if (typeof was !== "number" || typeof used !== "number" || was === used) return undefined;
  return labels.held({
    label: setting.label,
    value: write(was, locale),
    used: write(used, locale),
  });
}

// ---- One setting.

export interface ModelSettingOwnProps {
  /** Which of the `settings`. One that the model doesn't have draws nothing. */
  id: string;
}

export type ModelSettingProps = Omit<PartProps<"div">, "id" | "children" | "render"> &
  ModelSettingOwnProps;

/** One setting, for an order or a grouping of your own inside ModelSettings. */
export const ModelSetting = forwardRef<HTMLDivElement, ModelSettingProps>(function ModelSetting(
  { id, className, ...props },
  ref,
) {
  const state = useSettings("ModelSetting");
  const { value, cleared, disabled, size, labels, reset } = state;
  const ownId = useId();
  const control = useRef<HTMLDivElement>(null);
  const setting = state.settings.find((one) => one.id === id);
  if (!setting) return null;

  const { label, description, type } = setting;
  const isSet = id in value;
  const unavailable = isUnavailable(setting);
  const off = disabled || unavailable;
  const by = cleared[id];
  const note =
    heldText(setting, state) ?? (by === undefined ? undefined : labels.cleared({ label, by }));
  const small = size === "sm" ? "text-xs" : "text-[0.8125rem]";
  const common = {
    setting: setting as never,
    disabled: off,
    labelId: `${ownId}-label`,
  };

  const takeBack = ({ detail }: MouseEvent) => {
    // The cross goes, and the focus with it. After a tap it isn't given to a box one types in, or a
    // phone would open its keyboard.
    const controls = [
      ...(control.current?.querySelectorAll<HTMLElement>("input:not([type=hidden]),button") ?? []),
    ].filter((element) => element.tabIndex >= 0 && element.dataset.slot !== "model-setting-reset");
    const isTyped = (element: HTMLElement) => element.matches("input:not([type=range])");
    const next = controls.find((element) => !isTyped(element)) ?? (detail === 0 && controls[0]);
    if (next) next.focus();
    reset(id);
  };

  return (
    <Field
      ref={ref}
      {...props}
      data-slot="model-setting"
      data-type={type}
      data-state={unavailable ? "unavailable" : isSet ? "set" : "default"}
      disabled={off}
      className={cn("min-w-0 gap-1", className)}
    >
      <div ref={control} data-slot="model-setting-control" className="flex min-w-0 flex-col gap-1">
        <div
          data-slot="model-setting-row"
          className={cn("flex min-w-0 items-center gap-2", size === "sm" ? "min-h-8" : "min-h-10")}
        >
          <FieldLabel
            id={common.labelId}
            // A press on the name of a choice must not open its list.
            {...(type === "choice" && { nativeLabel: false, render: <div /> })}
            className={cn(
              "wrap-anywhere min-w-0 flex-1",
              size === "sm" ? "text-[0.8125rem]" : "text-sm",
              !isSet && "text-muted-foreground",
            )}
          >
            {label}
          </FieldLabel>
          {isSet ? (
            <IconButton
              data-slot="model-setting-reset"
              size="xs"
              label={labels.reset(label)}
              disabled={off}
              className="text-muted-foreground"
              onClick={takeBack}
            >
              <XIcon />
            </IconButton>
          ) : (
            !unavailable &&
            // A choice whose default isn't known says the word itself.
            !(type === "choice" && defaultLabelOf(setting) === undefined) && (
              <FieldDescription
                render={<span />}
                data-slot="model-setting-default"
                className={cn("shrink-0", small)}
              >
                {labels.default}
              </FieldDescription>
            )
          )}
          {type === "range" && <Amount {...common} />}
          {type === "number" && <Amount {...common} />}
          {type === "switch" && <OnOff {...common} />}
          {type === "choice" && <Choice {...common} />}
        </div>
        {type === "range" && <Range {...common} />}
        {type === "words" && <Words {...common} />}
      </div>
      {description != null && <FieldDescription className={small}>{description}</FieldDescription>}
      {unavailable && (
        <FieldDescription
          data-slot="model-setting-unavailable"
          className={cn(small, "text-foreground")}
        >
          {setting.unavailable}
        </FieldDescription>
      )}
      {note && (
        <FieldDescription
          data-slot="model-setting-note"
          className={cn(small, "text-foreground")}
          suppressHydrationWarning
        >
          {note}
        </FieldDescription>
      )}
    </Field>
  );
});

interface ControlProps<Setting extends ModelSettingEntry> {
  setting: Setting;
  disabled: boolean;
  labelId: string;
}

/** The number, of a range and of a plain number. */
function Amount({ setting, disabled }: ControlProps<ModelRangeSetting | ModelNumberSetting>) {
  const { value, set, reset, size, locale } = useSettings("ModelSetting");
  const { id, type, min, max, step, default: usual } = setting;
  const own = value[id] as number | undefined;
  const isRange = type === "range";
  const digits = Math.min(20, Math.max(3, decimalsOf(step ?? 1), decimalsOf(usual ?? 0)));

  const onValueChange: NumberFieldProps["onValueChange"] = (next, details) => {
    if (next === null) {
      if (own !== undefined) reset(id);
      return;
    }
    const { event } = details;
    const key = event instanceof KeyboardEvent ? event.key : undefined;
    const steps = details.reason !== "input-change" && details.reason !== "input-blur";
    // The first step goes on from the default. The empty box would begin at 0.
    if (own === undefined && usual !== undefined && steps && key !== "Home" && key !== "End") {
      const by = details.reason === "decrement-press" || key === "ArrowDown" ? -1 : 1;
      set(setting, settled(setting, usual + by * (step ?? 1)));
      return;
    }
    set(setting, clamp(next, min, max));
  };
  return (
    <NumberField
      value={own ?? null}
      onValueChange={onValueChange}
      // Only once it is typed, or the text would change under the hand.
      onValueCommitted={(next) => {
        if (next === null) return;
        const near = settled(setting, next);
        if (near !== next) set(setting, near);
      }}
      min={min}
      max={max}
      step={step ?? 1}
      locale={locale}
      format={{ maximumFractionDigits: digits }}
      placeholder={usual === undefined ? undefined : write(usual, locale)}
      disabled={disabled}
      size={size === "sm" ? "sm" : "md"}
      className={cn(
        "shrink-0",
        isRange
          ? // The slider beside it goes in steps.
            "[&_[data-slot=number-field-decrement]]:hidden [&_[data-slot=number-field-increment]]:hidden"
          : "w-32",
        isRange && (write(max ?? 0, locale).length > 6 ? "w-24" : "w-16"),
      )}
    />
  );
}

function Range({ setting, disabled, labelId }: ControlProps<ModelRangeSetting>) {
  const { value, set, labels, locale } = useSettings("ModelSetting");
  const { id, min, max, step = 1, default: usual } = setting;
  const own = value[id] as number | undefined;
  const input = useRef<HTMLInputElement>(null);
  // Slider has no prop for what its thumb says, and leaves the attribute alone.
  const said =
    own !== undefined
      ? write(own, locale)
      : usual === undefined
        ? labels.default
        : labels.defaultValue(write(usual, locale));
  useIsomorphicLayoutEffect(() => {
    input.current?.setAttribute("aria-valuetext", said);
  });
  const part = usual === undefined ? undefined : (clamp(usual, min, max) - min) / (max - min || 1);
  return (
    // A Field of its own: the label belongs to the number. The description is there for both.
    <Field data-slot="model-setting-slider" disabled={disabled} className="relative block pb-1">
      <Slider
        value={own ?? usual ?? min}
        onValueChange={(next) => set(setting, snap(next, setting))}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        inputRef={input}
        aria-labelledby={labelId}
        className={cn(
          own === undefined &&
            "[&_[data-slot=slider-range]]:bg-muted-foreground/40 [&_[data-slot=slider-thumb]]:border-muted-foreground",
        )}
      />
      {part !== undefined && (
        <span
          aria-hidden="true"
          data-slot="model-setting-tick"
          className="pointer-events-none absolute bottom-0 h-1.5 w-0.5 rounded-full bg-muted-foreground forced-colors:bg-[CanvasText]"
          // The middle of the thumb, 20px wide, which stays within the track.
          style={{ insetInlineStart: `calc(0.625rem - 1px + ${part} * (100% - 1.25rem))` }}
        />
      )}
    </Field>
  );
}

function OnOff({ setting, disabled }: ControlProps<ModelSwitchSetting>) {
  const { value, set } = useSettings("ModelSetting");
  return (
    <Switch
      // On by default isn't what somebody has turned on.
      className={cn(!(setting.id in value) && "data-checked:bg-muted-foreground")}
      checked={(value[setting.id] as boolean | undefined) ?? setting.default ?? false}
      onCheckedChange={(next) => set(setting, next)}
      disabled={disabled}
    />
  );
}

function Choice({ setting, disabled, labelId }: ControlProps<ModelChoiceSetting>) {
  const { value, set, size, labels } = useSettings("ModelSetting");
  const { id, options } = setting;
  return (
    <Select
      items={options}
      value={(value[id] as string | undefined) ?? null}
      onValueChange={(next) => next !== null && set(setting, next)}
      disabled={disabled}
    >
      <SelectTrigger
        aria-labelledby={labelId}
        size={size === "sm" ? "sm" : "md"}
        className="w-40 max-w-1/2 shrink-0"
      >
        <SelectValue placeholder={defaultLabelOf(setting) ?? labels.default} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const escapes = { "\\": "\\\\", "\n": "\\n", "\r": "\\r", "\t": "\\t" } as const;
/** A line break ends many answers, and can't be seen: it is written `\n`. */
const show = (word: string) => word.replace(/[\\\n\r\t]/g, (sign) => escapes[sign as "\n"]);
const read = (text: string) =>
  text.replace(/\\([\\nrt])/g, (_, sign: string) =>
    sign === "n" ? "\n" : sign === "r" ? "\r" : sign === "t" ? "\t" : "\\",
  );

function Words({ setting, disabled }: ControlProps<ModelWordsSetting>) {
  const { value, set, reset, size, labels } = useSettings("ModelSetting");
  const { id, max = Number.POSITIVE_INFINITY, default: usual = [] } = setting;
  const words = (value[id] as readonly string[] | undefined) ?? usual;
  const [text, setText] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const full = words.length >= max;

  const change = (next: readonly string[]) => {
    // Without words of the model's own, none is the default again.
    if (next.length === 0 && usual.length === 0) reset(id);
    else set(setting, next);
  };
  const add = () => {
    const word = read(text);
    if (!word || full) return;
    setText("");
    if (!words.includes(word)) change([...words, word]);
  };
  return (
    <div data-slot="model-setting-words" className="min-w-0">
      <Input
        ref={input}
        size={size === "sm" ? "sm" : "md"}
        value={text}
        onValueChange={setText}
        // Not disabled: the one who has just typed the last word is still in it.
        readOnly={full}
        disabled={disabled}
        placeholder={full ? labels.wordsFull(max) : labels.addWord}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          // It adds the word, and doesn't send a form around it.
          event.preventDefault();
          add();
        }}
        onBlur={add}
      />
      <TagGroup
        label={setting.label}
        size={size === "sm" ? "sm" : "md"}
        empty={null}
        items={words.map((word) => ({ value: word, label: show(word), disabled }))}
        onRemove={(gone) => {
          const rest = words.filter((word) => word !== gone);
          if (rest.length === 0) (input as RefObject<HTMLInputElement>).current?.focus();
          change(rest);
        }}
        labels={{ remove: labels.removeWord, removed: labels.removedWord }}
        className="has-[ul]:mt-2 [&_[data-slot=tag-label]]:whitespace-pre [&_[data-slot=tag-label]]:font-mono"
      />
    </div>
  );
}

export type ModelSettingsResetProps = ButtonProps;

/** Sets everything back to its default. It is out of use while there is nothing to set back. */
export const ModelSettingsReset = forwardRef<HTMLElement, ModelSettingsResetProps>(
  function ModelSettingsReset({ children, disabled, onClick, className, ...props }, ref) {
    const { value, reset, labels, disabled: off } = useSettings("ModelSettingsReset");
    return (
      <Button
        ref={ref as ForwardedRef<HTMLElement>}
        data-slot="model-settings-reset"
        variant="outline"
        size="sm"
        {...props}
        disabled={disabled || off || Object.keys(value).length === 0}
        // Once pressed it has nothing to do, and keeps the focus.
        focusableWhenDisabled
        className={(state) =>
          cn(
            "col-span-full justify-self-start",
            typeof className === "function" ? className(state) : className,
          )
        }
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) reset();
        }}
      >
        {children ?? labels.resetAll}
      </Button>
    );
  },
);
