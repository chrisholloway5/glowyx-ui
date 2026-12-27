"use client";

import { cn } from "cn";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  buttonVariants,
  Callout,
  CalloutContent,
  CalloutTitle,
  DeliveryTracker,
  formatDate,
  formatTimeOfDay,
  InlineMessage,
  Link,
  type Question,
  QuestionList,
  toWallTime,
  useAnnounce,
  useInterval,
  useNow,
} from "glowyx-ui";
import { MessageCircleIcon, PhoneIcon } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { FoodAfter, type FoodAfterProps } from "./food-order-tracking-after";
import {
  type FoodOrdered,
  at as ourAt,
  currency as ourCurrency,
  helps as ourHelps,
  labels as ourLabels,
  locale as ourLocale,
  menuHref as ourMenuHref,
  order as ourOrder,
  phone as ourPhone,
  plan as ourPlan,
  status as ourStatus,
  timeZone as ourTimeZone,
} from "./food-order-tracking-data";
import { FoodMap, type FoodPlan } from "./food-order-tracking-map";
import { FoodOrderedDishes } from "./food-order-tracking-order";
import {
  FIVE,
  type FoodRider,
  type FoodStage,
  type FoodStatus,
  isOver,
  isQuiet,
  MINUTE,
  newer,
  steadyTime,
} from "./food-order-tracking-status";

export type FoodTrackingLabels = Omit<typeof ourLabels, "says"> & {
  says: { [Name in keyof (typeof ourLabels)["says"]]: (typeof ourLabels)["says"][Name] };
};

export interface FoodTrackingViewProps extends Pick<FoodAfterProps, "onRate" | "onMissing"> {
  order?: FoodOrdered | undefined;
  /** Where the order is as the page loads. If you have a line open to your server, pass each newer one. */
  status?: FoodStatus | undefined;
  /** Asks your server for news. It isn't called while the tab is hidden, and no more once the food has come. */
  onRefresh?: ((details: { signal: AbortSignal }) => Promise<FoodStatus>) | undefined;
  /** How often it asks, in seconds. Default `30`. */
  every?: number | undefined;
  /** Stands still at this moment. `null` goes by the clock. */
  at?: string | null | undefined;
  /** The clock by which the times are written: that of the kitchen. */
  timeZone?: string | undefined;
  /** A map of your own in place of the drawn one. */
  map?: ReactNode | undefined;
  /** The streets of the drawn map, or `null` for none. */
  plan?: FoodPlan | null | undefined;
  /** What people ask while they wait. */
  helps?: readonly Question[] | undefined;
  phone?: { label: string; href: string } | null | undefined;
  menuHref?: string | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<FoodTrackingLabels> | undefined;
  /** The level of the section's own title. */
  headingLevel?: 1 | 2 | 3 | 4 | undefined;
}

/** After so long the answer isn't waited for: the next one is asked for in its turn. */
const PATIENCE = 15_000;

/** The time that is said: in steps of five minutes, and another one after a minute at the earliest. */
function useSteadyTime(at: string | undefined, isNew: string): number | null {
  const target = at === undefined ? null : Date.parse(at);
  const [said, setSaid] = useState(() => ({
    isNew,
    time: target === null ? null : steadyTime(null, target),
  }));
  const isSame = said.isNew === isNew;
  const next = target === null ? null : steadyTime(isSame ? said.time : null, target);
  const since = useRef(Number.NEGATIVE_INFINITY);
  useEffect(() => {
    if (isSame && next === said.time) return;
    // With another part of the bar, or a delay that is told, comes its time at once.
    const wait = isSame ? since.current + MINUTE - performance.now() : 0;
    const timer = setTimeout(
      () => {
        since.current = performance.now();
        setSaid({ isNew, time: next });
      },
      Math.max(0, wait),
    );
    return () => clearTimeout(timer);
  }, [isNew, isSame, next, said.time]);
  return isSame ? said.time : next;
}

/** The present part of the bar moves softly, as long as there is news of it. */
const moving =
  "motion-safe:[&_[data-status=current]>[data-slot=delivery-tracker-segment]]:animate-pulse";
const parts: Record<Exclude<FoodStage, "refused">, "taken" | "cooking" | "riding" | "here"> = {
  waiting: "taken",
  cooking: "cooking",
  ready: "cooking",
  riding: "riding",
  lost: "riding",
  door: "here",
  here: "here",
};

function Rider({
  rider,
  isAsked,
  level,
  labels,
}: {
  rider: FoodRider;
  /** Whether somebody should ring now. */
  isAsked: boolean;
  level: 2 | 3 | 4 | 5;
  labels: FoodTrackingLabels;
}) {
  const Heading = `h${level}` as "h2";
  const button = (variant: "default" | "outline") =>
    buttonVariants({
      variant,
      className: "h-auto min-h-11 min-w-0 max-w-full whitespace-normal py-2 wrap-anywhere",
    });
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-border bg-card p-4 text-card-foreground">
      <div className="flex min-w-0 flex-[1_1_10rem] items-center gap-3">
        <Avatar size="lg" aria-hidden="true">
          {rider.picture && <AvatarImage src={rider.picture} alt="" />}
          <AvatarFallback>{Array.from(rider.name)[0]}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <Heading className="m-0 font-semibold text-base/6 wrap-anywhere">
            <span className="sr-only">{labels.rider}: </span>
            {rider.name}
          </Heading>
          {rider.by && <p className="m-0 text-muted-foreground text-sm">{rider.by}</p>}
        </div>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2 empty:hidden">
        {rider.ring && (
          <a
            href={rider.ring}
            aria-label={labels.ringName(rider.name)}
            className={button(isAsked ? "default" : "outline")}
          >
            <PhoneIcon aria-hidden="true" />
            {labels.ring}
          </a>
        )}
        {rider.write && (
          <a
            href={rider.write}
            aria-label={labels.writeName(rider.name)}
            className={button("outline")}
          >
            <MessageCircleIcon aria-hidden="true" />
            {labels.write}
          </a>
        )}
      </div>
    </div>
  );
}

/** One screen that changes by itself, from the kitchen's yes to the stars. */
export function FoodTrackingView({
  order = ourOrder,
  status: givenStatus = ourStatus,
  onRefresh,
  every = 30,
  at = ourAt,
  timeZone = ourTimeZone,
  map,
  plan = ourPlan,
  helps = ourHelps,
  phone = ourPhone,
  menuHref = ourMenuHref,
  onRate,
  onMissing,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
}: FoodTrackingViewProps) {
  const labels: FoodTrackingLabels = { ...ourLabels, ...ownLabels };
  const level = (headingLevel + 1) as 2;
  const Heading = `h${level}` as "h2";
  const { announce, region } = useAnnounce();

  const [asked, setAsked] = useState<FoodStatus | null>(null);
  const status = newer(givenStatus, asked);
  const { stage, rider, late } = status;
  const isRiding = stage === "riding" || stage === "lost";
  const isCollected = order.way === "collection";

  const stop = useRef<AbortController | null>(null);
  useEffect(() => () => stop.current?.abort(), []);
  useInterval(
    async () => {
      if (!onRefresh) return;
      const own = new AbortController();
      stop.current = own;
      const timer = setTimeout(() => own.abort(), PATIENCE);
      try {
        const ended = new Promise<never>((_, refuse) => {
          own.signal.addEventListener("abort", () => refuse(own.signal.reason));
        });
        const answer = await Promise.race([onRefresh({ signal: own.signal }), ended]);
        setAsked((last) => (last ? newer(last, answer) : answer));
      } catch {
        // Nothing to do: the page says by itself when it last heard, and asks again.
      } finally {
        clearTimeout(timer);
      }
    },
    onRefresh && !isOver(stage) ? every * 1000 : null,
    { whenHidden: "pause" },
  );

  const clock = useNow({ paused: at !== null });
  const now = at === null ? clock : Date.parse(at);
  const time = useSteadyTime(status.at, `${stage} ${late?.was}`);
  const timeText = (moment: number | string) => {
    const wall = toWallTime(moment, timeZone);
    const text = formatTimeOfDay(wall.slice(11, 16), { locale });
    // An order for tomorrow, or one that somebody looks at a week later.
    const today = now === null ? wall : toWallTime(now, timeZone);
    if (wall.slice(0, 10) === today.slice(0, 10)) return text;
    return `${formatDate(wall.slice(0, 10), { locale, parts: { weekday: "long" } })}, ${text}`;
  };
  const hasNoNews = now !== null && isQuiet(status, now);
  const isPast = now !== null && time !== null && now > time;

  const name = rider?.name ?? labels.someone;
  const headline = () => {
    if (stage === "refused") return labels.refused;
    if (stage === "here") return labels.here;
    if (stage === "door") return labels.door(name);
    if (stage === "lost") return labels.lost(name);
    if (stage === "ready" && isCollected) return labels.ready;
    if (time === null) return stage === "waiting" ? labels.waiting : labels.says.cooking;
    if (!isPast) return isCollected ? labels.collect(timeText(time)) : labels.comes(timeText(time));
    return stage === "riding" && !hasNoNews ? labels.soon : labels.over(timeText(time));
  };
  const saying = () => {
    const { says } = labels;
    if (stage === "here") {
      if (!status.at) return "";
      return isCollected ? says.collected(timeText(status.at)) : says.here(timeText(status.at));
    }
    if (stage === "ready") return isCollected ? says.readyToCollect(order.number) : says.ready;
    if (stage === "riding") return says.riding(name, status.stops ?? 0);
    if (stage === "lost") return says.lost(order.place);
    if (stage === "cooking" && time === null) return "";
    return says[stage];
  };
  const title = headline();
  const sentence = saying();

  // Told once for each part, for a stop less and for each delay. A time that moves by itself is nobody's news.
  const words = [late && !isOver(stage) ? labels.lateTitle : "", title, sentence]
    .filter(Boolean)
    .join(". ");
  const mark = `${stage} ${late?.was} ${isRiding ? status.stops : ""}`;
  const lastTold = useRef({ mark, time });
  useEffect(() => {
    const last = lastTold.current;
    const isLater = late && last.time !== null && time !== null && time >= last.time + 2 * FIVE;
    if (last.mark === mark && !isLater) return;
    lastTold.current = { mark, time };
    announce(words);
  }, [mark, words, late, time, announce]);

  const steps = [
    { id: "taken", label: labels.taken },
    {
      id: "cooking",
      label: stage === "ready" && !isCollected ? labels.cooked : labels.cooking,
    },
    { id: "riding", label: isCollected ? labels.toCollect : labels.riding },
    { id: "here", label: isCollected ? labels.collected : labels.arrived },
  ];
  let current = stage === "refused" ? "taken" : parts[stage];
  if (stage === "ready" && isCollected) current = "riding";

  const share = new Intl.NumberFormat(locale, { style: "percent" });
  const { along } = status;
  let ridden: number | undefined;
  if (stage === "door") ridden = 1;
  else if (isRiding) ridden = along ?? 0;
  const mapLabel =
    isRiding && along !== undefined
      ? labels.mapAlong(name, share.format(Math.round(along * 10) / 10))
      : labels.map;
  const hasMap = !isCollected && !isOver(stage) && (map ?? plan) !== null;
  const dishes = { order, currency, locale, labels, level };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 @2xl/section:grid-cols-2 @2xl/section:grid-rows-[auto_auto_1fr] @5xl/section:grid-cols-[minmax(0,1fr)_26rem] @5xl/section:gap-x-12">
      <div
        className={cn(
          "grid min-w-0 grid-cols-1 content-start gap-5",
          !hasMap && "@max-5xl/section:col-span-full",
        )}
      >
        {late && !isOver(stage) && (
          <Callout tone="warning" toneLabel={null}>
            <CalloutTitle>{labels.lateTitle}</CalloutTitle>
            <CalloutContent>
              {late.reason}{" "}
              <span suppressHydrationWarning>
                {labels.lateWas(timeText(steadyTime(null, Date.parse(late.was))))}
              </span>
            </CalloutContent>
          </Callout>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-2">
          <Heading
            className="m-0 text-balance font-semibold text-4xl/[1.1] tracking-tight wrap-anywhere tabular-nums @5xl/section:text-5xl/[1.1]"
            // A browser writes a time with rules of its own, which may be newer than your server's.
            suppressHydrationWarning
          >
            {title}
          </Heading>
          {sentence && (
            <p className="m-0 text-pretty text-lg/7 text-muted-foreground" suppressHydrationWarning>
              {sentence}
            </p>
          )}
        </div>
        {hasNoNews && (
          <InlineMessage tone="warning" toneLabel={null} size="md">
            <span suppressHydrationWarning>{labels.heard(timeText(status.heardAt))}</span>
          </InlineMessage>
        )}
        {stage === "refused" ? (
          <div className="grid min-w-0 grid-cols-1 justify-items-start gap-4">
            {status.refusal?.reason && <p className="m-0">{status.refusal.reason}</p>}
            {status.refusal?.refund && <p className="m-0 font-medium">{status.refusal.refund}</p>}
            <a href={menuHref} className={buttonVariants()}>
              {labels.toMenu}
            </a>
          </div>
        ) : (
          stage !== "here" && (
            <DeliveryTracker
              // A new one for each part, so that it says nothing itself: what is told below says it in a sentence.
              key={current}
              variant="bar"
              steps={steps}
              current={current}
              locale={locale}
              className={hasNoNews ? undefined : moving}
              labels={{ status: labels.status, steps: labels.steps }}
            />
          )
        )}
        {stage === "here" && <FoodAfter {...{ order, onRate, onMissing, labels }} level={level} />}
      </div>
      {hasMap && (
        <div className="grid min-w-0 grid-cols-1 @5xl/section:col-start-2 @5xl/section:row-span-2 @5xl/section:row-start-1">
          {map ??
            (plan && (
              <FoodMap
                plan={plan}
                along={ridden}
                label={mapLabel}
                className="h-40 @2xl/section:h-full @2xl/section:min-h-48 @5xl/section:min-h-64"
              />
            ))}
        </div>
      )}
      <div className="grid min-w-0 grid-cols-1 content-start gap-6 empty:hidden @5xl/section:col-start-1 @5xl/section:row-start-2">
        {rider && !isOver(stage) && (
          <Rider {...{ rider, labels, level }} isAsked={stage === "lost" || stage === "door"} />
        )}
        {isCollected && !isOver(stage) && (
          <p className="m-0 wrap-anywhere">
            <span className="block text-muted-foreground text-sm">{labels.from}</span>
            {order.place} {order.placeHref && <Link href={order.placeHref}>{labels.showWay}</Link>}
          </p>
        )}
      </div>
      <div
        className={cn(
          "min-w-0 @2xl/section:row-span-2 @5xl/section:col-start-2",
          hasMap
            ? "@5xl/section:row-start-3 @5xl/section:row-span-1"
            : "@5xl/section:row-start-1 @5xl/section:row-span-3",
        )}
      >
        <FoodOrderedDishes {...dishes} isFolded className="@5xl/section:hidden" />
        <FoodOrderedDishes {...dishes} className="@max-5xl/section:hidden" />
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-3 @5xl/section:col-start-1 @5xl/section:row-start-3">
        {helps.length > 0 && !isOver(stage) && (
          <>
            <Heading className="m-0 font-semibold text-base/6">{labels.help}</Heading>
            <QuestionList
              questions={helps}
              linkable={false}
              headingLevel={(level + 1) as 3}
              className="border-border border-y"
            />
          </>
        )}
        {phone && (
          <p className="m-0 text-muted-foreground text-sm">
            {labels.call}{" "}
            <Link href={phone.href} className="whitespace-nowrap">
              <bdi dir="ltr">{phone.label}</bdi>
            </Link>
          </p>
        )}
        <p className="m-0 hidden text-muted-foreground text-sm noscript:block">{labels.noScript}</p>
      </div>
      {region}
    </div>
  );
}
