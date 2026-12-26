"use client";

import type { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import {
  type ForwardedRef,
  forwardRef,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefAttributes,
  useRef,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMediaQuery } from "../../hooks/use-media-query.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import {
  type CountryCode,
  type CurrencyCode,
  countryCodes,
  currencyCodes,
} from "../../lib/region-data.js";
import type { RegionKind } from "../../lib/region-search.js";
import { Combobox, ComboboxContent, ComboboxInput } from "./combobox.js";
import {
  NativeSelect,
  NativeSelectGroup,
  NativeSelectOption,
  type NativeSelectProps,
} from "./native-select.js";
import { RegionList, useRegionList } from "./region-list.js";
import { ComboboxSearch, ComboboxTrigger, ComboboxValue } from "./searchable-select.js";

/** The words of a Country Select and a Currency Select. The defaults are the first one's. */
export interface CountrySelectLabels {
  /** The name of the group on top. Default "Suggested". */
  suggested: string;
  /** Shown when nothing fits what was typed. Default "No country found". */
  empty: string;
  /** The name of the button that opens the list. Default "Show countries". */
  open: string;
  /** The name of the button that clears the choice. Default "Clear selection". */
  clear: string;
  /** The hint in the search of a list with several values. Default "Find a country". */
  search: string;
  /** Read once people stop typing in that search. Default `(count) => "5 results"`. */
  results: (count: number) => string;
}

/** Why the value changed, and the event it came from. */
export interface CountrySelectDetails {
  reason: string;
  event: Event;
}

interface SharedProps<Code extends string> extends Pick<BaseCombobox.Portal.Props, "container"> {
  /** Codes to leave out. */
  exclude?: readonly Code[] | undefined;
  /** The likely ones, on top of the list. They stand in their place below too. */
  first?: readonly Code[] | undefined;
  /** What shows once one is chosen. The list always has the names. Default `"name"`. */
  display?: "name" | "code" | undefined;
  /** The language of the names and of their order. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Names in place of the browser's, by code. */
  names?: Readonly<Partial<Record<Code, string>>> | undefined;
  /**
   * Whether it is the browser's own select. `"auto"` takes that on touch screens, unless `multiple` or
   * `readOnly` is set. Default `"auto"`.
   */
  native?: "auto" | boolean | undefined;
  /** Draws a mark of yours before each name in the list, such as a flag, in place of the code. It isn't read. */
  renderMark?: ((code: Code) => ReactNode) | undefined;
  /** The height, as Button's: `sm` is 32px, `md` 40px and `lg` 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** What shows while nothing is chosen. Default `"Choose a country"`, or `"Choose a currency"`. */
  placeholder?: string | undefined;
  /** Shows a button that clears the choice. Default `false`. */
  showClear?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<CountrySelectLabels> | undefined;
  /** Its name in the form's data, which holds the code. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  /** It can be read and submitted, but not changed. */
  readOnly?: boolean | undefined;
  /** What the browser may fill in. Default `"country-name"`, or `"transaction-currency"`. */
  autoComplete?: string | undefined;
  /** Styles the frame. */
  className?: string | undefined;
}

type ValueProps<Code extends string> =
  | {
      multiple?: false | undefined;
      /** The code that is chosen, or `null` for none. */
      value?: Code | null | undefined;
      /** What it starts with, and goes back to when its form resets. */
      defaultValue?: Code | null | undefined;
      onValueChange?: ((value: Code | null, details: CountrySelectDetails) => void) | undefined;
    }
  | {
      /** Several can be chosen: the value is a list, and the search is in the popup. */
      multiple: true;
      value?: readonly Code[] | undefined;
      defaultValue?: readonly Code[] | undefined;
      onValueChange?: ((value: Code[], details: CountrySelectDetails) => void) | undefined;
    };

type ControlProps = Omit<
  HTMLAttributes<HTMLElement>,
  "defaultValue" | "onChange" | "children" | "className"
>;

export interface CountrySelectOwnProps extends SharedProps<CountryCode> {
  /** The countries to choose from, as two-letter codes. Default: all. */
  countries?: readonly CountryCode[] | undefined;
}

export type CountrySelectProps = ControlProps & CountrySelectOwnProps & ValueProps<CountryCode>;

export interface CurrencySelectOwnProps extends SharedProps<CurrencyCode> {
  /** The currencies to choose from, as three-letter codes. Default: all that people pay with. */
  currencies?: readonly CurrencyCode[] | undefined;
}

export type CurrencySelectProps = ControlProps & CurrencySelectOwnProps & ValueProps<CurrencyCode>;

const results = (count: number) => `${count} ${count === 1 ? "result" : "results"}`;

const defaults: Record<
  RegionKind,
  { placeholder: string; autoComplete: string; labels: CountrySelectLabels }
> = {
  country: {
    placeholder: "Choose a country",
    autoComplete: "country-name",
    labels: {
      suggested: "Suggested",
      empty: "No country found",
      open: "Show countries",
      clear: "Clear selection",
      search: "Find a country",
      results,
    },
  },
  currency: {
    placeholder: "Choose a currency",
    autoComplete: "transaction-currency",
    labels: {
      suggested: "Suggested",
      empty: "No currency found",
      open: "Show currencies",
      clear: "Clear selection",
      search: "Find a currency",
      results,
    },
  },
};

type Chosen = string | null | readonly string[];

type RegionSelectProps = ControlProps &
  SharedProps<string> & {
    kind: RegionKind;
    codes: readonly string[];
    multiple?: boolean | undefined;
    value?: Chosen | undefined;
    defaultValue?: Chosen | undefined;
    onValueChange?: ((value: never, details: CountrySelectDetails) => void) | undefined;
  };

const isSame = (a: Chosen, b: Chosen) => String(a) === String(b);

/** Whether the browser wrote the text, and not a person: it says no kind of input, or that it replaced one. */
const isFilledIn = ({ type, inputType }: InputEvent) =>
  type !== "compositionend" && (!inputType || inputType === "insertReplacementText");

const RegionSelect = forwardRef<HTMLElement, RegionSelectProps>(function RegionSelect(
  {
    kind,
    codes,
    exclude,
    first,
    display = "name",
    locale,
    names,
    native = "auto",
    renderMark,
    size,
    variant,
    placeholder = defaults[kind].placeholder,
    showClear = false,
    labels,
    multiple = false,
    value: valueProp,
    defaultValue = multiple ? [] : null,
    onValueChange,
    name,
    form,
    required,
    disabled,
    readOnly = false,
    autoComplete = defaults[kind].autoComplete,
    container,
    className,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaults[kind].labels, ...labels };
  const list = useRegionList({ kind, codes, exclude, first, names, locale });
  const { key, ref } = useFormReset(forwardedRef);
  const [value, setValue] = useResetValue<Chosen>(key, valueProp, defaultValue, isSame);
  const change = (next: Chosen, { reason, event }: CountrySelectDetails) => {
    setValue(next);
    (onValueChange as ((value: Chosen, details: CountrySelectDetails) => void) | undefined)?.(
      next,
      { reason, event },
    );
  };

  /** What was typed since the list opened. */
  const typed = useRef("");

  const hasFinger = useMediaQuery("(hover: none) and (pointer: coarse)");
  // The browser's select can't be read-only, and its list of several is hard to use with a finger.
  const isNative = !readOnly && (native === "auto" ? hasFinger && !multiple : native);

  if (isNative) {
    const option = (code: string) => (
      <NativeSelectOption key={code} value={code}>
        {display === "code" ? `${code} – ${list.nameOf(code)}` : list.nameOf(code)}
      </NativeSelectOption>
    );
    const chosen = typeof value === "string" ? [value] : (value ?? []);
    const control = {
      ...props,
      ref: ref as Ref<HTMLSelectElement>,
      name,
      form,
      required,
      disabled,
      autoComplete,
      size,
      variant,
      className,
      multiple,
      value,
      onValueChange: (next: string | string[], details: CountrySelectDetails) =>
        change(next === "" ? null : next, details),
      // One that can be chosen again, to take the choice back.
      ...(!multiple && !showClear && { placeholder }),
    } as unknown as NativeSelectProps & RefAttributes<HTMLSelectElement>;
    return (
      <NativeSelect {...control}>
        {!multiple && showClear && <NativeSelectOption value="">{placeholder}</NativeSelectOption>}
        {/* One that is no longer offered: the browser would show the first of the list. */}
        {chosen.filter((code) => !list.sorted.includes(code)).map(option)}
        {list.first.length > 0 && (
          <NativeSelectGroup label={words.suggested}>{list.first.map(option)}</NativeSelectGroup>
        )}
        {list.sorted.map(option)}
      </NativeSelect>
    );
  }

  return (
    <Combobox<string, boolean>
      {...list.root}
      items={list.root.items as unknown as readonly string[]}
      multiple={multiple}
      value={value as string & string[]}
      onValueChange={change}
      onInputValueChange={(text, details) => {
        if (
          details.reason === "input-change" &&
          text &&
          !multiple &&
          isFilledIn(details.event as InputEvent)
        ) {
          // A name in some language or a code. A text that is neither would stay there as if it
          // were chosen.
          details.cancel();
          const found = list.find(text);
          if (found && found !== value) change(found, details);
          return;
        }
        typed.current = details.reason === "input-change" ? text : "";
        list.root.onInputValueChange(text, details);
      }}
      onOpenChange={(open, details) => {
        list.root.onOpenChange(open, details);
        // Somebody who wrote "Germany" and goes on with Tab has said which one it is.
        const isLeft = details.reason === "focus-out" || details.reason === "outside-press";
        const found = !open && isLeft && !multiple && list.find(typed.current);
        if (found && found !== value) change(found, details);
      }}
      itemToStringLabel={display === "code" ? String : list.nameOf}
      name={name}
      form={form}
      required={required}
      disabled={disabled}
      readOnly={readOnly}
    >
      {multiple ? (
        <ComboboxTrigger
          {...(props as object)}
          ref={ref as Ref<HTMLButtonElement>}
          size={size}
          variant={variant}
          placeholder={placeholder}
          showClear={showClear}
          clearLabel={words.clear}
          className={className}
        >
          <ComboboxValue suppressHydrationWarning />
        </ComboboxTrigger>
      ) : (
        <ComboboxInput
          {...(props as object)}
          ref={ref as Ref<HTMLInputElement>}
          size={size}
          variant={variant}
          placeholder={placeholder}
          showClear={showClear}
          clearLabel={words.clear}
          triggerLabel={words.open}
          autoComplete={autoComplete}
          className={className}
        />
      )}
      {/* A field for codes alone is narrower than the names. */}
      <ComboboxContent container={container} className="min-w-64">
        {multiple && <ComboboxSearch placeholder={words.search} resultsLabel={words.results} />}
        <RegionList
          nameOf={list.nameOf}
          suggestedLabel={words.suggested}
          emptyLabel={words.empty}
          readCode={display === "code"}
          renderMark={renderMark}
        />
      </ComboboxContent>
    </Combobox>
  );
});

/**
 * Chooses a country by name, code, calling code or an older name. Its value is the two-letter code of
 * ISO 3166, such as `"DE"`. `ref` and every other prop go to the control that takes the focus.
 */
// The cast keeps the two forms of the value, one and several, apart for whoever uses it.
export const CountrySelect = forwardRef(function CountrySelect(
  { countries = countryCodes, ...props }: CountrySelectProps,
  ref: ForwardedRef<HTMLElement>,
) {
  return (
    <RegionSelect
      {...(props as Omit<RegionSelectProps, "kind" | "codes">)}
      ref={ref}
      kind="country"
      codes={countries}
    />
  );
}) as (props: CountrySelectProps & RefAttributes<HTMLElement>) => ReactElement;

/** Chooses a currency by name, code, symbol or country. Its value is the code of ISO 4217, such as `"EUR"`. */
export const CurrencySelect = forwardRef(function CurrencySelect(
  { currencies = currencyCodes, ...props }: CurrencySelectProps,
  ref: ForwardedRef<HTMLElement>,
) {
  return (
    <RegionSelect
      {...(props as Omit<RegionSelectProps, "kind" | "codes">)}
      ref={ref}
      kind="currency"
      codes={currencies}
    />
  );
}) as (props: CurrencySelectProps & RefAttributes<HTMLElement>) => ReactElement;
