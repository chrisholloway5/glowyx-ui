"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useFormReset } from "../../hooks/use-form-reset.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import {
  type AddressComparison,
  type AddressDifference,
  type AddressLine,
  type AddressPart,
  compareAddresses,
} from "../../lib/address-check-diff.js";
import {
  type Address,
  type AddressField,
  addressFormat,
  addressLines,
} from "../../lib/address-formats.js";
import { Button } from "./button.js";
import {
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { FormValue } from "./form-value.js";
import { InlineMessage } from "./inline-message.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { RadioGroup } from "./radio-group.js";

/** The typed address, or the place of a suggestion in the list, from 0 on. */
export type AddressCheckValue = "entered" | number;

export type AddressCheckVerdict = "changed" | "incomplete" | "unknown" | "same";

export interface AddressCheckLabels {
  /** Default `"Which address is right?"`. */
  changed: ReactNode;
  /** The question for what is missing. Default `"Is there a flat number?"`, or `"Is something missing?"`. */
  incomplete: (missing: readonly AddressField[]) => ReactNode;
  /** Default `"The post doesn't know this address"`. */
  unknown: ReactNode;
  /** Below that. Default `"New houses often aren't in its list yet. Is everything right?"` */
  unknownHint: ReactNode;
  /** Default `"You typed"`. */
  entered: ReactNode;
  /** Default `"The post knows"`. */
  suggested: ReactNode;
  /** One difference in words. Default `"Postcode: 1010 instead of 1001"`. */
  difference: (difference: { label: string; entered: string; suggested: string }) => string;
  /** What the parts of an address are called. Default: their names in that country, in English. */
  parts: Partial<Record<AddressField | "houseNumber", string>>;
  /** Keeps the typed address when something is missing. Default `"Use the address I typed"`. */
  keep: ReactNode;
  /** Takes it with the part that was missing. Default `"Use this address"`. */
  complete: ReactNode;
  /** Keeps one that the post doesn't know. Default `"Use it anyway"`. */
  anyway: ReactNode;
  /** Leads back to the form. Default `"Change it"`. */
  edit: ReactNode;
  /** What stands there after a button was pressed. Default `"We use this address."` */
  used: ReactNode;
}

const defaultLabels: AddressCheckLabels = {
  changed: "Which address is right?",
  incomplete: (missing) =>
    missing.length === 1 && missing[0] === "line2"
      ? "Is there a flat number?"
      : "Is something missing?",
  unknown: "The post doesn't know this address",
  unknownHint: "New houses often aren't in its list yet. Is everything right?",
  entered: "You typed",
  suggested: "The post knows",
  difference: ({ label, entered, suggested }) =>
    entered && suggested
      ? `${label}: ${suggested} instead of ${entered}`
      : suggested
        ? `${label}: with ${suggested}`
        : `${label}: without ${entered}`,
  parts: {},
  keep: "Use the address I typed",
  complete: "Use this address",
  anyway: "Use it anyway",
  edit: "Change it",
  used: "We use this address.",
};

type Size = "sm" | "md";

const textSizes: Record<Size, string> = {
  sm: "text-[0.8125rem] leading-5",
  md: "text-[0.9375rem] leading-6",
};

const markClasses =
  "rounded-xs bg-[color-mix(in_oklab,--theme(--color-warning)_calc(30%_-_4%_*_var(--glow-dark,0)),transparent)] px-0.5 text-inherit underline decoration-1 decoration-current/50 underline-offset-4 box-decoration-clone [print-color-adjust:exact]";

/** The address, line by line or on one line, with what differs in marks. */
function Lines({ lines, single }: { lines: readonly AddressLine[]; single: boolean }) {
  return lines.map((line, i) => {
    const pieces = line.map(({ text, marked }, at) =>
      marked ? (
        // biome-ignore lint/suspicious/noArrayIndexKey: the pieces of one text, and none moves
        <mark key={at} data-slot="address-check-mark" className={markClasses}>
          {text}
        </mark>
      ) : (
        text
      ),
    );
    const isLast = i === lines.length - 1;
    return (
      // biome-ignore lint/suspicious/noArrayIndexKey: two lines can be the same, and none moves
      <Fragment key={i}>
        {single ? (
          <bdi>{pieces}</bdi>
        ) : (
          <span data-slot="address-check-line" className="block">
            <bdi>{pieces}</bdi>
          </span>
        )}
        {!isLast && (single ? ", " : " ")}
      </Fragment>
    );
  });
}

const toLines = (lines: string[]): AddressLine[] => lines.map((text) => [{ text, marked: false }]);

export interface AddressCheckOwnProps {
  /** What the customer typed. */
  entered: Address;
  /** What your address service knows: one address, or the best three. */
  suggested?: Address | readonly Address[] | undefined;
  /**
   * What the check has found. By itself it is `changed` when something differs, `same` when nothing
   * does, `incomplete` with `missing`, and `unknown` without a suggestion.
   */
  verdict?: AddressCheckVerdict | undefined;
  /** What an incomplete address lacks: `["line2"]` for the flat. It has a field for each. */
  missing?: readonly AddressField[] | undefined;
  /** What is chosen: `"entered"`, the place of a suggestion, or null for nothing yet. */
  value?: AddressCheckValue | null | undefined;
  /** What is chosen at first, after a form's reset, and for another address. Default `null`. */
  defaultValue?: AddressCheckValue | null | undefined;
  /** Called with the choice and its whole address, to send. */
  onValueChange?: ((value: AddressCheckValue, address: Address) => void) | undefined;
  /** Leads back to the form. Without it there is no button for that. */
  onEdit?: (() => void) | undefined;
  /** Cards beside each other, or rows in one frame. Default `"cards"`. */
  layout?: "cards" | "rows" | undefined;
  /** Default `"md"`. */
  size?: Size | undefined;
  /**
   * Sends `"entered"`, or the place of the suggestion. A missing part is sent as `name.line2`, also in
   * a Field, whose own name goes to the choice alone.
   */
  name?: string | undefined;
  /** The form waits for a choice. Default `false`. */
  required?: boolean | undefined;
  /** Says of two texts that differ that it doesn't matter. */
  ignore?: ((entered: string, suggested: string) => boolean) | undefined;
  /** The country you send from: `"AT"`. Its own name is left out. */
  from?: string | undefined;
  /** The language of the country's name. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** Which heading the question is: 2 to 6. Default `3`. */
  headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
  /** Puts the focus on the question when it appears, as after a press on “Continue”. Default `false`. */
  autoFocus?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<AddressCheckLabels> | undefined;
}

export type AddressCheckProps = AddressCheckOwnProps &
  Omit<PartProps<"div">, keyof AddressCheckOwnProps | "children">;

const most = 3;

type AddedParts = Partial<Record<AddressField, string>>;

const nothing: AddedParts = {};

const contentsOnly = (props: { children?: ReactNode }) => <>{props.children}</>;

/**
 * Asks which address is right: the typed one or the one the post knows. What differs is marked, and
 * said in words. Without a difference that counts it draws nothing. It asks no service by itself.
 */
export const AddressCheck = forwardRef<HTMLDivElement, AddressCheckProps>(function AddressCheck(
  {
    entered,
    suggested,
    verdict: given,
    missing = [],
    value: controlled,
    defaultValue = null,
    onValueChange,
    onEdit,
    layout = "cards",
    size = "md",
    name,
    required = false,
    ignore,
    from,
    locale: ownLocale,
    headingLevel = 3,
    autoFocus = false,
    labels,
    ...props
  },
  forwardedRef,
) {
  const id = useId();
  const { key, ref } = useFormReset<HTMLDivElement>(forwardedRef);
  const locale = useFormatLocale(ownLocale);
  const words = { ...defaultLabels, ...labels };
  const heading = useRef<HTMLHeadingElement>(null);
  const firstButton = useRef<HTMLButtonElement>(null);
  const firstInput = useRef<HTMLInputElement>(null);
  const [own, setOwn] = useState<AddressCheckValue | null>(defaultValue);
  const value = controlled === undefined ? own : controlled;
  const [parts, setParts] = useState<AddedParts>(nothing);
  // What the last press took. Whoever types on has to press again.
  const [taken, setTaken] = useState<AddedParts>(nothing);

  // An answer is about these addresses. For others, or after a reset, the question is a new one, or
  // the parcel would go to a place that nobody chose. The page may take over the address we gave it.
  const about = JSON.stringify([entered, suggested]);
  const [asked, setAsked] = useState({ key, about, given: "" });
  if (asked.key !== key || asked.about !== about) {
    const isOurs = asked.key === key && asked.given === JSON.stringify(entered);
    setAsked({ key, about, given: isOurs ? asked.given : "" });
    if (!isOurs) {
      setOwn(defaultValue);
      setParts(nothing);
      setTaken(nothing);
    }
  }

  const suggestions = (
    suggested === undefined ? [] : "country" in suggested ? [suggested] : suggested
  )
    .slice(0, most)
    // The post seldom knows who lives there, so that stays.
    .map((address) => ({
      ...address,
      name: address.name || entered.name,
      company: address.company || entered.company,
    }));

  const comparisons: AddressComparison[] = suggestions.map((address) =>
    compareAddresses(entered, address, { from, locale, ignore }),
  );

  let verdict = given ?? (missing.length > 0 ? "incomplete" : "changed");
  if (verdict === "changed") {
    if (suggestions.length === 0) verdict = "unknown";
    // One of them is what was typed.
    else if (comparisons.some(({ differences }) => differences.length === 0)) verdict = "same";
  }

  const isDrawn = verdict !== "same";
  useEffect(() => {
    if (autoFocus && isDrawn) heading.current?.focus();
  }, [autoFocus, isDrawn]);

  const nameOf = (part: AddressPart): string => {
    const own = words.parts[part];
    if (own) return own;
    if (part === "houseNumber") return "House number";
    return part === "line1" ? "Street" : addressFormat(entered.country).labels[part];
  };
  const say = ({ part, ...texts }: AddressDifference) =>
    words.difference({ label: nameOf(part), ...texts });

  const choose = (next: AddressCheckValue, address: Address) => {
    setOwn(next);
    setAsked((last) => ({ ...last, given: JSON.stringify(address) }));
    onValueChange?.(next, address);
  };

  const Heading = `h${headingLevel}` as "h3";
  const title = (text: ReactNode) => (
    <Heading
      ref={heading}
      id={`${id}-title`}
      tabIndex={-1}
      data-slot="address-check-title"
      className={cn(
        "m-0 rounded-sm font-semibold wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
        size === "sm" ? "text-sm leading-5" : "text-base leading-6",
      )}
    >
      {text}
    </Heading>
  );
  const edit = onEdit && (
    <Button variant="ghost" size={size} onClick={onEdit}>
      {words.edit}
    </Button>
  );
  const single = layout === "rows";

  /** One address to choose. Its name is its title and the address, so that a list of radios tells all. */
  const option = (
    at: AddressCheckValue,
    text: ReactNode,
    lines: readonly AddressLine[],
    differences: readonly AddressDifference[],
  ) => (
    <RadioCard
      key={at}
      value={String(at)}
      size={size}
      className={cn(
        "items-start! rounded-(--glowyx-address-check-radius,--theme(--radius-lg))",
        // In one frame. The chosen one lies above, so that its line shows all around.
        single &&
          "rounded-none after:rounded-none first:rounded-t-(--glowyx-address-check-radius,--theme(--radius-lg)) first:after:rounded-t-[calc(var(--glowyx-address-check-radius,var(--radius))-1px)] last:rounded-b-(--glowyx-address-check-radius,--theme(--radius-lg)) last:after:rounded-b-[calc(var(--glowyx-address-check-radius,var(--radius))-1px)] not-first:-mt-px has-[>[data-checked]]:z-1",
      )}
    >
      <ChoiceCardTitle className="font-normal">
        <span data-slot="address-check-name" className="block font-medium">
          {text}
        </span>{" "}
        <span
          data-slot="address-check-address"
          className={cn("mt-1 block wrap-anywhere", textSizes[size])}
        >
          <Lines lines={lines} single={single} />
        </span>
      </ChoiceCardTitle>
      {differences.length > 0 && (
        <ChoiceCardDescription
          render={<div />}
          className={cn("text-[0.8125rem] leading-5", single ? "mt-1" : "mt-2")}
        >
          {differences.map((difference) => (
            <span key={difference.part} data-slot="address-check-difference" className="block">
              {say(difference)}
              {/* A stop between them, for who only hears it. */}
              <span data-slot="address-check-stop" className="sr-only">
                {". "}
              </span>
            </span>
          ))}
        </ChoiceCardDescription>
      )}
    </RadioCard>
  );

  const choice = () => {
    const [first] = comparisons;
    const cards = [
      // With several suggestions, each differs in another way: so the typed one has no marks.
      option(
        "entered",
        words.entered,
        comparisons.length === 1 && first
          ? first.entered
          : toLines(addressLines(entered, { from, locale })),
        [],
      ),
      ...comparisons.map(({ suggested: lines, differences }, i) =>
        option(i, words.suggested, lines, differences),
      ),
    ];
    return (
      <>
        {title(words.changed)}
        <RadioGroup<string | null>
          aria-labelledby={`${id}-title`}
          name={name}
          required={required}
          value={value === null ? null : String(value)}
          onValueChange={(next) => {
            const at = next === "entered" ? next : Number(next);
            const address = at === "entered" ? entered : suggestions[at];
            if (address) choose(at, address);
          }}
        >
          {single ? (
            <div data-slot="address-check-rows" className="flex flex-col">
              {cards}
            </div>
          ) : (
            <ChoiceCardGroup
              columns={cards.length === 3 ? 3 : 2}
              // Below each other they are as high as they need to be.
              className="auto-rows-auto"
            >
              {cards}
            </ChoiceCardGroup>
          )}
        </RadioGroup>
        {edit && (
          <div
            data-slot="address-check-actions"
            // Its word stands under the cards' edge, and not the edge that nobody sees.
            className={cn("flex flex-wrap gap-2", size === "sm" ? "-ms-3.5" : "-ms-5")}
          >
            {edit}
          </div>
        )}
      </>
    );
  };

  const question = () => {
    const isIncomplete = verdict === "incomplete";
    const isUsed = value === "entered" && parts === taken;
    const complete: Address = { ...entered };
    for (const field of missing) {
      const text = (parts[field] ?? entered[field] ?? "").trim();
      if (field === "country") complete.country = text || entered.country;
      else complete[field] = text || undefined;
    }
    const isAdded = missing.some((field) => complete[field] !== (entered[field] || undefined));
    return (
      <>
        <div data-slot="address-check-head" className="grid gap-1">
          {title(isIncomplete ? words.incomplete(missing) : words.unknown)}
          {!isIncomplete && (
            <p
              id={`${id}-hint`}
              data-slot="address-check-hint"
              className={cn("m-0 text-muted-foreground", textSizes[size])}
            >
              {words.unknownHint}
            </p>
          )}
        </div>
        <div
          data-slot="address-check-address"
          className={cn(
            "min-w-0 rounded-(--glowyx-address-check-radius,--theme(--radius-lg)) border border-border bg-muted/50 wrap-anywhere",
            size === "sm" ? "px-3 py-2.5" : "px-4 py-3",
            textSizes[size],
          )}
        >
          {/* With what is typed below, as the parcel will have it. */}
          <Lines lines={toLines(addressLines(complete, { from, locale }))} single={single} />
        </div>
        <FormValue
          value={value === null ? null : String(value)}
          name={name}
          required={required}
          focusRef={isIncomplete ? firstInput : firstButton}
        >
          {(answer) => (
            // biome-ignore lint/a11y/noStaticElementInteractions: it only hears that the focus comes and goes, for a Field around it
            <div
              data-slot="address-check-answer"
              className={cn("grid min-w-0", size === "sm" ? "gap-3" : "gap-4")}
              onFocus={answer.onFocus}
              onBlur={answer.onBlur}
            >
              {/* The button is the answer that a Field around it waits for, and not what is typed here. */}
              {isIncomplete &&
                missing.map((field, i) => (
                  <BaseField.Root key={field} render={contentsOnly}>
                    <div data-slot="address-check-field" className="grid max-w-60 gap-1.5">
                      <Label htmlFor={`${id}-${field}`}>
                        {words.parts[field] ??
                          (field === "line2"
                            ? "Flat number"
                            : addressFormat(entered.country).labels[field])}
                      </Label>
                      <Input
                        ref={i === 0 ? firstInput : undefined}
                        id={`${id}-${field}`}
                        size={size}
                        name={name && `${name}.${field}`}
                        autoComplete={autocomplete[field]}
                        aria-describedby={answer["aria-describedby"]}
                        aria-invalid={answer["aria-invalid"]}
                        value={parts[field] ?? entered[field] ?? ""}
                        onChange={(event) => setParts({ ...parts, [field]: event.target.value })}
                      />
                    </div>
                  </BaseField.Root>
                ))}
              <div data-slot="address-check-actions" className="flex flex-wrap gap-2">
                {isIncomplete && (
                  <Button
                    size={size}
                    // Nothing is added yet, and an answer that does nothing helps nobody.
                    disabled={!isAdded}
                    focusableWhenDisabled
                    onClick={() => {
                      setTaken(parts);
                      choose("entered", complete);
                    }}
                  >
                    {words.complete}
                  </Button>
                )}
                <Button
                  ref={isIncomplete ? undefined : firstButton}
                  size={size}
                  variant={isIncomplete ? "outline" : "default"}
                  aria-describedby={isIncomplete ? undefined : answer["aria-describedby"]}
                  onClick={() => {
                    setParts(nothing);
                    setTaken(nothing);
                    choose("entered", entered);
                  }}
                >
                  {isIncomplete ? words.keep : words.anyway}
                </Button>
                {edit}
              </div>
            </div>
          )}
        </FormValue>
        <InlineMessage tone="success" live="polite" size={size} data-slot="address-check-used">
          {isUsed ? words.used : ""}
        </InlineMessage>
      </>
    );
  };

  const element = usePart(
    "div",
    "address-check",
    cn("relative grid w-full min-w-0 text-foreground", size === "sm" ? "gap-3" : "gap-4"),
    {
      ...(verdict !== "changed" && {
        role: "group",
        "aria-labelledby": `${id}-title`,
        "aria-describedby": verdict === "unknown" ? `${id}-hint` : undefined,
      }),
      ...props,
      children: isDrawn && (verdict === "changed" ? choice() : question()),
    },
    ref as ForwardedRef<HTMLElement>,
    { "data-verdict": verdict, "data-layout": layout, "data-size": size },
  );
  if (isDrawn) return element;
  // Nothing to ask. The form still gets what it waits for.
  return name === undefined ? null : <input type="hidden" name={name} value="entered" />;
});

/** What a browser may fill in. */
const autocomplete: Record<AddressField, string> = {
  name: "name",
  company: "organization",
  line1: "address-line1",
  line2: "address-line2",
  line3: "address-line3",
  district: "address-level3",
  city: "address-level2",
  region: "address-level1",
  postalCode: "postal-code",
  country: "country",
};
