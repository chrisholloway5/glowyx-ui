"use client";

import { cn } from "cn";
import {
  AddOnGroup,
  AddOnOption,
  AddOnPicker,
  type AddOnPickerValue,
  type Allergen,
  AllergenMarks,
  CharacterCount,
  countText,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  formatMoney,
  InlineMessage,
  Link,
  QuantityStepper,
  StatusButton,
  Textarea,
  useAnnounce,
} from "glowyx-ui";
import {
  type ComponentType,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import {
  type FoodDish,
  type FoodOption,
  allergens as ourAllergens,
  currency as ourCurrency,
  labels as ourLabels,
  locale as ourLocale,
  phone as ourPhone,
} from "./food-item-data";
import { containsOf, sumOf } from "./food-item-sum";

/** A dish as somebody wants it: a line of an order. */
export interface FoodChoice {
  /** The id of the dish. */
  dish: string;
  /** How many of each option, by group: `{ size: { large: 1 }, leaveOut: { onion: 1 } }`. */
  choices: AddOnPickerValue;
  quantity: number;
  note: string;
}

/** Runs when somebody adds the dish. A sentence that it gives back says why it couldn't be added. */
export type FoodItemAdd = (line: FoodChoice) => string | undefined | Promise<string | undefined>;

export interface FoodItemFormOptions {
  /** A line of the order that somebody changes: the button says so, and gives the line back. */
  value?: FoodChoice | undefined;
  onAdd?: FoodItemAdd | undefined;
  /** With `value`: takes the line out of the order. The minus turns into a bin at one. */
  onRemove?: (() => void) | undefined;
  /** Why it can't be ordered now, such as "The kitchen is closed until 11:30". The choices stay. */
  closed?: ReactNode;
  /** The most of one dish in an order. Default 20. */
  most?: number | undefined;
  /** The most characters of the note, or 0 for no note. Default 140. */
  noteLength?: number | undefined;
  phone?: { label: string; href: string } | null | undefined;
  /** The names of the allergens. Default: the fourteen of the EU and the UK. */
  allergens?: readonly Allergen[] | undefined;
  currency?: string | undefined;
  locale?: string | undefined;
  labels?: Partial<typeof ourLabels> | undefined;
}

export interface FoodItemFormProps extends FoodItemFormOptions {
  dish: FoodDish;
  /**
   * The body and the foot of the dialog around it. Without one the foot sticks to the window. It is handed in, so
   * that a page of one dish doesn't load a dialog.
   */
  dialog?: Record<"Body" | "Foot", ComponentType<HTMLAttributes<HTMLDivElement>>> | undefined;
  /** Runs once it has been added. */
  onAdded?: (() => void) | undefined;
  /** What stands before the choices. */
  children?: ReactNode;
}

const leaveOut = "leaveOut";
const nothing: AddOnPickerValue = {};

/** The choices of one dish, a note, and the button with the whole sum. */
export function FoodItemForm({
  dish,
  value,
  onAdd,
  onRemove,
  onAdded,
  closed,
  most = 20,
  noteLength = 140,
  phone = ourPhone,
  allergens = ourAllergens,
  currency = ourCurrency,
  locale = ourLocale,
  labels: ownLabels,
  dialog,
  children,
}: FoodItemFormProps) {
  const labels = { ...ourLabels, ...ownLabels };
  const [choices, setChoices] = useState(value?.choices ?? nothing);
  const [quantity, setQuantity] = useState(value?.quantity ?? 1);
  const [state, setState] = useState<"open" | "sending" | "added" | "failed">("open");
  const [answer, setAnswer] = useState("");
  const { announce, region } = useAnnounce({ delay: 1200 });
  const note = useRef<HTMLTextAreaElement>(null);
  const allergensId = useId();
  /** The answer may come when the window is closed, and another dish stands in it. */
  const isHere = useRef(false);
  useEffect(() => {
    isHere.current = true;
    return () => {
      isHere.current = false;
    };
  }, []);

  const priceOf = (one: AddOnPickerValue, count: number) =>
    formatMoney(sumOf(dish, one, count, currency), { currency, locale });
  const sum = priceOf(choices, quantity);
  const { contains, isWhole } = containsOf(dish, choices);
  const detailOf = ({ contains }: FoodOption) => {
    if (!contains) return labels.marks.unknown;
    const names = allergens.filter(({ id }) => contains.includes(id)).map(({ label }) => label);
    return names.length > 0 ? labels.contains(names.join(", ").toLowerCase()) : undefined;
  };
  /** What was said of the last press doesn't hold for other choices. */
  const change = (next: AddOnPickerValue, count: number) => {
    setChoices(next);
    setQuantity(count);
    setState((now) => (now === "sending" ? now : "open"));
    announce(labels.sum(priceOf(next, count)));
  };

  const add = async () => {
    if (closed || state === "sending") return;
    setState("sending");
    const line = { dish: dish.id, choices, quantity, note: note.current?.value.trim() ?? "" };
    try {
      const problem = await onAdd?.(line);
      const done = labels.added(quantity, dish.name);
      setAnswer(problem || (onAdd ? done : `${done} ${labels.sample}`));
      setState(problem ? "failed" : "added");
      if (!problem && isHere.current) onAdded?.();
    } catch {
      setAnswer(labels.failed);
      setState("failed");
    }
  };

  const { Body, Foot } = dialog ?? { Body: "div", Foot: "div" };

  return (
    <Form
      className={dialog ? "contents" : "grid min-w-0 grid-cols-1 gap-6"}
      onSubmit={(event) => {
        event.preventDefault();
        void add();
      }}
    >
      <Body
        className={cn(
          "grid min-w-0 grid-cols-1 content-start gap-6",
          // Or the foot of the page would lie over what somebody reaches with the Tab key.
          !dialog && "**:scroll-mb-36",
        )}
      >
        {children}
        {Boolean(dish.groups?.length || dish.leaveOut?.length) && (
          <AddOnPicker
            value={choices}
            onValueChange={(next) => change(next, quantity)}
            currency={currency}
            locale={locale}
            labels={labels.choices}
            className="gap-6"
          >
            {dish.groups?.map(({ id, name, least, most, free, options }) => (
              <AddOnGroup key={id} name={id} label={name} min={least} max={most} included={free}>
                {options.map((option) => (
                  <AddOnOption
                    key={option.id}
                    value={option.id}
                    label={option.name}
                    price={option.price}
                    detail={detailOf(option)}
                    disabled={option.soldOut}
                    reason={option.soldOut && labels.soldOut}
                  />
                ))}
              </AddOnGroup>
            ))}
            {Boolean(dish.leaveOut?.length) && (
              <AddOnGroup name={leaveOut} label={labels.leaveOut} layout="chips">
                {dish.leaveOut?.map(({ id, name }) => (
                  <AddOnOption key={id} value={id} label={name} />
                ))}
              </AddOnGroup>
            )}
          </AddOnPicker>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-2">
          <p id={allergensId} className="m-0 font-medium text-sm">
            {labels.allergens}
          </p>
          <AllergenMarks
            aria-labelledby={allergensId}
            contains={isWhole || contains.length > 0 ? contains : undefined}
            traces={dish.traces?.filter((id) => !contains.includes(id))}
            allergens={allergens}
            labels={labels.marks}
          />
          {!isWhole && contains.length > 0 && <p className="m-0 text-sm">{labels.moreUnknown}</p>}
        </div>
        {noteLength > 0 && (
          <Field
            name="note"
            className="noscript:hidden"
            validationMode="onChange"
            validate={(text) => {
              const over = countText(String(text ?? "")) - noteLength;
              return over > 0 ? labels.noteLong(over) : null;
            }}
          >
            <FieldLabel>{labels.note}</FieldLabel>
            <Textarea ref={note} rows={2} defaultValue={value?.note} />
            <div className="flex flex-wrap justify-between gap-x-4">
              <FieldDescription>
                {labels.allergy}
                {phone && (
                  <>
                    {" "}
                    <Link href={phone.href} className="whitespace-nowrap">
                      <bdi dir="ltr">{phone.label}</bdi>
                    </Link>
                  </>
                )}
              </FieldDescription>
              <CharacterCount
                max={noteLength}
                locale={locale}
                threshold={0.6}
                format={({ left }) => labels.noteLeft(left)}
                limitLabel={labels.noteMost(noteLength)}
              />
            </div>
            <FieldError />
          </Field>
        )}
      </Body>
      <Foot
        className={cn(
          "flex flex-row flex-wrap items-center gap-x-4 gap-y-3 noscript:hidden",
          !dialog &&
            "sticky bottom-0 z-10 border-border border-t bg-background pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]",
        )}
      >
        <div aria-live="polite" className="min-w-0 basis-full empty:sr-only">
          {closed ? (
            <InlineMessage tone="warning" toneLabel={null} live={false}>
              {closed}
            </InlineMessage>
          ) : (
            (state === "added" || state === "failed") && (
              <InlineMessage
                tone={state === "added" ? "success" : "error"}
                toneLabel={null}
                live={false}
              >
                {answer}
              </InlineMessage>
            )
          )}
        </div>
        <QuantityStepper
          value={quantity}
          onValueChange={(next) => change(choices, next)}
          {...(value && onRemove && { onRemove })}
          max={most}
          size="lg"
          locale={locale}
          labels={{
            quantity: () => labels.quantity,
            increase: () => labels.more,
            decrease: () => labels.fewer,
            remove: () => labels.remove,
          }}
        />
        <StatusButton
          type="submit"
          size="lg"
          status={state === "sending" ? "pending" : "idle"}
          pendingLabel={labels.adding}
          disabled={Boolean(closed)}
          className="min-w-[min(100%,11rem)] flex-1"
        >
          <span suppressHydrationWarning>{value ? labels.save(sum) : labels.add(sum)}</span>
        </StatusButton>
        {region}
      </Foot>
      <p className="m-0 hidden noscript:block">
        {labels.ring}{" "}
        {phone && (
          <Link href={phone.href} className="whitespace-nowrap">
            <bdi dir="ltr">{phone.label}</bdi>
          </Link>
        )}
      </p>
    </Form>
  );
}
