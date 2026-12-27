// biome-ignore-all lint/a11y/noRedundantRoles: the rows are grids on a phone, and a browser may then forget that they were a table
// biome-ignore-all lint/a11y/useSemanticElements: these are the elements, with their roles written out
"use client";

import { cn } from "cn";
import {
  BillingPeriodProvider,
  BillingPeriodSwitch,
  IconButton,
  Label,
  MoneyProvider,
  PlanAction,
  PlanPrice,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Section,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
} from "glowyx-ui";
import { CheckIcon, InfoIcon, MinusIcon } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import {
  groups as ourGroups,
  labels as ourLabels,
  locale as ourLocale,
  plans as ourPlans,
  type PricingTableLabels,
  type TableGroup,
  type TableLine,
  type TablePlan,
  text,
} from "./pricing-table-data";

export interface PricingTableProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** Two to four. */
  plans?: readonly TablePlan[];
  groups?: readonly TableGroup[];
  note?: ReactNode;
  labels?: Partial<PricingTableLabels>;
  /** The language that prices are written in. */
  locale?: string;
}

/** The two that a phone begins with: the recommended one after the one below it. */
function firstTwo(plans: readonly TablePlan[]): [string, string] {
  const at = Math.max(
    1,
    plans.findIndex(({ recommended }) => recommended),
  );
  return [plans[at - 1]?.id ?? "", plans[at]?.id ?? ""];
}

/** The heads cover the lines that go by under them, so they have the ground of the section. */
const ground = "bg-(--glowyx-section-ground)";
const groundOfRecommended =
  "@3xl:bg-[color-mix(in_oklab,var(--primary)_6%,var(--glowyx-section-ground))]";

const differs = (line: TableLine, plans: readonly string[]) =>
  new Set(plans.map((id) => line.values[id] ?? false)).size > 1;

/** A sign alone says nothing to a screen reader, and an empty cell even less. */
function Value({ value, labels }: { value: boolean | string; labels: PricingTableLabels }) {
  if (typeof value === "string") return value;
  const Mark = value ? CheckIcon : MinusIcon;
  return (
    <>
      <Mark
        aria-hidden="true"
        className={cn("-ms-0.5 size-5", value ? "text-primary" : "text-muted-foreground")}
      />
      <span className="sr-only">{value ? labels.included : labels.notIncluded}</span>
    </>
  );
}

/**
 * Every line of every plan. The heads stay in view, as nothing around the table scrolls: a phone shows two
 * plans, and people choose which. The roles are written out because a phone lays the rows out as grids, and
 * some browsers then forget that this is a table.
 */
export function PricingTable({
  title = text.title,
  description = text.description,
  plans = ourPlans,
  groups = ourGroups,
  note = text.note,
  labels: ownLabels,
  locale = ourLocale,
  ...props
}: PricingTableProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [onlyDifferences, setOnlyDifferences] = useState(false);
  const [pair, setPair] = useState(() => firstTwo(plans));
  const id = useId();
  /** The plan chosen last. The list that chose it goes with its column, and the focus follows to the new one. */
  const chosen = useRef("");

  /** Two are compared, never one with itself: choosing the other one changes their places. */
  const choose = (place: 0 | 1, plan: string) => {
    chosen.current = plan;
    setPair(([one, two]) => {
      if (place === 0) return plan === two ? [two, one] : [plan, two];
      return plan === one ? [two, one] : [one, plan];
    });
  };

  const everyPlan = plans.map((plan) => plan.id);
  const shown = groups
    .map((group) => ({
      ...group,
      lines: onlyDifferences ? group.lines.filter((line) => differs(line, everyPlan)) : group.lines,
    }))
    .filter(({ lines }) => lines.length > 0);
  /** Two plans on a phone may be alike where the third one differs. */
  const alikeOnPhone = (lines: readonly TableLine[]) =>
    onlyDifferences && !lines.some((line) => differs(line, pair)) && "@max-3xl:hidden";

  /** On a phone two columns stand in the order chosen there. The others aren't in the page's tree. */
  const column = (plan: TablePlan) =>
    cn(
      plan.recommended && "@3xl:bg-primary/6",
      !pair.includes(plan.id) && "@max-3xl:hidden",
      pair[0] === plan.id && "@max-3xl:order-1",
      pair[1] === plan.id && "@max-3xl:order-2",
    );

  return (
    <Section {...props}>
      <MoneyProvider locale={locale}>
        <BillingPeriodProvider changeLabel={labels.changed}>
          <SectionHeader layout="split">
            <SectionTitle>{title}</SectionTitle>
            {description && <SectionDescription>{description}</SectionDescription>}
          </SectionHeader>
          <div
            className={cn(
              // Without scripts nothing in it does anything: the prices stay those by the month, and all lines are there.
              "flex flex-wrap items-center justify-between gap-x-8 gap-y-4 pb-4 noscript:*:hidden",
              // Room for the word above the recommended plan.
              plans.some(({ recommended }) => recommended) && "@3xl:pb-12",
            )}
          >
            <BillingPeriodSwitch
              plans={plans}
              label={labels.period}
              monthLabel={labels.month}
              yearLabel={labels.year}
              savingLabel={labels.saving}
            />
            <Label className="min-h-10">
              <Switch checked={onlyDifferences} onCheckedChange={setOnlyDifferences} />
              {labels.onlyDifferences}
            </Label>
          </div>

          <table
            role="table"
            className="w-full table-fixed border-separate border-spacing-0 text-sm @max-3xl:block"
          >
            <caption className="sr-only">{labels.caption}</caption>
            <thead
              role="rowgroup"
              className="sticky top-[var(--glowyx-inset-top,0px)] z-10 @max-3xl:block"
            >
              <tr
                role="row"
                className={cn(
                  ground,
                  "@max-3xl:grid @max-3xl:grid-cols-2 @max-3xl:gap-x-4 @max-3xl:border-border @max-3xl:border-b",
                )}
              >
                <th
                  role="columnheader"
                  scope="col"
                  className={cn(ground, "w-1/4 border-border border-b @5xl:w-1/3 @max-3xl:sr-only")}
                >
                  <span className="sr-only">{labels.feature}</span>
                </th>
                {plans.map((plan) => {
                  const place = pair[0] === plan.id ? 0 : 1;
                  return (
                    <th
                      key={plan.id}
                      role="columnheader"
                      scope="col"
                      // What is read again with each cell: without it, the price and the button as well.
                      abbr={plan.name}
                      className={cn(
                        ground,
                        // By their ends: the prices and the buttons stand level, whatever takes two lines.
                        "relative border-border border-b px-4 py-4 text-start align-bottom font-normal @max-3xl:flex @max-3xl:border-b-0 @max-3xl:px-0 @max-3xl:pt-5",
                        column(plan),
                        plan.recommended && groundOfRecommended,
                      )}
                    >
                      <div className="flex w-full min-w-0 flex-col items-start">
                        <span className="block font-semibold text-base @max-3xl:sr-only noscript:@max-3xl:not-sr-only">
                          {plan.name}
                        </span>
                        {plan.recommended && (
                          // It rises above the other heads, and has gone by when they stick to the top. A phone has room in the head.
                          <span
                            className={cn(
                              groundOfRecommended,
                              "absolute inset-x-0 font-medium text-primary text-xs @max-3xl:top-0 @3xl:bottom-full @3xl:rounded-t-xl @3xl:px-4 @3xl:pt-3",
                            )}
                          >
                            {labels.recommended}
                          </span>
                        )}
                        <span className="hidden w-full @max-3xl:block noscript:@max-3xl:hidden">
                          <Select
                            items={plans.map((one) => ({ value: one.id, label: one.name }))}
                            value={plan.id}
                            onValueChange={(next) => next && choose(place, next)}
                          >
                            <SelectTrigger
                              id={`${id}${plan.id}`}
                              aria-label={labels.choose(place === 0 ? 1 : 2)}
                              // Below 256 px of room, or with text twice as large, the name needs what the space takes.
                              className="w-full font-semibold @max-[16rem]:gap-1 @max-[16rem]:px-2 @max-[16rem]:text-xs"
                            >
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent
                              finalFocus={() =>
                                document.getElementById(`${id}${chosen.current || plan.id}`)
                              }
                            >
                              {plans.map((one) => (
                                <SelectItem key={one.id} value={one.id}>
                                  {one.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </span>
                        {/* What is charged and when stands below the table: here it would double the head's height. */}
                        <PlanPrice
                          plan={plan}
                          labels={labels}
                          className="mt-1 mb-2 w-full [&_[data-slot=plan-price-charge]]:sr-only [&_[data-slot=plan-price-line]]:text-2xl [&_[data-slot=plan-price-period]]:basis-14"
                        />
                        <PlanAction plan={plan} size="sm" className="mt-auto" />
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            {shown.map((group) => (
              <tbody
                key={group.name}
                role="rowgroup"
                className={cn("@max-3xl:block", alikeOnPhone(group.lines))}
              >
                <tr role="row" className="@max-3xl:block">
                  <th
                    role="rowheader"
                    scope="rowgroup"
                    className="border-border border-b pt-9 pb-3 text-start font-semibold text-base @max-3xl:block"
                  >
                    {group.name}
                  </th>
                  {plans.map((plan) => (
                    <td
                      key={plan.id}
                      aria-hidden="true"
                      className={cn(
                        "border-border border-b @max-3xl:hidden",
                        plan.recommended && "@3xl:bg-primary/6",
                      )}
                    />
                  ))}
                </tr>
                {group.lines.map((line) => (
                  <tr
                    key={line.name}
                    role="row"
                    className={cn(
                      "@max-3xl:grid @max-3xl:grid-cols-2 @max-3xl:gap-x-4 @max-3xl:border-border @max-3xl:border-b @max-3xl:py-3",
                      alikeOnPhone([line]),
                    )}
                  >
                    <th
                      role="rowheader"
                      scope="row"
                      className="border-border border-b py-3 pe-4 text-start font-normal @max-3xl:order-first @max-3xl:col-span-2 @max-3xl:border-b-0 @max-3xl:pt-0 @max-3xl:pb-1.5 @max-3xl:text-muted-foreground"
                    >
                      <span className="wrap-anywhere inline-flex max-w-full items-center gap-1">
                        {line.name}
                        {line.about && (
                          <Popover>
                            <PopoverTrigger
                              render={
                                <IconButton
                                  label={labels.about(line.name)}
                                  variant="ghost"
                                  size="xs"
                                  // Going back with the keyboard, it stops below the heads and not under them.
                                  className="scroll-mt-[calc(max(0px,var(--glowyx-inset-top,0px)-var(--glowyx-kept-top,0px))+10rem)] text-muted-foreground noscript:hidden @max-3xl:hidden"
                                />
                              }
                            >
                              <InfoIcon />
                            </PopoverTrigger>
                            <PopoverContent size="sm" side="top" className="text-sm">
                              {line.about}
                            </PopoverContent>
                          </Popover>
                        )}
                      </span>
                      {line.about && (
                        <span className="mt-0.5 hidden text-xs noscript:block @max-3xl:block">
                          {line.about}
                        </span>
                      )}
                    </th>
                    {plans.map((plan) => (
                      <td
                        key={plan.id}
                        role="cell"
                        className={cn(
                          "border-border border-b px-4 py-3 tabular-nums @max-3xl:border-b-0 @max-3xl:p-0",
                          column(plan),
                        )}
                      >
                        <Value value={line.values[plan.id] ?? false} labels={labels} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
          {note && <p className="mt-6 text-pretty text-muted-foreground text-sm">{note}</p>}
        </BillingPeriodProvider>
      </MoneyProvider>
    </Section>
  );
}
