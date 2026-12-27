"use client";

import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";
import {
  type ClipboardEvent,
  type ComponentPropsWithoutRef,
  type FocusEvent,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import type { AsyncOptionsPage, AsyncOptionsRequest } from "../../hooks/use-async-options.js";
import { useDateSettings } from "../../hooks/use-date-settings.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { AsyncCombobox, type AsyncComboboxLabels } from "./async-combobox.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { FormValue } from "./form-value.js";

export interface Company {
  id: string;
  /** The legal name. */
  name: string;
  /** The legal form, such as `"GmbH"`. */
  form?: string | undefined;
  /** The number in the register. */
  number?: string | undefined;
  /** What that number is called, such as `"HRB"`. */
  numberLabel?: string | undefined;
  /** The lines of the address. The last one is taken for the town. */
  address?: readonly string[] | undefined;
  country?: string | undefined;
  state: "active" | "closing" | "closed";
  /** Since when it is closing or closed: `"2024"` or `"2024-03-01"`. */
  since?: string | undefined;
}

export interface CompanyLookupLabels extends AsyncComboboxLabels {
  /** The button of the card. Default `"Change"`. */
  change: string;
  /** Default `"Not in the list"`. */
  notInList: string;
  /** The way back from typing by hand. Default `"Search the register"`. */
  search: string;
  /** Default `"Closed"`, or `"Closed since 2024"`. */
  closed: (since: string | undefined) => string;
  /** Default `"Closing"`, or `"Closing since 2024"`. */
  closing: (since: string | undefined) => string;
  /** Said in an option that `allowClosed={false}` shuts out. Default `"can't be chosen"`. */
  refused: string;
}

const english = {
  change: "Change",
  notInList: "Not in the list",
  search: "Search the register",
  closed: (since: string | undefined) => (since ? `Closed since ${since}` : "Closed"),
  closing: (since: string | undefined) => (since ? `Closing since ${since}` : "Closing"),
  refused: "can't be chosen",
  empty: "No company found",
};

export interface CompanyLookupDetails {
  reason: "choose" | "clear" | "by-hand";
  /** Refuses the change. */
  cancel: () => void;
}

export interface CompanyLookupOwnProps {
  /** Asks your register for the companies that fit `query`, which is passed on as it was typed. */
  load: (request: AsyncOptionsRequest) => Promise<AsyncOptionsPage<Company>>;
  /** The chosen company, `null` for none. Default none. */
  value?: Company | null | undefined;
  /** The company that is chosen to begin with. Default none. */
  defaultValue?: Company | null | undefined;
  onValueChange?: ((company: Company | null, details: CompanyLookupDetails) => void) | undefined;
  /** Whether a closed company can be chosen, with a warning. Default `true`. */
  allowClosed?: boolean | undefined;
  /** What stands there instead when somebody types a company in by hand. Default none. */
  byHand?: ReactNode | ((name: string) => ReactNode) | undefined;
  /** The country that goes without saying, and is left out of the card. Default none. */
  country?: string | undefined;
  /** How many letters it takes to search. Default `2`. */
  minLength?: number | undefined;
  /** How long the typing has to pause, in milliseconds. A paste searches at once. Default `250`. */
  delay?: number | undefined;
  /** The name in a form, which gets the company's id. */
  name?: string | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The height of the field. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Whether something must be chosen before the form is sent. Default `false`. */
  required?: boolean | undefined;
  /** Whether the choice is fixed. Default `false`. */
  readOnly?: boolean | undefined;
  /** Whether it is out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** What shows while nothing is typed. Default none. */
  placeholder?: string | undefined;
  /** The language of the day since when. Default the browser's. */
  locale?: string | undefined;
  /** The words, in English unless you give others. Default English. */
  labels?: Partial<CompanyLookupLabels> | undefined;
  /** Called with what `load` threw. Default: it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
}

export type CompanyLookupProps = CompanyLookupOwnProps &
  Omit<ComponentPropsWithoutRef<"input">, keyof CompanyLookupOwnProps | "children" | "multiple">;

/** What can take the focus among your own fields. */
const FIRST = "input:not([type=hidden]), select, textarea, button, a[href]";
const sameId = (a: Company | null, b: Company | null) => a?.id === b?.id;
const town = (company: Company) => company.address?.at(-1);
const numberOf = ({ number, numberLabel }: Company) =>
  number && [numberLabel, number].filter(Boolean).join(" ");
const plainName = (name: string) => name.trim().toLowerCase();
/** The legal form, unless the name ends with it. */
const formOf = ({ name, form }: Company) =>
  form && plainName(name).endsWith(plainName(form)) ? undefined : form;

function dayOf(since: string | undefined, locale: Intl.LocalesArgument): string | undefined {
  // A year alone stays as it is.
  if (!since || !/^\d{4}-\d\d-\d\d/.test(since)) return since;
  const date = new Date(since);
  if (Number.isNaN(date.getTime())) return since;
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}

/** The facts that tell apart the companies of one name. */
function differing(company: Company, seen: ReadonlyMap<string, Company>): ReadonlySet<string> {
  const others = [...seen.values()].filter(
    (other) => other.id !== company.id && plainName(other.name) === plainName(company.name),
  );
  const facts: [string, (one: Company) => string | undefined][] = [
    ["form", formOf],
    ["town", town],
    ["number", numberOf],
  ];
  return new Set(
    facts.filter(([, of]) => others.some((other) => of(other) !== of(company))).map(([id]) => id),
  );
}

/**
 * Finds a company in a register by name or number, and shows its legal name, address and state on a
 * card. Its value is the company; a form gets the id. `className` styles the root.
 */
export const CompanyLookup = forwardRef(function CompanyLookup(
  {
    load,
    value: valueProp,
    defaultValue,
    onValueChange,
    allowClosed = true,
    byHand,
    country,
    minLength = 2,
    delay,
    name,
    form,
    size,
    required,
    readOnly,
    disabled,
    placeholder,
    locale,
    labels,
    onError,
    className,
    onChange,
    onKeyDown,
    onPaste,
    ...props
  }: CompanyLookupProps,
  forwardedRef: ForwardedRef<HTMLInputElement>,
): ReactElement {
  const words = { ...english, ...labels };
  // The server and the first paint write the same, then the reader's own language.
  const { locale: language } = useDateSettings({ locale });
  const input = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(forwardedRef, input);
  // Stands there also while the card does, so that the form's reset is heard.
  const { key, ref: anchor } = useFormReset<HTMLInputElement>(undefined);
  const [value, setValue] = useResetValue<Company | null>(
    key,
    valueProp,
    defaultValue ?? null,
    sameId,
  );
  const [editing, setEditing] = useState(false);
  const [wantsHand, setByHand] = useState(false);
  const [instant, setInstant] = useState(false);
  const [open, setOpen] = useState(false);
  const typed = useRef("");
  /** Whether the name was taken away, for now. Without this the list would write it back at once. */
  const [emptied, setEmptied] = useState(false);
  const isBlank = useRef(false);
  const [seenKey, setSeenKey] = useState(key);
  if (seenKey !== key) {
    setSeenKey(key);
    setEditing(false);
    setByHand(false);
  }
  // All that has come, since a further page may bring a second one of a name.
  const [seen, setSeen] = useState<ReadonlyMap<string, Company>>(new Map());
  const titleId = useId();

  /** Where the focus goes once what had it is gone. */
  const root = useRef<HTMLDivElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // What the app gives comes before what somebody was about to do.
  const isFixed = readOnly || disabled;
  const held = emptied ? null : value;
  const isByHand = wantsHand && value === null;
  const shownCard = value !== null && (!editing || isFixed);
  // The card, the field and your own fields take each other's place.
  useFocusHandover(root, isByHand ? "hand" : shownCard ? "card" : "field", () => {
    if (shownCard) return isFixed ? cardRef.current : change.current;
    if (isByHand) return root.current?.querySelector<HTMLElement>(FIRST);
    input.current?.select();
    return input.current;
  });

  const choose = (company: Company | null, reason: CompanyLookupDetails["reason"]) => {
    let isCancelled = false;
    onValueChange?.(company, {
      reason,
      cancel: () => {
        isCancelled = true;
      },
    });
    if (!isCancelled) setValue(company);
    return !isCancelled;
  };

  const fact = (id: string, text: string | undefined, bold: ReadonlySet<string>) =>
    text && (
      <span
        data-slot="company-lookup-fact"
        className={cn(bold.has(id) && "font-semibold text-foreground")}
      >
        <span data-slot="company-lookup-comma" className="sr-only">
          ,{" "}
        </span>
        <bdi>{text}</bdi>
      </span>
    );

  const stateWords = (company: Company) =>
    company.state === "active" ? undefined : words[company.state](dayOf(company.since, language));

  const renderItem = (company: Company) => {
    const bold = differing(company, seen);
    const state = stateWords(company);
    return (
      <span data-slot="company-lookup-option" className="flex min-w-0 flex-col wrap-anywhere">
        {/* A `bdi` that is a flex item itself goes to its own side, and not to the list's. */}
        <span data-slot="company-lookup-title">
          <bdi>{company.name}</bdi>
        </span>
        <span
          data-slot="company-lookup-facts"
          className="flex flex-wrap gap-x-2 text-muted-foreground text-xs"
        >
          {fact("form", formOf(company), bold)}
          {fact("town", town(company), bold)}
          {fact("number", numberOf(company), bold)}
          {state && (
            <span
              data-slot="company-lookup-state"
              className="flex flex-wrap items-center gap-x-1.5"
            >
              <span data-slot="company-lookup-comma" className="sr-only">
                ,{" "}
              </span>
              <Badge variant="warning">{state}</Badge>
              {!allowClosed && company.state === "closed" && (
                <>
                  <span data-slot="company-lookup-comma" className="sr-only">
                    ,{" "}
                  </span>
                  {words.refused}
                </>
              )}
            </span>
          )}
        </span>
      </span>
    );
  };

  /** What takes the field's place has its name in the form, or that of the Field around it. */
  const posting = (id: string, children: ReactNode) => (
    <FormValue value={id} name={name} form={form} disabled={disabled} focusRef={change}>
      {() => children}
    </FormValue>
  );

  let body: ReactNode;
  if (isByHand) {
    body = (
      <>
        {/* An empty id, so that your server sees that none was chosen. */}
        {posting("", null)}
        {typeof byHand === "function" ? byHand(typed.current) : byHand}
        <Button
          // Keys, or React keeps the pressed button and only renames it.
          key="search"
          data-slot="company-lookup-search"
          variant="link"
          size="sm"
          className="self-start"
          onClick={() => {
            setByHand(false);
          }}
        >
          {words.search}
        </Button>
      </>
    );
  } else if (shownCard) {
    const state = stateWords(value);
    const lines = [
      ...(value.address ?? []),
      value.country === country ? undefined : value.country,
      numberOf(value),
    ].filter((line) => line !== undefined && line !== "") as string[];
    body = posting(
      value.id,
      // biome-ignore lint/a11y/useSemanticElements: a fieldset is for form controls
      <div
        ref={cardRef}
        role="group"
        aria-labelledby={titleId}
        // Takes the focus when the field goes and there is no button to press.
        tabIndex={-1}
        data-slot="company-lookup-card"
        data-state={value.state}
        className="flex flex-wrap items-start gap-3 rounded-lg border border-border bg-card p-3 text-card-foreground text-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring"
      >
        <div
          data-slot="company-lookup-details"
          className="flex min-w-0 flex-1 basis-40 flex-col wrap-anywhere"
        >
          <span id={titleId} data-slot="company-lookup-name" className="font-medium">
            <bdi>{value.name}</bdi>
          </span>
          {lines.map((line) => (
            <span key={line} data-slot="company-lookup-line" className="text-muted-foreground">
              <bdi>{line}</bdi>
            </span>
          ))}
          {state && (
            <span data-slot="company-lookup-warning" className="mt-1 flex items-center gap-1.5">
              <TriangleAlertIcon
                data-slot="company-lookup-warning-icon"
                aria-hidden="true"
                className="size-4 shrink-0 text-warning"
              />
              {state}
            </span>
          )}
        </div>
        {!readOnly && (
          <Button
            ref={change}
            data-slot="company-lookup-change"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setEmptied(false);
              setEditing(true);
            }}
          >
            {words.change}
          </Button>
        )}
      </div>,
    );
  } else {
    body = (
      <>
        <AsyncCombobox<Company>
          {...props}
          ref={ref}
          name={name}
          form={form}
          size={size}
          placeholder={placeholder}
          required={required && held === null}
          readOnly={readOnly}
          disabled={disabled}
          labels={words}
          minLength={minLength}
          delay={instant ? 0 : delay}
          onError={onError}
          load={async (request) => {
            setInstant(false);
            typed.current = request.query;
            const page = await load(request);
            setSeen(
              (before) => new Map([...before, ...page.items.map((one) => [one.id, one] as const)]),
            );
            return page;
          }}
          itemToStringValue={(company) => company.id}
          itemToStringLabel={(company) => company.name}
          knownItems={value ? [value] : []}
          isItemDisabled={(company) => !allowClosed && company?.state === "closed"}
          renderItem={renderItem}
          value={held?.id ?? null}
          onValueChange={(id, details) => {
            const company = id === null ? null : (details.items[0] ?? null);
            if (company === null) {
              // While the card's company is being changed, an emptied field takes it away on leaving
              // only: until then Escape gives it back. Otherwise there was none.
              setEmptied(editing);
            } else if (company.id === value?.id) setEditing(false);
            else if (!choose(company, "choose")) details.cancel();
            else setEditing(false);
          }}
          open={open}
          onOpenChange={(isOpen, details) => {
            setOpen(isOpen);
            // The same one again, which changes nothing.
            if (!isOpen && details.reason === "item-press" && editing) setEditing(false);
          }}
          onChange={(event) => {
            onChange?.(event);
            isBlank.current = event.target.value.trim() === "";
          }}
          onPaste={(event: ClipboardEvent<HTMLInputElement>) => {
            onPaste?.(event);
            // Drawn before the text arrives, so that the search for it doesn't wait.
            flushSync(() => setInstant(true));
          }}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            if (event.key !== "Escape" || !editing || event.defaultPrevented) return;
            // This one takes back a composed word. Safari tells it by 229 only.
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            setEditing(false);
          }}
        />
        {byHand !== undefined && !readOnly && !disabled && (
          <Button
            key="by-hand"
            data-slot="company-lookup-by-hand"
            variant="link"
            size="sm"
            className="self-start"
            onClick={() => {
              typed.current = input.current?.value || typed.current;
              if (!choose(null, "by-hand")) return;
              setEditing(false);
              setByHand(true);
            }}
          >
            {words.notInList}
          </Button>
        )}
      </>
    );
  }

  const onLeave = (event: FocusEvent<HTMLDivElement>) => {
    const { currentTarget, relatedTarget: to } = event;
    // The list is in a portal, and "Try again" in it takes the focus.
    if (!editing || shownCard || currentTarget.contains(to)) return;
    if (to?.closest("[data-slot=combobox-content]")) return;
    // Another window has come before this one: whoever comes back types on.
    if (to === null && currentTarget.ownerDocument.activeElement === input.current) return;
    if (!emptied) return;
    setEmptied(false);
    // Half a word is no wish to have none: the name comes back.
    if (!isBlank.current) return;
    choose(null, "clear");
    setEditing(false);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it only hears that the focus leaves
    <div
      ref={root}
      onBlur={onLeave}
      data-slot="company-lookup"
      className={cn("flex min-w-0 flex-col gap-1", className)}
    >
      {body}
      <input ref={anchor} type="hidden" form={form} />
    </div>
  );
});
