"use client";

import {
  Button,
  formatMoney,
  fromMinor,
  InlineMessage,
  QuantityStepper,
  StatusButton,
} from "glowyx-ui";
import { type ReactNode, useState } from "react";
import type { MenuCourse, labels as ourLabels } from "./food-menu-data";
import {
  chosenOf,
  keyOf,
  type MenuLine,
  type MenuSums,
  type MenuWay,
  type Obstacle,
  placeOf,
  priceOf,
} from "./food-menu-order";

export interface FoodMenuCartProps {
  /** The heading: another one in the drawer than beside the menu. */
  title: ReactNode;
  courses: readonly MenuCourse[];
  lines: readonly MenuLine[];
  onChange: (lines: readonly MenuLine[]) => void;
  sums: MenuSums;
  way: MenuWay;
  /** Why a line can't come along now. */
  obstacleOf: (line: MenuLine) => Obstacle | undefined;
  /** What the guest leaves out and this line has or may have, such as "Contains nuts". */
  warningOf: (line: MenuLine) => string;
  timeOf: (course: MenuCourse) => string;
  onSend: () => void;
  isSending: boolean;
  /** How the last press went. */
  answer: { text: string; isFine: boolean } | null;
  most: number;
  currency: string;
  locale: string;
  labels: typeof ourLabels;
}

/** The order: its lines, what they come to, and the way on. */
export function FoodMenuCart({
  title,
  courses,
  lines,
  onChange,
  sums,
  way,
  obstacleOf,
  warningOf,
  timeOf,
  onSend,
  isSending,
  answer,
  most,
  currency,
  locale,
  labels,
}: FoodMenuCartProps) {
  /** The line that was just taken out, and where it stood. */
  const [out, setOut] = useState<{ line: MenuLine; at: number } | null>(null);
  const money = (amount: string) => formatMoney(amount, { currency, locale });
  const nameOf = (line: MenuLine) => placeOf(courses, line)?.dish.name ?? line.dish;
  const replace = (at: number, ...by: MenuLine[]) =>
    onChange([...lines.slice(0, at), ...by, ...lines.slice(at + 1)]);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      {title}
      {lines.length === 0 && !out && (
        <p className="m-0 text-pretty text-muted-foreground text-sm">{labels.empty}</p>
      )}
      {lines.length > 0 && (
        <ul className="m-0 grid min-w-0 list-none grid-cols-1 p-0">
          {lines.map((line, at) => {
            const place = placeOf(courses, line);
            const name = nameOf(line);
            const obstacle = obstacleOf(line);
            const warning = warningOf(line);
            const reasons: Record<Obstacle, string> = {
              gone: labels.gone,
              soldOut: labels.soldOut,
              notNow: place ? timeOf(place.course) : labels.gone,
              collectOnly: labels.collectOnly,
            };
            const options = place ? chosenOf(place.dish, line.choices) : [];
            const sum = place ? priceOf(place.dish, line.choices, currency) * line.quantity : 0;
            const price = money(fromMinor(sum, currency));
            return (
              <li
                key={keyOf(line)}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 border-border border-t py-3 text-sm first:border-t-0 first:pt-0"
              >
                <div className="min-w-0">
                  <p className="m-0 font-medium wrap-anywhere">{name}</p>
                  {options.length > 0 && (
                    <p className="m-0 text-muted-foreground wrap-anywhere">
                      {options.map((option) => option.name).join(", ")}
                    </p>
                  )}
                </div>
                <p className="m-0 text-end tabular-nums" suppressHydrationWarning>
                  {!obstacle && (place?.dish.byWeight ? labels.about(price) : price)}
                </p>
                {obstacle && (
                  <InlineMessage tone="warning" toneLabel={null} className="col-span-full">
                    {reasons[obstacle]}. {labels.notOrdered}
                  </InlineMessage>
                )}
                {warning && (
                  <InlineMessage tone="error" toneLabel={null} className="col-span-full">
                    {warning}
                  </InlineMessage>
                )}
                <QuantityStepper
                  size="sm"
                  className="col-span-full justify-self-start"
                  value={line.quantity}
                  max={most}
                  locale={locale}
                  onValueChange={(quantity) => {
                    setOut(null);
                    replace(at, { ...line, quantity });
                  }}
                  onRemove={() => {
                    setOut({ line, at });
                    replace(at);
                  }}
                  labels={{
                    quantity: () => labels.quantity(name),
                    increase: () => labels.more(name),
                    decrease: () => labels.fewer(name),
                    remove: () => labels.remove(name),
                    max: labels.tooMany,
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
      <div role="status" className="min-w-0 empty:sr-only">
        {out && (
          <p className="m-0 flex flex-wrap items-center justify-between gap-x-3 text-sm">
            <span className="min-w-0 wrap-anywhere">{labels.removed(nameOf(out.line))}</span>
            <Button
              variant="link"
              size="sm"
              className="px-0"
              onClick={() => {
                onChange([...lines.slice(0, out.at), out.line, ...lines.slice(out.at)]);
                setOut(null);
              }}
            >
              {labels.putBack}
            </Button>
          </p>
        )}
      </div>
      {lines.length > 0 && (
        <>
          <dl className="m-0 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-border border-t pt-3 text-sm tabular-nums *:m-0">
            {way === "delivery" && (
              <>
                <dt>{labels.dishes}</dt>
                <dd className="text-end" suppressHydrationWarning>
                  {money(sums.dishes)}
                </dd>
                <dt>{labels.delivery}</dt>
                <dd className="text-end" suppressHydrationWarning>
                  {Number(sums.fee) > 0 || sums.count === 0 ? money(sums.fee) : labels.free}
                </dd>
              </>
            )}
            <dt className="font-semibold text-base">{labels.sum}</dt>
            <dd className="text-end font-semibold text-base" suppressHydrationWarning>
              {sums.isAbout ? labels.about(money(sums.total)) : money(sums.total)}
            </dd>
          </dl>
          {(sums.short || sums.untilFree || sums.isAbout) && (
            <div className="grid gap-1 text-pretty text-muted-foreground text-sm">
              {sums.short ? (
                <p className="m-0 font-medium text-foreground" suppressHydrationWarning>
                  {labels.short(money(sums.short))}
                </p>
              ) : (
                sums.untilFree && (
                  <p className="m-0" suppressHydrationWarning>
                    {labels.freeSoon(money(sums.untilFree))}
                  </p>
                )
              )}
              {sums.isAbout && <p className="m-0">{labels.weighed}</p>}
            </div>
          )}
          <StatusButton
            size="lg"
            className="w-full"
            status={isSending ? "pending" : "idle"}
            pendingLabel={labels.sending}
            onClick={onSend}
          >
            {way === "delivery" ? labels.send : labels.sendCollect}
          </StatusButton>
          <div aria-live="polite" className="min-w-0 empty:sr-only">
            {answer && (
              <InlineMessage tone={answer.isFine ? "info" : "error"} toneLabel={null}>
                {answer.text}
              </InlineMessage>
            )}
          </div>
        </>
      )}
    </div>
  );
}
