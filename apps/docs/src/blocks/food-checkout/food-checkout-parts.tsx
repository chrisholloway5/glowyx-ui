"use client";

import {
  Button,
  Checkbox,
  ChoiceCardDescription,
  ChoiceCardTitle,
  ChoiceChip,
  ChoiceChips,
  Field,
  FieldDescription,
  FieldError,
  FieldItem,
  FieldLabel,
  Form,
  formatMoney,
  InlineMessage,
  Input,
  Link,
  PaymentMark,
  PaymentMethod,
  PaymentMethodPanel,
  PaymentMethodPicker,
  RadioCard,
  RadioGroup,
  Spinner,
  Textarea,
  TimeSlots,
  toWallTime,
} from "glowyx-ui";
import { ChevronRightIcon, type LucideIcon } from "lucide-react";
import { type ReactNode, useId, useRef, useState } from "react";
import type { FoodMethod, collection as ourCollection } from "./food-checkout-data";
import type { FoodCheckoutLabels } from "./food-checkout-desk";
import type { FoodOwnTip } from "./food-checkout-own-tip";
import type { FoodSheet } from "./food-checkout-sheet";
import {
  type FoodPlace,
  type FoodTimes,
  type FoodTip,
  type FoodWay,
  tipOf,
} from "./food-checkout-sums";

const wraps = "h-auto min-h-10 min-w-0 max-w-full whitespace-normal py-2 wrap-anywhere";

/** One part of the order: a card, and on a phone a row with what is set, which opens the same as a sheet. */
export function FoodPart({
  name,
  title,
  value,
  icon: Icon,
  isMissing,
  isOpen,
  onOpenChange,
  Sheet,
  isSlow,
  isLost,
  onNear,
  level,
  labels,
  children,
}: {
  name: string;
  title: string;
  /** What is set, in a few words. */
  value: string | undefined;
  icon: LucideIcon;
  isMissing: boolean;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** What it opens in on a phone, once that has been fetched. */
  Sheet: typeof FoodSheet | undefined;
  /** Whether that takes a while. */
  isSlow: boolean;
  /** Whether it couldn't be fetched. */
  isLost: boolean;
  /** Somebody comes near the row. */
  onNear: () => void;
  level: 2 | 3 | 4 | 5 | 6;
  labels: FoodCheckoutLabels;
  children: ReactNode;
}) {
  const id = useId();
  const row = useRef<HTMLButtonElement>(null);
  const Heading = `h${level}` as "h2";
  const form = (id: string, onDone: () => void) => (
    // A press on Enter in a field orders nothing. It only looks whether the field is right.
    <Form id={id} aria-label={title} method="post" onFormSubmit={onDone} className="gap-5">
      {children}
    </Form>
  );
  return (
    <section
      data-part={name}
      aria-label={title}
      className="min-w-0 @2xl/section:rounded-xl @2xl/section:border @2xl/section:border-border @2xl/section:bg-card @2xl/section:p-5"
    >
      <Heading className="m-0 font-semibold text-base">
        <span className="hidden items-center gap-2 @2xl/section:flex">
          <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 wrap-anywhere">{title}</span>
        </span>
        <button
          ref={row}
          type="button"
          data-row=""
          aria-haspopup="dialog"
          onClick={() => onOpenChange(true)}
          onPointerEnter={onNear}
          onFocus={onNear}
          className="flex min-h-16 w-full min-w-0 cursor-(--glowyx-cursor-action,pointer) items-center gap-3 rounded-[inherit] px-4 py-3 text-start focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-ring focus-visible:-outline-offset-2 @2xl/section:hidden"
        >
          <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block font-normal text-muted-foreground text-sm wrap-anywhere">
              {title}
            </span>{" "}
            <span
              className={`block font-medium wrap-anywhere ${isMissing ? "text-destructive" : ""}`}
              // A browser writes times and prices with rules of its own, which may be newer than your server's.
              suppressHydrationWarning
            >
              {value}
            </span>
          </span>
          {isSlow ? (
            <Spinner decorative className="size-4 text-muted-foreground" />
          ) : (
            <ChevronRightIcon
              aria-hidden="true"
              className="size-4 shrink-0 text-muted-foreground rtl:rotate-180"
            />
          )}
        </button>
      </Heading>
      {isLost && (
        <InlineMessage
          tone="error"
          toneLabel={null}
          size="md"
          className="px-4 pb-3 @2xl/section:hidden"
        >
          {labels.lost}
        </InlineMessage>
      )}
      <div className="mt-4 hidden min-w-0 @2xl/section:block">{form(`${id}-card`, () => {})}</div>
      {Sheet && (
        <Sheet {...{ title, isOpen, onOpenChange, row, labels }} formId={`${id}-sheet`}>
          {form(`${id}-sheet`, () => onOpenChange(false))}
        </Sheet>
      )}
    </section>
  );
}

type Draft = Required<Pick<FoodPlace, "street" | "town" | "floor" | "bell">>;
interface Person {
  name: string;
  phone: string;
}

/** Where the food goes and who opens the door, or where somebody comes to. */
export function PlaceFields({
  way,
  places,
  placeId,
  onPlaceId,
  draft,
  onDraft,
  person,
  onPerson,
  note,
  onNote,
  door,
  onDoor,
  collection,
  labels,
}: {
  way: FoodWay;
  places: readonly FoodPlace[];
  /** `"new"` for an address that is typed. */
  placeId: string | null;
  onPlaceId: (id: string) => void;
  draft: Draft;
  onDraft: (more: Partial<Draft>) => void;
  person: Person;
  onPerson: (more: Partial<Person>) => void;
  note: string;
  onNote: (note: string) => void;
  /** Where it is left, or `null` to ring. */
  door: string | null;
  onDoor: (door: string | null) => void;
  collection: typeof ourCollection;
  labels: FoodCheckoutLabels;
}) {
  const optional = <span className="font-normal text-muted-foreground"> {labels.optional}</span>;
  const name = (
    <Field name="name">
      <FieldLabel>{labels.name}</FieldLabel>
      <Input
        required
        autoComplete="name"
        value={person.name}
        onValueChange={(name) => onPerson({ name })}
      />
      <FieldError>{labels.nameMissing}</FieldError>
    </Field>
  );
  const pair = "grid min-w-0 grid-cols-1 gap-5 @2xl/section:grid-cols-2";
  if (way === "collection") {
    return (
      <>
        <p className="m-0 text-sm wrap-anywhere">
          {collection?.address}{" "}
          {collection?.href && <Link href={collection.href}>{labels.showWay}</Link>}
        </p>
        <div className={pair}>{name}</div>
      </>
    );
  }
  return (
    <>
      {places.length > 0 && (
        <RadioGroup
          aria-label={labels.places}
          value={placeId}
          onValueChange={(id) => onPlaceId(id as string)}
          className="grid min-w-0 grid-cols-1 gap-3 @2xl/section:grid-cols-2"
        >
          {places.map(({ id, name, street, floor, town }) => (
            <RadioCard key={id} value={id}>
              <ChoiceCardTitle>{name ?? street}</ChoiceCardTitle>
              <ChoiceCardDescription>
                {[name && street, floor, town].filter(Boolean).join(", ")}
              </ChoiceCardDescription>
            </RadioCard>
          ))}
          <RadioCard value="new" className="last:odd:col-span-full">
            <ChoiceCardTitle>{labels.another}</ChoiceCardTitle>
          </RadioCard>
        </RadioGroup>
      )}
      {placeId === "new" && (
        <div className={pair}>
          <Field name="street">
            <FieldLabel>{labels.street}</FieldLabel>
            <Input
              required
              autoComplete="address-line1"
              value={draft.street}
              onValueChange={(street) => onDraft({ street })}
            />
            <FieldError>{labels.streetMissing}</FieldError>
          </Field>
          <Field name="town">
            <FieldLabel>{labels.town}</FieldLabel>
            <Input
              required
              autoComplete="off"
              value={draft.town}
              onValueChange={(town) => onDraft({ town })}
            />
            <FieldError>{labels.townMissing}</FieldError>
          </Field>
          <Field name="floor">
            <FieldLabel>
              {labels.floor}
              {optional}
            </FieldLabel>
            <Input
              autoComplete="address-line2"
              value={draft.floor}
              onValueChange={(floor) => onDraft({ floor })}
            />
          </Field>
          <Field name="bell">
            <FieldLabel>
              {labels.bell}
              {optional}
            </FieldLabel>
            <Input
              autoComplete="off"
              value={draft.bell}
              onValueChange={(bell) => onDraft({ bell })}
            />
          </Field>
        </div>
      )}
      <div className={pair}>
        {name}
        <Field name="phone">
          <FieldLabel>{labels.phone}</FieldLabel>
          <Input
            required
            type="tel"
            autoComplete="tel"
            dir="ltr"
            className="rtl:text-end"
            value={person.phone}
            onValueChange={(phone) => onPerson({ phone })}
          />
          <FieldDescription>{labels.phoneHint}</FieldDescription>
          <FieldError>{labels.phoneMissing}</FieldError>
        </Field>
      </div>
      <Field name="note">
        <FieldLabel>
          {labels.note}
          {optional}
        </FieldLabel>
        <Textarea rows={2} maxLength={200} value={note} onValueChange={onNote} />
        <FieldDescription>{labels.noteHint}</FieldDescription>
      </Field>
      <div className="grid min-w-0 grid-cols-1 gap-3">
        <Field name="door">
          <FieldItem>
            <FieldLabel>
              <Checkbox
                checked={door !== null}
                onCheckedChange={(isOn) => onDoor(isOn ? "" : null)}
              />
              <span className="min-w-0 wrap-anywhere">{labels.door}</span>
            </FieldLabel>
          </FieldItem>
        </Field>
        {door !== null && (
          <Field name="doorWhere">
            <FieldLabel>
              {labels.doorWhere}
              {optional}
            </FieldLabel>
            <Input autoComplete="off" value={door} onValueChange={onDoor} />
            <FieldDescription>{labels.doorWhereHint}</FieldDescription>
          </Field>
        )}
      </div>
    </>
  );
}

/** So many times are shown at first: the next three hours. */
const AT_FIRST = 12;

/** As soon as possible, with the time that this means, or at a time that somebody chooses. */
export function TimeFields({
  times,
  isLater,
  onLater,
  wish,
  onWish,
  isGone,
  timeText,
  timeZone,
  locale,
  labels,
}: {
  /** `null` before the page knows what time it is. */
  times: FoodTimes | null;
  isLater: boolean;
  onLater: (isLater: boolean) => void;
  wish: string | null;
  onWish: (time: string) => void;
  /** Whether the chosen time has gone by. */
  isGone: boolean;
  timeText: (moment: number | string) => string;
  timeZone: string;
  locale: string;
  labels: FoodCheckoutLabels;
}) {
  const [isAll, setAll] = useState(false);
  if (times && times.first === null) {
    return <InlineMessage tone="warning">{labels.closedLong}</InlineMessage>;
  }
  const later = times?.later ?? [];
  const shown = isAll || (wish !== null && later.indexOf(wish) >= AT_FIRST);
  const next = later[0];
  return (
    <>
      {times?.opensAt && (
        <InlineMessage tone="info" size="md">
          <span suppressHydrationWarning>{labels.closed(timeText(times.opensAt))}</span>
        </InlineMessage>
      )}
      {times?.closesAt && (
        <InlineMessage tone="warning" toneLabel={null} size="md">
          <span suppressHydrationWarning>{labels.closing(timeText(times.closesAt))}</span>
        </InlineMessage>
      )}
      <RadioGroup
        aria-label={labels.when}
        value={isLater ? "later" : "soon"}
        onValueChange={(value) => onLater(value === "later")}
        className="grid min-w-0 grid-cols-1 gap-3 @2xl/section:grid-cols-2"
      >
        <RadioCard value="soon" className="only:col-span-full">
          <ChoiceCardTitle>{labels.soon}</ChoiceCardTitle>
          {/* A line high from the start, as the time comes with the script. */}
          <ChoiceCardDescription className="min-h-[1lh] tabular-nums" suppressHydrationWarning>
            {times?.first ? labels.about(timeText(times.first)) : null}
          </ChoiceCardDescription>
        </RadioCard>
        {later.length > 0 && (
          <RadioCard value="later">
            <ChoiceCardTitle>{labels.later}</ChoiceCardTitle>
          </RadioCard>
        )}
      </RadioGroup>
      {isLater && isGone && wish !== null && (
        <div role="alert" className="flex min-w-0 flex-wrap items-center gap-3 text-sm">
          <span className="min-w-0 wrap-anywhere">{labels.timeGone(timeText(wish))}</span>
          {next && (
            <Button size="sm" variant="outline" className={wraps} onClick={() => onWish(next)}>
              {labels.takeTime(timeText(next))}
            </Button>
          )}
        </div>
      )}
      {isLater && next && (
        <div className="grid min-w-0 grid-cols-1 justify-items-start gap-3">
          <TimeSlots
            className="w-full"
            aria-label={labels.times}
            date={toWallTime(next, timeZone).slice(0, 10)}
            slots={shown ? later : later.slice(0, AT_FIRST)}
            timeZone={timeZone}
            locale={locale}
            value={isGone ? null : wish}
            onValueChange={(time: string | null) => {
              if (time) onWish(time);
            }}
            labels={{ times: (day) => `${labels.times}, ${day}` }}
          />
          {!shown && later.length > AT_FIRST && (
            <Button variant="link" className={`${wraps} px-0`} onClick={() => setAll(true)}>
              {labels.moreTimes}
            </Button>
          )}
        </div>
      )}
    </>
  );
}

/** Nothing is chosen beforehand, and each chip says its sum beside its share. */
export function TipFields({
  tips,
  tip,
  onTip,
  OwnTip,
  isLost,
  onNear,
  dishes,
  currency,
  locale,
  labels,
}: {
  tips: readonly number[];
  tip: FoodTip;
  onTip: (tip: FoodTip) => void;
  /** The field for a sum of one's own, once that has been fetched. */
  OwnTip: typeof FoodOwnTip | undefined;
  /** Whether it couldn't be fetched. */
  isLost: boolean;
  /** Somebody comes near the chip that shows it. */
  onNear: () => void;
  /** What the dishes come to, of which the tip is a part. */
  dishes: string;
  currency: string;
  locale: string;
  labels: FoodCheckoutLabels;
}) {
  const percent = new Intl.NumberFormat(locale, { style: "percent" });
  const isOwn = "amount" in tip;
  return (
    <>
      <ChoiceChips
        aria-label={labels.tip}
        size="lg"
        value={isOwn ? "own" : String(tip.percent)}
        onValueChange={(value) =>
          onTip(value === "own" ? { amount: "0" } : { percent: Number(value ?? 0) })
        }
      >
        <ChoiceChip value="0">{labels.noTip}</ChoiceChip>
        {tips.map((share) => (
          <ChoiceChip key={share} value={String(share)}>
            <span suppressHydrationWarning>
              {labels.percent(
                percent.format(share / 100),
                formatMoney(tipOf(dishes, share, currency), { currency, locale }),
              )}
            </span>
          </ChoiceChip>
        ))}
        <ChoiceChip value="own" onPointerEnter={onNear} onFocus={onNear}>
          {labels.ownTip}
        </ChoiceChip>
      </ChoiceChips>
      {isOwn && (
        <Field name="tip" className="max-w-48">
          <FieldLabel>{labels.ownTipSum}</FieldLabel>
          {OwnTip ? (
            <OwnTip
              {...{ currency, locale }}
              amount={tip.amount}
              onAmount={(amount) => onTip({ amount })}
            />
          ) : (
            // As high as the field that takes its place, so that nothing moves.
            <Input disabled />
          )}
          <FieldError />
        </Field>
      )}
      {isLost && (
        <InlineMessage tone="error" toneLabel={null} size="md">
          {labels.lost}
        </InlineMessage>
      )}
      <p className="m-0 text-pretty text-muted-foreground text-sm">{labels.tipWhere}</p>
    </>
  );
}

/** The ways to pay, and with cash the note that the rider needs change for. */
export function PaymentFields({
  methods,
  method,
  onMethod,
  declined,
  notes,
  hasCash,
  change,
  onChange,
  currency,
  locale,
  labels,
}: {
  methods: readonly FoodMethod[];
  method: string | null;
  onMethod: (method: string) => void;
  /** The one that was refused just now. */
  declined: string | null;
  /** The sums that people hand over for this one. */
  notes: readonly string[];
  /** Whether cash is asked about: at a counter there is change. */
  hasCash: boolean;
  change: string | null;
  onChange: (change: string | null) => void;
  currency: string;
  locale: string;
  labels: FoodCheckoutLabels;
}) {
  return (
    <PaymentMethodPicker
      variant="rows"
      value={method}
      onValueChange={onMethod}
      currency={currency}
      locale={locale}
      labels={{ name: labels.payment, declined: labels.tryOther }}
    >
      {methods.map(({ value, title, detail, kind }) => (
        <PaymentMethod
          key={value}
          value={value}
          title={title}
          detail={detail}
          mark={<PaymentMark kind={kind} />}
          status={declined === value ? "declined" : undefined}
        >
          {kind === "cash" && hasCash && (
            <PaymentMethodPanel>
              <p className="m-0 mb-3 font-medium text-sm">{labels.cash}</p>
              <ChoiceChips
                aria-label={labels.cash}
                value={change ?? "exact"}
                onValueChange={(next) => onChange(next === "exact" ? null : next)}
              >
                <ChoiceChip value="exact">{labels.exact}</ChoiceChip>
                {notes.map((note) => (
                  <ChoiceChip key={note} value={note}>
                    <span suppressHydrationWarning>{formatMoney(note, { currency, locale })}</span>
                  </ChoiceChip>
                ))}
              </ChoiceChips>
            </PaymentMethodPanel>
          )}
        </PaymentMethod>
      ))}
    </PaymentMethodPicker>
  );
}
