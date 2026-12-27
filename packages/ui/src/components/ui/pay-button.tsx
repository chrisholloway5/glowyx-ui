"use client";

import { cn } from "cn";
import { CheckIcon, LockIcon, RefreshCwIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { MoneyAmount } from "../../lib/money.js";
import { Button, type ButtonProps } from "./button.js";
import { InlineMessage } from "./inline-message.js";

export type PayStatus = "idle" | "pending" | "confirm" | "unclear" | "paid" | "error";

/** How a payment ended. Nothing at all means that it is paid. */
export type PayAnswer =
  // biome-ignore lint/suspicious/noConfusingVoidType: the promise of an async function without a return has to fit.
  | void
  | undefined
  /** `"confirm"` waits for a yes in the bank's app, `"unclear"` is an answer that doesn't tell. */
  | { status: "paid" | "confirm" | "unclear" }
  /** The reason in words for the buyer. Set `notCharged` only when you know it: the line then says so. */
  | { error: string; notCharged?: boolean | undefined };

export type PayCheck = "paid" | "failed" | "unclear";

export interface PayButtonLabels {
  /** The words on the button. `total` is null for 0. Default "Pay €64.90", and "Place order" for 0. */
  pay: (total: string | null) => string;
  /** Default "Place order, €64.90". */
  order: (total: string | null) => string;
  /** Default "Subscribe for €64.90". */
  subscribe: (total: string | null) => string;
  /** Default "Donate €64.90". */
  donate: (total: string | null) => string;
  /** On the button afterwards. Default "Paid €64.90", and "Order placed" for 0. */
  paid: (total: string | null) => string;
  /** On the button while it isn't known how the payment ended. Default "Check the payment". */
  check: string;
  /** What a screen reader reads after the press. Default "Processing the payment." */
  pending: string;
  /** Default "This takes longer than usual. Please keep this page open." */
  slow: string;
  /** Default "Please confirm the payment in your bank's app." */
  confirm: string;
  /** Default "We can't tell yet whether the payment went through. Please don't pay again before it is checked." */
  unclear: string;
  /** Shown when a payment failed without a reason of yours. Default "The payment did not go through." */
  failed: string;
  /** Behind the reason, when you say `notCharged`. Default "You have not been charged." */
  notCharged: string;
  /** When the sum changes, and for a press that came too soon after it. Default "The total is now €70.00." */
  changed: (total: string) => string;
  /** What a screen reader reads before the line of an unclear payment. Default "Warning:". */
  warning: string;
  /** The same before the reason of a refusal. Default "Error:". */
  error: string;
}

const defaultLabels: PayButtonLabels = {
  pay: (total) => (total ? `Pay ${total}` : "Place order"),
  order: (total) => (total ? `Place order, ${total}` : "Place order"),
  subscribe: (total) => (total ? `Subscribe for ${total}` : "Subscribe"),
  donate: (total) => (total ? `Donate ${total}` : "Donate"),
  paid: (total) => (total ? `Paid ${total}` : "Order placed"),
  check: "Check the payment",
  pending: "Processing the payment.",
  slow: "This takes longer than usual. Please keep this page open.",
  confirm: "Please confirm the payment in your bank's app.",
  unclear:
    "We can't tell yet whether the payment went through. Please don't pay again before it is checked.",
  failed: "The payment did not go through.",
  notCharged: "You have not been charged.",
  changed: (total) => `The total is now ${total}.`,
  warning: "Warning:",
  error: "Error:",
};

export interface PayButtonOwnProps extends Pick<MoneySettings, "currency" | "locale"> {
  /** The sum. From the press on, the button keeps the one that is being paid. */
  amount?: MoneyAmount | null | undefined;
  /**
   * Pays. Return the promise of your request: until it settles nothing starts a second payment. A
   * promise that is rejected leaves the payment unclear, since a lost answer is no refusal. In a form
   * it runs instead of the submit, and only when the fields are right.
   */
  onPay?: ((amount: MoneyAmount | null) => PayAnswer | Promise<PayAnswer>) | undefined;
  /** Asks how an unclear payment, or one to confirm, ended. Paying again is offered after `"failed"` only. */
  onCheck?: (() => Promise<PayCheck>) | undefined;
  /** Where the payment stands, when you keep it yourself, as a form does that pays when it is sent. */
  status?: PayStatus | undefined;
  /**
   * Runs with each new status. `error` is what the promise of `onPay` or `onCheck` was rejected with.
   * Without this handler it goes to the console.
   */
  onStatusChange?: ((status: PayStatus, details: { error?: unknown }) => void) | undefined;
  /** The line below the button, in place of the one that goes with the status. */
  message?: ReactNode | undefined;
  /** What the button does, in words. Default `"pay"`. */
  action?: "pay" | "order" | "subscribe" | "donate" | undefined;
  /** After how long the buyer is asked for patience, in milliseconds. Default `8000`. */
  slowAfter?: number | undefined;
  /** Why it can't go on yet, shown below. The button can still be pressed, and then pays nothing. */
  blocked?: ReactNode | undefined;
  /** Runs for a press while `blocked` is set. Lead to what is missing. */
  onBlockedPress?: (() => void) | undefined;
  /** What the buyer agrees to, above the button. */
  terms?: ReactNode | undefined;
  /** Default `"default"`. */
  variant?: "default" | "secondary" | "outline" | undefined;
  /** The height: 32, 40 or 44px, and more when the words need two lines. Default `"lg"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** Default `true`. */
  fullWidth?: boolean | undefined;
  /** The words, for another language or another law. */
  labels?: Partial<PayButtonLabels> | undefined;
  /** Goes to the element around the button and its lines, as `style` does. */
  className?: string | undefined;
}

export type PayButtonProps = PayButtonOwnProps &
  Pick<ComponentPropsWithoutRef<"div">, "style"> &
  Omit<ButtonProps, keyof PayButtonOwnProps | "children" | "style" | "loading">;

/** A press so soon after the sum has changed was meant for the old one. In milliseconds. */
const TOO_SOON = 500;

const heights = {
  sm: "min-h-(--glowyx-control-sm,--spacing(8)) py-1",
  md: "min-h-(--glowyx-control-md,--spacing(10)) py-2",
  lg: "min-h-(--glowyx-control-lg,--spacing(11)) py-2",
};

/** Whether the browser would send the form. It asks quietly, without the messages of `checkValidity`. */
function isRight(form: HTMLFormElement): boolean {
  return Array.from(form.elements).every((element) => {
    const field = element as HTMLInputElement;
    return !field.willValidate || field.validity.valid;
  });
}

interface Outcome {
  status: PayStatus;
  reason: string | null;
  notCharged: boolean;
}

/**
 * The last button of a checkout. It says the sum, pays once however often it is pressed, and says how
 * it ended, also when nobody knows. `className` and `style` go to the element around it, the rest of
 * the props and `ref` to the button.
 */
export const PayButton = forwardRef<HTMLElement, PayButtonProps>(function PayButton(
  {
    amount = null,
    currency: ownCurrency,
    locale,
    onPay,
    onCheck,
    status: givenStatus,
    onStatusChange,
    message,
    action = "pay",
    slowAfter = 8000,
    blocked,
    onBlockedPress,
    terms,
    variant = "default",
    size = "lg",
    fullWidth = true,
    labels,
    className,
    style,
    type = "submit",
    disabled,
    focusableWhenDisabled,
    onClick,
    "aria-describedby": describedBy,
    ...props
  },
  ref,
) {
  const id = useId();
  const { currency, format } = useMoney({ currency: ownCurrency, locale }, "PayButton");
  const words = { ...defaultLabels, ...labels };
  const [own, setOwn] = useState<Outcome>({ status: "idle", reason: null, notCharged: false });
  const [checking, setChecking] = useState(false);
  const [slow, setSlow] = useState(false);
  const [pressedTooSoon, setPressedTooSoon] = useState(false);
  const { announce, region } = useAnnounce({ delay: 300 });

  const status = givenStatus ?? own.status;
  const open = status === "idle" || status === "error";
  const waits = status === "confirm" || status === "unclear";

  // The sum that is being paid stays, whatever the cart does in the meantime.
  const [kept, setKept] = useState({ amount, currency });
  // Object.is: NaN would never equal itself, and be kept again for ever.
  if (open && !(Object.is(kept.amount, amount) && kept.currency === currency)) {
    setKept({ amount, currency });
  }
  const sum = open ? { amount, currency } : kept;
  const total =
    sum.amount === null || Number(sum.amount) === 0
      ? null
      : format(sum.amount, sum.currency ? { currency: sum.currency } : undefined);

  // Set in the event itself: a second press can come before React has drawn the first.
  const busy = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const paidWords = words.paid(total);
  const sayStatus = useStableCallback(() => {
    if (status === "pending") announce(words.pending);
    else if (status === "paid") announce(paidWords);
    else announce("");
  });
  const statusBefore = useRef(status);
  // Before a new sum is said, which would be taken back again otherwise: after a refusal both change.
  useIsomorphicLayoutEffect(() => {
    if (statusBefore.current === status) return;
    statusBefore.current = status;
    sayStatus();
  }, [status, sayStatus]);

  const worth = `${Number(sum.amount)} ${sum.currency}`;
  const worthBefore = useRef(worth);
  const changedAt = useRef(Number.NEGATIVE_INFINITY);
  useIsomorphicLayoutEffect(() => {
    if (worthBefore.current === worth) return;
    worthBefore.current = worth;
    changedAt.current = performance.now();
    if (total) announce(words.changed(total));
  }, [worth]);

  const pending = status === "pending" || checking;
  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), slowAfter);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending, slowAfter]);

  const report = (next: Partial<Outcome> & Pick<Outcome, "status">, error?: unknown) => {
    // Whoever has left the page isn't told any more.
    if (!mounted.current) return;
    setOwn({ reason: null, notCharged: false, ...next });
    if (onStatusChange) onStatusChange(next.status, error === undefined ? {} : { error });
    else if (error !== undefined) console.error(error);
  };

  const conclude = (answer: PayAnswer) => {
    if (answer && "error" in answer) {
      report({ status: "error", reason: answer.error, notCharged: answer.notCharged === true });
    } else {
      report({ status: answer?.status ?? "paid" });
    }
  };

  const pay = async () => {
    if (!onPay) return;
    busy.current = true;
    try {
      const answer = onPay(amount);
      if (answer && "then" in answer) {
        report({ status: "pending" });
        conclude(await answer);
      } else if (answer) {
        conclude(answer);
      }
      // Without a promise nothing is known here: the owner says it by `status`.
    } catch (error) {
      report({ status: "unclear" }, error);
    } finally {
      busy.current = false;
    }
  };

  const check = async () => {
    if (!onCheck) return;
    busy.current = true;
    setChecking(true);
    let found: PayCheck = "unclear";
    let error: unknown;
    try {
      found = await onCheck();
    } catch (reason) {
      error = reason;
    }
    busy.current = false;
    if (!mounted.current) return;
    setChecking(false);
    // As before. The line was gone while it was checked, so a screen reader reads it again.
    if (found === "unclear" && status === "unclear" && error === undefined) return;
    report({ status: found === "failed" ? "error" : found }, error);
  };

  const canCheck = waits && onCheck !== undefined;
  const isBlocked = open && Boolean(blocked);
  const stuck = status === "unclear" && !canCheck;

  let line: ReactNode = null;
  if (message !== undefined) line = message;
  else if (pending) line = slow ? words.slow : null;
  else if (status === "confirm") line = words.confirm;
  else if (status === "unclear") line = words.unclear;
  else if (status === "error") {
    const reason = own.status === "error" && own.reason ? own.reason : words.failed;
    line = own.status === "error" && own.notCharged ? `${reason} ${words.notCharged}` : reason;
  }
  // What nobody may miss is said at once, the rest when the screen reader is quiet.
  const urgent = (status === "error" || status === "unclear") && !pending;
  const alert = urgent ? line : null;
  // Stands beside the reason of a refusal, which may be what blocks it.
  let note: ReactNode = urgent ? null : line;
  if (isBlocked) note = blocked;
  else if (pressedTooSoon && open && total) note = words.changed(total);

  const label = status === "paid" ? paidWords : canCheck ? words.check : words[action](total);
  const Icon = status === "paid" ? CheckIcon : canCheck ? RefreshCwIcon : LockIcon;

  return (
    <div
      data-slot="pay-button"
      data-status={status}
      style={style}
      className={cn(
        "relative flex min-w-0 flex-col",
        // Only one that takes its width from outside can be asked how wide it is.
        fullWidth ? "@container/pay-button w-full" : "w-fit",
        className,
      )}
    >
      {terms != null && terms !== false && (
        <div
          id={`${id}-terms`}
          data-slot="pay-button-terms"
          className="mb-3 text-muted-foreground text-sm"
        >
          {terms}
        </div>
      )}
      <Button
        ref={ref}
        type={type}
        data-slot="pay-button-button"
        variant={variant}
        size={size}
        loading={pending || (status === "confirm" && !canCheck)}
        disabled={disabled || stuck}
        focusableWhenDisabled={stuck || focusableWhenDisabled}
        // Not dimmed, as a disabled one is. Left out otherwise, or it would take away Base UI's own.
        {...(status === "paid" && { "aria-disabled": true })}
        aria-describedby={
          [describedBy, terms && `${id}-terms`, isBlocked && `${id}-line`]
            .filter(Boolean)
            .join(" ") || undefined
        }
        className={cn(
          "h-auto max-w-full whitespace-normal text-center tabular-nums",
          heights[size],
          // At large text on a small phone the sum needs the room of the icon and of the edges.
          fullWidth && "w-full @max-[9rem]/pay-button:px-2",
          status === "paid" && "cursor-default",
          // Light that is only there in the dark.
          variant === "default" &&
            "shadow-[0_6px_24px_-6px_color-mix(in_oklab,var(--primary)_calc(var(--glow-dark,0)*60%),transparent)]",
        )}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          const { form } = event.currentTarget as HTMLButtonElement;
          const isTooSoon = performance.now() - changedAt.current < TOO_SOON;
          setPressedTooSoon(open && !isBlocked && isTooSoon);
          if (isBlocked) {
            event.preventDefault();
            if (typeof blocked === "string") announce(blocked);
            onBlockedPress?.();
          } else if (busy.current || !open || isTooSoon) {
            event.preventDefault();
            if (canCheck && !busy.current) void check();
          } else if (onPay && (type !== "submit" || !form || isRight(form))) {
            // The payment takes the place of the submit. A form with a wrong field is left to say so.
            event.preventDefault();
            void pay();
          }
        }}
        {...props}
      >
        <Icon
          key={status === "paid" ? "paid" : "open"}
          aria-hidden="true"
          data-slot="pay-button-icon"
          className={cn(
            "@max-[9rem]/pay-button:hidden",
            status === "paid" &&
              "starting:scale-50 starting:opacity-0 transition-[scale,opacity] duration-150 motion-reduce:transition-none",
          )}
        />
        <span
          data-slot="pay-button-label"
          className="wrap-anywhere min-w-0"
          suppressHydrationWarning
        >
          {label}
        </span>
      </Button>
      <InlineMessage
        live="assertive"
        tone={status === "error" ? "error" : "warning"}
        toneLabel={status === "error" ? words.error : words.warning}
        data-slot="pay-button-alert"
        className={cn(alert && "mt-2")}
      >
        {alert}
      </InlineMessage>
      <InlineMessage
        id={`${id}-line`}
        live="polite"
        tone={status === "confirm" ? "info" : "default"}
        data-slot="pay-button-line"
        className={cn("text-muted-foreground", note && "mt-2")}
        // It may name a price.
        suppressHydrationWarning
      >
        {note}
      </InlineMessage>
      {region}
    </div>
  );
});
