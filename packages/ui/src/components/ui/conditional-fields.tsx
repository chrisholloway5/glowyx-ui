"use client";

import { Collapsible as BaseCollapsible } from "@base-ui/react/collapsible";
import { cn } from "cn";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { clipWhileMoving } from "../../lib/clip-while-moving.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import { tabbableIn } from "../../lib/tabbable.js";
import { Fieldset } from "./field.js";

interface ConditionalFieldsBaseProps {
  /** The further questions: Fields, or another ConditionalFields. */
  children?: ReactNode | undefined;
  /**
   * Keeps what was typed while the questions are hidden, so that a wrong press costs nothing. With
   * `false` they start again each time. Default `true`.
   */
  keepValues?: boolean | undefined;
  /** Sends the answers with the form while they are hidden too. Default `false`. */
  submitHidden?: boolean | undefined;
  /**
   * How the questions show that they belong to the answer: indented to its label behind a line, only
   * indented, or like any other field. Default `"line"`.
   */
  variant?: "line" | "indented" | "plain" | undefined;
  /** What screen readers say when questions appear. Default `"More questions below"`. */
  shownLabel?: string | undefined;
  /**
   * Moves the focus into the first question when a button has brought them. After a radio button, a
   * checkbox or a field the focus always stays. Default `false`.
   */
  focusFirst?: boolean | undefined;
}

interface ConditionalFieldsByStateProps {
  /** Whether the questions are asked. */
  when: boolean;
  name?: undefined | undefined;
  is?: undefined | undefined;
  defaultShown?: undefined | undefined;
}

interface ConditionalFieldsByNameProps {
  when?: undefined | undefined;
  /** The name of the control in the same form that decides, in place of `when`. */
  name: string;
  /**
   * The answer that asks for more: one value, any of a list, or a function of the value and, for a
   * group with several, of all of them. Default: any answer at all, or a ticked checkbox.
   */
  is?:
    | string
    | readonly string[]
    | ((value: string, all: readonly string[]) => boolean)
    | undefined;
  /** Whether the questions show before the script runs, which can't see the form until then. Default `false`. */
  defaultShown?: boolean | undefined;
}

export type ConditionalFieldsOwnProps = ConditionalFieldsBaseProps &
  (ConditionalFieldsByStateProps | ConditionalFieldsByNameProps);

export type ConditionalFieldsProps = ConditionalFieldsOwnProps &
  Omit<ComponentPropsWithoutRef<"fieldset">, "children" | "disabled" | "form" | "is" | "name">;

const bodyClasses = {
  base: [
    holdHiddenInputs,
    "m-0 flex min-w-0 flex-col gap-(--glowyx-conditional-fields-gap,--spacing(4)) border-0 p-0",
    "transition-opacity duration-150 motion-reduce:transition-none",
    "[[data-starting-style]>&]:opacity-0 [[data-ending-style]>&]:opacity-0",
  ].join(" "),
  variant: {
    // Under the middle of a radio button or a checkbox of 1rem, with the text under the label's.
    line: "ms-[calc(0.5rem-1px)] border-border border-s-2 ps-[calc(var(--glowyx-conditional-fields-indent,1.5rem)-0.5rem-1px)]",
    indented: "ps-(--glowyx-conditional-fields-indent,--spacing(6))",
    plain: "",
  },
};

const closed = "[data-slot=conditional-fields][data-closed]";
const wrong = "[data-invalid],[aria-invalid=true]";

type Answer = ConditionalFieldsByNameProps["is"];

/** The answers under a name, as the form would send them. */
function answersOf(root: Element, name: string): string[] {
  const form = root.closest("form");
  const controls = form
    ? Array.from(form.elements)
    : Array.from((root.getRootNode() as Document | ShadowRoot).querySelectorAll("[name]"));
  return controls.flatMap((element) => {
    const control = element as HTMLInputElement;
    if (control.name !== name) return [];
    // A question that is hidden itself has no answer. One that is only disabled still has.
    if (control.closest(closed)) return [];
    if (control.type === "checkbox" || control.type === "radio") {
      return control.checked ? [control.value] : [];
    }
    if (element.localName === "select") {
      return Array.from((element as HTMLSelectElement).selectedOptions, ({ value }) => value);
    }
    return control.value ? [control.value] : [];
  });
}

function fits(answers: readonly string[], is: Answer): boolean {
  if (typeof is === "function") return is(answers[0] ?? "", answers);
  if (is === undefined) return answers.length > 0;
  return answers.some((answer) => (typeof is === "string" ? is === answer : is.includes(answer)));
}

/** Reads a control by its name whenever something in its form changes. `null` before the first time. */
function useAnswers(root: RefObject<HTMLElement | null>, name: string | undefined) {
  const [answers, setAnswers] = useState<readonly string[] | null>(null);
  const read = useStableCallback(() => {
    if (!root.current || name === undefined) return;
    const now = answersOf(root.current, name);
    setAnswers((last) =>
      last?.length === now.length && last.every((each, i) => each === now[i]) ? last : now,
    );
  });

  useIsomorphicLayoutEffect(() => {
    const element = root.current;
    if (!element || name === undefined) return;
    read();
    const scope = element.closest("form") ?? element.getRootNode();
    // A Select, a RadioGroup after a reset and a value set by the app change without an event.
    const changes = new MutationObserver(read);
    changes.observe(scope, {
      subtree: true,
      childList: true,
      attributeFilter: ["value", "checked", "data-checked", "aria-checked", "data-closed"],
    });
    let timer: ReturnType<typeof setTimeout>;
    // The browser resets the controls after the event.
    const onReset = () => {
      clearTimeout(timer);
      timer = setTimeout(read);
    };
    scope.addEventListener("input", read);
    scope.addEventListener("change", read);
    scope.addEventListener("reset", onReset);
    return () => {
      clearTimeout(timer);
      changes.disconnect();
      scope.removeEventListener("input", read);
      scope.removeEventListener("change", read);
      scope.removeEventListener("reset", onReset);
    };
  }, [root, name, read]);

  return answers;
}

/** What a hidden control would send. One that is disabled by itself sends nothing, as always. */
function sendHidden(body: HTMLFieldSetElement, data: FormData) {
  for (const element of Array.from(body.elements)) {
    const control = element as HTMLInputElement;
    const { name, type } = control;
    if (
      !name ||
      control.disabled ||
      /^(submit|button|reset|image|fieldset|output|object)$/.test(type)
    )
      continue;
    // What is hidden in there once more is the business of that one.
    if (control.closest(closed) !== body.closest(closed)) continue;
    if (type === "checkbox" || type === "radio") {
      if (control.checked) data.append(name, control.value);
    } else if (element.localName === "select") {
      for (const { value } of (element as HTMLSelectElement).selectedOptions) {
        data.append(name, value);
      }
    } else if (type === "file") {
      for (const file of control.files ?? []) data.append(name, file);
    } else {
      data.append(name, control.value);
    }
  }
}

/** Whether the focus was on something that gives an answer, and not on a button that asks for more. */
const isAnswering = (element: Element | null) =>
  element?.matches(
    "input, select, textarea, [role=radio], [role=checkbox], [role=switch], [role=combobox], [role=option]",
  ) === true;

const focusedBeside = (element: Element) =>
  (element.getRootNode() as Document | ShadowRoot).activeElement;

/**
 * Further questions that an answer asks for. While they are hidden they aren't checked, aren't sent
 * and can't be reached, but keep what was typed. Put it right after the question that decides.
 *
 * A question with an error in it, from a server for one, is shown whatever the answer says. `ref`,
 * `className` and every other prop go to the box around the questions.
 */
export const ConditionalFields = forwardRef<HTMLFieldSetElement, ConditionalFieldsProps>(
  function ConditionalFields(
    {
      when,
      name,
      is,
      defaultShown = false,
      keepValues = true,
      submitHidden = false,
      variant = "line",
      shownLabel = "More questions below",
      focusFirst = false,
      className,
      children,
      ...props
    },
    forwardedRef,
  ) {
    const root = useRef<HTMLDivElement>(null);
    const body = useRef<HTMLFieldSetElement>(null);
    const answers = useAnswers(root, name);
    const wanted = when ?? (answers ? fits(answers, is) : defaultShown);
    const [last, setLast] = useState(wanted);
    const [round, setRound] = useState(0);
    // Shown against the answer, for an error. Until the answer changes: were it until the error goes,
    // the question would vanish under the hands that mend it.
    const [forced, setForced] = useState<false | "at-first" | "since">(false);
    if (wanted !== last) {
      setLast(wanted);
      setForced(false);
      if (wanted && !forced && !keepValues) setRound(round + 1);
    }
    const shown = wanted || forced !== false;

    // The first answer that a script reads in the form is what the page came with: nothing moves.
    const [settled, setSettled] = useState(false);
    useEffect(() => {
      const frame = requestAnimationFrame(() => setSettled(true));
      return () => cancelAnimationFrame(frame);
    }, []);

    // Closed, it is gone from the page, and the gap of a Form that it stands in goes with it. While
    // it moves that gap has to grow with it, or everything below would jump.
    useIsomorphicLayoutEffect(() => {
      const parent = root.current?.parentElement;
      if (!parent) return;
      const { display, flexDirection, rowGap } = getComputedStyle(parent);
      const isColumn =
        /grid/.test(display) || (/flex/.test(display) && /column/.test(flexDirection));
      const gap = isColumn ? Number.parseFloat(rowGap) || 0 : 0;
      root.current?.style.setProperty("--conditional-fields-lift", `${-gap}px`);
    }, [shown]);

    const { announce, region } = useAnnounce();
    const before = useRef({ wanted, settled });
    useEffect(() => {
      const was = before.current;
      before.current = { wanted, settled };
      if (was.wanted === wanted || !was.settled) return;
      const box = body.current;
      const active = box && focusedBeside(box);
      if (!wanted || !box) {
        announce("");
        return;
      }
      if (!focusFirst || isAnswering(active)) {
        announce(shownLabel);
        return;
      }
      const frame = requestAnimationFrame(() => tabbableIn(box)[0]?.focus());
      return () => cancelAnimationFrame(frame);
    }, [wanted, settled, focusFirst, shownLabel, announce]);

    // Errors that come while the questions are hidden: a Field marks itself, also a disabled one.
    useEffect(() => {
      const box = body.current;
      if (shown || !box) return;
      const marks = new MutationObserver((records) => {
        // One that had an error already when it was hidden stays hidden.
        const isNew = records.some(
          ({ target, oldValue }) =>
            (oldValue === null || oldValue === "false") && (target as Element).matches(wrong),
        );
        if (isNew) setForced("since");
      });
      marks.observe(box, {
        subtree: true,
        attributeFilter: ["data-invalid", "aria-invalid"],
        attributeOldValue: true,
      });
      return () => marks.disconnect();
    }, [shown]);
    // Errors that the page came with.
    useEffect(() => {
      if (body.current?.querySelector(wrong)) setForced("at-first");
    }, []);

    // The form looked for the first wrong control before this one could take the focus.
    useEffect(() => {
      if (forced !== "since") return;
      const frame = requestAnimationFrame(() => {
        const box = body.current;
        const active = box && focusedBeside(box);
        if (!box || isAnswering(active)) return;
        const control = box.querySelector<HTMLElement>("[aria-invalid=true]");
        if (!control) return;
        control.focus();
        if (!control.contains(focusedBeside(box))) tabbableIn(control)[0]?.focus();
      });
      return () => cancelAnimationFrame(frame);
    }, [forced]);

    useEffect(() => {
      const box = body.current;
      const form = box?.form;
      if (!box || !form || shown || !submitHidden) return;
      const onFormData = ({ formData }: FormDataEvent) => sendHidden(box, formData);
      form.addEventListener("formdata", onFormData);
      return () => form.removeEventListener("formdata", onFormData);
    }, [shown, submitHidden]);

    const ref = useMergedRefs(body, forwardedRef);
    const box = {
      ref,
      "data-slot": "conditional-fields-body",
      // It is there to switch its controls off together, and is no group with a name to read out.
      role: "presentation",
      className: cn(
        bodyClasses.base,
        bodyClasses.variant[variant],
        !settled && "transition-none",
        className,
      ),
      ...props,
      children,
    };

    return (
      <BaseCollapsible.Root
        ref={root}
        open={shown}
        data-slot="conditional-fields"
        data-variant={variant}
        className={cn(
          "min-w-0 not-has-[>[data-slot=conditional-fields-panel]:not([hidden])]:hidden",
          "transition-[margin] duration-150 ease-[cubic-bezier(0,0,0.2,1)] motion-reduce:transition-none",
          "has-[>[data-starting-style]]:mt-(--conditional-fields-lift)",
          "has-[>[data-ending-style]]:mt-(--conditional-fields-lift)",
          !settled && "transition-none",
        )}
      >
        {region}
        <BaseCollapsible.Panel
          keepMounted
          data-slot="conditional-fields-panel"
          className={cn(
            clipWhileMoving,
            "h-(--collapsible-panel-height) data-starting-style:h-0 data-ending-style:h-0",
            !settled && "transition-none",
          )}
        >
          {submitHidden ? (
            // Base UI drops a control from the form's values when its own Fieldset is disabled. Under
            // the browser's it isn't checked for `required` either, but its value stays there.
            <fieldset key={round} disabled={!shown} {...box} />
          ) : (
            <Fieldset key={round} disabled={!shown} {...box} />
          )}
        </BaseCollapsible.Panel>
      </BaseCollapsible.Root>
    );
  },
);
