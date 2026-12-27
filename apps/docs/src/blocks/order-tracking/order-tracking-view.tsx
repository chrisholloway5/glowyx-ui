"use client";

import { cn } from "cn";
import {
  AddressDisplay,
  addressField,
  Button,
  buttonVariants,
  CopyButton,
  DeliveryTracker,
  DeliveryTrackerEvents,
  DeliveryTrackerSteps,
  Link,
  SectionDescription,
  SectionHeader,
  type SectionProps,
  SectionTitle,
  type TimeZoneId,
  useAddressState,
  useAnnounce,
  useInterval,
  useStableCallback,
} from "glowyx-ui";
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  labels as ourLabels,
  locale as ourLocale,
  order as ourOrder,
  problems as ourProblems,
  text as ourText,
  timeZone as ourTimeZone,
  type TrackedOrder,
} from "./order-tracking-data";
import { OrderTrackingFind, type OrderTrackingFindProps } from "./order-tracking-find";
import { firstOf, headlineOf, isOut, momentOf, wayOf } from "./order-tracking-times";

export interface OrderTrackingViewProps extends Pick<OrderTrackingFindProps, "onFind"> {
  /** What your server knows of the order that the link names. `null` asks for a number. */
  order?: TrackedOrder | null | undefined;
  /** The id of the parcel that is shown first. Default: the one that matters most. */
  parcel?: string | undefined;
  /** Asks your server again. It runs each minute, while a parcel is out and the page is seen. */
  onRefresh?: ((order: TrackedOrder) => Promise<TrackedOrder>) | undefined;
  /** In milliseconds. */
  refreshEvery?: number | undefined;
  title?: string | undefined;
  description?: string | undefined;
  problems?: typeof ourProblems | undefined;
  timeZone?: TimeZoneId | undefined;
  locale?: string | undefined;
  labels?: { [Name in keyof typeof ourLabels]?: (typeof ourLabels)[Name] } | undefined;
  headingLevel?: SectionProps["headingLevel"];
  /** What stands beside it, such as a Locator Map of the place to collect it. */
  map?: ReactNode | undefined;
}

const wraps =
  "h-auto min-h-10 min-w-0 max-w-full shrink whitespace-normal wrap-anywhere py-1.5 text-center";
const card =
  "min-w-0 rounded-xl border border-border bg-card p-5 text-card-foreground @max-[14rem]/section:px-3";
const ring =
  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring";

/** One order's parcels, each led by the day it comes, or the form that finds the order. */
export function OrderTrackingView({
  order: given = ourOrder,
  parcel: asked,
  onFind,
  onRefresh,
  refreshEvery = 60_000,
  title = ourText.title,
  description = ourText.description,
  problems = ourProblems,
  timeZone = ourTimeZone,
  locale = ourLocale,
  labels: ownLabels,
  headingLevel = 1,
  map,
}: OrderTrackingViewProps) {
  const labels = { ...ourLabels, ...ownLabels };
  // What was found or asked again stands in place of what the page came with, until that changes.
  const [taken, setNewer] = useState<{
    of: typeof given;
    order: TrackedOrder;
    /** The one that was shown when it was asked again: it stays, also when it has come by now. */
    parcel?: string | undefined;
  }>();
  const newer = taken?.of === given ? taken : undefined;
  const order = newer?.order ?? given;
  const [isAsking, setAsking] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const takesFocus = useRef(false);
  const Below = `h${Math.min(headingLevel + 1, 6)}` as "h2";
  const nameId = useId();

  const ids = order?.parcels.map(({ id }) => id).join("\n") ?? "";
  const fields = useMemo(() => ({ parcel: addressField.choice(ids.split("\n"), null) }), [ids]);
  const [inAddress, setAddress] = useAddressState(fields);
  const parcels = order?.parcels ?? [];
  const parcel =
    parcels.find(({ id }) => id === inAddress.parcel) ??
    parcels.find(({ id }) => id === newer?.parcel) ??
    parcels.find(({ id }) => id === asked) ??
    firstOf(parcels);

  const { announce, region } = useAnnounce();
  const clock = order && { asOf: order.asOf, timeZone, locale, labels };
  const said = parcel && clock ? headlineOf(parcel, clock) : undefined;
  const way = parcel && wayOf(parcel, labels);

  /** How often an order was found: what was asked before that knows less. */
  const finds = useRef(0);
  const refresh = useStableCallback(async () => {
    if (!order || !onRefresh || isAsking) return;
    setAsking(true);
    const before = finds.current;
    try {
      const next = await onRefresh(order);
      if (before !== finds.current) return setAsking(false);
      const same = next.parcels.find(({ id }) => id === parcel?.id);
      const news = same && headlineOf(same, { asOf: next.asOf, timeZone, locale, labels }).title;
      // Once, and only what is new.
      if (news && news !== said?.title) announce(news);
      setNewer({ of: given, order: next, parcel: parcel?.id });
    } catch (error) {
      // The old state stays, with the time that it is of.
      console.error(error);
    }
    setAsking(false);
  });
  // An email that nothing looks up would be called wrong, whichever it is.
  const canAsk = onFind !== undefined || given === ourOrder;
  // It rests while nobody sees the page, and asks at once when somebody comes back to it.
  const isWatched = onRefresh !== undefined && order !== null && isOut(order);
  useInterval(refresh, isWatched ? refreshEvery : null, { whenHidden: "pause" });

  // biome-ignore lint/correctness/useExhaustiveDependencies: once the order that was looked for is there
  useEffect(() => {
    if (!takesFocus.current) return;
    takesFocus.current = false;
    heading.current?.focus();
  }, [order]);
  const found = (next: TrackedOrder) => {
    takesFocus.current = true;
    finds.current += 1;
    setNewer({ of: given, order: next });
  };

  const about = order && clock && (
    <p className="m-0 mb-3 text-muted-foreground text-sm wrap-anywhere">
      {labels.order(order.number)}
      {" · "}
      <span className="tabular-nums" suppressHydrationWarning>
        {labels.asOf(momentOf(clock))}
      </span>
      {region}
    </p>
  );
  const headingClasses = cn(
    "rounded-md wrap-anywhere focus-visible:ring-offset-4 focus-visible:ring-offset-background",
    ring,
  );
  if (order && !parcel) {
    return (
      <div className="mx-auto max-w-md">
        {about}
        <SectionTitle ref={heading} size="sm" tabIndex={-1} className={headingClasses}>
          {labels.noParcels}
        </SectionTitle>
        <p className="m-0 mt-3 text-base leading-7 wrap-anywhere">{labels.noParcelsNote}</p>
      </div>
    );
  }
  if (!order || !parcel || !said || !way) {
    return (
      <div className="mx-auto max-w-md">
        <SectionHeader className="mb-8">
          <SectionTitle size="sm">{title}</SectionTitle>
          {description && <SectionDescription>{description}</SectionDescription>}
        </SectionHeader>
        <OrderTrackingFind onFind={onFind} onFound={found} labels={labels} />
      </div>
    );
  }

  const { whole, pickup } = parcel;
  const at = parcels.indexOf(parcel);
  const offsets = new Set(parcel.events.map(({ at: when }) => when.slice(19)));
  const actions = parcel.next?.actions ?? [];
  const fill = (address: string) =>
    address
      .replaceAll("{number}", encodeURIComponent(order.number))
      .replaceAll("{parcel}", encodeURIComponent(parcel.id));

  return (
    <div className="grid grid-cols-1 items-start gap-x-14 gap-y-8 @4xl/section:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
      <div className="min-w-0">
        {about}
        {parcels.length > 1 && (
          // biome-ignore lint/a11y/useSemanticElements: a fieldset is for a form's controls
          <div role="group" aria-label={labels.parcels} className="mb-6 flex flex-wrap gap-2">
            {parcels.map((one, i) => {
              const isShown = one === parcel;
              return (
                <button
                  key={one.id}
                  type="button"
                  aria-pressed={isShown}
                  onClick={() => setAddress({ parcel: one.id }, { history: "push" })}
                  className={cn(
                    "min-h-11 min-w-0 max-w-full cursor-(--glowyx-cursor-action,pointer) rounded-lg border px-3 py-2 text-start text-sm leading-5 wrap-anywhere",
                    isShown
                      ? "border-foreground bg-muted forced-colors:border-[Highlight]"
                      : "border-border hover:bg-muted",
                    ring,
                  )}
                >
                  <span className="block font-medium">{labels.parcel(i + 1, parcels.length)}</span>{" "}
                  <span
                    className={cn(
                      "block",
                      one.state === "lost" || one.state === "delivery-failed"
                        ? "text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {labels.steps[one.state]}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <SectionTitle
          ref={heading}
          size="sm"
          suppressHydrationWarning
          tabIndex={-1}
          className={headingClasses}
        >
          {said.title}
        </SectionTitle>
        {said.note && (
          <p
            className="m-0 mt-3 max-w-prose text-base leading-7 wrap-anywhere"
            suppressHydrationWarning
          >
            {said.note}
          </p>
        )}
        {actions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-3">
            {actions.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                // None of them is pushed: which one is better is for people to say.
                className={cn(buttonVariants({ variant: "outline" }), wraps)}
              >
                <span className="min-w-0">{label}</span>
              </a>
            ))}
          </div>
        )}
        <DeliveryTracker
          className="mt-8"
          steps={way.steps}
          current={way.current}
          locale={locale}
          labels={{
            ...labels.tracker,
            steps: labels.progress,
            status: (one) => labels.step[one],
          }}
        >
          <DeliveryTrackerSteps />
          <Below className="m-0 mt-8 mb-3 font-semibold text-base">{labels.events}</Below>
          {/* Another parcel begins folded again. */}
          <DeliveryTrackerEvents key={parcel.id} events={parcel.events} maxVisible={4} />
        </DeliveryTracker>
        {offsets.size > 1 && (
          <p className="m-0 mt-3 text-muted-foreground text-sm">{labels.clocks}</p>
        )}
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-4">
        {map}
        <div className={card}>
          <Below id={nameId} className="m-0 mb-4 font-semibold text-base">
            {labels.parcel(at + 1, parcels.length)}
          </Below>
          <dl className="m-0 grid grid-cols-1 gap-4 text-sm leading-6 wrap-anywhere">
            {pickup ? (
              <Fact name={labels.collectAt}>
                <AddressDisplay
                  address={{ ...pickup.address, company: pickup.name }}
                  locale={locale}
                  size="sm"
                />
                {pickup.hours && (
                  <span className="mt-1 block text-muted-foreground">
                    {labels.hours} {pickup.hours}
                  </span>
                )}
              </Fact>
            ) : (
              (whole?.address || parcel.town) && (
                <Fact name={labels.goesTo}>
                  {order.isKnown && whole?.address ? (
                    <AddressDisplay address={whole.address} locale={locale} size="sm" />
                  ) : (
                    (parcel.town ?? whole?.address?.city)
                  )}
                </Fact>
              )
            )}
            {order.isKnown && whole?.code && (
              <Fact name={labels.code}>
                <span className="sr-only">{[...whole.code].join(" ")}</span>
                <bdi aria-hidden="true" className="font-mono font-semibold text-xl tracking-widest">
                  {whole.code}
                </bdi>
              </Fact>
            )}
            {order.isKnown && whole?.leftAt && <Fact name={labels.leftWith}>{whole.leftAt}</Fact>}
            {order.isKnown && whole?.contents && whole.contents.length > 0 && (
              <Fact name={labels.contents}>
                <ul className="m-0 list-none p-0">
                  {whole.contents.map(({ name, quantity }, at) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: two of them may have one name
                    <li key={at}>{labels.item(name, quantity)}</li>
                  ))}
                </ul>
              </Fact>
            )}
            {parcel.carrier && <Fact name={labels.carrier}>{parcel.carrier}</Fact>}
            {parcel.trackingNumber && (
              <Fact name={labels.trackingNumber}>
                <span className="flex min-w-0 items-center gap-1 tabular-nums">
                  {parcel.href ? (
                    <Link href={parcel.href} tone="default">
                      <bdi>{parcel.trackingNumber}</bdi>
                    </Link>
                  ) : (
                    <bdi className="min-w-0">{parcel.trackingNumber}</bdi>
                  )}
                  <CopyButton size="xs" value={parcel.trackingNumber} label={labels.copyNumber} />
                </span>
              </Fact>
            )}
          </dl>
          {!order.isKnown && (
            <Yours>
              {(open, setOpen) => (
                <>
                  <p className="m-0 text-muted-foreground text-sm leading-6">{labels.hidden}</p>
                  {!canAsk ? null : open ? (
                    <div className="mt-4">
                      <OrderTrackingFind
                        number={order.number}
                        onFind={onFind}
                        onFound={found}
                        labels={labels}
                      />
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      className={cn(wraps, "mt-3")}
                      onClick={() => setOpen(true)}
                    >
                      {labels.isYours}
                    </Button>
                  )}
                </>
              )}
            </Yours>
          )}
        </div>
        {problems.length > 0 && (
          <div className={card}>
            <Below className="m-0 mb-2 font-semibold text-base">{labels.problems}</Below>
            <ul className="m-0 grid list-none grid-cols-1 gap-1 p-0 text-sm">
              {problems.map(({ label, href }) => (
                <li key={label} className="min-w-0 py-1 wrap-anywhere">
                  <Link href={fill(href)} tone="default">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function Fact({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="m-0 font-medium">{children}</dd>
    </div>
  );
}

/** Holds whether the email is being asked for, and hands the focus to its field. */
function Yours({
  children,
}: {
  children: (open: boolean, set: (open: boolean) => void) => ReactNode;
}) {
  const [isOpen, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isOpen) box.current?.querySelector("input")?.focus();
  }, [isOpen]);
  return (
    <div ref={box} className="mt-5 border-border border-t pt-5">
      {children(isOpen, setOpen)}
    </div>
  );
}
