"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import { CheckIcon, XIcon } from "lucide-react";
import { forwardRef, type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { usePasswordStrengthInput } from "../../hooks/use-password-strength-input.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import {
  estimatePassword,
  lengthOf,
  minLengthOf,
  type PasswordEstimate,
  type PasswordEstimator,
  type PasswordPolicy,
  type PasswordScore,
  type PasswordWeakness,
} from "../../lib/password-strength-estimate.js";
import { Meter } from "./meter.js";

/** The words, for another language. */
export interface PasswordStrengthLabels {
  /** The name of the meter. Default "Password strength". */
  name: string;
  /** From the worst to the best. Default "Very weak", "Weak", "Fair", "Good" and "Strong". */
  levels: readonly [string, string, string, string, string];
  /** Stands there before anything is typed. Default "Three or four words do well." */
  hint: string;
  /** What to say about each weakness. Default the advice of the estimate, in English. */
  advice: Partial<Record<PasswordWeakness, string>>;
  /** The rule about the length. Default "At least 15 characters". */
  length: (minLength: number) => string;
  /** Read out after a rule that is kept. Default "met". */
  met: string;
  /** Read out after a rule that isn't. Default "not met". */
  notMet: string;
}

const defaultLabels: PasswordStrengthLabels = {
  name: "Password strength",
  levels: ["Very weak", "Weak", "Fair", "Good", "Strong"],
  hint: "Three or four words do well.",
  advice: {},
  length: (minLength) => `At least ${minLength} characters`,
  met: "met",
  notMet: "not met",
};

const textSizes = { sm: "text-xs", md: "text-sm" };

/** Adds the element with this id to the description of the control in its Field. It draws nothing. */
function Joined({ id }: { id: string }) {
  return <BaseField.Description id={id} render={() => <></>} />;
}

export interface PasswordStrengthMeterOwnProps {
  /** From 0 to 4, or `null` before anything is typed: the bars are empty then, and no level is told. */
  score: PasswordScore | null;
  /** What would make it better. It stands after the level. */
  advice?: ReactNode | undefined;
  /** Four short bars or one long one. Default `"segments"`. */
  variant?: "segments" | "bar" | undefined;
  /** The size of the text, and bars of 4 or 6px. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language: `name` and `levels`. */
  labels?: Partial<PasswordStrengthLabels> | undefined;
}

export type PasswordStrengthMeterProps = PasswordStrengthMeterOwnProps &
  Omit<PartProps<"div">, "children" | keyof PasswordStrengthMeterOwnProps>;

const tones = ["error", "error", "warning", "info", "success"] as const;

/** The bars, and a line with the level and the advice. `estimatePassword` gives both. */
export const PasswordStrengthMeter = forwardRef<HTMLElement, PasswordStrengthMeterProps>(
  function PasswordStrengthMeter(
    { score, advice, variant = "segments", size = "md", labels, ...props },
    forwardedRef,
  ) {
    const { name, levels } = { ...defaultLabels, ...labels };
    const level = score === null ? "" : levels[score];
    const root = useRef<HTMLElement>(null);
    const { field } = usePasswordStrengthInput(root, "");
    const lineId = useId();
    return usePart(
      "div",
      "password-strength-meter",
      cn("flex w-full min-w-0 flex-col gap-1.5", textSizes[size]),
      {
        ...props,
        children: (
          <>
            <Meter
              aria-label={name}
              aria-hidden={score === null || undefined}
              // A little of the first bar says that something was judged.
              value={score || (score === 0 ? 0.4 : 0)}
              aria-valuenow={score ?? 0}
              max={4}
              tone={tones[score ?? 0]}
              track={variant === "bar" ? "solid" : "segments"}
              segments={4}
              size="sm"
              getAriaValueText={() => level}
              className={cn(
                "[&_[data-slot=meter-piece]:nth-child(n)]:rounded-full [&_[data-slot=meter-track]]:gap-1",
                size === "md" && "[&_[data-slot=meter-track]]:h-1.5",
              )}
            />
            {/* The line is there from the start, so that nothing below it moves. */}
            <p
              id={lineId}
              data-slot="password-strength-advice"
              className="min-h-[1lh] text-pretty text-muted-foreground leading-snug wrap-break-word"
            >
              {level && (
                <>
                  <span data-slot="password-strength-level" className="font-medium text-foreground">
                    {level}
                    {advice && "."}
                  </span>{" "}
                </>
              )}
              {advice}
            </p>
            {field && <Joined id={lineId} />}
          </>
        ),
      },
      useMergedRefs(root, forwardedRef),
      { "data-size": size, "data-score": score ?? undefined },
    );
  },
);

export interface PasswordStrengthRulesOwnProps
  extends Pick<PasswordPolicy, "minLength" | "mfa" | "rules"> {
  /** The password. Not needed in a Field: it is read from the input there. */
  value?: string | undefined;
  /** One below the other, or two beside each other where they have room. Default `"list"`. */
  layout?: "list" | "two-columns" | undefined;
  /** The size of the text. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language: `length`, `met` and `notMet`. */
  labels?: Partial<PasswordStrengthLabels> | undefined;
}

export type PasswordStrengthRulesProps = PasswordStrengthRulesOwnProps &
  Omit<PartProps<"ul">, "children" | keyof PasswordStrengthRulesOwnProps>;

/** What is demanded, each with a mark that says whether it is met. */
export const PasswordStrengthRules = forwardRef<HTMLElement, PasswordStrengthRulesProps>(
  function PasswordStrengthRules(
    { value, minLength, mfa, rules = [], layout = "list", size = "md", labels, id, ...props },
    forwardedRef,
  ) {
    const words = { ...defaultLabels, ...labels };
    const root = useRef<HTMLElement>(null);
    const { password, field } = usePasswordStrengthInput(root, value);
    const ownId = useId();
    const listId = id ?? ownId;

    const min = minLengthOf({ minLength, mfa });
    const all = [
      ...(min > 0
        ? [
            {
              id: "length",
              label: words.length(min),
              test: (text: string) => lengthOf(text) >= min,
            },
          ]
        : []),
      ...rules,
    ];
    const broken = password ? all.filter(({ test }) => !test(password)).map((rule) => rule.id) : [];

    // What was wrong when somebody left the field, until it is right. While they type nothing turns red.
    const [missed, setMissed] = useState<readonly string[]>([]);
    const stillMissed = missed.filter((rule) => broken.includes(rule));
    if (stillMissed.length < missed.length) setMissed(stillMissed);
    const onLeave = useStableCallback((event: Event) => {
      const { target, relatedTarget } = event as FocusEvent;
      const page = field?.getRootNode() as Document | ShadowRoot;
      // Not on the way to the button beside it, nor to another window, where the password may come from.
      if (field?.contains(relatedTarget as Node | null) || page.activeElement === target) return;
      setMissed(broken);
    });
    useEffect(() => {
      field?.addEventListener("focusout", onLeave);
      return () => field?.removeEventListener("focusout", onLeave);
    }, [field, onLeave]);

    const children: ReactNode = (
      <>
        {all.map((rule) => {
          const isMet = password !== "" && !broken.includes(rule.id);
          const isMissed = missed.includes(rule.id);
          return (
            <li
              key={rule.id}
              data-slot="password-strength-rule"
              data-met={isMet ? "" : undefined}
              data-missed={isMissed ? "" : undefined}
              className={cn(
                "flex min-w-0 gap-2 text-muted-foreground",
                isMissed && "text-destructive forced-colors:font-semibold",
              )}
            >
              <span
                data-slot="password-strength-mark"
                aria-hidden="true"
                className={cn(
                  // Lighter than a radio button, which one would want to press.
                  "mt-[calc((1lh_-_1.125em)/2)] flex size-[1.125em] shrink-0 items-center justify-center rounded-full border border-muted-foreground/40 transition-[background-color,border-color] duration-150 motion-reduce:transition-none forced-colors:border-[CanvasText] [&>svg]:size-[0.75em] [&>svg]:stroke-3",
                  isMet &&
                    "border-success bg-success text-success-foreground [print-color-adjust:exact] forced-colors:text-[CanvasText]",
                  isMissed && "border-current",
                )}
              >
                {isMet && <CheckIcon />}
                {isMissed && <XIcon />}
              </span>
              <span
                data-slot="password-strength-demand"
                className="relative min-w-0 wrap-break-word"
              >
                {rule.label}
                <span data-slot="password-strength-verdict" className="sr-only">
                  , {isMet ? words.met : words.notMet}
                </span>
              </span>
            </li>
          );
        })}
        {field && <Joined id={listId} />}
      </>
    );
    return usePart(
      "ul",
      "password-strength-rules",
      cn(
        "grid min-w-0 gap-x-4 gap-y-1.5 leading-snug",
        textSizes[size],
        layout === "two-columns" &&
          "grid-cols-[repeat(auto-fit,minmax(min(100%,max(10rem,40%)),1fr))]",
      ),
      { ...props, children },
      useMergedRefs(root, forwardedRef),
      { id: listId, role: "list", "data-size": size, "data-layout": layout },
    );
  },
);

/** The newest estimate that is there. With one that takes its time, it is that of an earlier password. */
function useEstimate(
  password: string,
  estimate: PasswordEstimator | undefined,
  context: readonly string[] = [],
): PasswordEstimate | null {
  // A list that is written into the props is a new one at each render.
  const key = context.join("\n");
  const words = useMemo(() => key.split("\n"), [key]);
  const own = useMemo(
    () => (password && !estimate ? estimatePassword(password, words) : null),
    [password, estimate, words],
  );
  const [given, setGiven] = useState<PasswordEstimate | null>(null);
  useIsomorphicLayoutEffect(() => {
    if (!password || !estimate) {
      setGiven(null);
      return;
    }
    let isWanted = true;
    const take = (result: PasswordEstimate) => {
      if (isWanted) setGiven(result);
    };
    const result = estimate(password, words);
    if ("then" in result) {
      // What can't be loaded is no reason to show nothing.
      result.then(take, () => take(estimatePassword(password, words)));
    } else take(result);
    return () => {
      isWanted = false;
    };
  }, [password, estimate, words]);
  if (!password) return null;
  return estimate ? given : own;
}

export interface PasswordStrengthOwnProps extends PasswordPolicy {
  /**
   * The password. Not needed in a Field: it is read from the input there, and no state of yours has to
   * hold it.
   */
  value?: string | undefined;
  /** Four short bars, one long one, or neither bars nor advice. Default `"segments"`. */
  meter?: "segments" | "bar" | "none" | undefined;
  /** The rules in a list, in two columns where there is room, or not at all. Default `"list"`. */
  rulesLayout?: "list" | "two-columns" | "none" | undefined;
  /** The size of the text and the bars. Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The words, for another language. */
  labels?: Partial<PasswordStrengthLabels> | undefined;
}

export type PasswordStrengthProps = PasswordStrengthOwnProps &
  Omit<PartProps<"div">, "children" | keyof PasswordStrengthOwnProps>;

/**
 * Says how hard a new password is to guess and what would make it better. Put it under the input, in
 * the same Field. It refuses nothing: `passwordRule` does, in the Field's `validate`.
 */
export const PasswordStrength = forwardRef<HTMLElement, PasswordStrengthProps>(
  function PasswordStrength(
    {
      value,
      context,
      minLength,
      mfa,
      rules,
      estimate,
      meter = "segments",
      rulesLayout = "list",
      size = "md",
      labels,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLElement>(null);
    const { password } = usePasswordStrengthInput(root, value);
    const words = { ...defaultLabels, ...labels };

    const judged = useEstimate(meter === "none" ? "" : password, estimate, context);
    const level = judged ? words.levels[judged.score] : "";
    const translated = judged?.weakness && words.advice[judged.weakness];
    const advice = password ? (translated ?? judged?.advice) : words.hint;

    const { announce, region } = useAnnounce({ delay: 0 });
    const said = useRef("");
    // Each letter starts the wait again.
    // biome-ignore lint/correctness/useExhaustiveDependencies: only what is typed counts
    useEffect(() => {
      const timer = setTimeout(() => {
        if (level && level !== said.current) {
          announce(`${words.name}: ${level}. ${advice ?? ""}`.trim());
        }
        said.current = level;
      }, 1000);
      return () => clearTimeout(timer);
      // eslint-disable-next-line -- what it depends on is chosen on purpose
    }, [password, level]);

    return usePart(
      "div",
      "password-strength",
      // relative holds what only screen readers read, or it would escape a box that scrolls.
      cn("relative flex w-full min-w-0 flex-col gap-2 empty:hidden", textSizes[size]),
      {
        ...props,
        children: (
          <>
            {meter !== "none" && (
              <>
                <PasswordStrengthMeter
                  score={judged?.score ?? null}
                  advice={advice}
                  variant={meter}
                  size={size}
                  labels={labels}
                />
                {region}
              </>
            )}
            {rulesLayout !== "none" && (
              <PasswordStrengthRules
                value={password}
                minLength={minLength}
                mfa={mfa}
                rules={rules}
                layout={rulesLayout}
                size={size}
                labels={labels}
              />
            )}
          </>
        ),
      },
      useMergedRefs(root, forwardedRef),
      { "data-size": size, "data-score": judged?.score },
    );
  },
);
