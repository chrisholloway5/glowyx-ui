"use client";

import { cn } from "cn";
import { TriangleAlertIcon } from "lucide-react";
import { type ForwardedRef, forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormatLocale } from "../../hooks/use-format-locale.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useNow } from "../../hooks/use-now.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { Field, FieldLabel } from "./field.js";
import { NumberField } from "./number-field.js";

export interface EscalationTarget {
  kind: "person" | "team" | "rota";
  id: string;
  name: string;
  /** Who a rota is right now. */
  now?: string | undefined;
}

export type EscalationWay = "push" | "call" | "text" | "mail";

export interface EscalationStep {
  id: string;
  /** Minutes after the fault. */
  after: number;
  targets: readonly EscalationTarget[];
  ways: readonly EscalationWay[];
}

export interface EscalationFault {
  step: string;
  fault: "nobody" | "no-way" | "too-close";
}

const byTime = (steps: readonly EscalationStep[]) => [...steps].sort((a, b) => a.after - b.after);

/** The steps that reach nobody, have no way to, or come in the same minute as the one before. */
export function policyFaults(steps: readonly EscalationStep[]): EscalationFault[] {
  return byTime(steps).flatMap((step, index, sorted) => {
    const faults: EscalationFault[] = [];
    const before = sorted[index - 1];
    if (step.targets.length === 0) faults.push({ step: step.id, fault: "nobody" });
    if (step.ways.length === 0) faults.push({ step: step.id, fault: "no-way" });
    if (before && step.after - before.after < 1) faults.push({ step: step.id, fault: "too-close" });
    return faults;
  });
}

export interface EscalationPolicyLabels {
  /** Names the list. Default "Escalation steps". */
  list: string;
  /** Default "At once" and "After 10 min". */
  after: (minutes: number, text: string) => string;
  /** How somebody is told. Default "call", "text", "mail" and "push to". */
  way: (way: EscalationWay) => string;
  /** A rota and who it is. Default "Night rota (now Ana)". */
  rota: (name: string, now: string) => string;
  /** Default "Nobody", "No way to reach them" and "Comes in the same minute as the one before". */
  fault: (fault: EscalationFault["fault"]) => string;
  /** The running step. Default "Now". */
  now: string;
  /** Default "Next in 6 min". */
  next: (text: string) => string;
  /** Default "Then again from the start, up to 3 times". */
  repeats: (times: number, text: string) => string;
  /** Default "Ben answered". */
  answered: (name: string) => string;
  /** Default "Edit step 2". */
  edit: (number: string) => string;
  /** Default "Done". */
  done: string;
  /** Default "Add a step". */
  add: string;
  /** Default "Remove step". */
  remove: string;
  /** Default "Minutes after the fault". */
  minutes: string;
  /** The buttons beside them. Default "Fewer" and "More". */
  fewer: string;
  more: string;
  /** Names the ways to tell them. Default "How". */
  how: string;
  /** Default "Who". */
  who: string;
  /** Default "Take out Ana". */
  takeOut: (name: string) => string;
  /** Default "Test on me". */
  test: string;
  /** Default "The test is on its way to you". */
  tested: string;
  /** Default "That didn't work. Try again.". */
  failed: string;
}

export interface EscalationPolicyOwnProps {
  steps: readonly EscalationStep[];
  /** How often it starts again from the start. Default `0`. */
  repeat?: number | undefined;
  /** Makes the steps editable. */
  onStepsChange?: ((steps: EscalationStep[]) => void) | undefined;
  /** The fault that is running: its step, since when it is in it, and who answered. */
  active?:
    | { step: string; since: string | number | Date; answeredBy?: string | undefined }
    | undefined;
  /** Chooses who a step tells. Without it, they can only be taken out. */
  targetPicker?:
    | ((props: {
        value: readonly EscalationTarget[];
        onValueChange: (value: EscalationTarget[]) => void;
      }) => ReactNode)
    | undefined;
  /** Sends a test of a step to the reader alone. */
  onTest?: ((step: EscalationStep) => unknown) | undefined;
  /** Default `false`. */
  readOnly?: boolean | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | "lg" | undefined;
  /** The language of lists and numbers. Default: the visitor's. */
  locale?: Intl.LocalesArgument | undefined;
  /** The time on the server, for its HTML. After that the reader's clock counts. */
  now?: string | number | Date | undefined;
  /** Its words, for another language. */
  labels?: Partial<EscalationPolicyLabels> | undefined;
}

export type EscalationPolicyProps = EscalationPolicyOwnProps &
  Omit<PartProps<"div">, keyof EscalationPolicyOwnProps | "children">;

const ways = { push: "push to", call: "call", text: "text", mail: "mail" };
const faults = {
  nobody: "Nobody",
  "no-way": "No way to reach them",
  "too-close": "Comes in the same minute as the one before",
};
const defaults: EscalationPolicyLabels = {
  list: "Escalation steps",
  after: (minutes, text) => (minutes === 0 ? "At once" : `After ${text} min`),
  way: (way) => ways[way],
  rota: (name, now) => `${name} (now ${now})`,
  fault: (fault) => faults[fault],
  now: "Now",
  next: (text) => `Next in ${text} min`,
  repeats: (times, text) =>
    times === 1
      ? "Then once more from the start"
      : `Then again from the start, up to ${text} times`,
  answered: (name) => `${name} answered`,
  edit: (number) => `Edit step ${number}`,
  done: "Done",
  add: "Add a step",
  remove: "Remove step",
  minutes: "Minutes after the fault",
  fewer: "Fewer",
  more: "More",
  how: "How",
  who: "Who",
  takeOut: (name) => `Take out ${name}`,
  test: "Test on me",
  tested: "The test is on its way to you",
  failed: "That didn’t work. Try again.",
};

/** The first field of the step that is open. */
const firstField = "[data-slot=escalation-policy-fields] input";
const sizes = { sm: "gap-2 text-sm", md: "gap-3 text-sm", lg: "gap-4 text-base" };
// As a sentence takes them: "call and push to Ana".
const allWays: readonly EscalationWay[] = ["call", "text", "mail", "push"];

/** Who is told first about a fault, and who next if nobody answers in time. It sends nothing. */
export const EscalationPolicy = forwardRef<HTMLElement, EscalationPolicyProps>(
  function EscalationPolicy(
    {
      steps,
      repeat = 0,
      onStepsChange,
      active,
      targetPicker,
      onTest,
      readOnly = false,
      size = "md",
      locale: given,
      now,
      labels,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const say = { ...defaults, ...labels };
    const locale = useFormatLocale(given);
    const count = new Intl.NumberFormat(locale);
    const list = new Intl.ListFormat(locale);
    const root = useRef<HTMLElement>(null);
    const ref = useMergedRefs(root, forwardedRef);
    const clock = useNow({ every: "second", now });
    const [editing, setEditing] = useState<string | null>(null);
    const edits = !readOnly && onStepsChange !== undefined;
    const sorted = byTime(steps);
    const found = policyFaults(steps);
    const running = sorted.findIndex(({ id }) => id === active?.step);
    // Which step the last test was of. What came of it stands there.
    const [tested, setTested] = useState<string | null>(null);
    const test = useAsyncAction(
      async (_, step: EscalationStep) => {
        setTested(step.id);
        await onTest?.(step);
        return step.id;
      },
      { failedMessage: say.failed },
    );

    useFocusHandover(
      root,
      steps,
      () => root.current?.querySelector<HTMLElement>(`${firstField}, [data-add]`) ?? root.current,
    );
    // Where the focus goes after the next draw. When a changed minute moves a step, React itself keeps
    // the focus in its field.
    const wanted = useRef<string | null>(null);
    useEffect(() => {
      if (!wanted.current) return;
      root.current?.querySelector<HTMLElement>(wanted.current)?.focus();
      wanted.current = null;
    });

    const change = (id: string, part: Partial<EscalationStep>) =>
      onStepsChange?.(steps.map((step) => (step.id === id ? { ...step, ...part } : step)));
    const sentence = (step: EscalationStep) => {
      const who = step.targets.map((target) =>
        target.now ? say.rota(target.name, target.now) : target.name,
      );
      const how = list.format(
        allWays.filter((way) => step.ways.includes(way)).map((way) => say.way(way)),
      );
      return `${say.after(step.after, count.format(step.after))}: ${how} ${who.length ? list.format(who) : say.fault("nobody")}`;
    };
    const left = () => {
      const current = sorted[running];
      const next = sorted[running + 1];
      if (!current || !next || !active || clock === null) return null;
      const gone = clock - new Date(active.since).getTime();
      return Math.max(0, Math.ceil(next.after - current.after - gone / 60_000));
    };

    function add() {
      const id = `step-${Date.now()}`;
      const end = sorted[sorted.length - 1];
      onStepsChange?.([
        ...steps,
        { id, after: end ? end.after + 10 : 0, targets: [], ways: ["push"] },
      ]);
      setEditing(id);
      wanted.current = firstField;
    }
    function remove(index: number) {
      const id = sorted[index]?.id;
      onStepsChange?.(steps.filter((step) => step.id !== id));
      setEditing(null);
      const next = sorted[index + 1] ?? sorted[index - 1];
      wanted.current = next ? `[data-edit="${CSS.escape(next.id)}"]` : "[data-add]";
    }

    return usePart(
      "div",
      "escalation-policy",
      cn("wrap-anywhere flex w-full min-w-0 flex-col text-foreground", sizes[size], className),
      {
        ...props,
        children: (
          <>
            <ol
              data-slot="escalation-policy-list"
              aria-label={say.list}
              className="m-0 flex list-none flex-col gap-2 p-0"
            >
              {sorted.map((step, index) => {
                const number = count.format(index + 1);
                const own = found.filter((fault) => fault.step === step.id);
                const current = index === running;
                const minutes = current ? left() : null;
                const open = editing === step.id && edits;
                return (
                  <li
                    key={step.id}
                    data-slot="escalation-policy-step"
                    aria-current={current ? "step" : undefined}
                    className={cn(
                      "flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-3",
                      current && "border-2 border-primary",
                      own.length > 0 && "border-warning",
                    )}
                  >
                    <span
                      data-slot="escalation-policy-sentence"
                      className="min-w-0"
                      suppressHydrationWarning
                    >
                      {current && !active?.answeredBy && (
                        <strong data-slot="escalation-policy-now">{say.now}. </strong>
                      )}
                      {sentence(step)}
                    </span>
                    {own.map(({ fault }) => (
                      <span
                        data-slot="escalation-policy-fault"
                        key={fault}
                        className="flex items-center gap-1.5 font-medium"
                      >
                        <TriangleAlertIcon
                          data-slot="escalation-policy-icon"
                          aria-hidden="true"
                          className="size-4 shrink-0 text-warning"
                        />
                        {say.fault(fault)}
                      </span>
                    ))}
                    {current && active?.answeredBy && (
                      <span data-slot="escalation-policy-answered" className="font-medium">
                        {say.answered(active.answeredBy)}
                      </span>
                    )}
                    {minutes !== null && !active?.answeredBy && (
                      <span
                        data-slot="escalation-policy-next"
                        className="text-muted-foreground tabular-nums"
                        suppressHydrationWarning
                      >
                        {say.next(count.format(minutes))}
                      </span>
                    )}
                    {open && (
                      <div
                        data-slot="escalation-policy-fields"
                        className="flex min-w-0 flex-col gap-3"
                      >
                        <Field>
                          <FieldLabel>{say.minutes}</FieldLabel>
                          <NumberField
                            min={0}
                            defaultValue={step.after}
                            locale={locale}
                            decrementLabel={say.fewer}
                            incrementLabel={say.more}
                            onValueChange={(value) =>
                              value !== null && change(step.id, { after: Math.floor(value) })
                            }
                          />
                        </Field>
                        <fieldset
                          data-slot="escalation-policy-ways"
                          className="m-0 flex min-w-0 flex-wrap gap-x-4 gap-y-2 border-0 p-0"
                        >
                          <legend data-slot="escalation-policy-legend">{say.how}</legend>
                          {allWays.map((way) => (
                            <label
                              data-slot="escalation-policy-way"
                              key={way}
                              className="flex min-h-6 items-center gap-2"
                            >
                              <Checkbox
                                checked={step.ways.includes(way)}
                                onCheckedChange={(on) =>
                                  change(step.id, {
                                    ways: allWays.filter((one) =>
                                      one === way ? on : step.ways.includes(one),
                                    ),
                                  })
                                }
                              />
                              {say.way(way)}
                            </label>
                          ))}
                        </fieldset>
                        <fieldset
                          data-slot="escalation-policy-who"
                          className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
                        >
                          <legend data-slot="escalation-policy-legend">{say.who}</legend>
                          {targetPicker
                            ? targetPicker({
                                value: step.targets,
                                onValueChange: (targets) => change(step.id, { targets }),
                              })
                            : step.targets.map((target) => (
                                <Button
                                  key={target.id}
                                  variant="outline"
                                  size="sm"
                                  className="self-start"
                                  onClick={() => {
                                    wanted.current = firstField;
                                    change(step.id, {
                                      targets: step.targets.filter(({ id }) => id !== target.id),
                                    });
                                  }}
                                >
                                  {say.takeOut(target.name)}
                                </Button>
                              ))}
                        </fieldset>
                      </div>
                    )}
                    {(edits || onTest) && (
                      <div data-slot="escalation-policy-actions" className="flex flex-wrap gap-2">
                        {edits && (
                          <Button
                            variant="outline"
                            size="sm"
                            data-edit={step.id}
                            suppressHydrationWarning
                            aria-expanded={open}
                            onClick={() => {
                              setEditing(open ? null : step.id);
                              wanted.current = open
                                ? `[data-edit="${CSS.escape(step.id)}"]`
                                : firstField;
                            }}
                          >
                            {open ? say.done : say.edit(number)}
                          </Button>
                        )}
                        {open && (
                          <Button variant="ghost" size="sm" onClick={() => remove(index)}>
                            {say.remove}
                          </Button>
                        )}
                        {onTest && (
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={test.pending && tested === step.id}
                            disabled={test.pending}
                            focusableWhenDisabled
                            onClick={() => test.run(step)}
                          >
                            {say.test}
                          </Button>
                        )}
                      </div>
                    )}
                    {tested === step.id && !test.pending && (
                      <p
                        data-slot="escalation-policy-tested"
                        role={test.error == null ? "status" : "alert"}
                        className={cn("m-0", test.error != null && "text-destructive")}
                      >
                        {test.error == null
                          ? say.tested
                          : (test.error instanceof Error && test.error.message) || say.failed}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
            {repeat > 0 && (
              <p data-slot="escalation-policy-repeat" className="m-0" suppressHydrationWarning>
                {say.repeats(repeat, count.format(repeat))}
              </p>
            )}
            {edits && (
              <Button variant="outline" size="sm" className="self-start" data-add="" onClick={add}>
                {say.add}
              </Button>
            )}
          </>
        ),
      },
      ref as ForwardedRef<HTMLElement>,
      { "data-size": size, tabIndex: -1 },
    );
  },
);
