"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CheckIcon, CircleAlertIcon } from "lucide-react";
import {
  Children,
  createContext,
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { MoneyProvider, useMoney } from "../../hooks/use-money.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  type AddOnChoices,
  type AddOnFreeRule,
  type AddOnGroupRule,
  type AddOnOptionRule,
  type AddOnRules,
  type AddOnType,
  amountOf,
  choose,
  countOf,
  extraOf,
  freeOf,
  mostOf,
  offBy,
  onThePlate,
  withClosed,
  wrongGroups,
} from "../../lib/add-on-rules.js";
import { choiceClasses } from "../../lib/choice-styles.js";
import type { MoneyAmount } from "../../lib/money.js";
import { toneSurfaces } from "../../lib/tone-styles.js";
import { typeOf } from "../../lib/unwrap-element.js";
import { Checkbox } from "./checkbox.js";
import { FieldError, Fieldset, FieldsetLegend } from "./field.js";
import { FormValue } from "./form-value.js";
import { Image } from "./image.js";
import { ImagePlaceholder } from "./image-placeholder.js";
import { InlineMessage } from "./inline-message.js";
import { QuantityStepper, type QuantityStepperLabels } from "./quantity-stepper.js";
import { RadioGroup, RadioGroupItem } from "./radio-group.js";

type Layout = "rows" | "chips" | "cards";
type Size = "sm" | "md";

/** How many of each option are chosen, by group: `{ toppings: { olives: 1 } }`. */
export type AddOnPickerValue = AddOnChoices;

export interface AddOnPickerChangeDetails {
  /** Whether every group has what it asks for. */
  valid: boolean;
  /** What the choices add to the price, exact to the cent: `"3.50"`. */
  extra: string;
  event: Event;
}

export interface AddOnPickerActions {
  /**
   * Whether every group has what it asks for. If not, each one that lacks something says so, and the
   * focus goes to the first.
   */
  validate: () => boolean;
}

export interface AddOnPickerLabels {
  /** The rule of a group before anything is chosen. Default "Choose 2", "Choose 1 to 3", "Up to 5" or "Optional". */
  rule: (rule: { min: number; max: number | undefined }) => string;
  /** The same once something is. `of` is the least while that isn't reached, then the most. Default "2 of 5 chosen". */
  chosen: (chosen: { count: number; of: number | undefined }) => string;
  /** For a press on one more. Default "Up to 5: take one out first". */
  limit: (max: number) => string;
  /** For a press on one more of an option that has a `max` of its own. Default "No more than 2 of this". */
  optionLimit: (max: number) => string;
  /** What `validate` says. Default "Choose 2 more", or "Choose 2" while nothing is chosen. */
  missing: (missing: { missing: number; count: number }) => string;
  /** When there is more in the value than `max`. Default "Take 1 out". */
  tooMany: (count: number) => string;
  /** The rule of a group with `included`. Default "The 3 dearest are included" or "The first 3 are included". */
  includedRule: (rule: { included: number; freeRule: AddOnFreeRule }) => string;
  /** In place of the price of what is free. Default "Included". */
  included: string;
  /** When some of an option are free and others aren't. Default "2 included". */
  someIncluded: (count: number) => string;
  /** The row that takes an optional choice back. Default "None". */
  none: string;
  /** What a screen reader reads after the name. Default ", plus €1.50". */
  plus: (price: string) => string;
  /** The same for an option that makes it cheaper. Default ", minus €1.50". */
  minus: (price: string) => string;
}

const defaultLabels: AddOnPickerLabels = {
  rule: ({ min, max }) => {
    if (min > 0) {
      if (max === undefined) return `Choose at least ${min}`;
      return max > min ? `Choose ${min} to ${max}` : `Choose ${min}`;
    }
    return max === undefined || max === 1 ? "Optional" : `Up to ${max}`;
  },
  chosen: ({ count, of }) => (of === undefined ? `${count} chosen` : `${count} of ${of} chosen`),
  limit: (max) => `Up to ${max}: take one out first`,
  optionLimit: (max) => `No more than ${max} of this`,
  missing: ({ missing, count }) => `Choose ${missing}${count > 0 ? " more" : ""}`,
  tooMany: (count) => `Take ${count} out`,
  includedRule: ({ included, freeRule }) => {
    if (included === 1) return `The ${freeRule} one is included`;
    return freeRule === "first"
      ? `The first ${included} are included`
      : `The ${included} dearest are included`;
  },
  included: "Included",
  someIncluded: (count) => `${count} included`,
  none: "None",
  plus: (price) => `, plus ${price}`,
  minus: (price) => `, minus ${price}`,
};

interface PickerContextValue {
  rules: AddOnRules;
  plate: AddOnChoices;
  change: (group: string, option: string, amount: number, event: Event) => void;
  /** Each says what it is, and takes it back when it goes. */
  addGroup: (name: string) => () => void;
  addOption: (group: string, value: string, rule: AddOnOptionRule) => () => void;
  setGroup: (name: string, rule: AddOnGroupRule) => void;
  say: (message: string) => void;
  layout: Layout;
  size: Size;
  showLimits: boolean;
  disabled: boolean;
  /** Whether what is missing is shown already. */
  checked: boolean;
  words: AddOnPickerLabels;
  quantityLabels: Partial<QuantityStepperLabels> | undefined;
}

const PickerContext = createContext<PickerContextValue | null>(null);

interface GroupContextValue {
  name: string;
  rule: AddOnGroupRule;
  /** Whether the group can be seen. */
  open: boolean;
  layout: Layout;
  free: ReadonlyMap<string, number>;
  count: number;
  /** The id of the error, while there is one. */
  errorId: string | undefined;
  /** The option on which one more was asked for in vain. */
  refused: string | undefined;
  refuse: (option: string, message: string) => void;
  limitText: string;
}

const GroupContext = createContext<GroupContextValue | null>(null);
/** The option that a group stands in. */
const ParentContext = createContext<{ group: string; option: string; open: boolean } | null>(null);

function usePicker(part: string): PickerContextValue {
  const picker = useContext(PickerContext);
  if (!picker) throw new Error(`${part} has to stand in an AddOnPicker.`);
  return picker;
}

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    // No bundler, so no process: nobody is developing here.
    return false;
  }
}

function groupRule(
  { type, min = 0, max, included = 0, freeRule = "dearest" }: AddOnGroupOwnProps,
  parent: AddOnGroupRule["parent"],
): AddOnGroupRule {
  const own = type ?? (max === 1 ? "single" : "multiple");
  return {
    type: own,
    min: own === "single" ? Math.min(min, 1) : min,
    max: own === "single" ? 1 : max,
    included,
    freeRule,
    parent,
  };
}

const optionRule = ({ price, max, disabled = false }: AddOnOptionOwnProps): AddOnOptionRule => ({
  price,
  max,
  disabled,
});

const unknownRule = groupRule({ name: "", label: "" }, undefined);

type Entry = { rule: AddOnGroupRule; options: Map<string, AddOnOptionRule> };

/**
 * The groups and options among the children, so that the server's page knows what is free and what is
 * missing. One in a component of its own isn't found here: it says so itself once it is mounted.
 */
function readRules(
  children: ReactNode,
  rules = new Map<string, Entry>(),
  group?: string,
  parent?: AddOnGroupRule["parent"],
): Map<string, Entry> {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const { props } = child as ReactElement<{ children?: ReactNode }>;
    const type = typeOf(child);
    if (type === AddOnGroup) {
      const own = props as AddOnGroupProps;
      rules.set(own.name, { rule: groupRule(own, parent), options: new Map() });
      readRules(own.children, rules, own.name);
    } else if (type === AddOnOption && group !== undefined) {
      const own = props as AddOnOptionProps;
      rules.get(group)?.options.set(own.value, optionRule(own));
      readRules(own.children, rules, group, { group, option: own.value });
    } else readRules(props.children, rules, group, parent);
  });
  return rules;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export interface AddOnPickerOwnProps {
  /** What is chosen, when you keep it yourself. */
  value?: AddOnPickerValue | undefined;
  /** What is chosen at the start, and after a form's reset. Default nothing. */
  defaultValue?: AddOnPickerValue | undefined;
  /** Runs for each change, with what it adds to the price and whether all groups have what they ask for. */
  onValueChange?:
    | ((value: AddOnPickerValue, details: AddOnPickerChangeDetails) => void)
    | undefined;
  /** Rows with the price at their end, chips for short lists, or cards with a picture. Default `"rows"`. */
  layout?: Layout | undefined;
  /** Rows of 36 or 44px. Default `"md"`. */
  size?: Size | undefined;
  /** Shows the rule of each group beside its name, and how much of it is met. Default `true`. */
  showLimits?: boolean | undefined;
  /** Nothing can be chosen, and a form gets nothing. Default `false`. */
  disabled?: boolean | undefined;
  /** An ISO 4217 code such as "EUR". Default: the MoneyProvider's. */
  currency?: string | undefined;
  /** The language of the prices. Default: the MoneyProvider's, or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<AddOnPickerLabels> | undefined;
  /** The words of the steppers, with `type="amounts"`. */
  quantityLabels?: Partial<QuantityStepperLabels> | undefined;
  /** Gets `validate`, for the button that puts it all in the cart. */
  actionsRef?: Ref<AddOnPickerActions> | undefined;
}

export type AddOnPickerProps = AddOnPickerOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AddOnPickerOwnProps>;

/** Holds the groups of extras for one dish or product, and knows what they add to its price. */
export const AddOnPicker = forwardRef<HTMLDivElement, AddOnPickerProps>(function AddOnPicker(
  { currency, locale, ...props },
  ref,
) {
  return (
    <MoneyProvider currency={currency} locale={locale}>
      <Picker ref={ref} {...props} />
    </MoneyProvider>
  );
});

const nothing: AddOnPickerValue = {};

const Picker = forwardRef<HTMLDivElement, Omit<AddOnPickerProps, "currency" | "locale">>(
  function Picker(
    {
      value,
      defaultValue = nothing,
      onValueChange,
      layout = "rows",
      size = "md",
      showLimits = true,
      disabled = false,
      labels,
      quantityLabels,
      actionsRef,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    const { key, ref } = useFormReset(useMergedRefs<HTMLDivElement>(root, forwardedRef));
    const [choices, setChoices] = useResetValue(key, value, defaultValue, same);
    const [rules, setRules] = useState<ReadonlyMap<string, Entry>>(() => readRules(children));
    const { currency } = useMoney();
    const { announce, region } = useAnnounce({ delay: 300 });
    /** At which reset something was found missing, since a form that starts again hasn't been checked. */
    const [checkedAt, setCheckedAt] = useState<number | null>(null);

    const plate = useMemo(() => onThePlate(rules, choices), [rules, choices]);
    /** All that was chosen, also in groups that have closed since, and what was left of it to hand over. */
    const kept = useRef({ of: key, all: nothing, open: nothing });

    const change = useStableCallback(
      (group: string, option: string, amount: number, event: Event) => {
        const type = rules.get(group)?.rule.type ?? "multiple";
        // An owner who puts in something else starts afresh, as a reset does.
        const { of, all: were, open } = kept.current;
        const before = of === key && same(open, choices) ? were : nothing;
        const all = choose(withClosed(rules, choices, before), group, option, amount, type);
        const next = onThePlate(rules, all);
        kept.current = { of: key, all, open: next };
        setChoices(next);
        onValueChange?.(next, {
          valid: wrongGroups(rules, next).length === 0,
          // Amounts without a currency have two digits, as most have.
          extra: extraOf(rules, next, currency ?? "XXX"),
          event,
        });
      },
    );

    const mounted = useRef(new Map<string, number>());
    const addGroup = useCallback((name: string) => {
      const others = mounted.current.get(name) ?? 0;
      mounted.current.set(name, others + 1);
      if (others > 0 && inDevelopment()) {
        console.warn(
          `Glowyx UI: two groups of an AddOnPicker have the name "${name}", so they share their choices. Give each a name of its own.`,
        );
      }
      return () => {
        const left = (mounted.current.get(name) ?? 1) - 1;
        mounted.current.set(name, left);
        if (left > 0) return;
        setRules((rules) => {
          const rest = new Map(rules);
          rest.delete(name);
          return rest;
        });
      };
    }, []);
    const setGroup = useCallback((name: string, rule: AddOnGroupRule) => {
      setRules((rules) => {
        const known = rules.get(name);
        if (known && same(known.rule, rule)) return rules;
        return new Map(rules).set(name, { rule, options: known?.options ?? new Map() });
      });
    }, []);
    const addOption = useCallback((group: string, value: string, rule: AddOnOptionRule) => {
      setRules((rules) => {
        // The options of a new group are mounted before it.
        const known = rules.get(group) ?? { rule: unknownRule, options: new Map() };
        if (same(known.options.get(value), rule)) return rules;
        const options = new Map(known.options).set(value, rule);
        return new Map(rules).set(group, { rule: known.rule, options });
      });
      return () =>
        setRules((rules) => {
          const known = rules.get(group);
          if (!known) return rules;
          const options = new Map(known.options);
          options.delete(value);
          return new Map(rules).set(group, { rule: known.rule, options });
        });
    }, []);

    const warned = useRef(new Set<string>());
    useEffect(() => {
      if (!inDevelopment()) return;
      for (const [name, { rule, options }] of rules) {
        const most = mostOf(rules, name);
        if (options.size === 0 || warned.current.has(name)) continue;
        if (most < rule.min || (rule.max !== undefined && rule.max < rule.min)) {
          warned.current.add(name);
          console.warn(
            `Glowyx UI: the group "${name}" of an AddOnPicker asks for ${rule.min}, and no more than ${Math.min(most, rule.max ?? most)} can be chosen. Nobody can go on from here.`,
          );
        }
      }
    }, [rules]);

    const validate = useStableCallback(() => {
      const wrong = wrongGroups(rules, plate);
      // When all is well, a group that opens later isn't marked before anybody could choose in it.
      setCheckedAt(wrong.length > 0 ? key : null);
      const groups = root.current?.querySelectorAll<HTMLElement>("[data-add-on-group]") ?? [];
      // By their place in the page, which isn't always the one in which they were mounted.
      const first = [...groups].find((group) => wrong.includes(group.dataset.addOnGroup ?? ""));
      firstControl(first)?.focus({ focusVisible: true } as FocusOptions);
      return wrong.length === 0;
    });
    useImperativeHandle(actionsRef, () => ({ validate }), [validate]);

    const checked = checkedAt === key;
    const latest: PickerContextValue = {
      rules,
      plate,
      change,
      addGroup,
      setGroup,
      addOption,
      say: announce,
      layout,
      size,
      showLimits,
      disabled,
      checked,
      words: { ...defaultLabels, ...labels },
      quantityLabels,
    };
    // biome-ignore lint/correctness/useExhaustiveDependencies: labels stands for the words made of it.
    const context = useMemo(
      () => latest,
      // eslint-disable-next-line -- labels stands for the words made of it, and the functions stay the same
      [rules, plate, layout, size, showLimits, disabled, checked, labels, quantityLabels],
    );

    return (
      <div
        ref={ref}
        data-slot="add-on-picker"
        data-layout={layout}
        data-size={size}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          "relative flex w-full min-w-0 flex-col gap-(--glowyx-add-on-picker-gap,--spacing(6)) text-foreground",
          className,
        )}
        {...props}
      >
        <PickerContext.Provider value={context}>{children}</PickerContext.Provider>
        {region}
      </div>
    );
  },
);

/** Where the focus goes in a group that lacks something. */
function firstControl(group: HTMLElement | null | undefined): HTMLElement | null {
  return (
    group?.querySelector<HTMLElement>(
      ":is([role=radio],[role=checkbox]):not([data-disabled]),button:not(:disabled)",
    ) ?? null
  );
}

export interface AddOnGroupOwnProps {
  /** Its name in the value and in a form's data. Each group of a picker has another, nested ones too. */
  name: string;
  /** What is chosen here, such as "Toppings". */
  label: string;
  /** How many have to be chosen. Default `0`. */
  min?: number | undefined;
  /** How many can be. Default: as many as there are. */
  max?: number | undefined;
  /** So many of those with a price are free. Default `0`. */
  included?: number | undefined;
  /** Which of them are free: the dearest, or those that were chosen first. Default `"dearest"`. */
  freeRule?: AddOnFreeRule | undefined;
  /**
   * One of them, some of them, or more than one of each. Default `"multiple"`, or `"single"` with a `max`
   * of 1.
   */
  type?: AddOnType | undefined;
  /** Another layout than the picker's. Amounts have no chips: they stay rows. */
  layout?: Layout | undefined;
}

export type AddOnGroupProps = AddOnGroupOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AddOnGroupOwnProps>;

const listClasses: Record<Layout, string> = {
  rows: "flex min-w-0 flex-col rounded-(--glowyx-add-on-picker-radius,--theme(--radius-lg)) border border-border bg-card in-data-[slot=add-on-children]:rounded-none in-data-[slot=add-on-children]:border-0 in-data-[slot=add-on-children]:bg-transparent",
  chips: "flex min-w-0 flex-wrap gap-2",
  // Dense, so that the group below a card leaves no hole in the row of that card.
  cards:
    "grid min-w-0 grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(min(100%,9.5rem),1fr))] gap-3",
};

/** Some extras under one rule, such as "Up to 5". It stands in an AddOnPicker, or in an AddOnOption. */
export const AddOnGroup = forwardRef<HTMLElement, AddOnGroupProps>(function AddOnGroup(
  {
    name,
    label,
    min,
    max,
    included,
    freeRule,
    type,
    layout: ownLayout,
    className,
    children,
    "aria-describedby": describedBy,
    ...props
  },
  forwardedRef,
) {
  const picker = usePicker("AddOnGroup");
  const { words, plate, size, disabled, addGroup, setGroup, change } = picker;
  const parent = useContext(ParentContext);
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const [failed, setFailed] = useState(false);
  const [refusal, setRefusal] = useState<{ option: string; text: string; at: number } | null>(null);
  /** What a form gives the focus to. */
  const focusRef = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return firstControl(root.current);
      },
    }),
    [],
  );

  const [parentGroup, parentOption] = [parent?.group, parent?.option];
  const rule = useMemo(
    () =>
      groupRule(
        { name: "", label: "", min, max, included, freeRule, type },
        parentGroup === undefined || parentOption === undefined
          ? undefined
          : { group: parentGroup, option: parentOption },
      ),
    [min, max, included, freeRule, type, parentGroup, parentOption],
  );
  useIsomorphicLayoutEffect(() => addGroup(name), [addGroup, name]);
  useIsomorphicLayoutEffect(() => setGroup(name, rule), [setGroup, name, rule]);

  const open = !parent || parent.open;
  const asked = ownLayout ?? picker.layout;
  const layout = rule.type === "amounts" && asked === "chips" ? "rows" : asked;
  const count = countOf(plate, name);
  const off = offBy(rule, count);
  let problem = "";
  if (off < 0) problem = words.missing({ missing: -off, count });
  else if (off > 0) problem = words.tooMany(off);
  const wrong = problem !== "" && (picker.checked || failed);
  // It is over once something has changed, also when there are as many again later.
  if (refusal && refusal.at !== count) setRefusal(null);
  const limitText = words.limit(rule.max ?? count);

  const context: GroupContextValue = {
    name,
    rule,
    open,
    layout,
    count,
    free: freeOf(picker.rules, plate, name),
    errorId: wrong ? `${id}-error` : undefined,
    refused: refusal?.option,
    refuse: (option, text) => {
      setRefusal({ option, text, at: count });
      picker.say(text);
    },
    limitText,
  };

  // Its options still say what they cost, for the moment in which it opens.
  if (!open) return <GroupContext.Provider value={context}>{children}</GroupContext.Provider>;

  const met = rule.min > 0 && off === 0;
  const text =
    count === 0 || rule.type === "single"
      ? words.rule(rule)
      : words.chosen({ count, of: count < rule.min ? rule.min : rule.max });
  const units = Object.keys(plate[name] ?? {}).flatMap((option) =>
    Array<string>(amountOf(plate, name, option)).fill(option),
  );
  const single = rule.type === "single";

  return (
    <GroupContext.Provider value={context}>
      {/* A Field around the picker is about all of it, and would give each control its name and label. */}
      <BaseField.Root render={contentsOnly}>
        <Fieldset
          ref={ref as ForwardedRef<HTMLFieldSetElement>}
          data-slot="add-on-group"
          data-add-on-group={name}
          data-type={rule.type}
          data-layout={layout}
          data-invalid={wrong ? "" : undefined}
          disabled={disabled}
          aria-describedby={
            [describedBy, rule.included > 0 && `${id}-included`, wrong && `${id}-error`]
              .filter(Boolean)
              .join(" ") || undefined
          }
          {...(single && {
            render: (
              <RadioGroup<string | null>
                value={Object.keys(plate[name] ?? {})[0] ?? (rule.min > 0 ? null : "")}
                disabled={disabled}
                aria-invalid={wrong || undefined}
                onValueChange={(next, { event }) => change(name, next ?? "", next ? 1 : 0, event)}
              />
            ),
          })}
          className={cn("m-0 flex min-w-0 flex-col gap-2 border-0 p-0", className)}
          {...props}
        >
          <div data-slot="add-on-group-header" className="flex min-w-0 flex-col gap-1">
            <FieldsetLegend
              data-slot="add-on-group-label"
              className={cn(
                "flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1",
                size === "sm" && "text-[0.8125rem]",
              )}
            >
              <span data-slot="add-on-group-name" className="min-w-0 wrap-anywhere">
                {label}
              </span>{" "}
              {picker.showLimits && (
                <span
                  data-slot="add-on-group-rule"
                  data-tone={wrong ? "error" : met ? "success" : "default"}
                  className={cn(
                    "inline-flex min-h-5.5 items-center gap-1 rounded-full px-2 font-medium text-xs leading-4 tabular-nums [&>svg]:size-3 [&>svg]:shrink-0",
                    toneSurfaces.soft[wrong ? "error" : met ? "success" : "default"],
                  )}
                >
                  {wrong ? (
                    <CircleAlertIcon
                      aria-hidden="true"
                      data-slot="add-on-group-rule-icon"
                      className="text-destructive"
                    />
                  ) : (
                    met && (
                      <CheckIcon
                        aria-hidden="true"
                        data-slot="add-on-group-rule-icon"
                        className="text-success"
                        strokeWidth={3}
                      />
                    )
                  )}
                  <span data-slot="add-on-group-rule-text">{text}</span>
                </span>
              )}
            </FieldsetLegend>
            {rule.included > 0 && (
              <p
                id={`${id}-included`}
                data-slot="add-on-group-included"
                className="m-0 text-[0.8125rem] text-muted-foreground leading-5"
              >
                {words.includedRule(rule)}
              </p>
            )}
            <BaseField.Root name={name} render={<div />} data-slot="add-on-group-field">
              <FormValue
                // A choice that is wrong counts as none, so that a plain form refuses it too.
                value={problem ? null : units}
                required={rule.min > 0 || problem !== ""}
                disabled={disabled}
                focusRef={focusRef}
              >
                {(field) => (
                  <>
                    <Relay failed={field.invalid} onChange={setFailed} />
                    {wrong && (
                      <InlineMessage
                        id={`${id}-error`}
                        tone="error"
                        data-slot="add-on-group-error"
                        className="flex font-medium text-destructive"
                      >
                        {problem}
                      </InlineMessage>
                    )}
                    {/* What a server says, by the name of the group. */}
                    {!problem && field.invalid && <FieldError id={`${id}-error`} />}
                  </>
                )}
              </FormValue>
            </BaseField.Root>
          </div>
          <div data-slot="add-on-list" className={listClasses[layout]}>
            {single && rule.min === 0 && <NoneRow disabled={disabled} />}
            {children}
          </div>
          {layout === "chips" && refusal && <Refusal>{refusal.text}</Refusal>}
        </Fieldset>
      </BaseField.Root>
    </GroupContext.Provider>
  );
});

/** Tells the group what its Field found, which only a part of the Field can read. */
function Relay({ failed, onChange }: { failed: boolean; onChange: (failed: boolean) => void }) {
  useIsomorphicLayoutEffect(() => {
    onChange(failed);
    return () => onChange(false);
  }, [failed, onChange]);
  return null;
}

const Refusal = ({ children }: { children: ReactNode }) => (
  <InlineMessage tone="info" data-slot="add-on-refusal" className="text-foreground">
    {children}
  </InlineMessage>
);

const rowClasses = {
  base: [
    "relative flex min-w-0 cursor-(--glowyx-cursor-action,pointer) items-start gap-x-3 text-start not-first:border-t border-border transition-colors duration-150 motion-reduce:transition-none",
    "first:rounded-t-[calc(var(--glowyx-add-on-picker-radius,var(--radius))-1px)] last:rounded-b-[calc(var(--glowyx-add-on-picker-radius,var(--radius))-1px)]",
    // The last one, with a closed group after it.
    "has-[+[hidden]:last-child]:rounded-b-[calc(var(--glowyx-add-on-picker-radius,var(--radius))-1px)]",
    "[@media(hover:hover)]:[&:where(:hover:not([data-disabled]))]:bg-[--theme(--color-foreground/4%)]",
    "data-selected:bg-[--theme(--color-primary/7%)]",
  ].join(" "),
  size: {
    sm: "min-h-9 px-2.5 py-2 text-[0.8125rem] leading-5",
    md: "min-h-11 px-3 py-3 text-sm leading-5",
  },
};

/** In an option there is no frame, so no lines either. */
const nestedRow =
  "in-data-[slot=add-on-children]:rounded-md! in-data-[slot=add-on-children]:border-0! in-data-[slot=add-on-children]:min-h-9 in-data-[slot=add-on-children]:px-2 in-data-[slot=add-on-children]:py-2";

/** A stepper is higher than a line, and stands in the middle of the row. */
const amountsRow = { sm: "items-center py-1", md: "items-center py-1.5" };

const chipLook = {
  base: "inline-flex max-w-full items-center rounded-full leading-5",
  size: {
    sm: "min-h-8 gap-1.5 px-2.5 py-1 text-[0.8125rem]",
    md: "min-h-10 gap-2 px-3.5 py-2 text-sm",
  },
};

const cardLook = {
  base: "flex-col rounded-(--glowyx-add-on-picker-radius,--theme(--radius-lg))",
  size: { sm: "text-[0.8125rem] leading-5", md: "text-sm leading-5" },
};

const cardText = { sm: "gap-1 p-2.5", md: "gap-1 p-3" };

const quiet =
  "data-disabled:cursor-(--glowyx-cursor-disabled,not-allowed) forced-colors:data-disabled:text-[GrayText]";

/** The row that takes the choice back: a radio button can't be unpressed. */
function NoneRow({ disabled }: { disabled: boolean }) {
  const { size, words, plate } = usePicker("AddOnGroup");
  const { layout, name, errorId } = useContext(GroupContext) as GroupContextValue;
  const id = useId();
  return (
    <label
      data-slot="add-on-none"
      data-selected={countOf(plate, name) === 0 ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      className={cn(
        frameClasses(layout, size),
        layout === "cards" && ["flex-row gap-2", cardText[size]],
      )}
    >
      <BaseField.Item render={contentsOnly}>
        <RadioGroupItem
          value=""
          disabled={disabled}
          aria-labelledby={id}
          aria-describedby={errorId}
          className={layout === "chips" ? undefined : "mt-0.5"}
        />
      </BaseField.Item>
      <span id={id} data-slot="add-on-label" className="min-w-0 wrap-anywhere">
        {words.none}
      </span>
    </label>
  );
}

function frameClasses(layout: Layout, size: Size): string {
  if (layout === "rows") return cn(rowClasses.base, rowClasses.size[size], nestedRow, quiet);
  const { base, size: sizes } = layout === "chips" ? chipLook : cardLook;
  return cn(
    choiceClasses.surface,
    choiceClasses.selected,
    "[@media(hover:hover)]:[&:where(:hover:not([data-disabled],[data-selected]))]:[--choice-edge:color-mix(in_oklab,var(--input)_60%,var(--foreground))]",
    base,
    sizes[size],
    quiet,
  );
}

export interface AddOnOptionOwnProps {
  /** What stands for it in the value. */
  value: string;
  /** What it is, such as "Olives". */
  label: string;
  /** What it adds to the price: `"1.50"`, or `"-1.00"` for something that makes it cheaper. */
  price?: MoneyAmount | undefined;
  /** A few words below its name, such as "Contains nuts". A chip has no room for them. */
  detail?: ReactNode | undefined;
  /** The address of a picture, or a drawing of your own. Only cards show it. */
  image?: ReactNode | undefined;
  /** It can't be chosen now, nor taken out. It keeps its place. Default `false`. */
  disabled?: boolean | undefined;
  /** Why it can't, such as "Sold out". */
  reason?: ReactNode | undefined;
  /** The most of this one, with `type="amounts"`. */
  max?: number | undefined;
  /** An AddOnGroup, or more, that opens below once this is chosen. */
  children?: ReactNode | undefined;
}

export type AddOnOptionProps = AddOnOptionOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AddOnOptionOwnProps>;

/** One extra. `className`, `ref` and the rest of the props go to its row, chip or card. */
export const AddOnOption = forwardRef<HTMLElement, AddOnOptionProps>(function AddOnOption(
  {
    value,
    label,
    price,
    detail,
    image,
    disabled: ownDisabled = false,
    reason,
    max,
    children,
    className,
    ...props
  },
  ref,
) {
  const picker = usePicker("AddOnOption");
  const group = useContext(GroupContext);
  if (!group) throw new Error("AddOnOption has to stand in an AddOnGroup.");
  const { addOption, change, words, size, plate } = picker;
  const { name, rule, layout, count, free, errorId, refuse, limitText } = group;
  const id = useId();
  const { format } = useMoney({}, "AddOnOption");
  useIsomorphicLayoutEffect(
    () => addOption(name, value, { price, max, disabled: ownDisabled }),
    [addOption, name, value, price, max, ownDisabled],
  );

  const amount = amountOf(plate, name, value);
  const chosen = group.open && amount > 0;
  const nested = useMemo(
    () => ({ group: name, option: value, open: chosen }),
    [name, value, chosen],
  );
  const below = children != null && children !== false && (
    <ParentContext.Provider value={nested}>
      <div
        data-slot="add-on-children"
        hidden={!chosen}
        className={cn(
          "starting:opacity-0 flex min-w-0 flex-col gap-4 border-border border-s transition-opacity duration-150 motion-reduce:transition-none [[hidden]]:hidden",
          "ps-4",
          layout === "rows" && ["mt-1 mb-3", size === "sm" ? "ms-4.5 me-2.5" : "ms-5 me-3"],
          layout === "chips" && "order-last my-1 basis-full",
          layout === "cards" && "col-span-full",
        )}
      >
        {children}
      </div>
    </ParentContext.Provider>
  );
  if (!group.open) return <>{below}</>;

  const disabled = picker.disabled || ownDisabled;
  const isFull = rule.max !== undefined && count >= rule.max;
  const freed = free.get(value) ?? 0;
  const isFree = freed > 0 && freed === amount;
  const cost = Number(price ?? 0);
  const shownPrice =
    price !== undefined && cost !== 0 ? format(price, { signDisplay: "exceptZero" }) : "";
  const readPrice = shownPrice && format(price ?? 0, { signDisplay: "never" });
  const readAfter = readPrice && (cost < 0 ? words.minus(readPrice) : words.plus(readPrice));

  const hasDetail = detail != null && detail !== false && detail !== "" && layout !== "chips";
  const hasReason = ownDisabled && reason != null && reason !== false && reason !== "";
  const describedBy =
    [hasDetail && `${id}-detail`, hasReason && `${id}-reason`, freed > 0 && `${id}-free`, errorId]
      .filter(Boolean)
      .join(" ") || undefined;
  const control = {
    disabled,
    "aria-labelledby": `${id}-label`,
    "aria-describedby": describedBy,
    className: cn(
      layout === "rows" && "mt-0.5",
      // Above a picture.
      layout === "cards" && "absolute end-3 top-3 z-1",
    ),
  };
  const amounts = rule.type === "amounts";
  const optionFull = max !== undefined && amount >= max;
  const fullText = optionFull ? words.optionLimit(max) : limitText;

  const priceNode = (shownPrice || freed > 0) && (
    <span
      data-slot="add-on-price"
      className={cn(
        "tabular-nums",
        amounts || layout !== "rows" ? "text-muted-foreground" : "ms-auto shrink-0 text-end",
        disabled && "text-muted-foreground",
      )}
    >
      {shownPrice && (
        // The name says it to screen readers.
        <span
          aria-hidden="true"
          data-slot="add-on-price-text"
          dir="auto"
          className="whitespace-nowrap"
          suppressHydrationWarning
        >
          {isFree ? (
            <s
              data-slot="add-on-price-was"
              className="text-muted-foreground"
              suppressHydrationWarning
            >
              {shownPrice}
            </s>
          ) : (
            shownPrice
          )}
        </span>
      )}
      {freed > 0 && (
        <span
          id={`${id}-free`}
          data-slot="add-on-free"
          className="ms-1.5 inline-block font-medium text-foreground"
        >
          {isFree ? words.included : words.someIncluded(freed)}
        </span>
      )}
    </span>
  );
  const text = (
    <span
      data-slot="add-on-text"
      className={cn("flex min-w-0 flex-col", layout === "rows" && "flex-1")}
    >
      <span
        id={`${id}-label`}
        data-slot="add-on-label"
        className={cn(
          "relative min-w-0 wrap-anywhere",
          disabled && "text-muted-foreground",
          layout === "cards" && ["font-medium", !image && "pe-7"],
        )}
      >
        {label}
        {readAfter && (
          <span data-slot="add-on-price-read" className="sr-only" suppressHydrationWarning>
            {readAfter}
          </span>
        )}
      </span>
      {hasDetail && (
        <span
          id={`${id}-detail`}
          data-slot="add-on-detail"
          className="min-w-0 text-[0.8125rem] text-muted-foreground wrap-anywhere"
        >
          {detail}
        </span>
      )}
      {amounts && layout === "rows" && priceNode}
      {hasReason && layout !== "chips" && (
        <span id={`${id}-reason`} data-slot="add-on-reason" className="min-w-0 text-[0.8125rem]">
          {reason}
        </span>
      )}
      {group.refused === value && layout !== "chips" && <Refusal>{fullText}</Refusal>}
    </span>
  );

  const stepper = amounts && (
    <span
      data-slot="add-on-stepper"
      className="ms-auto flex shrink-0"
      onClickCapture={(event: MouseEvent) => {
        const button = (event.target as Element).closest("button");
        // Its own line below the number has no room for a sentence, so the row shows it.
        if (button?.matches("[data-slot$=increment],[data-slot$=add]") && (isFull || optionFull)) {
          refuse(value, fullText);
        }
      }}
    >
      {/* All of a group stand in one Field, and each control would take its id. */}
      <BaseField.Item render={contentsOnly}>
        <QuantityStepper
          size="sm"
          variant={amount > 0 ? "outline" : "soft"}
          collapsed="zero"
          editable={false}
          itemName={label}
          value={amount}
          max={
            max === undefined && rule.max === undefined
              ? undefined
              : Math.max(
                  amount,
                  Math.min(
                    max ?? Number.POSITIVE_INFINITY,
                    amount + Math.max((rule.max ?? Number.POSITIVE_INFINITY) - count, 0),
                  ),
                )
          }
          labels={{ ...picker.quantityLabels, max: () => fullText }}
          disabled={disabled}
          aria-describedby={describedBy}
          onValueChange={(next, { event }) => change(name, value, next, event)}
          className="[&_[data-slot=quantity-stepper-notice]]:hidden"
        />
      </BaseField.Item>
    </span>
  );

  const choice =
    rule.type === "single" ? (
      <RadioGroupItem value={value} {...control} />
    ) : (
      !amounts && (
        <Checkbox
          checked={amount > 0}
          aria-invalid={errorId ? true : undefined}
          onCheckedChange={(next, details) => {
            if (next && isFull) {
              details.cancel();
              refuse(value, limitText);
              return;
            }
            change(name, value, next ? 1 : 0, details.event);
            if (next && rule.max === count + 1) {
              picker.say(words.chosen({ count: count + 1, of: rule.max }));
            }
          }}
          {...control}
        />
      )
    );

  const Frame = (amounts ? "div" : "label") as "label";
  return (
    <>
      <Frame
        ref={ref as ForwardedRef<HTMLLabelElement>}
        data-slot="add-on-option"
        data-selected={chosen ? "" : undefined}
        data-disabled={disabled ? "" : undefined}
        className={cn(
          frameClasses(layout, size),
          amounts && ["cursor-auto", layout === "rows" && amountsRow[size]],
          className,
        )}
        {...props}
      >
        {choice && <BaseField.Item render={contentsOnly}>{choice}</BaseField.Item>}
        {layout === "cards" && image != null && image !== false && (
          <CardPicture image={image} faded={disabled} />
        )}
        {layout === "cards" ? (
          <span
            data-slot="add-on-body"
            className={cn("flex w-full min-w-0 flex-1 flex-col", cardText[size])}
          >
            {text}
            {(priceNode || stepper) && (
              <span
                data-slot="add-on-foot"
                className="mt-auto flex min-h-5 flex-wrap items-center justify-between gap-2"
              >
                {priceNode}
                {stepper}
              </span>
            )}
          </span>
        ) : (
          <>
            {text}
            {!amounts && priceNode}
            {layout === "chips" && hasReason && (
              <span
                id={`${id}-reason`}
                data-slot="add-on-reason"
                className="min-w-0 text-muted-foreground"
              >
                {reason}
              </span>
            )}
            {stepper}
          </>
        )}
      </Frame>
      {below}
    </>
  );
});

function CardPicture({ image, faded }: { image: ReactNode; faded: boolean }) {
  return (
    <span
      data-slot="add-on-picture"
      className={cn(
        "block aspect-4/3 w-full overflow-hidden rounded-t-[calc(var(--glowyx-add-on-picker-radius,var(--radius))-1px)] bg-muted [&>*]:block [&>*]:size-full",
        faded && "opacity-50 grayscale",
      )}
    >
      {typeof image === "string" ? (
        <Image
          src={image}
          alt=""
          ratio={4 / 3}
          className="rounded-none"
          fallback={
            <ImagePlaceholder render={<span />} kind="product" size="sm" className="size-full" />
          }
        />
      ) : (
        image
      )}
    </span>
  );
}
