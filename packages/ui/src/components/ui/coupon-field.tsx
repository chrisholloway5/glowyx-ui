"use client";

import { cn } from "cn";
import { LoaderCircleIcon, PlusIcon, TagIcon, XIcon } from "lucide-react";
import {
  createContext,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import type { MoneyAmount } from "../../lib/money.js";
import { Button } from "./button.js";
import { InlineMessage } from "./inline-message.js";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group.js";
import { Label } from "./label.js";

export interface CouponCode {
  /** The code as your server knows it, such as "SPRING". */
  code: string;
  /** What it gives, such as "10% off". */
  label?: ReactNode | undefined;
  /** What it takes off, as a number above 0. It is written with a minus. */
  saving?: MoneyAmount | null | undefined;
  /** A discount that comes by itself. It has no button to remove it. */
  automatic?: boolean | undefined;
  /** Why it doesn't count any more, such as "Needs goods for €50". The chip stays and says so. */
  error?: ReactNode | undefined;
}

export interface CouponFieldLabels {
  /** The link that opens the field. Default "Add a discount code". */
  open: string;
  /** Default "Apply". */
  apply: string;
  /** For Apply with nothing in the field. Default "Enter a code first." */
  empty: string;
  /** For a refusal without a reason. Default "This code is not known. Check the spelling." */
  unknown: string;
  /** When `onApply` throws. Default "Could not check the code. Try again." */
  failed: string;
  /** For a code that counts already. Default "SPRING is already applied." */
  present: (code: string) => string;
  /** The name of the button on a chip. Default "Remove code SPRING". */
  remove: (code: string) => string;
  /** What a screen reader reads once a code counts. Default "SPRING applied, you save €5.00". */
  applied: (code: string, saving: string) => string;
  /** What it reads once one is gone. Default "SPRING removed". */
  removed: (code: string) => string;
  /** The name of the list of chips. Default "Discounts". */
  list: string;
}

const defaultLabels: CouponFieldLabels = {
  open: "Add a discount code",
  apply: "Apply",
  empty: "Enter a code first.",
  unknown: "This code is not known. Check the spelling.",
  failed: "Could not check the code. Try again.",
  present: (code) => `${code} is already applied.`,
  remove: (code) => `Remove code ${code}`,
  applied: (code, saving) => (saving ? `${code} applied, you save ${saving}` : `${code} applied`),
  removed: (code) => `${code} removed`,
  list: "Discounts",
};

type FieldSize = "sm" | "md";

const SizeContext = createContext<FieldSize>("md");

type Settings = Pick<MoneySettings, "currency" | "locale">;

export interface CouponFieldChipOwnProps extends CouponCode, Settings {
  /** Runs for a press on its cross. Without it there is none. */
  onRemove?: (() => void) | undefined;
  /** Takes the cross out of use. Default `false`. */
  disabled?: boolean | undefined;
  /** The height: 28 or 32px. Default `"md"`, or that of the CouponField around it. */
  size?: FieldSize | undefined;
  /** The name of its button. Default "Remove code SPRING". */
  removeLabel?: string | undefined;
}

export type CouponFieldChipProps = CouponFieldChipOwnProps & Omit<PartProps<"div">, "children">;

/** One code and what it saves. CouponField draws them itself: this is for another place, such as an order. */
export const CouponFieldChip = forwardRef<HTMLDivElement, CouponFieldChipProps>(
  function CouponFieldChip(
    {
      code,
      label,
      saving,
      automatic = false,
      error,
      onRemove,
      disabled = false,
      size: givenSize,
      removeLabel = defaultLabels.remove(code),
      currency,
      locale,
      ...props
    },
    ref,
  ) {
    const { format } = useMoney({ currency, locale }, "CouponFieldChip");
    const around = useContext(SizeContext);
    const size = givenSize ?? around;
    const reasonId = useId();
    const isRefused = error != null && error !== false && error !== "";
    const less = saving == null || isRefused || Number(saving) === 0 ? "" : String(saving).trim();
    const removable = onRemove && !automatic;
    return usePart(
      "div",
      "coupon-field-chip",
      "relative flex min-w-0 max-w-full flex-col items-start gap-1",
      {
        ...props,
        children: (
          <>
            <span
              data-slot="coupon-field-chip-pill"
              className={cn(
                "inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-(--glowyx-coupon-field-radius,--theme(--radius-2xl)) border border-input border-dashed ps-2.5 text-[0.8125rem] leading-5",
                size === "sm" ? "min-h-7 py-px" : "min-h-8 py-[3px]",
                removable ? "pe-1" : "pe-3",
                isRefused && "border-destructive",
              )}
            >
              <TagIcon
                aria-hidden="true"
                data-slot="coupon-field-chip-icon"
                className="size-3.5 shrink-0 text-muted-foreground"
              />
              <span
                data-slot="coupon-field-chip-text"
                className="flex min-w-0 flex-wrap gap-x-1.5 wrap-anywhere"
              >
                <bdi
                  data-slot="coupon-field-chip-code"
                  className={cn(
                    "font-medium",
                    isRefused ? "text-muted-foreground line-through" : "text-foreground",
                  )}
                >
                  {code}
                </bdi>
                {label != null && label !== "" && (
                  <span
                    data-slot="coupon-field-chip-label"
                    dir="auto"
                    className="text-muted-foreground"
                  >
                    {label}
                  </span>
                )}
                {less && (
                  <bdi
                    data-slot="coupon-field-chip-saving"
                    className="whitespace-nowrap text-success tabular-nums"
                    suppressHydrationWarning
                  >
                    {/* A shop may hand it over as what is taken off, with a minus already. */}
                    {format(less.startsWith("-") ? less : `-${less}`)}
                  </bdi>
                )}
              </span>
              {removable && (
                <Button
                  data-slot="coupon-field-chip-remove"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={removeLabel}
                  aria-describedby={isRefused ? reasonId : undefined}
                  disabled={disabled}
                  className="shrink-0 rounded-full text-muted-foreground"
                  onClick={onRemove}
                >
                  <XIcon data-slot="coupon-field-chip-cross" />
                </Button>
              )}
            </span>
            {/* Always there, so that a code that stops counting is read out. */}
            <InlineMessage
              id={reasonId}
              data-slot="coupon-field-chip-error"
              tone="error"
              live="polite"
            >
              {isRefused ? error : ""}
            </InlineMessage>
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-size": size, "data-refused": isRefused ? "" : undefined },
    );
  },
);

/** What `onApply` answers: nothing when the code counts, or why it doesn't. */
// biome-ignore lint/suspicious/noConfusingVoidType: a handler that returns nothing accepts the code.
export type CouponAnswer = void | undefined | { error?: ReactNode | undefined };

export interface CouponFieldOwnProps extends Settings {
  /**
   * Checks a code and adds it to `codes`. Return the promise of your request. It resolves with nothing
   * when the code counts, or with `{ error: "Expired on 3 May" }`, where an empty text says that the
   * code isn't known. A promise that is rejected says that the code could not be checked.
   */
  onApply?: ((code: string) => CouponAnswer | Promise<CouponAnswer>) | undefined;
  /** The codes that count now, and what each saves. */
  codes?: readonly CouponCode[] | undefined;
  /** Runs for a press on the cross of a chip: take the code out of `codes`. */
  onRemove?: ((code: string) => void) | undefined;
  /** Runs with what `onApply` threw. Without this handler it goes to the console. */
  onError?: ((error: unknown) => void) | undefined;
  /** Whether the field shows, when you keep it yourself. */
  open?: boolean | undefined;
  /** Default `false`: a quiet link, since an empty box sends people off to hunt for a code. */
  defaultOpen?: boolean | undefined;
  /** Runs when the link opens the field. */
  onOpenChange?: ((open: boolean) => void) | undefined;
  /** A code to begin with, from the link of a campaign. The field is open then, and nothing is sent. */
  defaultCode?: string | undefined;
  /**
   * Tidies what was typed before it is sent. Default: takes out every space and line end, and leaves
   * small and capital letters as they are.
   */
  normalize?: ((text: string) => string) | undefined;
  /** How many codes may be used together. When there are as many, the field goes. Automatic ones don't count. */
  maxCodes?: number | undefined;
  /** Whether a code is being checked, when you keep it yourself. */
  pending?: boolean | undefined;
  /** What is wrong with the code in the field, when you keep it yourself. */
  error?: ReactNode | undefined;
  /** Default "Discount code". */
  label?: ReactNode | undefined;
  /** The height of the field: 32 or 40px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The other words, for another language. */
  labels?: Partial<CouponFieldLabels> | undefined;
}

export type CouponFieldProps = CouponFieldOwnProps &
  Omit<PartProps<"div">, keyof CouponFieldOwnProps | "children">;

const withoutSpaces = (text: string) => text.replace(/\s+/g, "");

/**
 * Takes a discount code, checks it, and lists the codes that count. It has no `name`, and Enter never
 * sends the form around it.
 */
export const CouponField = forwardRef<HTMLDivElement, CouponFieldProps>(function CouponField(
  {
    onApply,
    codes = [],
    onRemove,
    onError,
    open: givenOpen,
    defaultCode = "",
    defaultOpen = defaultCode !== "",
    onOpenChange,
    normalize = withoutSpaces,
    maxCodes = Number.POSITIVE_INFINITY,
    pending: givenPending,
    error: givenError,
    label = "Discount code",
    size = "md",
    disabled = false,
    labels,
    currency,
    locale,
    ...props
  },
  forwardedRef,
) {
  const words = { ...defaultLabels, ...labels };
  const { format } = useMoney({ currency, locale }, "CouponField");
  const [open, setOpen] = useControllableState({
    value: givenOpen,
    defaultValue: defaultOpen,
    onValueChange: onOpenChange,
    name: "open",
  });
  const [text, setText] = useState(defaultCode);
  const [ownError, setOwnError] = useState<ReactNode>(null);
  const [checking, setChecking] = useState(false);
  const { announce, region } = useAnnounce({ delay: 300 });

  const id = useId();
  const root = useRef<HTMLElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>);

  const error = givenError ?? ownError;
  const hasError = error != null && error !== false && error !== "";
  const pending = givenPending ?? checking;
  const spins = useSteadyPending(pending, { delay: 150 });
  const isFull = codes.filter(({ automatic }) => !automatic).length >= maxCodes;
  const view = isFull ? "full" : open ? "field" : "link";

  // Known at once and not after a render, so that two presses in a row send one code.
  const isBusy = useRef(false);
  /** What was asked for and is said once `codes` has followed. */
  const asked = useRef<{ applied?: string; removed?: string }>({});

  const sayApplied = useStableCallback((code: string) => {
    if (asked.current.applied !== code) return;
    asked.current = {};
    const saving = codes.find((one) => one.code === code && !one.error)?.saving;
    announce(
      words.applied(
        code,
        saving == null || Number(saving) === 0 ? "" : format(String(saving).replace(/^\s*-/, "")),
      ),
    );
  });

  async function apply() {
    if (isBusy.current || pending || disabled) return;
    const code = normalize(text);
    setText(code);
    if (!code || codes.some((one) => one.code === code && !one.error)) {
      setOwnError(code ? words.present(code) : words.empty);
      input.current?.focus();
      return;
    }
    // Nobody checks it, so nothing is claimed about it.
    if (!onApply) return;
    isBusy.current = true;
    setOwnError(null);
    setChecking(true);
    try {
      const answer = await onApply(code);
      const refusal = answer?.error;
      if (refusal != null && refusal !== false) {
        setOwnError(refusal === "" ? words.unknown : refusal);
      } else {
        // Somebody may have gone on typing meanwhile.
        setText((now) => (normalize(now) === code ? "" : now));
        asked.current = { applied: code };
        // The new list may still be on its way. It is said without the saving then.
        setTimeout(() => sayApplied(code), 1000);
      }
    } catch (reason) {
      setOwnError(words.failed);
      if (onError) onError(reason);
      else console.error(reason);
    } finally {
      isBusy.current = false;
      setChecking(false);
    }
  }

  const listed = codes.map(({ code }) => code).join("\n");
  const followCodes = useStableCallback(() => {
    const { applied, removed } = asked.current;
    // One that is still listed with its error waits for the new list.
    if (applied !== undefined && codes.some(({ code, error }) => code === applied && !error)) {
      sayApplied(applied);
    }
    if (removed !== undefined && !codes.some(({ code }) => code === removed)) {
      asked.current = {};
      announce(words.removed(removed));
    }
  });
  // `checking` too: the list may have changed before the promise settled.
  // biome-ignore lint/correctness/useExhaustiveDependencies: these say when to look.
  useEffect(followCodes, [listed, checking, followCodes]);

  useFocusHandover(root, `${view}\n${listed}`, () => {
    // The field, or the link, or, with neither, the box around the chips.
    return (
      input.current ??
      root.current?.querySelector<HTMLElement>("[data-slot=coupon-field-open]") ??
      root.current
    );
  });

  // Not the handover's: Safari gives no focus to a button that is clicked.
  const wasOpened = useRef(false);
  const wantsFocus = useRef(false);
  useIsomorphicLayoutEffect(() => {
    // Once for each press: the field also comes back when a code is taken out somewhere else.
    if (view === "field" && wantsFocus.current) input.current?.focus();
    wantsFocus.current = false;
  }, [view]);

  const cameByMouse = useRef(false);
  const isRefused = hasError && text !== "";

  return usePart(
    "div",
    "coupon-field",
    "relative flex w-full min-w-0 flex-col items-start gap-3 rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
    {
      role: "group",
      "aria-label": typeof label === "string" ? label : undefined,
      // Takes the focus when the field that had it goes with the last code allowed.
      tabIndex: view === "full" ? -1 : undefined,
      ...props,
      children: (
        <SizeContext.Provider value={size}>
          {view === "link" && (
            <Button
              data-slot="coupon-field-open"
              variant="ghost"
              size="sm"
              aria-expanded={false}
              disabled={disabled}
              // Its words begin where the texts around it do.
              className="-ms-2.5 h-auto min-h-8 max-w-full whitespace-normal px-2.5 text-start"
              onClick={() => {
                wasOpened.current = true;
                wantsFocus.current = true;
                setOpen(true);
              }}
            >
              <PlusIcon data-slot="coupon-field-plus" />
              {words.open}
            </Button>
          )}
          {view === "field" && (
            <div
              data-slot="coupon-field-control"
              className={cn(
                "relative flex w-full flex-col gap-1.5",
                wasOpened.current &&
                  "motion-safe:transition-[opacity,translate] motion-safe:duration-150 motion-safe:ease-out motion-safe:starting:translate-x-0 motion-safe:starting:-translate-y-1 motion-safe:starting:opacity-0",
              )}
            >
              <Label htmlFor={`${id}-input`}>{label}</Label>
              <InputGroup size={size} disabled={disabled}>
                <InputGroupInput
                  ref={input}
                  id={`${id}-input`}
                  value={text}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  aria-invalid={hasError || undefined}
                  aria-describedby={hasError ? `${id}-error` : undefined}
                  onChange={(event) => {
                    setText(event.target.value);
                    setOwnError(null);
                  }}
                  onKeyDown={(event) => {
                    cameByMouse.current = false;
                    // Enter also ends a word in a Japanese keyboard.
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    void apply();
                  }}
                  onMouseDown={(event) => {
                    const { activeElement } = event.currentTarget.ownerDocument;
                    cameByMouse.current = activeElement !== event.currentTarget;
                  }}
                  onFocus={(event) => {
                    if (isRefused) event.currentTarget.select();
                  }}
                  onMouseUp={(event) => {
                    const { selectionStart, selectionEnd } = event.currentTarget;
                    // Safari still has it selected, and would take that away after the click.
                    if (cameByMouse.current && isRefused && selectionStart !== selectionEnd)
                      event.preventDefault();
                  }}
                  onClick={(event) => {
                    const field = event.currentTarget;
                    // The click that brought the focus has put the caret in the selection.
                    if (
                      cameByMouse.current &&
                      isRefused &&
                      field.selectionStart === field.selectionEnd
                    )
                      field.select();
                    cameByMouse.current = false;
                  }}
                />
                <InputGroupAddon align="end">
                  <InputGroupButton
                    type="button"
                    variant="secondary"
                    data-slot="coupon-field-apply"
                    disabled={disabled || pending}
                    // Out of use, but not out of reach: the focus stays where it is.
                    focusableWhenDisabled={pending}
                    aria-busy={pending || undefined}
                    className="relative"
                    onClick={() => void apply()}
                  >
                    <span
                      data-slot="coupon-field-apply-text"
                      className={spins ? "opacity-0" : undefined}
                    >
                      {words.apply}
                    </span>
                    {/* Over the word, which keeps the button as wide as it is. */}
                    {spins && (
                      <LoaderCircleIcon
                        aria-hidden="true"
                        data-slot="coupon-field-spinner"
                        className="absolute inset-0 m-auto animate-spin motion-reduce:animate-none"
                      />
                    )}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              <InlineMessage
                id={`${id}-error`}
                data-slot="coupon-field-error"
                tone="error"
                live="assertive"
                className={hasError ? "text-destructive" : undefined}
              >
                {hasError ? error : ""}
              </InlineMessage>
            </div>
          )}
          {codes.length > 0 && (
            <ul
              data-slot="coupon-field-list"
              aria-label={words.list}
              className="m-0 flex w-full min-w-0 list-none flex-wrap items-start gap-2 p-0"
            >
              {codes.map((one) => (
                <li key={one.code} data-slot="coupon-field-item" className="min-w-0 max-w-full">
                  <CouponFieldChip
                    {...one}
                    currency={currency}
                    locale={locale}
                    disabled={disabled}
                    removeLabel={words.remove(one.code)}
                    onRemove={
                      onRemove &&
                      (() => {
                        asked.current = { removed: one.code };
                        onRemove(one.code);
                      })
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          {region}
        </SizeContext.Provider>
      ),
    },
    ref,
    {
      "data-size": size,
      "data-view": view,
      "data-disabled": disabled ? "" : undefined,
    },
  );
});
