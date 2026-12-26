"use client";

import { cn } from "cn";
import { GiftIcon, PackageIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useId,
  useRef,
} from "react";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { countText } from "../../lib/count-text.js";
import type { MoneyAmount } from "../../lib/money.js";
import { Button } from "./button.js";
import { CharacterCount } from "./character-count.js";
import {
  CheckboxCard,
  ChoiceCardDescription,
  ChoiceCardGroup,
  ChoiceCardMedia,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { Collapsible, CollapsibleContent } from "./collapsible.js";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field.js";
import { Input } from "./input.js";
import { Price } from "./price.js";
import { RadioGroup } from "./radio-group.js";
import { Switch } from "./switch.js";
import { Textarea } from "./textarea.js";

export interface GiftOptionsValue {
  /** Whether it is a gift. When it isn't, nothing else is in the value. */
  gift: boolean;
  /** The `id` of the chosen wrapping. Left out for none. */
  wrap?: string | undefined;
  to?: string | undefined;
  from?: string | undefined;
  /** As it was typed, line breaks included. */
  message?: string | undefined;
  /** Whether the parcel has a slip without prices. */
  hidePrices?: boolean | undefined;
}

export interface GiftWrap {
  id: string;
  label: string;
  /** What it costs. 0 is written as "Free", and without a price there is none. */
  price?: MoneyAmount | undefined;
  /** The address of its picture, or a picture of your own. */
  image?: ReactNode | undefined;
  disabled?: boolean | undefined;
  /** Why it can't be chosen. Default "Sold out". */
  reason?: string | undefined;
}

export interface GiftOptionsLabels {
  /** The switch. Default "This is a gift". */
  gift: string;
  /** The switch for one of several goods. Default "Linen shirt is a gift". */
  itemGift: (itemName: string) => string;
  /** Default "Wrapping". */
  wrap: string;
  /** Default "No wrapping". */
  noWrap: string;
  /** Default "Sold out". */
  soldOut: string;
  /** Default "To". */
  to: string;
  /** Default "From". */
  from: string;
  /** Default "Message". */
  message: string;
  /** The name of the group of suggestions. Default "Ideas for the message". */
  suggestions: string;
  /** Default "Send no prices along". */
  hidePrices: string;
  /** What is in the parcel then. Default "A slip without prices is in the parcel. The bill goes to you by mail." */
  pricesHidden: string;
  /** What is in it otherwise. Default "The bill with the prices is in the parcel." */
  pricesShown: string;
  /** Default "The message is 12 characters too long.", when the form is sent. */
  tooLong: (over: number) => string;
  /** Default "The card has room for 6 lines, and this has 8." */
  tooManyLines: (max: number, lines: number) => string;
  /** Default "The card can't show these: ♥ 🎉". */
  notPrinted: (characters: readonly string[]) => string;
  /** Default "Edit". */
  edit: string;
}

export interface GiftOptionsOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  value?: GiftOptionsValue | undefined;
  /**
   * What it begins with, and goes back to when its form is reset. Default `{ gift: false }`. Switching
   * it on hides the prices, unless `hidePrices` is `false` here.
   */
  defaultValue?: GiftOptionsValue | undefined;
  onValueChange?: ((value: GiftOptionsValue) => void) | undefined;
  /** For one of several goods: its name, which the switch then says. */
  itemName?: string | undefined;
  /** The kinds of wrapping. One alone is a checkbox. */
  wraps?: readonly GiftWrap[] | undefined;
  /** Messages to begin with. They show while the message is empty, so none takes the place of a text. */
  suggestions?: readonly string[] | undefined;
  /** How many characters the card holds, as people count them. Default `200`. */
  maxLength?: number | undefined;
  /** How many lines it holds. Default `6`. */
  maxLines?: number | undefined;
  /** What each character has to match so that your printer can set it, such as `/[\p{L}\p{N}\p{P}\s]/u`. */
  allowed?: RegExp | undefined;
  /** Shows the card as it will be printed. Default `false`. */
  preview?: boolean | undefined;
  /** A frame around it, or none, for inside a card of your own. Default `"card"`. */
  variant?: "card" | "plain" | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The start of the names in a form: `gift`, `gift.wrap`, `gift.to` and so on. Default `"gift"`. */
  name?: string | undefined;
  /** Only shows what was chosen, for a finished order. Draws nothing when it is no gift. Default `false`. */
  readOnly?: boolean | undefined;
  /** Puts an Edit button beside what was chosen. */
  onEdit?: (() => void) | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<GiftOptionsLabels> | undefined;
  /** The parts, in an order of your own. Default all that have something to show. */
  children?: ReactNode | undefined;
}

export type GiftOptionsProps = GiftOptionsOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof GiftOptionsOwnProps>;

const defaultLabels: GiftOptionsLabels = {
  gift: "This is a gift",
  itemGift: (itemName) => `${itemName} is a gift`,
  wrap: "Wrapping",
  noWrap: "No wrapping",
  soldOut: "Sold out",
  to: "To",
  from: "From",
  message: "Message",
  suggestions: "Ideas for the message",
  hidePrices: "Send no prices along",
  pricesHidden: "A slip without prices is in the parcel. The bill goes to you by mail.",
  pricesShown: "The bill with the prices is in the parcel.",
  tooLong: (over) => `The message is ${over} ${over === 1 ? "character" : "characters"} too long.`,
  tooManyLines: (max, lines) =>
    `The card has room for ${max} ${max === 1 ? "line" : "lines"}, and this has ${lines}.`,
  notPrinted: (characters) => `The card can't show these: ${characters.join(" ")}`,
  edit: "Edit",
};

interface GiftOptionsContextValue
  extends Pick<
    GiftOptionsOwnProps,
    "suggestions" | "allowed" | "preview" | "disabled" | "currency" | "locale"
  > {
  value: GiftOptionsValue;
  change: (patch: Partial<GiftOptionsValue>) => void;
  wraps: readonly GiftWrap[];
  maxLength: number;
  maxLines: number;
  size: "sm" | "md";
  name: string;
  words: GiftOptionsLabels;
}

const GiftOptionsContext = createContext<GiftOptionsContextValue | null>(null);

function useGiftOptions(part: string): GiftOptionsContextValue {
  const context = useContext(GiftOptionsContext);
  if (!context) throw new Error(`${part} must be placed inside GiftOptions`);
  return context;
}

/** Without what is empty, so that a value holds what was chosen and no more. */
const tidy = (value: GiftOptionsValue): GiftOptionsValue =>
  Object.fromEntries(
    Object.entries(value).filter(([, part]) => part !== undefined && part !== ""),
  ) as unknown as GiftOptionsValue;

const none: GiftOptionsValue = { gift: false };

/**
 * One switch that makes an order, or one thing in it, a gift, and opens what belongs to that: whether
 * prices go along, the wrapping, and a message on a card.
 */
export const GiftOptions = forwardRef<HTMLDivElement, GiftOptionsProps>(function GiftOptions(
  {
    value: givenValue,
    defaultValue = none,
    onValueChange,
    itemName,
    wraps = [],
    suggestions,
    maxLength = 200,
    maxLines = 6,
    allowed,
    preview = false,
    variant = "card",
    size = "md",
    name = "gift",
    readOnly = false,
    onEdit,
    disabled = false,
    currency,
    locale,
    labels,
    className,
    children = (
      <>
        <GiftOptionsReceipt />
        <GiftOptionsWrap />
        <GiftOptionsMessage />
      </>
    ),
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const { key, ref } = useFormReset(forwardedRef);
  const [value, setOwn] = useResetValue(key, givenValue, defaultValue);
  const setValue = (next: GiftOptionsValue) => {
    setOwn(next);
    onValueChange?.(next);
  };
  /** What was chosen before it was switched off, for when it is switched on again before a reset. */
  const kept = useRef<{ value: GiftOptionsValue; key: number } | null>(null);

  const setGift = (gift: boolean) => {
    if (gift) {
      const last = kept.current?.key === key ? kept.current.value : value;
      const { hidePrices = true, ...rest } = last;
      setValue(tidy({ ...rest, hidePrices, gift }));
      return;
    }
    kept.current = { value, key };
    setValue(none);
  };

  const id = useId();
  const isSmall = size === "sm";
  const title = itemName === undefined ? words.gift : words.itemGift(itemName);
  if (readOnly && !value.gift) return null;

  const icon = (
    <span
      aria-hidden="true"
      data-slot="gift-options-icon"
      className={cn(
        "flex h-lh shrink-0 items-center transition-colors duration-150 motion-reduce:transition-none [&_svg]:size-4.5",
        value.gift ? "text-primary" : "text-muted-foreground",
        // On the first line of a long name.
        !readOnly && "self-start",
      )}
    >
      <GiftIcon />
    </span>
  );
  return (
    <GiftOptionsContext.Provider
      value={{
        value,
        change: (patch) => setValue(tidy({ ...value, ...patch })),
        wraps,
        suggestions,
        maxLength,
        maxLines,
        allowed,
        preview,
        size,
        name,
        disabled,
        currency,
        locale,
        words,
      }}
    >
      <div
        ref={ref}
        data-slot="gift-options"
        data-variant={variant}
        data-size={size}
        data-gift={value.gift ? "" : undefined}
        className={cn(
          "@container relative w-full min-w-0 text-foreground",
          isSmall ? "text-sm" : "text-base",
          variant === "card" && [
            "rounded-(--glowyx-gift-options-radius,--theme(--radius-xl)) border border-border bg-card text-card-foreground",
            isSmall
              ? "p-(--glowyx-gift-options-pad,--spacing(3))"
              : "p-(--glowyx-gift-options-pad,--spacing(4))",
          ],
          className,
        )}
        {...props}
      >
        {readOnly ? (
          <Summary icon={icon} title={title} onEdit={onEdit} />
        ) : (
          <>
            <Field name={name} disabled={disabled}>
              <FieldLabel
                id={`${id}-title`}
                className="w-full items-center gap-2.5 text-[length:inherit] leading-6"
              >
                {icon}
                <span data-slot="gift-options-title" className="min-w-0 flex-1 wrap-break-word">
                  {title}
                </span>
                <Switch
                  checked={value.gift}
                  onCheckedChange={setGift}
                  aria-expanded={value.gift}
                  aria-controls={value.gift ? `${id}-panel` : undefined}
                />
              </FieldLabel>
            </Field>
            <Collapsible open={value.gift}>
              <CollapsibleContent
                id={`${id}-panel`}
                role="group"
                aria-labelledby={`${id}-title`}
                // Room for the focus rings, which the box cuts off while it moves.
                className="-mx-1.5"
              >
                <div
                  data-slot="gift-options-parts"
                  className={cn(
                    "flex min-w-0 flex-col px-1.5 pb-1",
                    isSmall ? "gap-4 pt-3" : "gap-5 pt-4",
                  )}
                >
                  {children}
                </div>
              </CollapsibleContent>
            </Collapsible>
          </>
        )}
      </div>
    </GiftOptionsContext.Provider>
  );
});

/** What was chosen, as text. */
function Summary({
  icon,
  title,
  onEdit,
}: {
  icon: ReactNode;
  title: string;
  onEdit: (() => void) | undefined;
}) {
  const { value, wraps, words } = useGiftOptions("GiftOptions");
  const wrap = wraps.find(({ id }) => id === value.wrap);
  const rows = [
    // A shop without wrappings has nothing to say about them.
    [words.wrap, wrap?.label ?? value.wrap ?? (wraps.length > 0 ? words.noWrap : undefined)],
    [words.to, value.to],
    [words.from, value.from],
    [words.message, value.message],
  ].filter(([, text]) => text);
  return (
    <div data-slot="gift-options-summary" className="flex min-w-0 flex-col gap-2">
      <div data-slot="gift-options-head" className="flex min-h-8 items-center gap-2.5 leading-6">
        {icon}
        <span data-slot="gift-options-title" className="min-w-0 flex-1 font-medium wrap-break-word">
          {title}
        </span>
        {onEdit && (
          <Button size="sm" variant="ghost" onClick={onEdit}>
            {words.edit}
            <span data-slot="gift-options-edit" className="sr-only">
              {`: ${title}`}
            </span>
          </Button>
        )}
      </div>
      <dl
        data-slot="gift-options-choices"
        className="m-0 grid grid-cols-[fit-content(40%)_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm leading-5"
      >
        {rows.map(([term, text]) => (
          <div key={term} data-slot="gift-options-choice" className="contents">
            <dt data-slot="gift-options-term" className="text-muted-foreground wrap-anywhere">
              {term}
            </dt>
            <dd data-slot="gift-options-text" className="m-0 whitespace-pre-line wrap-anywhere">
              <bdi>{text}</bdi>
            </dd>
          </div>
        ))}
      </dl>
      <p data-slot="gift-options-note" className="m-0 text-muted-foreground text-sm leading-5">
        {value.hidePrices ? words.pricesHidden : words.pricesShown}
      </p>
    </div>
  );
}

export type GiftOptionsReceiptProps = Omit<PartProps<"div">, "children">;

/** The switch for prices, and what is in the parcel either way. It comes first, as people ask that first. */
export const GiftOptionsReceipt = forwardRef<HTMLElement, GiftOptionsReceiptProps>(
  function GiftOptionsReceipt(props, ref) {
    const { value, change, name, disabled, words } = useGiftOptions("GiftOptionsReceipt");
    const isHidden = value.hidePrices ?? false;
    return usePart(
      "div",
      "gift-options-receipt",
      "min-w-0",
      {
        ...props,
        children: (
          <Field name={`${name}.hidePrices`} disabled={disabled}>
            <FieldLabel className="w-full items-center gap-4">
              <span data-slot="gift-options-label" className="min-w-0 flex-1 wrap-break-word">
                {words.hidePrices}
              </span>
              <Switch checked={isHidden} onCheckedChange={(hidePrices) => change({ hidePrices })} />
            </FieldLabel>
            <FieldDescription className="pe-14">
              {isHidden ? words.pricesHidden : words.pricesShown}
            </FieldDescription>
          </Field>
        ),
      },
      ref,
    );
  },
);

export type GiftOptionsWrapProps = Omit<PartProps<"div">, "children">;

/** The kinds of wrapping with their prices, "No wrapping" first. One alone is a checkbox. */
export const GiftOptionsWrap = forwardRef<HTMLElement, GiftOptionsWrapProps>(
  function GiftOptionsWrap(props, ref) {
    const { value, change, wraps, name, size, disabled, currency, locale, words } =
      useGiftOptions("GiftOptionsWrap");
    const hasPictures = wraps.some(({ image }) => image);
    const [only] = wraps;

    const inside = ({ id, label, price, image, disabled, reason }: GiftWrap) => (
      <>
        {hasPictures && (
          <ChoiceCardMedia variant="picture" className="aspect-auto h-18">
            {typeof image === "string" ? (
              <img src={image} alt="" loading="lazy" />
            ) : (
              (image ?? (
                <span data-slot="gift-options-plain" className="glowyx">
                  <span
                    data-slot="gift-options-drawing"
                    className="flex size-full items-center justify-center text-muted-foreground [&_svg]:size-6"
                  >
                    {id === "" ? (
                      <PackageIcon aria-hidden="true" strokeWidth={1.5} />
                    ) : (
                      <GiftIcon aria-hidden="true" strokeWidth={1.5} />
                    )}
                  </span>
                </span>
              ))
            )}
          </ChoiceCardMedia>
        )}
        {/* The price is in the title, so that it is in the name of the choice too. */}
        <ChoiceCardTitle className="text-sm">
          {label}{" "}
          {price !== undefined && (
            <Price
              value={price}
              currency={currency}
              locale={locale}
              size="sm"
              tone="muted"
              className="block font-normal"
            />
          )}
        </ChoiceCardTitle>
        {disabled && (
          <ChoiceCardDescription className="text-xs">
            {reason ?? words.soldOut}
          </ChoiceCardDescription>
        )}
      </>
    );

    const layout = hasPictures ? "stack" : "row";
    return usePart(
      "div",
      "gift-options-wrap",
      "min-w-0",
      {
        ...props,
        children: !only ? null : wraps.length === 1 ? (
          <Field name={`${name}.wrap`} disabled={disabled || only.disabled}>
            <CheckboxCard
              size="sm"
              layout={layout}
              indicator={hasPictures ? "corner" : "start"}
              value={only.id}
              checked={value.wrap === only.id}
              onCheckedChange={(isChecked) => change({ wrap: isChecked ? only.id : undefined })}
              className={hasPictures ? "w-40 max-w-full" : undefined}
            >
              {inside(only)}
            </CheckboxCard>
          </Field>
        ) : (
          <Field name={`${name}.wrap`} disabled={disabled}>
            <FieldLabel>{words.wrap}</FieldLabel>
            <RadioGroup value={value.wrap ?? ""} onValueChange={(wrap: string) => change({ wrap })}>
              <ChoiceCardGroup
                columns={4}
                minWidth={hasPictures ? "5.75rem" : "11rem"}
                className={size === "sm" ? "gap-2" : undefined}
              >
                {[{ id: "", label: words.noWrap }, ...wraps].map((wrap: GiftWrap) => (
                  <RadioCard
                    key={wrap.id}
                    value={wrap.id}
                    size="sm"
                    layout={layout}
                    indicator={hasPictures ? "none" : "start"}
                    disabled={wrap.disabled}
                    // A disabled card dims its parts to a half, and would show the mark it has hidden.
                    className={
                      hasPictures && wrap.disabled
                        ? "has-[>[data-disabled]]:[&>[data-slot=choice-card-control][data-disabled]]:opacity-0!"
                        : undefined
                    }
                  >
                    {inside(wrap)}
                  </RadioCard>
                ))}
              </ChoiceCardGroup>
            </RadioGroup>
          </Field>
        ),
      },
      ref,
    );
  },
);

/** Each character that people see as one, once, that doesn't match. */
function notMatching(text: string, allowed: RegExp | undefined): string[] {
  if (!allowed) return [];
  // A copy without g and y, which would go on from where the last test ended.
  const pattern = new RegExp(allowed.source, allowed.flags.replace(/[gy]/g, ""));
  const characters =
    typeof Intl.Segmenter === "function"
      ? Array.from(new Intl.Segmenter("en").segment(text), ({ segment }) => segment)
      : [...text];
  return [...new Set(characters)].filter((each) => each.trim() !== "" && !pattern.test(each));
}

export type GiftOptionsMessageProps = Omit<PartProps<"div">, "children">;

/**
 * Who it is for and from, and the message. What is too long for the card is kept and said, not cut off:
 * the end of a pasted text would be gone before anybody noticed.
 */
export const GiftOptionsMessage = forwardRef<HTMLElement, GiftOptionsMessageProps>(
  function GiftOptionsMessage(props, ref) {
    const {
      value: { message = "", ...value },
      change,
      suggestions = [],
      maxLength,
      maxLines,
      allowed,
      preview,
      name,
      size,
      disabled,
      locale,
      words,
    } = useGiftOptions("GiftOptionsMessage");
    const money = useMoney({ locale }, "GiftOptions");
    const text = useRef<HTMLTextAreaElement>(null);

    const over = countText(message) - maxLength;
    const lines = message.split(/\r\n?|\n/).length;
    const strange = notMatching(message, allowed);
    // The counter says it already when it is too long, so that waits until the form is sent.
    const problem =
      strange.length > 0
        ? words.notPrinted(strange)
        : lines > maxLines
          ? words.tooManyLines(maxLines, lines)
          : undefined;
    const isWrong = problem !== undefined || over > 0;

    return usePart(
      "div",
      "gift-options-message",
      cn("flex min-w-0 flex-col", size === "sm" ? "gap-3" : "gap-4"),
      {
        ...props,
        children: (
          <>
            <div data-slot="gift-options-names" className="grid gap-[inherit] @sm:grid-cols-2">
              {(["to", "from"] as const).map((part) => (
                <Field key={part} name={`${name}.${part}`} disabled={disabled}>
                  <FieldLabel>{words[part]}</FieldLabel>
                  <Input
                    size={size}
                    autoComplete="off"
                    value={value[part] ?? ""}
                    onValueChange={(typed) => change({ [part]: typed })}
                  />
                </Field>
              ))}
            </div>
            <Field
              name={`${name}.message`}
              disabled={disabled}
              invalid={isWrong || undefined}
              validate={() => problem ?? (over > 0 ? words.tooLong(over) : null)}
            >
              <FieldLabel>{words.message}</FieldLabel>
              <Textarea
                ref={text}
                autoGrow
                dir="auto"
                value={message}
                onValueChange={(typed) => change({ message: typed })}
                className={size === "sm" ? "text-sm" : undefined}
              />
              <CharacterCount
                max={maxLength}
                threshold={0.8}
                value={message}
                locale={money.locale}
                className={
                  over > 0 || countText(message) >= maxLength * 0.8 ? undefined : "sr-only"
                }
              />
              {/* Left empty it shows what the form or a server says. */}
              {problem === undefined ? (
                <FieldError className="empty:hidden" />
              ) : (
                <FieldError>{problem}</FieldError>
              )}
            </Field>
            {message.trim() === "" && suggestions.length > 0 && !disabled && (
              // biome-ignore lint/a11y/useSemanticElements: a fieldset would send them with the form
              <div
                role="group"
                aria-label={words.suggestions}
                data-slot="gift-options-suggestions"
                className="-mt-1 flex flex-wrap gap-2"
              >
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    size="sm"
                    variant="secondary"
                    className="h-auto min-h-8 max-w-full shrink whitespace-normal py-1 text-start"
                    onClick={() => {
                      change({ message: suggestion });
                      // The button goes with the others, so the focus goes where the text is.
                      text.current?.focus();
                    }}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            )}
            {preview && <GiftCard to={value.to} from={value.from} message={message} />}
          </>
        ),
      },
      ref,
    );
  },
);

/** The card as it is printed: on paper, which is light in dark mode too. */
function GiftCard({
  to,
  from,
  message,
}: {
  to: string | undefined;
  from: string | undefined;
  message: string;
}) {
  const { words } = useGiftOptions("GiftOptionsMessage");
  return (
    <div
      aria-hidden="true"
      data-slot="gift-options-preview"
      className="light flex min-h-40 w-full max-w-sm flex-col items-center justify-center gap-3 self-center rounded-lg border border-border bg-[color-mix(in_oklab,--theme(--color-card)_94%,--theme(--color-warning))] px-6 py-5 text-center text-card-foreground text-sm shadow-xs"
    >
      {to && (
        <bdi data-slot="gift-options-preview-to" className="max-w-full wrap-anywhere">
          {words.to} {to}
        </bdi>
      )}
      <p
        dir="auto"
        data-slot="gift-options-preview-message"
        className={cn(
          "m-0 max-w-full whitespace-pre-line text-base leading-relaxed wrap-anywhere",
          !message && "text-muted-foreground",
        )}
      >
        {message || "…"}
      </p>
      {from && (
        <bdi data-slot="gift-options-preview-from" className="max-w-full wrap-anywhere">
          {words.from} {from}
        </bdi>
      )}
    </div>
  );
}
