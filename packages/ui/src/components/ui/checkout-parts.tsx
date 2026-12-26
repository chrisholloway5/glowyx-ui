"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "cn";
import {
  createContext,
  type ForwardedRef,
  Fragment,
  forwardRef,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useDraft } from "../../hooks/use-draft.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { addressParts } from "../../lib/address-form-fields.js";
import type { Address } from "../../lib/address-formats.js";
import type { MoneyAmount } from "../../lib/money.js";
import { linkTo } from "../../lib/script-address.js";
import { AddressCard } from "./address-display.js";
import { AddressForm, type AddressFormOwnProps } from "./address-form.js";
import { Button } from "./button.js";
import { Checkbox } from "./checkbox.js";
import { ChoiceCardGroup, ChoiceCardTitle, RadioCard } from "./choice-card.js";
import { EmailField, type EmailFieldLabels } from "./email-field.js";
import { Field, FieldDescription, FieldError, FieldItem, FieldLabel } from "./field.js";
import { FieldMark } from "./form-layout.js";
import { InlineMessage } from "./inline-message.js";
import { Input } from "./input.js";
import { OrderSummary, OrderSummaryHeader, type OrderSummaryLabels } from "./order-summary.js";
import { type PayAnswer, PayButton, type PayButtonProps } from "./pay-button.js";
import { RadioGroup } from "./radio-group.js";
import { ShippingOptions, type ShippingOptionsOwnProps } from "./shipping-options.js";

/** What the fields hold, by their names: `email`, `phone`, `news`, `"delivery.city"`. */
export type CheckoutValues = Readonly<Record<string, string | boolean | undefined>>;

export interface CheckoutDraft {
  /** What has been entered so far, by the names of the fields. Nothing of the payment is in it. */
  values: CheckoutValues;
  /** Whether the fields were filled in again with what was entered before the page was loaded. */
  restored: boolean;
  /** Empties the fields and forgets the draft. Call it too once the order is placed. */
  clear: () => void;
  /** Keeps what a field of your own holds. Names that begin with "payment" are never kept. */
  keep: (values: CheckoutValues) => void;
  /** Counts how often the fields were filled in or emptied from outside. */
  turn: number;
}

/**
 * Keeps what was entered in a checkout until the tab is closed, and puts it back after a reload. Hand
 * it to `CheckoutFrame`. The payment is left out.
 */
export function useCheckoutDraft(key: string | undefined): CheckoutDraft {
  const [state, setState] = useState<Pick<CheckoutDraft, "values" | "restored" | "turn">>({
    values: {},
    restored: false,
    turn: 0,
  });
  // Another buyer: what the first one entered isn't theirs.
  const [owner, setOwner] = useState(key);
  if (key !== owner) {
    setOwner(key);
    if (owner !== undefined) {
      setState(({ turn }) => ({ values: {}, restored: false, turn: turn + 1 }));
    }
  }
  const {
    found,
    restore,
    clear: forget,
  } = useDraft({ key, values: state.values, store: "session" });
  useEffect(() => {
    if (!found) return;
    const values = restore();
    // Empty ones count too: they were emptied, and the page may have filled them in. But nobody misses them.
    const restored = Object.values(values).some((value) => value !== undefined && value !== "");
    // eslint-disable-next-line -- only an effect can read the browser's store
    setState(({ turn }) => ({ values, restored, turn: turn + 1 }));
  }, [found, restore]);

  const clear = useCallback(() => {
    setState(({ turn }) => ({ values: {}, restored: false, turn: turn + 1 }));
    forget();
  }, [forget]);
  const keep = useCallback((values: CheckoutValues) => {
    const kept = Object.entries(values).filter(([name]) => !/^payment/i.test(name));
    setState((last) =>
      kept.every(([name, value]) => last.values[name] === value)
        ? last
        : { ...last, values: { ...last.values, ...Object.fromEntries(kept) } },
    );
  }, []);
  return useMemo(() => ({ ...state, clear, keep }), [state, clear, keep]);
}

interface CheckoutContextValue {
  /** What the fields start with. It changes only with `turn`, not while somebody types. */
  initial: CheckoutValues;
  turn: number;
  keep: (values: CheckoutValues) => void;
}

const nothing: CheckoutValues = {};
const CheckoutContext = createContext<CheckoutContextValue>({
  initial: nothing,
  turn: 0,
  keep: () => {},
});

/**
 * Tells the page what a draft has put back, or what went with it. Its total depends on that. `isThere`:
 * whether what the draft speaks of has been loaded, as it is told once more then.
 */
function useRetell(tell: () => void, isThere = true) {
  const { turn } = useContext(CheckoutContext);
  const retell = useStableCallback(tell);
  // biome-ignore lint/correctness/useExhaustiveDependencies: isThere is no value of the effect, but a reason for it
  useEffect(() => {
    if (turn > 0) retell();
  }, [turn, retell, isThere]);
}

interface OrderContextValue {
  total: MoneyAmount | null | undefined;
  busy: boolean;
  summary: ReactNode;
  summaryLabels: Partial<OrderSummaryLabels> | undefined;
  summaryLevel: HeadingLevel | undefined;
}

const OrderContext = createContext<OrderContextValue>({
  total: undefined,
  busy: false,
  summary: undefined,
  summaryLabels: undefined,
  summaryLevel: undefined,
});

const RestoredContext = createContext<CheckoutDraft | undefined>(undefined);

export interface CheckoutFrameOwnProps {
  /** What the order costs. The bar, the aside and the button all say this one. */
  total?: MoneyAmount | null | undefined;
  /** While the total is worked out anew: the figures step back. Default `false`. */
  busy?: boolean | undefined;
  /**
   * The lines, rows and total of an Order Summary. The bar shows them where the page is narrow, and the
   * aside where it is wide.
   */
  summary?: ReactNode | undefined;
  /** The words of that Order Summary, for another language: its title, and the line of the bar. */
  summaryLabels?: Partial<OrderSummaryLabels> | undefined;
  /** Which heading its title is, for the outline of your page. Default `2`. */
  summaryLevel?: HeadingLevel | undefined;
  /** What the fields start with, by their names: `{ email: "ida@example.com", "delivery.country": "AT" }`. */
  defaultValues?: CheckoutValues | undefined;
  /** What `useCheckoutDraft` gives. The fields are kept in it, and filled in from it. */
  draft?: CheckoutDraft | undefined;
}

export type CheckoutFrameProps = CheckoutFrameOwnProps & PartProps<"div">;

/**
 * The page of a checkout: the fields, and beside them what is ordered. Below 64rem of its own width it
 * is one column. It may stand outside or inside your form.
 */
export const CheckoutFrame = forwardRef<HTMLElement, CheckoutFrameProps>(function CheckoutFrame(
  {
    total,
    busy = false,
    summary,
    summaryLabels,
    summaryLevel,
    defaultValues = nothing,
    draft,
    children,
    ...props
  },
  ref,
) {
  const order = useMemo(
    () => ({ total, busy, summary, summaryLabels, summaryLevel }),
    [total, busy, summary, summaryLabels, summaryLevel],
  );
  const turn = draft?.turn ?? 0;
  const [start, setStart] = useState({
    turn,
    initial: { ...defaultValues, ...draft?.values },
  });
  if (start.turn !== turn) setStart({ turn, initial: { ...defaultValues, ...draft?.values } });
  const keep = useStableCallback((values: CheckoutValues) => draft?.keep(values));
  const context = useMemo(() => ({ ...start, keep }), [start, keep]);

  return usePart(
    "div",
    "checkout-frame",
    "@container/checkout flex w-full min-w-0 flex-col bg-(--glowyx-checkout-parts-surface,--theme(--color-background)) text-foreground",
    {
      ...props,
      children: (
        <CheckoutContext.Provider value={context}>
          <OrderContext.Provider value={order}>
            <RestoredContext.Provider value={draft}>
              <div
                data-slot="checkout-grid"
                className="group/checkout-grid grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] content-start @5xl/checkout:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] @5xl/checkout:grid-rows-[auto_1fr] @5xl/checkout:content-stretch"
              >
                {children}
              </div>
            </RestoredContext.Provider>
          </OrderContext.Provider>
        </CheckoutContext.Provider>
      ),
    },
    ref,
  );
});

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface CheckoutHeaderOwnProps {
  /** The shop's name, or its logo. A link of your router's goes here too, without `href`. */
  shop: ReactNode;
  /** Where the name leads: back to the cart, or to the start. */
  href?: string | undefined;
  /** What the page is called. Default `"Checkout"`. */
  title?: ReactNode | undefined;
  /** Which heading the title is. Default `1`. */
  headingLevel?: HeadingLevel | undefined;
}

export type CheckoutHeaderProps = CheckoutHeaderOwnProps &
  Omit<PartProps<"header">, keyof CheckoutHeaderOwnProps>;

const linkClasses =
  "rounded-sm focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/** The shop's name, the title of the page, and at its end what you put in: a link to help. */
export const CheckoutHeader = forwardRef<HTMLElement, CheckoutHeaderProps>(function CheckoutHeader(
  { shop, href, title = "Checkout", headingLevel = 1, children, ...props },
  ref,
) {
  const Heading = `h${headingLevel}` as "h1";
  return usePart(
    "header",
    "checkout-header",
    "col-span-full flex min-h-16 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-border border-b px-4 py-3 @2xl/checkout:px-8",
    {
      ...props,
      children: (
        <>
          <span
            data-slot="checkout-shop"
            className="min-w-0 font-semibold text-base/6 tracking-tight wrap-anywhere"
          >
            {href === undefined ? (
              shop
            ) : (
              <a
                {...linkTo(href)}
                data-slot="checkout-shop-link"
                className={cn("text-foreground no-underline", linkClasses)}
              >
                {shop}
              </a>
            )}
          </span>
          {title != null && title !== "" && (
            <Heading
              data-slot="checkout-title"
              className="m-0 min-w-0 border-border border-s ps-3 font-normal text-base/6 text-muted-foreground wrap-anywhere"
            >
              {title}
            </Heading>
          )}
          {children != null && (
            <div
              data-slot="checkout-header-end"
              className="ms-auto flex min-w-0 flex-wrap items-center gap-3 text-sm wrap-anywhere [&>*]:min-w-0"
            >
              {children}
            </div>
          )}
        </>
      ),
    },
    ref,
  );
});

export interface CheckoutMainOwnProps {
  /** Said once fields were filled in from a draft. Default `"What you entered before is filled in again."` */
  restoredLabel?: ReactNode | undefined;
  /** The button that empties them. Default `"Start afresh"`. */
  clearLabel?: ReactNode | undefined;
}

export type CheckoutMainProps = CheckoutMainOwnProps & PartProps<"div">;

/**
 * The column of the fields. After a draft was put back it says so, with a way to start afresh. Pass
 * `render={<main />}` when your page has no other.
 */
export const CheckoutMain = forwardRef<HTMLElement, CheckoutMainProps>(function CheckoutMain(
  {
    restoredLabel = "What you entered before is filled in again.",
    clearLabel = "Start afresh",
    children,
    ...props
  },
  forwardedRef,
) {
  const draft = useContext(RestoredContext);
  const column = useRef<HTMLDivElement>(null);
  return usePart(
    "div",
    "checkout-main",
    "min-w-0 px-4 py-8 @2xl/checkout:px-8 @5xl/checkout:py-12",
    {
      ...props,
      children: (
        <div
          ref={column}
          data-slot="checkout-column"
          // The focus comes here when the button that had it is gone.
          tabIndex={-1}
          className="mx-auto w-full max-w-[34rem] outline-none @5xl/checkout:me-0"
        >
          {/* Always there, so that a screen reader hears of the words when they come. */}
          <div role="status" data-slot="checkout-restored">
            {draft?.restored && (
              <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg bg-muted px-4 py-2.5">
                <InlineMessage tone="info" className="min-w-0 flex-1 basis-56 text-foreground">
                  {restoredLabel}
                </InlineMessage>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="px-0"
                  onClick={() => {
                    draft.clear();
                    column.current?.focus({ preventScroll: true });
                  }}
                >
                  {clearLabel}
                </Button>
              </div>
            )}
          </div>
          {children}
        </div>
      ),
    },
    forwardedRef,
  );
});

export type CheckoutAsideProps = PartProps<"div">;

/**
 * What is ordered, beside the fields. It shows the `summary` of its CheckoutFrame, or its children.
 * Where the page is narrow it is gone when there is a CheckoutSummaryBar, and else below the fields.
 */
export const CheckoutAside = forwardRef<HTMLElement, CheckoutAsideProps>(function CheckoutAside(
  { children, ...props },
  ref,
) {
  const { total, busy, summary, summaryLabels, summaryLevel } = useContext(OrderContext);
  return usePart(
    "div",
    "checkout-aside",
    cn(
      "min-w-0 bg-(--glowyx-checkout-parts-aside,--theme(--color-muted)) px-4 py-8 @2xl/checkout:px-8 @5xl/checkout:border-border @5xl/checkout:border-s @5xl/checkout:py-12",
      "@max-5xl/checkout:group-has-[>[data-slot=checkout-summary-bar]]/checkout-grid:hidden",
    ),
    {
      ...props,
      children: (
        <div
          data-slot="checkout-aside-column"
          className="mx-auto w-full max-w-[34rem] @5xl/checkout:sticky @5xl/checkout:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+3rem)] @5xl/checkout:ms-0 @5xl/checkout:max-w-md"
        >
          {summary != null && (
            <OrderSummary variant="plain" total={total} busy={busy} labels={summaryLabels}>
              <OrderSummaryHeader headingLevel={summaryLevel} />
              {summary}
            </OrderSummary>
          )}
          {children}
        </div>
      ),
    },
    ref,
  );
});

export interface CheckoutSummaryBarOwnProps {
  /** Whether it is unfolded, when you keep it yourself. */
  open?: boolean | undefined;
  /** Default `false`. */
  defaultOpen?: boolean | undefined;
  /** Runs for a press on the bar. */
  onOpenChange?: ((open: boolean) => void) | undefined;
}

export type CheckoutSummaryBarProps = CheckoutSummaryBarOwnProps & PartProps<"div">;

/**
 * The same summary where the page is narrow: one line with the total, which unfolds. Put it right
 * inside the CheckoutFrame, after the header.
 */
export const CheckoutSummaryBar = forwardRef<HTMLElement, CheckoutSummaryBarProps>(
  function CheckoutSummaryBar({ open, defaultOpen, onOpenChange, children, ...props }, ref) {
    const { total, busy, summary, summaryLabels, summaryLevel } = useContext(OrderContext);
    return usePart(
      "div",
      "checkout-summary-bar",
      "min-w-0 border-border border-b bg-(--glowyx-checkout-parts-aside,--theme(--color-muted)) px-4 py-3 @2xl/checkout:px-8 @5xl/checkout:hidden",
      {
        ...props,
        children: (
          <OrderSummary
            variant="plain"
            collapsible="always"
            className="mx-auto max-w-[34rem]"
            labels={summaryLabels}
            {...{ total, busy, open, defaultOpen, onOpenChange }}
          >
            <OrderSummaryHeader headingLevel={summaryLevel} />
            {summary}
            {children}
          </OrderSummary>
        ),
      },
      ref,
    );
  },
);

export interface CheckoutGroupOwnProps {
  /** Its heading. `null` for none, where a step of Checkout Section has the title already. */
  title?: ReactNode | undefined;
  /** Which heading it is. Default `2`. */
  headingLevel?: HeadingLevel | undefined;
  /** What stands beside the heading: a link to sign in. */
  action?: ReactNode | undefined;
}

type GroupProps<Own = unknown> = CheckoutGroupOwnProps &
  Own &
  Omit<PartProps<"section">, keyof CheckoutGroupOwnProps | keyof Own>;

export type CheckoutGroupProps = GroupProps;

const GroupContext = createContext("");

/** Below what is seen. A form begins with parts that aren't, such as an Error Summary without errors. */
const spaceAbove = "[:not([hidden],[data-slot=form-live-error])~&]:mt-4";

function useGroup(
  slot: string,
  { title, headingLevel = 2, action, children, ...props }: CheckoutGroupProps,
  ref: ForwardedRef<HTMLElement>,
  /** Whether what is in it stays when a draft is put back, as a provider's frame has to. */
  isLasting = false,
) {
  const titleId = useId();
  const { turn } = useContext(CheckoutContext);
  const Heading = `h${headingLevel}` as "h2";
  const hasTitle = title != null && title !== "";
  return usePart(
    "section",
    slot,
    cn("flex min-w-0 flex-col gap-4", spaceAbove),
    {
      ...props,
      children: (
        <GroupContext.Provider value={hasTitle ? titleId : ""}>
          {(hasTitle || action != null) && (
            <div
              data-slot="checkout-group-head"
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"
            >
              {hasTitle && (
                <Heading
                  id={titleId}
                  data-slot="checkout-group-title"
                  className="m-0 min-w-0 font-semibold text-lg/7 tracking-tight"
                >
                  {title}
                </Heading>
              )}
              {action != null && (
                <div data-slot="checkout-group-action" className="text-sm">
                  {action}
                </div>
              )}
            </div>
          )}
          {/* Fields begin anew with what a draft holds. */}
          <Fragment key={isLasting ? 0 : turn}>{children}</Fragment>
        </GroupContext.Provider>
      ),
    },
    ref,
    { "aria-labelledby": hasTitle ? titleId : undefined },
  );
}

/**
 * Fields of your own under a heading like the others, such as a note for a present. They are made anew
 * when a draft is put back, so that each takes its `defaultValue` from it.
 */
export const CheckoutGroup = forwardRef<HTMLElement, CheckoutGroupProps>(
  function CheckoutGroup(props, ref) {
    return useGroup("checkout-group", props, ref);
  },
);

/** The message of a field: ours when it is empty, else the browser's or that of the form. */
const Message = ({ missing }: { missing: string }) => (
  <BaseField.Validity>
    {({ validity }) =>
      validity.valueMissing ? <FieldError>{missing}</FieldError> : <FieldError />
    }
  </BaseField.Validity>
);

const text = (value: string | boolean | undefined) => (typeof value === "string" ? value : "");

export interface CheckoutContactLabels {
  /** Default `"Email"`. */
  email: string;
  /** Default `"For the receipt and news of your parcel."` */
  emailHint: string;
  /** Default `"Enter your email address."` */
  emailMissing: string;
  /** The question about a mistyped one, around the address. Default `(email) => <>Did you mean {email}?</>`. */
  emailCheck: ((email: ReactNode) => ReactNode) | undefined;
  /** The other words of the Email Field, such as those for a wrong address. */
  emailField: Partial<EmailFieldLabels>;
  /** Default `"Phone"`. */
  phone: string;
  /** Why you ask for it. Default `"Only so that the driver can reach you."` */
  phoneHint: string;
  /** Default `"Enter a number the driver can call."` */
  phoneMissing: string;
  /** Behind the name of a field that may stay empty. Default `"(optional)"`. */
  optional: string;
  /** Default `"Send me news and offers"`. */
  news: string;
}

const contactLabels: CheckoutContactLabels = {
  email: "Email",
  emailHint: "For the receipt and news of your parcel.",
  emailMissing: "Enter your email address.",
  // The Email Field has its own.
  emailCheck: undefined,
  emailField: {},
  phone: "Phone",
  phoneHint: "Only so that the driver can reach you.",
  phoneMissing: "Enter a number the driver can call.",
  optional: "(optional)",
  news: "Send me news and offers",
};

export interface CheckoutContactOwnProps extends CheckoutGroupOwnProps {
  /** Whether it asks for a telephone number, and says why. Default `"none"`. */
  phone?: "none" | "optional" | "required" | undefined;
  /** Whether it asks to send news. The box is never ticked at the start. Default `false`. */
  news?: boolean | undefined;
  /** The words, for another language. */
  labels?: Partial<CheckoutContactLabels> | undefined;
}

export type CheckoutContactProps = GroupProps<CheckoutContactOwnProps>;

/** How to reach the buyer. Its fields are `email`, `phone` and `news`. */
export const CheckoutContact = forwardRef<HTMLElement, CheckoutContactProps>(
  function CheckoutContact(
    { title = "Contact", phone = "none", news = false, labels, children, ...props },
    ref,
  ) {
    const words = { ...contactLabels, ...labels };
    const { initial, keep } = useContext(CheckoutContext);
    return useGroup(
      "checkout-contact",
      {
        ...props,
        title,
        children: (
          <>
            <Field name="email" validationMode="onBlur">
              <FieldLabel>{words.email}</FieldLabel>
              <EmailField
                size="lg"
                required
                autoComplete="email"
                defaultValue={text(initial.email)}
                suggestionText={words.emailCheck}
                labels={words.emailField}
                onValueChange={(email) => keep({ email })}
              />
              <FieldDescription>{words.emailHint}</FieldDescription>
              <Message missing={words.emailMissing} />
            </Field>
            {phone !== "none" && (
              <Field name="phone">
                <FieldLabel>
                  {words.phone}
                  {phone === "optional" && <FieldMark label={words.optional} />}
                </FieldLabel>
                <Input
                  size="lg"
                  type="tel"
                  autoComplete="tel"
                  required={phone === "required"}
                  defaultValue={text(initial.phone)}
                  onValueChange={(value) => keep({ phone: value })}
                />
                <FieldDescription>{words.phoneHint}</FieldDescription>
                <Message missing={words.phoneMissing} />
              </Field>
            )}
            {news && (
              <Field name="news">
                <FieldItem>
                  <FieldLabel>
                    <Checkbox
                      defaultChecked={initial.news === true}
                      onCheckedChange={(checked) => keep({ news: checked })}
                    />
                    {words.news}
                  </FieldLabel>
                </FieldItem>
              </Field>
            )}
            {children}
          </>
        ),
      },
      ref,
    );
  },
);

/** An address that the buyer has used before. */
export interface CheckoutSavedAddress {
  id: string;
  /** What its owner calls it: "Home". */
  label?: string | undefined;
  address: Address;
  /** Whether it is chosen at the start. */
  usual?: boolean | undefined;
}

export interface CheckoutAddressLabels {
  /** The choice beside the saved addresses. Default `"Another address"`. */
  another: string;
  /** Default `"The billing address is the same"`. */
  same: string;
  /** Above the fields of another one. Default `"Billing address"`. */
  billing: string;
  /** Names the choices and the fields where there is no title, as in a step. Default `"Delivery address"`. */
  name: string;
}

const addressLabels: CheckoutAddressLabels = {
  another: "Another address",
  same: "The billing address is the same",
  billing: "Billing address",
  name: "Delivery address",
};

export interface CheckoutAddressOwnProps
  extends CheckoutGroupOwnProps,
    Pick<
      AddressFormOwnProps,
      "countries" | "first" | "onLookup" | "onPostalCode" | "locale" | "container"
    > {
  /** Addresses to choose from. The fields come with "Another address". */
  saved?: readonly CheckoutSavedAddress[] | undefined;
  /** Whether it asks if the billing address is the same, which is ticked. Default `true`. */
  billing?: boolean | undefined;
  /**
   * Called with the address of the delivery as it changes, and when a draft puts one back, so that you
   * can ask what it costs.
   */
  onAddressChange?: ((address: Address) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<CheckoutAddressLabels> | undefined;
  /** Those of the Address Form. */
  fieldLabels?: AddressFormOwnProps["labels"] | undefined;
}

export type CheckoutAddressProps = GroupProps<CheckoutAddressOwnProps>;

type AddressPart = keyof Address;
const allParts: readonly AddressPart[] = [...addressParts, "country"];

/** The address among the values: `"delivery.city"` is its city. */
function addressIn(values: CheckoutValues, name: string): Address {
  const address: Address = { country: text(values[`${name}.country`]) };
  for (const part of addressParts) {
    const value = text(values[`${name}.${part}`]);
    if (value) address[part] = value;
  }
  return address;
}

/** And back. An empty part is said too, or a reload would bring back what the page had filled in. */
const valuesOf = (address: Address, name: string): CheckoutValues =>
  Object.fromEntries(allParts.map((part) => [`${name}.${part}`, address[part] ?? ""]));

const ANOTHER = "another";

type AddressFieldsProps = Omit<
  CheckoutAddressOwnProps,
  keyof CheckoutGroupOwnProps | "labels" | "saved" | "billing"
> & {
  words: CheckoutAddressLabels;
  saved: readonly CheckoutSavedAddress[];
  billing: boolean;
};

/** All that begins anew when a draft is put back. */
function AddressFields({
  words,
  saved,
  billing,
  onAddressChange,
  fieldLabels,
  ...form
}: AddressFieldsProps) {
  const { initial, keep } = useContext(CheckoutContext);
  const titleId = useContext(GroupContext);
  const [address, setAddress] = useState(() => addressIn(initial, "delivery"));
  const [other, setOther] = useState(() => addressIn(initial, "billing"));
  const [chosen, setChosen] = useState(text(initial["delivery.saved"]) || null);
  const [same, setSame] = useState(initial["billing.same"] !== false);
  // One that was taken off the list can't be sent any more, and isn't changed for another in silence.
  const isThere = chosen === ANOTHER || saved.some(({ id }) => id === chosen);
  const usual = chosen === null ? saved.find((each) => each.usual)?.id : undefined;
  const current = isThere ? chosen : (usual ?? null);
  const addressOf = (id: string | null) => saved.find((each) => each.id === id)?.address ?? address;
  useRetell(() => onAddressChange?.(addressOf(current)), saved.length > 0);
  const named = titleId ? { "aria-labelledby": titleId } : { "aria-label": words.name };

  return (
    <>
      {saved.length > 0 && (
        <Field name="delivery.saved">
          <RadioGroup
            {...named}
            required
            value={current}
            onValueChange={(next: string | null) => {
              setChosen(next);
              keep({ "delivery.saved": next ?? undefined });
              onAddressChange?.(addressOf(next));
            }}
          >
            <ChoiceCardGroup columns={2}>
              {saved.map(({ id, label, address: known }) => (
                <AddressCard
                  key={id}
                  value={id}
                  title={label}
                  address={known}
                  from={form.countries?.length === 1 ? form.countries[0] : undefined}
                  locale={form.locale}
                  size="sm"
                />
              ))}
            </ChoiceCardGroup>
            <RadioCard value={ANOTHER} size="sm">
              <ChoiceCardTitle>{words.another}</ChoiceCardTitle>
            </RadioCard>
          </RadioGroup>
          <FieldError />
        </Field>
      )}
      {(saved.length === 0 || current === ANOTHER) && (
        <AddressForm
          {...named}
          {...form}
          labels={fieldLabels}
          name="delivery"
          autoComplete="shipping"
          size="lg"
          value={address}
          onValueChange={(next) => {
            setAddress(next);
            keep(valuesOf(next, "delivery"));
            onAddressChange?.(next);
          }}
        />
      )}
      {billing && (
        <>
          <Field name="billing.same">
            <FieldItem>
              <FieldLabel>
                <Checkbox
                  checked={same}
                  onCheckedChange={(checked) => {
                    setSame(checked);
                    keep({ "billing.same": checked });
                  }}
                />
                {words.same}
              </FieldLabel>
            </FieldItem>
          </Field>
          {!same && (
            <AddressForm
              {...form}
              legend={words.billing}
              labels={fieldLabels}
              name="billing"
              autoComplete="billing"
              size="lg"
              value={other}
              onValueChange={(next) => {
                setOther(next);
                keep(valuesOf(next, "billing"));
              }}
            />
          )}
        </>
      )}
    </>
  );
}

const noAddresses: readonly never[] = [];

/**
 * Where it goes, and whether the bill goes there as well. Its fields are `delivery.name`,
 * `delivery.line1` and so on, `billing.same`, and the same of `billing`; with saved addresses also
 * `delivery.saved`.
 */
export const CheckoutAddress = forwardRef<HTMLElement, CheckoutAddressProps>(
  function CheckoutAddress(
    {
      title = "Delivery address",
      saved = noAddresses,
      billing = true,
      countries,
      first,
      onLookup,
      onPostalCode,
      locale,
      container,
      onAddressChange,
      labels,
      fieldLabels,
      children,
      ...props
    },
    ref,
  ) {
    return useGroup(
      "checkout-address",
      {
        ...props,
        title,
        children: (
          <>
            <AddressFields
              words={{ ...addressLabels, ...labels }}
              {...{ saved, billing, countries, first, onLookup, onPostalCode, locale, container }}
              {...{ onAddressChange, fieldLabels }}
            />
            {children}
          </>
        ),
      },
      ref,
    );
  },
);

/** Whether the parcel comes, or somebody comes for it. */
export type CheckoutWay = "ship" | "pickup";

export interface CheckoutDeliveryLabels {
  /** Default `"Deliver it to me"`. */
  ship: string;
  /** Default `"I pick it up"`. */
  pickup: string;
  /** Default `"Choose a delivery."` */
  missing: string;
  /** Names the choice between the two. Default `"Delivery or pickup"`. */
  name: string;
}

const deliveryLabels: CheckoutDeliveryLabels = {
  ship: "Deliver it to me",
  pickup: "I pick it up",
  missing: "Choose a delivery.",
  name: "Delivery or pickup",
};

export interface CheckoutDeliveryOwnProps
  extends CheckoutGroupOwnProps,
    Pick<
      ShippingOptionsOwnProps,
      | "options"
      | "status"
      | "onRetry"
      | "empty"
      | "autoSelect"
      | "currency"
      | "locale"
      | "timeZone"
      | "now"
    > {
  /**
   * Called with the delivery that is chosen, also when a draft puts it back, and with `null` when it
   * isn't possible any more.
   */
  onOptionChange?: ((option: string | null) => void) | undefined;
  /** What shows when somebody comes for it: a Pickup Picker. With it people choose between the two. */
  pickup?: ReactNode | undefined;
  /** Which of the two is chosen, when you keep it yourself. */
  way?: CheckoutWay | undefined;
  /** Called with the other one. Who picks up needs no address for the delivery. */
  onWayChange?: ((way: CheckoutWay) => void) | undefined;
  /** The words, for another language. */
  labels?: Partial<CheckoutDeliveryLabels> | undefined;
  /** Those of the Shipping Options. */
  optionLabels?: ShippingOptionsOwnProps["labels"] | undefined;
}

export type CheckoutDeliveryProps = GroupProps<CheckoutDeliveryOwnProps>;

type DeliveryFieldsProps = Omit<
  CheckoutDeliveryOwnProps,
  keyof CheckoutGroupOwnProps | "labels"
> & {
  words: CheckoutDeliveryLabels;
};

function DeliveryFields({
  words,
  pickup,
  way: givenWay,
  onWayChange,
  onOptionChange,
  optionLabels,
  ...shipping
}: DeliveryFieldsProps) {
  const { initial, keep } = useContext(CheckoutContext);
  const hasPickup = pickup != null && pickup !== false;
  const [ownWay, setOwnWay] = useState<CheckoutWay>(initial.way === "pickup" ? "pickup" : "ship");
  const way = givenWay ?? ownWay;
  // What the options begin with, also when they come back from behind the pickup.
  const [start, setStart] = useState(text(initial.shipping) || null);
  const option = useRef(start);
  useRetell(() => {
    // What is in the cart now may not be there to collect.
    onWayChange?.(hasPickup ? ownWay : "ship");
    onOptionChange?.(option.current);
  });
  return (
    <>
      {hasPickup && (
        <Field name="way">
          <RadioGroup
            aria-label={words.name}
            value={way}
            onValueChange={(next: CheckoutWay) => {
              setOwnWay(next);
              setStart(option.current);
              keep({ way: next });
              onWayChange?.(next);
            }}
          >
            <ChoiceCardGroup columns={2} minWidth="12rem">
              {(["ship", "pickup"] as const).map((each) => (
                <RadioCard key={each} value={each} size="sm">
                  <ChoiceCardTitle>{words[each]}</ChoiceCardTitle>
                </RadioCard>
              ))}
            </ChoiceCardGroup>
          </RadioGroup>
        </Field>
      )}
      {hasPickup && way === "pickup" ? (
        pickup
      ) : (
        <Field name="shipping">
          <ShippingOptions
            {...shipping}
            labels={optionLabels}
            required
            defaultValue={start}
            onValueChange={(next) => {
              option.current = next;
              keep({ shipping: next ?? "" });
              onOptionChange?.(next);
            }}
          />
          <Message missing={words.missing} />
        </Field>
      )}
    </>
  );
}

/** How it gets there. Its fields are `shipping`, and `way` when it can be picked up. */
export const CheckoutDelivery = forwardRef<HTMLElement, CheckoutDeliveryProps>(
  function CheckoutDelivery(
    {
      title = "Delivery",
      options,
      status,
      onRetry,
      empty,
      autoSelect,
      currency,
      locale,
      timeZone,
      now,
      onOptionChange,
      pickup,
      way,
      onWayChange,
      labels,
      optionLabels,
      children,
      ...props
    },
    ref,
  ) {
    return useGroup(
      "checkout-delivery",
      {
        ...props,
        title,
        children: (
          <>
            <DeliveryFields
              words={{ ...deliveryLabels, ...labels }}
              {...{ options, status, onRetry, empty, autoSelect, currency, locale, timeZone, now }}
              {...{ onOptionChange, pickup, way, onWayChange, optionLabels }}
            />
            {children}
          </>
        ),
      },
      ref,
    );
  },
);

export interface CheckoutPaymentOwnProps extends CheckoutGroupOwnProps {
  /** Shown while it has no children. Default `"The fields of your payment provider stand here."` */
  placeholder?: ReactNode | undefined;
}

export type CheckoutPaymentProps = GroupProps<CheckoutPaymentOwnProps>;

/**
 * Where the payment stands: a Payment Method Picker with your provider's fields in it. Nothing in here
 * goes into a draft, and without children only grey bars show where they will be.
 */
export const CheckoutPayment = forwardRef<HTMLElement, CheckoutPaymentProps>(
  function CheckoutPayment(
    {
      title = "Payment",
      placeholder = "The fields of your payment provider stand here.",
      children,
      ...props
    },
    ref,
  ) {
    return useGroup(
      "checkout-payment",
      {
        ...props,
        title,
        children: children ?? (
          <div
            data-slot="checkout-payment-placeholder"
            className="grid grid-cols-2 gap-3 rounded-lg border border-border border-dashed p-4 text-muted-foreground text-sm"
          >
            <p data-slot="checkout-payment-words" className="col-span-full m-0">
              {placeholder}
            </p>
            {["col-span-full", "", ""].map((span, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: three bars that never change
                key={i}
                aria-hidden="true"
                data-slot="checkout-payment-bar"
                className={cn("h-11 rounded-md bg-muted forced-colors:border", span)}
              />
            ))}
          </div>
        ),
      },
      ref,
      true,
    );
  },
);

/** One attempt to place the order. */
export interface CheckoutAttempt {
  /**
   * Tells it from another one. A second try after a lost answer has the same, so that your server can
   * see that it has the order already. After a refusal it is a new one.
   */
  id: string;
  /** The sum that was on the button. */
  amount: MoneyAmount | null;
  /** What the form around the button holds. */
  data: FormData;
}

export interface CheckoutPlaceOrderOwnProps {
  /**
   * Places the order. Return the promise of your request: until it settles nothing is sent a second
   * time. It runs only when all fields are right.
   */
  onPlaceOrder?: ((attempt: CheckoutAttempt) => PayAnswer | Promise<PayAnswer>) | undefined;
}

export type CheckoutPlaceOrderProps = CheckoutPlaceOrderOwnProps & Omit<PayButtonProps, "onPay">;

/** `randomUUID` is missing on a page without https. */
const newId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

/** The last button, a Pay Button with the total of the CheckoutFrame in it. */
export const CheckoutPlaceOrder = forwardRef<HTMLElement, CheckoutPlaceOrderProps>(
  function CheckoutPlaceOrder(
    { onPlaceOrder, amount, action = "order", status, onStatusChange, className, ...props },
    forwardedRef,
  ) {
    const { total } = useContext(OrderContext);
    const button = useRef<HTMLElement>(null);
    const ref = useMergedRefs(button, forwardedRef);
    const attempt = useRef<string | null>(null);
    // Kept while nobody knows how it ended.
    const isOver = (now: PayButtonProps["status"]) => now === "paid" || now === "error";
    const hasEnded = isOver(status);
    useEffect(() => {
      if (hasEnded) attempt.current = null;
    }, [hasEnded]);
    return (
      <PayButton
        ref={ref}
        action={action}
        amount={amount === undefined ? total : amount}
        status={status}
        className={cn(spaceAbove, className)}
        onPay={
          onPlaceOrder &&
          ((sum) => {
            attempt.current ??= newId();
            const { form } = button.current as HTMLButtonElement;
            return onPlaceOrder({
              id: attempt.current,
              amount: sum,
              data: new FormData(form ?? undefined),
            });
          })
        }
        onStatusChange={(next, details) => {
          if (isOver(next)) attempt.current = null;
          if (onStatusChange) onStatusChange(next, details);
          else if (details.error !== undefined) console.error(details.error);
        }}
        {...props}
      />
    );
  },
);
