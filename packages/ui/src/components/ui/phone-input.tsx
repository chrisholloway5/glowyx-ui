"use client";

import type { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Field as BaseField } from "@base-ui/react/field";
import { mergeProps } from "@base-ui/react/merge-props";
import { ChevronDownIcon, GlobeIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  type FocusEvent,
  forwardRef,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { FieldSize } from "../../lib/field-styles.js";
import type { FieldVariant } from "../../lib/field-variants.js";
import { hasFocusGoneOn } from "../../lib/focus-after-menu.js";
import {
  cleanPhone,
  groupPhone,
  movePhone,
  type PhoneEntry,
  type PhoneProblem,
  phoneProblem,
  readPhone,
  showPhone,
} from "../../lib/phone-entry.js";
import { parsePhone } from "../../lib/phone-number.js";
import { type CountryCode, callingCodes, countryCodes } from "../../lib/region-data.js";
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
import { RegionCode, RegionList, useRegionList } from "./region-list.js";
import { ComboboxSearch, ComboboxTrigger } from "./searchable-select.js";

/** What is known of a number beside its value. */
export interface PhoneInputDetails {
  /** Whose number it is, or `null` while nobody can tell. */
  country: CountryCode | null;
  /** The digits after the calling code: "301234567". */
  national: string;
  /** Whether it has as many digits as numbers there have. */
  isPossible: boolean;
}

/** What is wrong with a number that is not empty. */
export type PhoneInputProblem = PhoneProblem;

/** The words that the field says. */
export interface PhoneInputLabels {
  /** The name of the country button. Default `(name, code) => "Country, Germany +49"`, and "Country" for none. */
  country: (name: string | null, code: string | null) => string;
  /** The hint in the search of the list. Default "Find a country". */
  search: string;
  /** Read once people stop typing in the search. Default `(count) => "5 results"`. */
  results: (count: number) => string;
  /** The name of the group on top of the list. Default "Suggested". */
  suggested: string;
  /** Shown when no country fits what was typed. Default "No country found". */
  empty: string;
  /** Read once when somebody types a letter. Default "Only digits can be typed here". */
  refused: string;
  /** The message for each problem, for a FieldError and for the browser. */
  problem: (problem: PhoneInputProblem) => string;
}

export interface PhoneInputOwnProps extends Pick<BaseCombobox.Portal.Props, "container"> {
  /** The number as `"+49301234567"`, or `""`, when you keep it yourself. */
  value?: string | undefined;
  /** The number at the start, and after a reset of the form. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs when the number or its country changes, also while it is empty or isn't whole yet. */
  onValueChange?: ((value: string, details: PhoneInputDetails) => void) | undefined;
  /**
   * Whose numbers people can write without a code. Without it they choose one, or begin with a plus.
   * It may come later, once you know where people are: it counts while the field is untouched.
   */
  defaultCountry?: CountryCode | undefined;
  /** The countries whose numbers are taken. Default: all. With one, its code stands there without a list. */
  countries?: readonly CountryCode[] | undefined;
  /** The likely ones, on top of the list. */
  first?: readonly CountryCode[] | undefined;
  /** What the button before the number shows: the country and its code, the code alone, or there is none. Default `"full"`. */
  countryDisplay?: "full" | "code" | "none" | undefined;
  /** Your own check of a number that has the right length, such as the one of a library. */
  validate?: ((value: string) => boolean) | undefined;
  /** The language of the countries' names. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Names of countries in place of the browser's, by code. */
  names?: Readonly<Partial<Record<CountryCode, string>>> | undefined;
  /** The height and the text, as Button's: 32, 40 or 44px high. Default `"md"`. */
  size?: FieldSize | undefined;
  /** The look: a border, a soft fill, or neither until it has the focus. Default `"outline"`, or what a `FieldVariantProvider` around it says. */
  variant?: FieldVariant | undefined;
  /** The words, for another language. */
  labels?: Partial<PhoneInputLabels> | undefined;
  /** Styles the frame around the button and the input. */
  className?: string | undefined;
}

/** Every attribute of an input but `type`. */
export type PhoneInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "type" | keyof PhoneInputOwnProps
> &
  PhoneInputOwnProps;

const problems: Record<PhoneInputProblem, string> = {
  short: "This phone number is too short.",
  long: "This phone number is too long.",
  country: "Choose a country, or start with + and its code.",
  unsupported: "Numbers from this country can't be used here.",
  other: "This phone number can't be right. Check its digits.",
};

const defaultLabels: PhoneInputLabels = {
  country: (name, code) => (name ? `Country, ${name} ${code}` : "Country"),
  search: "Find a country",
  results: (count) => `${count} ${count === 1 ? "result" : "results"}`,
  suggested: "Suggested",
  empty: "No country found",
  refused: "Only digits can be typed here",
  problem: (problem) => problems[problem],
};

const plusCode = (country: CountryCode) => `+${callingCodes[country]}`;

/**
 * A phone number in any form people write it. Its value is the international number, `"+49301234567"`,
 * which is also what a form gets. `className` styles the frame; `ref` and every other prop go to the
 * input.
 */
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(function PhoneInput(
  {
    value: valueProp,
    defaultValue = "",
    onValueChange,
    countries,
    // With one country there is nothing to choose.
    defaultCountry = countries?.length === 1 ? countries[0] : undefined,
    first,
    countryDisplay = "full",
    validate,
    locale,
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
  const only = countries?.length === 1 ? countries[0] : undefined;
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const { key, ref: resetRef } = useFormReset<HTMLInputElement>();
  const ref = useMergedRefs(input, resetRef, forwardedRef);
  const { announce, region } = useAnnounce();
  const list = useRegionList({
    kind: "country",
    codes: countries ?? countryCodes,
    first,
    names,
    locale,
  });

  const show = (value: string, country: CountryCode | null = null) =>
    showPhone(value, country, countryDisplay === "none");
  const [entry, setEntry] = useState(() => show(valueProp ?? defaultValue, defaultCountry));
  const [resets, setResets] = useState(key);
  /** The value as its owner knows it: what came last, or what we said since. */
  const [known, setKnown] = useState(valueProp);
  const [home, setHome] = useState(defaultCountry);
  if (resets !== key) {
    setResets(key);
    setEntry(show(valueProp ?? defaultValue, defaultCountry));
  } else if (valueProp !== undefined && valueProp !== known) {
    // Not what we said last, so its owner has another one, or none.
    setKnown(valueProp);
    setEntry(show(valueProp, entry.country));
  } else if (home !== defaultCountry) {
    setHome(defaultCountry);
    // Not under the hands of somebody who writes or has chosen.
    if (!entry.text && entry.country === (home ?? null)) setEntry(show("", defaultCountry));
  }

  const update = (next: PhoneEntry) => {
    setEntry(next);
    if (next.value === entry.value && next.country === entry.country) return;
    setKnown(next.value);
    const phone = parsePhone(next.value);
    onValueChange?.(next.value, {
      country: next.country,
      national: phone?.national ?? "",
      isPossible: phone?.isPossible ?? false,
    });
  };

  // A whole number is checked by the browser and the Field through the input that FormValue puts
  // right behind the frame, where `required` is checked too.
  const problem = phoneProblem(entry, countries, validate);
  const message = problem ? words.problem(problem) : "";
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
    if (message !== given.current) report(message);
  });

  /** Where the caret goes, in a text that isn't the one that was typed. */
  const caret = useRef<number | null>(null);
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  useIsomorphicLayoutEffect(() => {
    const at = caret.current;
    caret.current = null;
    if (at === null || !input.current) return;
    // React puts the old text back later than this, which would take the caret to the end.
    if (input.current.value !== entry.text) input.current.value = entry.text;
    input.current.setSelectionRange(at, at);
  });

  /** Letters are refused once in a while, not at each of them. */
  const refused = useRef(false);
  const take = (element: HTMLInputElement, inputType: string | undefined) => {
    const typed = /^(?:insert(?:Text|CompositionText|FromComposition)|delete.*)$/.test(
      inputType ?? "",
    );
    const text = cleanPhone(element.value, !typed);
    if (text !== element.value) {
      const at = element.selectionStart ?? element.value.length;
      caret.current = typed ? cleanPhone(element.value.slice(0, at), false).length : text.length;
      renderAgain();
      if (typed && !refused.current) {
        refused.current = true;
        announce(words.refused);
      }
    }
    const next = readPhone(text, only ?? entry.country);
    // Nobody is wrong while they are still writing. The effect above says it again for a submit, but
    // only after the Field has looked.
    if (given.current) report("");
    if (next.country && next.country !== entry.country) {
      announce(words.country(list.nameOf(next.country), plusCode(next.country)));
    }
    update(next);
  };

  const shownCountry = entry.country && (
    <>
      {countryDisplay === "full" && <RegionCode hidden>{entry.country}</RegionCode>}
      <span dir="ltr" data-slot="phone-input-code" className="tabular-nums">
        {plusCode(entry.country)}
      </span>
    </>
  );

  const choosing = useRef(false);
  const toPopup = (event: FocusEvent) =>
    popup.current?.contains(event.relatedTarget as Node | null) ?? false;

  return (
    <FormValue
      value={entry.value}
      name={name}
      form={form}
      required={required}
      disabled={ownDisabled}
      readOnly={readOnly}
      focusRef={input}
    >
      {({ disabled, invalid, onFocus, onBlur, "aria-describedby": fieldText, ...field }) => (
        <InputGroup
          ref={frame}
          // A Field of its own, or this input would be the control of the one around it, which gets
          // the number from FormValue.
          render={<BaseField.Root />}
          data-slot="phone-input"
          size={size}
          variant={variant}
          disabled={disabled}
          readOnly={readOnly}
          className={className}
          onFocus={onFocus}
          onBlur={(event) => {
            // The list of countries belongs to the field.
            if (!toPopup(event)) onBlur(event);
          }}
        >
          {countryDisplay !== "none" && only && (
            <InputGroupAddon divided>
              <InputGroupText>{shownCountry}</InputGroupText>
            </InputGroupAddon>
          )}
          {countryDisplay !== "none" && !only && (
            <InputGroupAddon divided>
              <Combobox
                {...list.root}
                items={list.root.items as unknown as readonly CountryCode[]}
                value={entry.country}
                onValueChange={(country) => country && update(movePhone(entry, country))}
                onOpenChange={(open, details) => {
                  choosing.current = !open && details.reason === "item-press";
                  list.root.onOpenChange(open, details);
                }}
                itemToStringLabel={list.nameOf}
                disabled={disabled}
                readOnly={readOnly}
              >
                <ComboboxTrigger
                  aria-label={
                    entry.country
                      ? words.country(list.nameOf(entry.country), plusCode(entry.country))
                      : words.country(null, null)
                  }
                  suppressHydrationWarning
                  render={<InputGroupButton />}
                >
                  {!entry.country && <GlobeIcon aria-hidden="true" />}
                  {shownCountry}
                  <ChevronDownIcon
                    data-slot="phone-input-chevron"
                    aria-hidden="true"
                    className="text-muted-foreground"
                  />
                </ComboboxTrigger>
                <ComboboxContent
                  ref={popup}
                  container={container}
                  anchor={frame}
                  align="start"
                  // After a choice people go on with the number; otherwise back to where they were,
                  // unless they have pressed something else.
                  finalFocus={() =>
                    choosing.current
                      ? input.current
                      : !hasFocusGoneOn("[data-slot=combobox-content]")
                  }
                >
                  <ComboboxSearch placeholder={words.search} resultsLabel={words.results} />
                  <RegionList
                    nameOf={list.nameOf}
                    suggestedLabel={words.suggested}
                    emptyLabel={words.empty}
                    renderEnd={(country) => (
                      <span
                        data-slot="phone-input-calling-code"
                        className="ms-auto text-muted-foreground tabular-nums"
                      >
                        {/* Not on the span: its margin has to follow the page. */}
                        <bdi dir="ltr">{plusCode(country)}</bdi>
                      </span>
                    )}
                  />
                </ComboboxContent>
              </Combobox>
            </InputGroupAddon>
          )}
          <InputGroupInput
            autoComplete="tel"
            {...field}
            {...(mergeProps<"input">(
              {
                onCompositionEnd: (event) => take(event.currentTarget, "insertFromComposition"),
                onBlur: () => {
                  refused.current = false;
                  setEntry(groupPhone);
                },
              },
              props as object,
            ) as InputGroupInputProps)}
            ref={ref}
            data-slot="phone-input-number"
            type="tel"
            // A number is written from left to right in every language, and stands beside its country.
            dir="ltr"
            className="tabular-nums rtl:text-end"
            aria-describedby={[fieldText, describedBy].filter(Boolean).join(" ") || undefined}
            aria-invalid={invalid || ownInvalid}
            value={entry.text}
            onValueChange={(text, { event }) => {
              const { isComposing, inputType } = event as InputEvent;
              if (isComposing) setEntry({ ...entry, text });
              else if (input.current) take(input.current, inputType);
            }}
          />
          {region}
        </InputGroup>
      )}
    </FormValue>
  );
});
