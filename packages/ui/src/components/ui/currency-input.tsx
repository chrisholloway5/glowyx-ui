"use client";

import type { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { ChevronDownIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useMoney } from "../../hooks/use-money.js";
import { currencyDigits } from "../../lib/currency-digits.js";
import {
  compareDecimals,
  decimalParts,
  parseDecimal,
  roundDecimal,
} from "../../lib/decimal-text.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import type { CurrencyCode } from "../../lib/region-data.js";
import { Combobox, ComboboxContent } from "./combobox.js";
import { FormValue } from "./form-value.js";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  type InputGroupInputProps,
  InputGroupText,
} from "./input-group.js";
import { RegionList, useRegionList } from "./region-list.js";
import { ComboboxSearch, ComboboxTrigger } from "./searchable-select.js";

/** What is known of an amount beside its value. */
export interface CurrencyInputDetails {
  /**
   * The amount in whole cents, or in what the currency has instead. `null` without an amount, and for
   * one that `fractionDigits` makes finer than a cent.
   */
  minor: bigint | null;
}

/** What is wrong with what stands in the field. */
export type CurrencyInputProblem = "unreadable" | "negative" | "min" | "max";

/** The words that the field says. */
export interface CurrencyInputLabels {
  /** The name of the button that chooses the currency. Default `(name, code) => "Currency, Euro EUR"`. */
  currency: (name: string, code: string) => string;
  /** The hint in the search of the list. Default "Find a currency". */
  search: string;
  /** Read once people stop typing in the search. Default `(count) => "5 results"`. */
  results: (count: number) => string;
  /** The name of the group on top of the list. Default "Suggested". */
  suggested: string;
  /** Shown when no currency fits what was typed. Default "No currency found". */
  empty: string;
  /** Read when the amount had more digits than the currency has. Default `(amount) => "Rounded to €1.24"`. */
  rounded: (amount: string) => string;
  /**
   * The message for each problem, for a FieldError and for the browser. `amount` is the limit, and
   * for text that isn't an amount an example of one.
   */
  problem: (problem: CurrencyInputProblem, amount: string) => string;
}

export interface CurrencyInputOwnProps extends Pick<BaseCombobox.Portal.Props, "container"> {
  /**
   * The amount as `"1234.50"`, with a point in every language, or `null`, when you keep it yourself.
   * One with more digits than the currency has is shown and sent rounded.
   */
  value?: string | null | undefined;
  /** The amount at the start, and after a reset of the form. Default `null`. */
  defaultValue?: string | null | undefined;
  /** Runs when the amount changes, already rounded. Empty is `null`, never 0. */
  onValueChange?: ((value: string | null, details: CurrencyInputDetails) => void) | undefined;
  /** An ISO 4217 code such as `"EUR"`, when you keep it yourself. Default: that of a `MoneyProvider` around it. */
  currency?: string | undefined;
  /** The currency at the start where people can choose one. Default: the first of `currencies`. */
  defaultCurrency?: string | undefined;
  /** Runs when somebody chooses another currency. The amount stays, with that currency's digits. */
  onCurrencyChange?: ((currency: CurrencyCode) => void) | undefined;
  /** The currencies to choose from. With two or more, a button with the code stands in place of the sign. */
  currencies?: readonly CurrencyCode[] | undefined;
  /** The likely ones, on top of the list. */
  first?: readonly CurrencyCode[] | undefined;
  /** The name of the currency in the form's data. Without it only the amount is sent. */
  currencyName?: string | undefined;
  /** The language the amount is written and read in. Default: that of a `MoneyProvider`, or the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The least that is right, as `"10"` or `"0.50"`. It is checked, and nobody is stopped while typing. */
  min?: string | undefined;
  /** The most that is right. */
  max?: string | undefined;
  /** Whether an amount below zero is right. Default `false`. */
  allowNegative?: boolean | undefined;
  /** How many digits stand after the point. Default: those of the currency, 2 for EUR and 0 for JPY. */
  fractionDigits?: number | undefined;
  /** How the currency is shown, on the side where the language puts it. Default `"symbol"`. */
  sign?: "symbol" | "code" | "none" | undefined;
  /** Where the amount stands: `"end"` for amounts below each other. Default `"start"`. */
  align?: "start" | "end" | undefined;
  /** Names of currencies in place of the browser's, by code. */
  names?: Readonly<Partial<Record<CurrencyCode, string>>> | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words, for another language. */
  labels?: Partial<CurrencyInputLabels> | undefined;
  /** Styles the frame around the input and the currency. */
  className?: string | undefined;
}

/** Every attribute of an input but `type`. */
export type CurrencyInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "type" | keyof CurrencyInputOwnProps
> &
  CurrencyInputOwnProps;

const problems: Record<CurrencyInputProblem, (amount: string) => string> = {
  unreadable: (amount) => `This isn't an amount. Write it like ${amount}.`,
  negative: () => "This amount can't be below zero.",
  min: (amount) => `This has to be ${amount} or more.`,
  max: (amount) => `This has to be ${amount} or less.`,
};

const defaultLabels: CurrencyInputLabels = {
  currency: (name, code) => `Currency, ${name} ${code}`,
  search: "Find a currency",
  results: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  suggested: "Suggested",
  empty: "No currency found",
  rounded: (amount) => `Rounded to ${amount}`,
  problem: (problem, amount) => problems[problem](amount),
};

interface Entry {
  /** The amount with every digit it came with, so that a try of yen doesn't cost the cents. */
  exact: string | null;
  /** What was typed, until it is written the way the language does. */
  text: string | null;
}

/** The amount with `digits` digits after the point, or null when it isn't one. */
const cut = (amount: string | null | undefined, digits: number) =>
  amount && decimalParts(amount) ? roundDecimal(amount, digits) : null;

function minorOf(value: string | null, currency: string | undefined): bigint | null {
  const parts = value === null ? null : decimalParts(value);
  if (!parts || !currency) return null;
  const digits = currencyDigits(currency);
  if (/[1-9]/.test(parts.fraction.slice(digits))) return null;
  const units = BigInt(parts.integer + parts.fraction.slice(0, digits).padEnd(digits, "0"));
  return parts.negative ? -units : units;
}

/** Marks for the direction of the text, which nobody could see beside the caret. */
const unmarked = (text: string) => text.replace(/[\u061c\u200e\u200f]/g, "");

/**
 * An amount of money in the forms people write it. Its value is an exact decimal, `"1234.50"`, which
 * is also what a form gets. `className` styles the frame; `ref` and every other prop go to the input.
 */
export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  function CurrencyInput(
    {
      value: valueProp,
      defaultValue = null,
      onValueChange,
      currency: currencyProp,
      defaultCurrency,
      onCurrencyChange,
      currencies = [],
      first,
      currencyName,
      locale: localeProp,
      min,
      max,
      allowNegative = false,
      fractionDigits,
      sign = "symbol",
      align = "start",
      names,
      size,
      variant,
      labels,
      container,
      className,
      name,
      form,
      required,
      disabled: ownDisabled,
      readOnly,
      "aria-describedby": describedBy,
      "aria-invalid": ownInvalid,
      ...props
    },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const input = useRef<HTMLInputElement>(null);
    const frame = useRef<HTMLElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(input, forwardedRef);
    const { key, ref: frameRef } = useFormReset<HTMLElement>(frame);
    const { announce, region } = useAnnounce();

    const start: Entry = { exact: defaultValue, text: null };
    const [own, setOwn] = useState(start);
    const [chosen, setChosen] = useState<string>();
    const [resets, setResets] = useState(key);
    if (resets !== key) {
      setResets(key);
      setOwn(start);
      setChosen(undefined);
    }

    const money = useMoney(
      { currency: currencyProp ?? chosen ?? defaultCurrency ?? currencies[0], locale: localeProp },
      "CurrencyInput",
    );
    const { currency, locale } = money;
    // It says while people build the page that a currency is missing.
    if (!currency) money.format("0");
    const list = useRegionList({
      kind: "currency",
      codes: currencies,
      first,
      names,
      locale: localeProp ?? locale,
    });

    const digitsOf = (code: string | undefined) =>
      fractionDigits ?? (code ? currencyDigits(code) : 2);
    const digits = digitsOf(currency);
    // Its owner has another amount than what we said last, or refused that. The same amount in other
    // words, "5" for "5.00", is no reason to write over somebody who types.
    const entry =
      valueProp === undefined || cut(valueProp, digits) === cut(own.exact, digits)
        ? own
        : { exact: valueProp, text: null };
    const value = cut(entry.exact, digits);

    const partsOf = (amount: string, useGrouping = true) =>
      new Intl.NumberFormat(locale, {
        ...(currency && {
          style: "currency",
          currency,
          currencyDisplay: sign === "code" ? "code" : "symbol",
        }),
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
        useGrouping,
        // Intl reads a text exactly. The types know numbers only.
      }).formatToParts(amount as unknown as number);
    const write = (amount: string | null, useGrouping?: boolean) =>
      amount === null
        ? ""
        : unmarked(
            partsOf(amount, useGrouping)
              .filter(({ type }) => type !== "currency" && type !== "literal")
              .map(({ value }) => value)
              .join(""),
          )
            .replace("-", "\u2212")
            // Server and browser differ in the narrow spaces they write.
            .replace(/[\u202f\u2009]/g, "\u00a0");

    // Without its groups while people work on it: one digit less in "1,234" would leave "1,23".
    const [isFocused, setIsFocused] = useState(false);
    const shown = entry.text ?? write(value, !isFocused || readOnly === true);

    /** Done here and not by a render, which comes later: a script may select the text right after the focus. */
    const ungroup = (element: HTMLInputElement) => {
      const { value: text, selectionStart, selectionEnd } = element;
      const plain = write(value, false);
      if (entry.text !== null || readOnly || text === plain) return;
      const placeOf = (at: number | null) => {
        let place = 0;
        for (const char of text.slice(0, at ?? text.length)) if (char === plain[place]) place++;
        return place;
      };
      element.value = plain;
      element.setSelectionRange(placeOf(selectionStart), placeOf(selectionEnd));
    };
    useEffect(() => {
      // The focus may have come before React did.
      const element = input.current;
      const root = element?.getRootNode() as Document | ShadowRoot | undefined;
      if (element && root?.activeElement === element) setIsFocused(true);
    }, []);

    const say = (next: string | null, code = currency) => {
      if (next !== value) onValueChange?.(next, { minor: minorOf(next, code) });
    };
    const amountOf = (amount: string, code = currency, places = digits) =>
      money.format(amount, {
        ...(code && { currency: code }),
        digits: places,
        currencyDisplay: sign === "code" ? "code" : "symbol",
      });
    const sayRounded = (from: string | null, to: string | null, code = currency) => {
      if (from && to && compareDecimals(from, to) !== 0) {
        announce(words.rounded(amountOf(to, code, digitsOf(code))));
      }
    };

    const isUnreadable = value === null && !!entry.text?.trim();
    const leave = () => {
      setIsFocused(false);
      // What can't be read stays, for people to mend.
      if (entry.text === null || isUnreadable) return;
      setOwn({ exact: value, text: null });
      sayRounded(entry.exact, value);
    };
    useEffect(() => {
      // A browser takes the focus from an input that is disabled, and says nothing.
      if (isFocused && input.current?.matches(":disabled")) leave();
    });

    const choose = (code: CurrencyCode) => {
      const next = cut(entry.exact, digitsOf(code));
      setChosen(code);
      setOwn(entry);
      onCurrencyChange?.(code);
      say(next, code);
      sayRounded(value, next, code);
    };

    const problem = ((): CurrencyInputProblem | null => {
      if (isUnreadable) return "unreadable";
      if (value === null) return null;
      if (!allowNegative && value.startsWith("-")) return "negative";
      if (min !== undefined && compareDecimals(value, min) < 0) return "min";
      return max !== undefined && compareDecimals(value, max) > 0 ? "max" : null;
    })();
    const message = () => {
      if (!problem) return "";
      const limit = problem === "min" ? min : problem === "max" ? max : undefined;
      return words.problem(
        problem,
        limit === undefined ? write(cut("1234.5", digits)) : amountOf(limit),
      );
    };

    // The browser and the Field check through the input that FormValue puts right behind the frame.
    const given = useRef("");
    const report = (text: string) => {
      const checked = frame.current?.nextElementSibling as HTMLInputElement | null | undefined;
      // A Field puts the messages of its own `validate` there as well.
      if (checked && (text || checked.validationMessage === given.current)) {
        checked.setCustomValidity(text);
      }
      given.current = text;
    };
    useEffect(() => {
      const text = message();
      if (text !== given.current) report(text);
    });

    const parts = currency ? partsOf("1") : [];
    const at = parts.findIndex(({ type }) => type === "currency");
    const signSide = at < parts.findIndex(({ type }) => type === "integer") ? "start" : "end";
    const isChoice = currencies.length > 1;
    const toPopup = (event: FocusEvent) =>
      popup.current?.contains(event.relatedTarget as Node | null) ?? false;

    return (
      <FormValue
        value={value}
        name={name}
        form={form}
        required={required}
        disabled={ownDisabled}
        readOnly={readOnly}
        focusRef={input}
      >
        {({ disabled, invalid, onFocus, onBlur, "aria-describedby": fieldText, ...field }) => (
          <InputGroup
            ref={frameRef}
            // A Field of its own, or this input would be the control of the one around it, which gets
            // the amount from FormValue.
            render={<BaseField.Root />}
            data-slot="currency-input"
            size={size}
            variant={variant}
            disabled={disabled}
            readOnly={readOnly}
            className={className}
            onFocus={onFocus}
            onBlur={(event) => {
              // The list of currencies belongs to the field.
              if (!toPopup(event)) onBlur(event);
            }}
          >
            <InputGroupInput
              autoComplete="off"
              // The digits of a phone have no minus.
              inputMode={allowNegative ? "text" : "decimal"}
              {...field}
              {...(mergeProps<"input">(
                {
                  onFocus: (event) => {
                    ungroup(event.currentTarget);
                    setIsFocused(true);
                  },
                  onBlur: leave,
                },
                props as object,
              ) as InputGroupInputProps)}
              ref={ref}
              data-slot="currency-input-amount"
              type="text"
              // An amount is written from left to right in every language.
              dir="ltr"
              className={`tabular-nums ${align === "end" ? "text-end rtl:text-start" : "rtl:text-end"}`}
              aria-describedby={[fieldText, describedBy].filter(Boolean).join(" ") || undefined}
              aria-invalid={invalid || ownInvalid}
              value={shown}
              onValueChange={(text) => {
                const exact = parseDecimal(text, locale);
                // Nobody is wrong while they are still writing. The effect above says it again for a
                // submit, but only after the Field has looked.
                if (given.current) report("");
                setOwn({ exact, text });
                say(cut(exact, digits));
              }}
            />
            {currency && (
              // By its name, as each screen reader reads "€" in another way.
              <InputGroupText
                data-slot="currency-input-name"
                className="sr-only"
                suppressHydrationWarning
              >
                {list.nameOf(currency as CurrencyCode)}
              </InputGroupText>
            )}
            {!isChoice && currency && sign !== "none" && (
              <InputGroupAddon align={signSide}>
                <InputGroupText decorative data-slot="currency-input-sign" suppressHydrationWarning>
                  {unmarked(parts[at]?.value ?? currency)}
                </InputGroupText>
              </InputGroupAddon>
            )}
            {isChoice && currency && (
              <InputGroupAddon align="end">
                <Combobox
                  {...list.root}
                  items={list.root.items as unknown as readonly CurrencyCode[]}
                  value={currency as CurrencyCode}
                  onValueChange={(code) => code && code !== currency && choose(code)}
                  itemToStringLabel={list.nameOf}
                  disabled={disabled}
                  readOnly={readOnly}
                >
                  <ComboboxTrigger
                    aria-label={words.currency(list.nameOf(currency as CurrencyCode), currency)}
                    suppressHydrationWarning
                    render={<InputGroupButton />}
                  >
                    {currency}
                    <ChevronDownIcon
                      data-slot="currency-input-chevron"
                      aria-hidden="true"
                      className="text-muted-foreground"
                    />
                  </ComboboxTrigger>
                  <ComboboxContent ref={popup} container={container} anchor={frame} align="end">
                    <ComboboxSearch placeholder={words.search} resultsLabel={words.results} />
                    <RegionList
                      nameOf={list.nameOf}
                      suggestedLabel={words.suggested}
                      emptyLabel={words.empty}
                      readCode
                    />
                  </ComboboxContent>
                </Combobox>
              </InputGroupAddon>
            )}
            {currencyName && currency && (
              <input
                type="hidden"
                name={currencyName}
                value={currency}
                disabled={disabled}
                form={form}
              />
            )}
            {region}
          </InputGroup>
        )}
      </FormValue>
    );
  },
);
