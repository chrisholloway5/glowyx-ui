"use client";

import { cn } from "cn";
import {
  Badge,
  BillingPeriodProvider,
  BillingPeriodSwitch,
  Button,
  MoneyProvider,
  PlanAction,
  PlanFeatures,
  PlanPrice,
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "glowyx-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  plans as ourPlans,
  type PricePlan,
  type PricingCardsLabels,
  text,
} from "./pricing-cards-data";

export interface PricingCardsProps extends Omit<SectionProps, "title" | "children"> {
  title?: ReactNode;
  description?: ReactNode;
  /** One to four. */
  plans?: readonly PricePlan[];
  /** Below the cards: tax, and how to leave. */
  note?: ReactNode;
  labels?: Partial<PricingCardsLabels>;
  /** The language that prices are written in. */
  locale?: string;
}

/** How many points a phone shows at first. A button for one more would take the room of that one. */
const first = 5;

const columns: Readonly<Record<number, string>> = {
  1: "mx-auto max-w-md",
  2: "@2xl:grid-cols-2 @5xl:mx-auto @5xl:max-w-4xl",
  3: "@5xl:grid-cols-3",
  4: "@2xl:grid-cols-2 @5xl:grid-cols-4",
};

function PlanCard({
  plan,
  wide,
  labels,
}: {
  plan: PricePlan;
  /** Three don't fill two columns: on a tablet each takes the width, with its list beside the price. */
  wide: boolean;
  labels: PricingCardsLabels;
}) {
  const [all, setAll] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  // The button goes when it has done its work, and the focus goes on to the first point that it brought.
  useEffect(() => {
    if (!all) return;
    const point = list.current?.querySelector<HTMLElement>(`li:nth-child(${first + 1})`);
    if (!point) return;
    point.tabIndex = -1;
    point.focus();
  }, [all]);
  const rest = plan.features.length - first;
  const folded = rest > 1 && !all;
  return (
    <li
      className={cn(
        // Name, price, button and list are rows of the outer grid, so they stand level in all cards.
        "row-span-4 grid min-w-0 grid-cols-1 grid-rows-subgrid gap-y-6 rounded-2xl border border-border bg-card p-6 text-card-foreground @2xl:p-7",
        wide &&
          "@2xl:@max-5xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:@max-5xl:gap-x-10 @2xl:@max-5xl:grid-rows-[auto_auto_1fr]",
        plan.recommended &&
          "border-primary shadow-[0_1.5rem_4rem_-2rem_color-mix(in_oklab,var(--primary)_55%,transparent)] ring-1 ring-primary",
      )}
    >
      <div>
        <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <SectionItemTitle>
            {plan.name}
            {plan.recommended && <span className="sr-only">, {labels.recommended}</span>}
          </SectionItemTitle>
          {plan.recommended && <Badge aria-hidden="true">{labels.recommended}</Badge>}
        </div>
        <p className="mt-2 text-pretty text-muted-foreground text-sm">{plan.description}</p>
      </div>
      <PlanPrice
        plan={plan}
        size="lg"
        labels={labels}
        // Its second line has room for two, to stay level with its neighbours. A phone has none beside it.
        className="@max-2xl:[&_[data-slot=plan-price-charge]]:min-h-5"
      />
      <div className="flex items-start">
        <PlanAction plan={plan} size="lg" />
      </div>
      <div
        ref={list}
        className={cn(
          "border-border border-t pt-6",
          wide &&
            "@2xl:@max-5xl:col-start-2 @2xl:@max-5xl:row-span-3 @2xl:@max-5xl:row-start-1 @2xl:@max-5xl:border-s @2xl:@max-5xl:border-t-0 @2xl:@max-5xl:ps-10 @2xl:@max-5xl:pt-0",
        )}
      >
        <PlanFeatures
          features={plan.features}
          heading={plan.includes && labels.includes(plan.includes)}
          className={cn(
            folded &&
              "@max-2xl:[&_li:nth-child(n+6)]:hidden noscript:@max-2xl:[&_li:nth-child(n+6)]:flex",
          )}
        />
        {folded && (
          <Button
            variant="ghost"
            size="sm"
            className="-ms-3 mt-3 noscript:hidden @2xl:hidden"
            onClick={() => setAll(true)}
          >
            {labels.more(rest)}
          </Button>
        )}
      </div>
    </li>
  );
}

/** Two to four plans side by side, by the month or by the year. */
export function PricingCards({
  title = text.title,
  description = text.description,
  plans = ourPlans,
  note = text.note,
  labels: ownLabels,
  locale = ourLocale,
  ...props
}: PricingCardsProps) {
  const labels = { ...ourLabels, ...ownLabels };
  return (
    <Section {...props}>
      <MoneyProvider locale={locale}>
        <BillingPeriodProvider changeLabel={labels.changed}>
          <SectionHeader align="center">
            <SectionTitle>{title}</SectionTitle>
            {description && <SectionDescription>{description}</SectionDescription>}
            <BillingPeriodSwitch
              plans={plans}
              label={labels.period}
              monthLabel={labels.month}
              yearLabel={labels.year}
              savingLabel={labels.saving}
              // Without scripts it could do nothing, and the prices stay those by the month.
              className="mt-8 justify-center noscript:hidden"
            />
          </SectionHeader>
          <ul className={cn("grid grid-cols-1 gap-5", columns[plans.length] ?? columns[4])}>
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} wide={plans.length === 3} labels={labels} />
            ))}
          </ul>
          {note && (
            <p className="mt-8 text-balance text-center text-muted-foreground text-sm">{note}</p>
          )}
        </BillingPeriodProvider>
      </MoneyProvider>
    </Section>
  );
}
