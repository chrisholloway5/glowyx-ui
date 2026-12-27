"use client";

import type { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { PlusIcon, SearchIcon } from "lucide-react";
import {
  createContext,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useContext,
  useEffect,
  useInsertionEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useAsyncOptions } from "../../hooks/use-async-options.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import {
  type AddressFormCell,
  type AddressMemory,
  addressFormCells,
  addressFormFormat,
  addressParts,
  addressTokens,
  isOwnWriting,
  isSameAddress,
  moveAddress,
  regionIn,
} from "../../lib/address-form-fields.js";
import type { Address, AddressField, AddressFormat } from "../../lib/address-formats.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { type CountryCode, countryName } from "../../lib/region-data.js";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from "./autocomplete.js";
import { Button } from "./button.js";
import { CountrySelect, type CountrySelectLabels } from "./country-select.js";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  type FieldProps,
  Fieldset,
  FieldsetLegend,
  type FieldsetProps,
} from "./field.js";
import { FieldMark } from "./form-layout.js";
import { FormValue } from "./form-value.js";
import { InlineMessage } from "./inline-message.js";
import { Input, type InputProps } from "./input.js";
import { NativeSelect, NativeSelectOption } from "./native-select.js";

/** One address that a search offers for what was typed. */
export interface AddressFormSuggestion {
  id: string;
  /** What the list shows: "Hauptstr. 5, 10115 Berlin". */
  label: string;
  /**
   * Its parts. Or a function that asks for them, for a service that gives them only for the address
   * that was chosen.
   */
  address: Partial<Address> | ((signal: AbortSignal) => Promise<Partial<Address>>);
}

/** Why an address has changed, and which of its parts. */
export interface AddressFormChange {
  /**
   * `input`: typed, chosen, or filled in by the browser. `lookup`: a suggestion was taken.
   * `postal-code`: what `onPostalCode` knew.
   */
  reason: "input" | "lookup" | "postal-code";
  fields: readonly AddressField[];
}

export interface AddressFormLabels {
  /**
   * What the parts are called, or a function that says it for a country. Default: their names in
   * that country, in English.
   */
  parts:
    | Partial<Record<AddressField, string>>
    | ((country: string) => Partial<Record<AddressField, string>>);
  /** Behind the name of a field that may stay empty. Default `"(optional)"`. */
  optional: string;
  /** The button that opens the second line. Default `"Add flat, floor or building"`. */
  addLine: string;
  /** Shown in a list of regions while none is chosen. Default `"Choose one"`. */
  chooseRegion: string;
  /** Shown while no country is chosen. Default `"Choose a country"`. */
  chooseCountry: string;
  /** The other words of the list of countries. */
  countries: Partial<CountrySelectLabels>;
  /** Below the postcode. Default `(example) => "For example 10115"`. */
  postalCodeHint: (example: string) => string;
  /** The question about one of another shape. Default "It usually looks like 10115. Is this right?" */
  postalCodeCheck: (code: { example: string; country: string }) => string;
  /** Default `(label) => "City is missing."`. */
  missing: (label: string) => string;
  /** Read once the fields are others. Default `(country) => "Fields changed for Japan"`. */
  changed: (country: string) => string;
  /** Read once a search or a postcode has filled in something. Default `(what) => "Filled in: Berlin"`. */
  filled: (what: string) => string;
  /** The hint in the first line while it is a search. Default `"Start typing your address"`. */
  search: string;
  /** The last entry of its list, which ends the search. Default `"Enter by hand"`. */
  byHand: string;
  /** Read once it has found something. Default `(count) => "5 addresses"`. */
  results: (count: number) => string;
  /** Default `"The search doesn't work right now. Please type the address."` */
  searchFailed: string;
}

const defaultLabels: AddressFormLabels = {
  parts: {},
  optional: "(optional)",
  addLine: "Add flat, floor or building",
  chooseRegion: "Choose one",
  chooseCountry: "Choose a country",
  countries: {},
  postalCodeHint: (example) => `For example ${example}`,
  postalCodeCheck: ({ example }) => `It usually looks like ${example}. Is this right?`,
  missing: (label) => `${label} is missing.`,
  changed: (country) => `Fields changed for ${country}`,
  filled: (what) => `Filled in: ${what}`,
  search: "Start typing your address",
  byHand: "Enter by hand",
  results: (count) => `${count} ${count === 1 ? "address" : "addresses"}`,
  searchFailed: "The search doesn't work right now. Please type the address.",
};

/** An address by its parts. All but the country may be left out. */
export type AddressFormValue = Address;

export interface AddressFormOwnProps extends Pick<BaseCombobox.Portal.Props, "container"> {
  /** The address, when you keep it yourself. An empty country is `""`. */
  value?: AddressFormValue | undefined;
  /** What it starts with, and goes back to when its form resets: `{ country: "DE" }`. */
  defaultValue?: AddressFormValue | undefined;
  /**
   * Called with the whole address at every change. It holds only what its country has a use for: no
   * postcode in Hong Kong.
   */
  onValueChange?: ((address: AddressFormValue, details: AddressFormChange) => void) | undefined;
  /** The countries to choose from. A single one needs no list, and none is shown. Default: all. */
  countries?: readonly CountryCode[] | undefined;
  /** The likely ones, on top of the list. */
  first?: readonly CountryCode[] | undefined;
  /** The name of the group, above the fields. */
  legend?: ReactNode | undefined;
  /**
   * What the browser may fill in: a delivery address, a billing address, either (`"on"`) or nothing.
   * Default `"on"`.
   */
  autoComplete?: "on" | "off" | "shipping" | "billing" | undefined;
  /**
   * Turns the first line into a search: it gets what was typed and gives the addresses that fit. Hand
   * the signal to `fetch`. It is called after a pause, and an old answer never replaces a newer one.
   */
  onLookup?:
    | ((
        query: string,
        country: string,
        signal: AbortSignal,
      ) => Promise<readonly AddressFormSuggestion[]> | readonly AddressFormSuggestion[])
    | undefined;
  /**
   * Gives the city and the region of a postcode, or nothing. They are filled in while empty; what
   * people have typed stays.
   */
  onPostalCode?:
    | ((
        code: string,
        country: string,
        signal: AbortSignal,
      ) => Promise<Pick<Address, "city" | "region"> | null | undefined>)
    | undefined;
  /** What your server says about a field. It goes when the field is corrected, until new errors come. */
  errors?: Partial<Record<AddressField, ReactNode>> | undefined;
  /** Parts it doesn't ask for. They stay in the address as they are. */
  hideFields?: readonly AddressField[] | undefined;
  /** Begins the names that a form sends: `"shipping"` gives `shipping.city`. Without it: `city`. */
  name?: string | undefined;
  /** The height of the fields: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The language of the countries' names. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The words, for another language. */
  labels?: Partial<AddressFormLabels> | undefined;
  /** Your own layout of `AddressFormField`s in place of the country's. */
  children?: ReactNode | undefined;
}

export type AddressFormProps = AddressFormOwnProps &
  Omit<FieldsetProps, keyof AddressFormOwnProps | "onChange">;

interface FormState {
  /** Counts the resets: each begins anew. */
  of: number;
  /** The country whose fields show. While people type another one, it is still the last. */
  country: string;
  /** The second line was asked for. */
  hasLine2: boolean;
  /** The postcode as it was when people left it. Until then nobody is asked about its shape. */
  leftCode: string | undefined;
  /** The search was left. */
  byHand: boolean;
  /** Which of these errors were corrected. */
  errors: AddressFormOwnProps["errors"];
  corrected: readonly AddressField[];
}

const begin = (of: number, country: string): FormState => ({
  of,
  country,
  hasLine2: false,
  leftCode: undefined,
  byHand: false,
  errors: undefined,
  corrected: [],
});

interface AddressFormContextValue
  extends Pick<AddressFormOwnProps, "countries" | "container" | "first" | "onLookup"> {
  address: Address;
  format: AddressFormat;
  /** Whose fields show: a code, or empty while none has been chosen yet. */
  country: string;
  /** The only one there is, which needs no list. */
  only: string | undefined;
  locale: Intl.LocalesArgument;
  words: AddressFormLabels;
  size: FieldSize;
  disabled: boolean;
  state: FormState;
  patch: (change: Partial<FormState>) => void;
  /** Whether the form has this part, in this country. */
  asksFor: (field: AddressField) => boolean;
  nameOf: (field: AddressField) => string;
  labelOf: (field: AddressField) => string;
  tokenOf: (field: AddressField) => string;
  errorOf: (field: AddressField) => ReactNode;
  edit: (field: AddressField, text: string) => void;
  /** Somebody has left the postcode. */
  leaveCode: () => void;
  /** Takes over an address that the search has found. */
  take: (found: Partial<Address>, label: string) => void;
}

const AddressFormContext = createContext<AddressFormContextValue | null>(null);

function useAddressForm(part: string): AddressFormContextValue {
  const context = useContext(AddressFormContext);
  if (!context) throw new Error(`Glowyx UI: ${part} must stand inside an AddressForm.`);
  return context;
}

type AddressPart = (typeof addressParts)[number];

const noAddress: Address = { country: "" };
const none: readonly never[] = [];

/** With an empty part left out, as an address has it. */
function withPart(address: Address, field: AddressPart, text: string): Address {
  const next = { ...address };
  if (text) next[field] = text;
  else delete next[field];
  return next;
}

/**
 * The fields of an address, as its country writes them: their order, their names and what is needed.
 * It holds one address and sends it nowhere by itself.
 */
export const AddressForm = forwardRef<HTMLFieldSetElement, AddressFormProps>(function AddressForm(
  {
    value: givenValue,
    defaultValue = noAddress,
    onValueChange,
    countries,
    first,
    legend,
    autoComplete = "on",
    onLookup,
    onPostalCode,
    errors,
    hideFields = none,
    name,
    size = "md",
    disabled = false,
    locale: givenLocale,
    container,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const locale = useFormatLocale(givenLocale);
  const { announce, region } = useAnnounce();
  const { key, ref } = useFormReset<HTMLFieldSetElement>(forwardedRef);
  const [value, setValue] = useResetValue(key, givenValue, defaultValue, isSameAddress);

  // An address that is somewhere else keeps its list: with none, people couldn't correct it.
  const only =
    countries?.length === 1 && (!value.country || value.country === countries[0])
      ? countries[0]
      : undefined;
  const address = only ? { ...value, country: only } : value;

  const [state, setState] = useState(() => begin(key, address.country));
  if (state.of !== key) setState(begin(key, ""));
  else if (address.country && address.country !== state.country) {
    setState({ ...state, country: address.country });
  }
  const patch = (change: Partial<FormState>) => setState((last) => ({ ...last, ...change }));

  const { country } = state;
  const format = addressFormFormat(country, locale);

  // A browser fills in all fields in one go, before the next render. Each builds on the one before.
  const asked = useRef<Address | null>(null);
  useInsertionEffect(() => {
    asked.current = null;
  });
  const memory = useRef<AddressMemory | null>(null);
  const nowhere = useRef<HTMLElement>(null);
  /** What a postcode has filled in. It may be replaced, unlike what people typed. */
  const filledIn = useRef<Partial<Address>>({});

  const namesIn = (code: string, of: AddressFormat): Partial<Record<AddressField, string>> => ({
    ...of.labels,
    // In a form it says what belongs there, and not that it is the second.
    line2: "Flat, floor or building",
    ...(typeof words.parts === "function" ? words.parts(code) : words.parts),
  });
  const labelsHere = namesIn(country, format);
  const asksFor = (of: AddressFormat, field: AddressField) =>
    !hideFields.includes(field) &&
    (field === "country" || of.lines.some((line) => line.includes(field)));

  /** What a form for this country asks by itself, line by line. */
  const cellsIn = (code: string, of: AddressFormat, now: Address): AddressFormCell[] =>
    addressFormCells(of, (field) => {
      if (hideFields.includes(field)) return false;
      if (field === "line3") return Boolean(now.line3);
      // Few know theirs in these, and nobody without a country is asked for one.
      if (field === "district" && ["", "GB", "IE"].includes(code)) return Boolean(now.district);
      return true;
    });

  function write(last: Address, next: Address, details: AddressFormChange) {
    if (memory.current && isSameAddress(memory.current.of, last)) memory.current.of = next;
    asked.current = next;
    setValue(next);
    if (errors) {
      setState((now) => ({
        ...now,
        errors,
        corrected: [...(now.errors === errors ? now.corrected : []), ...details.fields],
      }));
    }
    onValueChange?.(next, details);
  }

  const place = useAsyncAction(
    async ({ signal }, code: string, inCountry: string) => onPostalCode?.(code, inCountry, signal),
    {
      overlap: "replace",
      onSuccess: (found, code, inCountry) => {
        const last = asked.current ?? address;
        if (!found || last.country !== inCountry || last.postalCode?.trim() !== code) return;
        const { regions } = addressFormFormat(inCountry, locale);
        let next = last;
        const fields: AddressField[] = [];
        for (const part of ["city", "region"] as const) {
          let text = found[part];
          if (part === "region" && regions) text = regionIn({ regions }, text ?? "")?.code;
          if (!text || !isOpenTo(last, part) || last[part] === text) continue;
          next = withPart(next, part, text);
          filledIn.current[part] = text;
          fields.push(part);
        }
        if (fields.length === 0) return;
        write(last, next, { reason: "postal-code", fields });
        announce(words.filled(fields.map((part) => found[part as "city" | "region"]).join(", ")));
      },
    },
  );

  /** Whether a postcode may fill it in: it is empty, or holds what another postcode has put there. */
  const isOpenTo = (now: Address, part: "city" | "region") =>
    asksFor(addressFormFormat(now.country, locale), part) &&
    (!now[part] || now[part] === filledIn.current[part]);

  /** Asks for the place of a postcode as soon as that is complete. */
  function askPlace(now: Address, hasLeft = false) {
    place.cancel();
    const code = now.postalCode?.trim();
    if (!onPostalCode || !code || !now.country) return;
    if (!isOpenTo(now, "city") && !isOpenTo(now, "region")) return;
    const { postalPattern } = addressFormFormat(now.country, locale);
    if (postalPattern ? postalPattern.test(code) : hasLeft) void place.run(code, now.country);
  }

  function changeCountry(last: Address, code: string) {
    // While the field is empty, somebody is about to write another one there.
    if (!code) {
      write(last, { ...last, country: "" }, { reason: "input", fields: ["country"] });
      return;
    }
    const fromCountry = last.country || country;
    const from = addressFormFormat(fromCountry, locale);
    const to = addressFormFormat(code, locale);
    const moved = moveAddress(last, code, {
      from,
      to,
      fromCountry,
      memory: memory.current,
      hidden: hideFields,
    });
    const fields = [...addressParts, "country" as const].filter(
      (part) => (last[part] ?? "") !== (moved.address[part] ?? ""),
    );
    write(last, moved.address, { reason: "input", fields });
    memory.current = moved.memory;
    askPlace(moved.address);

    const asks = (inCountry: string, of: AddressFormat) => {
      const names = namesIn(inCountry, of);
      return cellsIn(inCountry, of, moved.address)
        .map(({ field }) => names[field])
        .join("\n");
    };
    if (asks(fromCountry, from) !== asks(code, to)) {
      announce(words.changed(countryName(code, locale)));
    }
  }

  const nameOf = (field: AddressField) => (name ? `${name}.${field}` : field);
  const context: AddressFormContextValue = {
    address,
    format,
    country,
    only,
    countries,
    first,
    onLookup,
    container,
    locale,
    words,
    size,
    disabled,
    state,
    patch,
    asksFor: (field) => asksFor(format, field),
    nameOf,
    labelOf: (field) => labelsHere[field] ?? field,
    tokenOf: (field) =>
      autoComplete === "on" || autoComplete === "off"
        ? autoComplete === "off"
          ? "off"
          : addressTokens[field]
        : `${autoComplete} ${addressTokens[field]}`,
    errorOf: (field) =>
      state.errors === errors && state.corrected.includes(field) ? undefined : errors?.[field],
    edit(field, text) {
      const last = asked.current ?? address;
      if ((last[field] ?? "") === text) return;
      if (field === "country") {
        changeCountry(last, text);
        return;
      }
      const next = withPart(last, field, text);
      write(last, next, { reason: "input", fields: [field] });
      if (field === "postalCode") askPlace(next);
    },
    leaveCode() {
      const now = asked.current ?? address;
      if (!format.postalPattern) askPlace(now, true);
      const question = checkCode(now.postalCode, context);
      if (question && now.postalCode !== state.leftCode) announce(question);
      patch({ leftCode: now.postalCode ?? "" });
    },
    take(found, label) {
      const last = asked.current ?? address;
      const code = found.country || last.country || country;
      const to = addressFormFormat(code, locale);
      let next: Address = { ...last, country: code };
      // All of the place is another one now. Who lives there stays, and so does a flat they typed.
      for (const part of ["line1", "district", "city", "region", "postalCode"] as const) {
        const isUsed = to.lines.some((line) => line.includes(part));
        const given = (isUsed && found[part]) || "";
        const text = part === "region" && to.regions ? (regionIn(to, given)?.code ?? "") : given;
        next = withPart(next, part, part === "line1" ? text || (last.line1 ?? "") : text);
      }
      for (const part of ["line2", "line3"] as const) {
        if (found[part]) next = withPart(next, part, found[part]);
      }
      const fields = [...addressParts, "country" as const].filter(
        (part) => (last[part] ?? "") !== (next[part] ?? ""),
      );
      place.cancel();
      memory.current = null;
      if (fields.length > 0) write(last, next, { reason: "lookup", fields });
      announce(words.filled(label));
    },
  };

  return (
    <AddressFormContext.Provider value={context}>
      <Fieldset
        data-slot="address-form"
        data-country={country || undefined}
        {...props}
        ref={ref}
        disabled={disabled}
      >
        {legend != null && legend !== false && <FieldsetLegend>{legend}</FieldsetLegend>}
        {children ?? <Fields cells={cellsIn(country, format, address)} />}
        {/* Without a list, the country still belongs to what the form sends. */}
        {only && asksFor(format, "country") && (
          <BaseField.Root name={nameOf("country")} render={contentsOnly}>
            <FormValue value={only} disabled={disabled} focusRef={nowhere}>
              {() => null}
            </FormValue>
          </BaseField.Root>
        )}
        {region}
      </Fieldset>
    </AddressFormContext.Provider>
  );
});

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/** The question about a postcode of another shape than its country's, or nothing. */
function checkCode(
  code: string | undefined,
  { format, words, country, locale }: AddressFormContextValue,
): string | undefined {
  const { postalPattern, postalExample } = format;
  if (!code?.trim() || !postalPattern || !postalExample || postalPattern.test(code.trim())) return;
  return words.postalCodeCheck({ example: postalExample, country: countryName(country, locale) });
}

/** Below 25rem each field has the whole line. A field's own rem: with larger text it happens sooner. */
const spans: Record<AddressFormCell["span"], string> = {
  2: "@min-[25rem]/address-form:col-span-2",
  3: "@min-[25rem]/address-form:col-span-3",
  4: "@min-[25rem]/address-form:col-span-4",
  6: "",
};

const gaps: Record<FieldSize, { grid: string; field: string }> = {
  sm: { grid: "-mt-3.5 gap-x-3", field: "pt-3.5" },
  md: { grid: "-mt-5 gap-x-4", field: "pt-5" },
  lg: { grid: "-mt-6 gap-x-4", field: "pt-6" },
};

/**
 * Fields beside each other share their rows: labels end on one line, however long one of them is, and
 * so do the controls below. The room between two lines is a padding, as a gap would come between a
 * label and its control as well.
 */
const shared = cn(
  "row-span-4 grid grid-rows-subgrid gap-0",
  "[&>:not([data-slot^=field-])]:row-start-2",
  "[&>[data-slot=field-label]]:row-start-1 [&>[data-slot=field-label]]:mb-(--glowyx-field-gap,--spacing(1.5)) [&>[data-slot=field-label]]:self-end",
  "[&>[data-slot=field-description]]:row-start-3 [&>[data-slot=field-description]]:mt-(--glowyx-field-gap,--spacing(1.5))",
  "[&>[data-slot=field-error]]:row-start-3 [&>[data-slot=field-error]]:mt-(--glowyx-field-gap,--spacing(1.5)) [&:has(>[data-slot=field-description])>[data-slot=field-error]]:row-start-4",
);

/** The country's own layout. */
function Fields({ cells }: { cells: readonly AddressFormCell[] }) {
  const { country, only, size, asksFor } = useAddressForm("AddressForm");
  const grid = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  // The fields that were moved come back softly. The country keeps still: people are in it.
  const layout = cells.map(({ field, span }) => `${field} ${span}`).join();
  const before = useRef({ country, layout });
  useIsomorphicLayoutEffect(() => {
    const was = before.current;
    before.current = { country, layout };
    if (reducedMotion || was.country === country || was.layout === layout) return;
    for (const field of grid.current?.children ?? []) {
      if ((field as HTMLElement).dataset.part === "country") continue;
      field.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
    }
  }, [country, layout, reducedMotion]);

  return (
    <div
      data-slot="address-form-fields"
      // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
      className="@container/address-form w-full min-w-0 [contain-intrinsic-inline-size:min(16rem,75vw)]"
    >
      <div
        ref={grid}
        data-slot="address-form-grid"
        className={cn("grid grid-cols-6", gaps[size].grid)}
      >
        {!only && asksFor("country") && (
          <AddressFormField
            key="country"
            field="country"
            className={cn("col-span-full", gaps[size].field)}
          />
        )}
        {/* By name and not by place: a field that moves is the same one, with its text and its focus. */}
        {cells.map(({ field, span }) => (
          <AddressFormField
            key={field}
            field={field}
            className={cn(
              "col-span-full",
              spans[span],
              gaps[size].field,
              span < 6 && shared,
              // The button belongs to the line above it, and has some room of its own around its words.
              field === "line2" && "data-folded:-mb-2 data-folded:pt-1",
            )}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * Runs once a press is over, or soon where there is none. A line that appears as soon as a field is
 * left moves what is below it, and the press that left the field would miss its button.
 */
function afterPress(run: () => void): () => void {
  const stop = () => {
    clearTimeout(timer);
    document.removeEventListener("pointerup", onUp, true);
  };
  const finish = () => {
    stop();
    run();
  };
  const onUp = () => {
    clearTimeout(timer);
    // The click comes right after it.
    timer = setTimeout(finish);
  };
  let timer = setTimeout(finish, 300);
  document.addEventListener("pointerup", onUp, true);
  return stop;
}

/** The postcode. Its shape is looked at once it is left. */
function CodeInput(props: InputProps) {
  const leave = useStableCallback(useAddressForm("AddressFormField").leaveCode);
  const stop = useRef<(() => void) | null>(null);
  const forget = useStableCallback(() => stop.current?.());
  useEffect(() => forget, [forget]);
  return (
    <Input
      {...props}
      onFocus={forget}
      onBlur={() => {
        forget();
        stop.current = afterPress(leave);
      }}
    />
  );
}

/** In a list that is closed, Escape would empty the field. An address is too much work for that. */
function keepOnEscape(
  event: KeyboardEvent<HTMLElement>,
  isOpen = event.currentTarget.getAttribute("aria-expanded") === "true",
) {
  if (event.key !== "Escape" || isOpen) return;
  event.preventDefault();
  (event as typeof event & { preventBaseUIHandler?: () => void }).preventBaseUIHandler?.();
}

/** Three letters are enough for a search, and two in a script where each says more. */
const isEnough = (text: string) =>
  [...text.trim()].length >=
  (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(text) ? 2 : 3);

type StreetSearchProps = Pick<InputProps, "size" | "required" | "disabled" | "autoComplete"> &
  Required<Pick<AddressFormOwnProps, "onLookup">>;

/** The first line as a search. It is a text field all the same: what people type is the address. */
function StreetSearch({
  onLookup,
  size,
  required,
  disabled,
  autoComplete,
}: StreetSearchProps & { onLookup: NonNullable<AddressFormOwnProps["onLookup"]> }) {
  const { address, country, words, state, patch, edit, take, container } =
    useAddressForm("AddressFormField");
  const text = address.line1 ?? "";

  const search = useAsyncOptions<AddressFormSuggestion>({
    load: async ({ query, signal }) => ({
      items: await onLookup(query, address.country || country, signal),
    }),
    // The same street is another one in the next country.
    cache: false,
    initialItems: none,
  });
  const parts = useAsyncAction(
    ({ signal }, { address: found }: AddressFormSuggestion) =>
      typeof found === "function" ? found(signal) : found,
    {
      overlap: "replace",
      onSuccess: (found, { label }) => {
        take(found, label);
        search.setQuery(found.line1 ?? text, { reason: "item-press" });
      },
    },
  );
  // Open already while it waits for an answer. Escape then keeps the list from coming up.
  const isOpen = useRef(false);
  /** Somebody types. The browser's own list would lie over this one, so it stays away until they leave. */
  const [isSearching, setIsSearching] = useState(false);
  const isBusy = useSteadyPending(search.status === "loading" || parts.pending);
  const hasFailed = search.status === "error" || parts.error !== null;

  const byHand = useMemo(() => ({ id: "", label: words.byHand, address: {} }), [words.byHand]);
  const offers =
    state.byHand || search.items.length === 0 ? (none as never[]) : [...search.items, byHand];

  return (
    <>
      <Autocomplete<AddressFormSuggestion>
        value={text}
        items={offers}
        // They come from the search, and fit by its own rules.
        filter={null}
        itemToStringValue={(item) => item.label}
        required={required}
        disabled={disabled}
        onOpenChange={(open) => {
          isOpen.current = open;
          search.onOpenChange(open);
        }}
        onValueChange={(next, { reason, event }) => {
          // The text of a suggestion is all of the address, and this is one line of it.
          if (reason === "item-press") return;
          edit("line1", next);
          parts.cancel();
          parts.reset();
          const { type, inputType } = event as InputEvent;
          const isTyped =
            type === "compositionend" || (inputType && inputType !== "insertReplacementText");
          // Whoever begins anew may want to be helped again.
          if (!next.trim()) patch({ byHand: false });
          setIsSearching(Boolean(isTyped && next && !state.byHand));
          search.setQuery(isTyped && !state.byHand && isEnough(next) ? next : "");
        }}
        onItemSelect={(item) => {
          if (item === byHand) {
            patch({ byHand: true });
            setIsSearching(false);
            search.setQuery("");
          } else void parts.run(item);
        }}
      >
        <AutocompleteInput
          size={size}
          icon={<SearchIcon />}
          loading={isBusy}
          placeholder={words.search}
          autoComplete={isSearching ? "off" : autoComplete}
          onBlur={() => setIsSearching(false)}
          // Without the last entry, which is no address.
          statusLabel={(count) => (count > 1 ? words.results(count - 1) : "")}
          onKeyDown={(event) => keepOnEscape(event, isOpen.current)}
        />
        <AutocompleteContent container={container}>
          <AutocompleteList>
            {(item: AddressFormSuggestion) => (
              <AutocompleteItem
                key={item.id}
                value={item}
                highlightMatch={item !== byHand}
                className={
                  item === byHand
                    ? "mt-2 text-muted-foreground before:absolute before:inset-x-0 before:-top-1 before:h-px before:bg-border"
                    : undefined
                }
              >
                {item.label}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <InlineMessage data-slot="address-form-search-failed" live="polite">
        {hasFailed ? words.searchFailed : ""}
      </InlineMessage>
    </>
  );
}

export interface AddressFormFieldOwnProps {
  /** The part of the address. Where its country has no use for it, nothing is drawn. */
  field: AddressField;
  /** Its name. Default: what the country calls it. */
  label?: ReactNode | undefined;
  /** A line below it. The postcode has one of its own: an example. */
  description?: ReactNode | undefined;
  /** Whether it has to be filled in. Default: the name, and what the country's mail needs. */
  required?: boolean | undefined;
}

export type AddressFormFieldProps = AddressFormFieldOwnProps &
  Omit<FieldProps, "name" | "invalid" | "children" | keyof AddressFormFieldOwnProps>;

/** One field of the address, for a layout of your own inside an `AddressForm`. */
export const AddressFormField = forwardRef<HTMLDivElement, AddressFormFieldProps>(
  function AddressFormField({ field, label, description, required: givenRequired, ...props }, ref) {
    const form = useAddressForm("AddressFormField");
    const { address, format, country, locale, words, size, disabled, state } = form;
    const input = useRef<HTMLInputElement>(null);
    if (!form.asksFor(field) || (field === "country" && form.only)) return null;

    const text = address[field] ?? "";
    const required =
      givenRequired ?? (["country", "name"].includes(field) || format.required.includes(field));
    const error = form.errorOf(field);
    const hasError = error != null && error !== false && error !== "";
    // An open second line that is empty makes people wonder what belongs there.
    const isFolded = field === "line2" && !text && !state.hasLine2 && !required && !hasError;
    const control = { size, required, disabled, autoComplete: form.tokenOf(field) };
    const edit = (next: string) => form.edit(field, next);

    let drawn: ReactNode;
    if (field === "country") {
      drawn = (
        <CountrySelect
          {...control}
          countries={form.countries}
          first={form.first}
          locale={locale}
          container={form.container}
          placeholder={words.chooseCountry}
          labels={words.countries}
          value={(text || null) as CountryCode | null}
          onValueChange={(code) => edit(code ?? "")}
          onKeyDown={(event) => keepOnEscape(event)}
        />
      );
    } else if (field === "region" && format.regions) {
      const isOwn = isOwnWriting(country, locale);
      drawn = (
        <NativeSelect
          {...control}
          placeholder={words.chooseRegion}
          // For one that isn't in the list, a select would show the first that is.
          value={regionIn(format, text)?.code ?? null}
          onValueChange={edit}
        >
          {format.regions.map(({ code, name, localName }) => (
            <NativeSelectOption key={code} value={code}>
              {(isOwn && localName) || name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      );
    } else if (field === "line1" && form.onLookup) {
      drawn = <StreetSearch {...control} onLookup={form.onLookup} />;
    } else if (field === "postalCode") {
      drawn = (
        <CodeInput
          {...control}
          value={text}
          onValueChange={edit}
          autoCapitalize="characters"
          spellCheck={false}
          // Text, since a number would lose its zeros. Letters need the whole keyboard.
          inputMode={/^[\d -]+$/.test(format.postalExample ?? "") ? "numeric" : undefined}
        />
      );
    } else {
      drawn = (
        <Input
          {...control}
          ref={input}
          value={text}
          onValueChange={edit}
          tabIndex={isFolded ? -1 : undefined}
        />
      );
    }

    const named = (
      <>
        <FieldLabel>
          {label ?? form.labelOf(field)}
          {!required && (
            <>
              {" "}
              <FieldMark label={words.optional} />
            </>
          )}
        </FieldLabel>
        {drawn}
      </>
    );
    const question =
      field === "postalCode" && state.leftCode !== undefined ? checkCode(text, form) : undefined;
    const hint =
      description ??
      (field === "postalCode" && format.postalExample
        ? words.postalCodeHint(format.postalExample)
        : undefined);
    return (
      <Field
        ref={ref}
        name={form.nameOf(field)}
        invalid={hasError || undefined}
        data-part={field}
        data-folded={isFolded ? "" : undefined}
        {...props}
      >
        {isFolded && (
          <Button
            variant="ghost"
            size="sm"
            data-slot="address-form-add-line"
            className="-ms-2.5 h-auto min-h-8 max-w-full self-start whitespace-normal text-start text-muted-foreground"
            disabled={disabled}
            onClick={() => {
              // At once: the button goes, and the focus would go with it.
              flushSync(() => form.patch({ hasLine2: true }));
              input.current?.focus();
            }}
          >
            <PlusIcon />
            {words.addLine}
          </Button>
        )}
        {field === "line2" ? (
          // In the page all the same, where a browser that fills in an address finds it.
          <div
            data-slot="address-form-line2"
            aria-hidden={isFolded || undefined}
            className={
              isFolded ? "-mt-(--glowyx-field-gap,--spacing(1.5)) h-0 overflow-hidden" : "contents"
            }
          >
            {named}
          </div>
        ) : (
          named
        )}
        {(question ?? hint) != null && (
          <FieldDescription>
            {question ? <InlineMessage tone="warning">{question}</InlineMessage> : hint}
          </FieldDescription>
        )}
        <BaseField.Validity>
          {({ validity }) => {
            const problem =
              (hasError && error) || (validity.valueMissing && words.missing(form.labelOf(field)));
            // Without one of ours it is the browser's, or that of the Form around it.
            return problem ? <FieldError>{problem}</FieldError> : <FieldError />;
          }}
        </BaseField.Validity>
      </Field>
    );
  },
);
