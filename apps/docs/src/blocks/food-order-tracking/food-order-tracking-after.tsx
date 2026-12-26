"use client";

import {
  Button,
  Checkbox,
  Field,
  FieldItem,
  FieldLabel,
  Fieldset,
  FieldsetLegend,
  Form,
  type FormResult,
  InlineMessage,
  Rating,
  useFormSubmit,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";
import type { FoodOrdered } from "./food-order-tracking-data";
import type { FoodTrackingLabels } from "./food-order-tracking-view";

export interface FoodStars {
  /** From 1 to 5, or 0 for none. */
  food: number;
  way: number;
}

export interface FoodAfterProps {
  order: FoodOrdered;
  /** Takes the stars. Leave it out, and the page only shows what it would do. */
  onRate?:
    | ((stars: FoodStars, details: { signal: AbortSignal }) => Promise<FormResult>)
    | undefined;
  /** Takes the `id`s of the dishes that didn't come. */
  onMissing?:
    | ((lines: readonly string[], details: { signal: AbortSignal }) => Promise<FormResult>)
    | undefined;
  level: 2 | 3 | 4 | 5;
  labels: FoodTrackingLabels;
}

const wraps = "h-auto min-h-10 min-w-0 max-w-full whitespace-normal py-2 wrap-anywhere";
const pretend = async (): Promise<FormResult> => ({ ok: true });

/** Stars for the food and for the way, and a word if a dish isn't there. */
export function FoodAfter({ order, onRate, onMissing, level, labels }: FoodAfterProps) {
  const Heading = `h${Math.min(level + 1, 6)}` as "h3";
  const [stars, setStars] = useState<FoodStars>({ food: 0, way: 0 });
  const [missing, setMissing] = useState<readonly string[]>([]);
  const [isOpen, setOpen] = useState(false);
  const [hint, setHint] = useState<"stars" | "missing" | null>(null);

  const rate = useFormSubmit<FoodStars>(onRate ?? pretend, { offlineMessage: labels.offline });
  const tell = useFormSubmit<{ lines: readonly string[] }>(
    ({ lines }, details) => (onMissing ?? pretend)(lines, details),
    { offlineMessage: labels.offline },
  );

  // Each form gives way to what came of it, so the focus goes there.
  const rated = useRef<HTMLParagraphElement>(null);
  const told = useRef<HTMLParagraphElement>(null);
  const first = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (rate.done) rated.current?.focus();
  }, [rate.done]);
  useEffect(() => {
    if (tell.done) told.current?.focus();
  }, [tell.done]);
  useEffect(() => {
    if (isOpen) first.current?.focus();
  }, [isOpen]);

  // The place for what went wrong is there from the start, or a screen reader wouldn't read what comes into it.
  const end = (message: string | null, pending: boolean, words: string) => (
    <div className="grid min-w-0 grid-cols-1 justify-items-start">
      <div role="alert" className="min-w-0 not-empty:pb-4">
        {message && (
          <InlineMessage tone="error" toneLabel={null} size="md">
            {message}
          </InlineMessage>
        )}
      </div>
      <Button type="submit" loading={pending} className={wraps}>
        {words}
      </Button>
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6">
      {rate.done ? (
        <p ref={rated} tabIndex={-1} className="m-0 outline-none">
          {onRate ? labels.rated : labels.sample}
        </p>
      ) : (
        <Form
          aria-label={labels.rate}
          method="post"
          onFormSubmit={() => {
            const isEmpty = stars.food === 0 && stars.way === 0;
            setHint(isEmpty ? "stars" : null);
            if (!isEmpty) rate.submit(stars);
          }}
          className="gap-4"
        >
          <Heading className="m-0 font-semibold text-lg/6">{labels.rate}</Heading>
          <div className="flex min-w-0 flex-wrap gap-x-10 gap-y-4">
            {(["food", "way"] as const)
              // Nobody has brought what was collected.
              .filter((one) => one === "food" || order.way === "delivery")
              .map((one) => (
                <div key={one} className="grid min-w-0 grid-cols-1 gap-1.5">
                  <p className="m-0 font-medium text-sm" aria-hidden="true">
                    {labels[one]}
                  </p>
                  <Rating
                    size="lg"
                    aria-label={labels[one]}
                    labels={labels.stars}
                    value={stars[one]}
                    onValueChange={(count) => {
                      setStars({ ...stars, [one]: count });
                      setHint(null);
                    }}
                  />
                </div>
              ))}
          </div>
          {end(hint === "stars" ? labels.noStars : rate.message, rate.pending, labels.send)}
        </Form>
      )}
      {tell.done ? (
        <p ref={told} tabIndex={-1} className="m-0 outline-none">
          {onMissing ? labels.missed : labels.sample}
        </p>
      ) : isOpen ? (
        <Form
          aria-label={labels.missing}
          method="post"
          onFormSubmit={() => {
            setHint(missing.length === 0 ? "missing" : null);
            if (missing.length > 0) tell.submit({ lines: missing });
          }}
          className="gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground"
        >
          <Fieldset ref={first} tabIndex={-1} className="outline-none">
            <FieldsetLegend>{labels.missingWhat}</FieldsetLegend>
            {order.lines.map(({ id, name }) => (
              <Field key={id} name={id}>
                <FieldItem>
                  <FieldLabel>
                    <Checkbox
                      checked={missing.includes(id)}
                      onCheckedChange={(isOn) => {
                        setMissing(isOn ? [...missing, id] : missing.filter((one) => one !== id));
                        setHint(null);
                      }}
                    />
                    <span className="min-w-0 wrap-anywhere">{name}</span>
                  </FieldLabel>
                </FieldItem>
              </Field>
            ))}
          </Fieldset>
          {end(
            hint === "missing" ? labels.noMissing : tell.message,
            tell.pending,
            labels.missingSend,
          )}
        </Form>
      ) : (
        <Button
          variant="outline"
          onClick={() => setOpen(true)}
          className={`${wraps} justify-self-start`}
        >
          {labels.missing}
        </Button>
      )}
    </div>
  );
}
