"use client";

import { cn } from "cn";
import { ShoppingBagIcon } from "lucide-react";
import {
  Children,
  createContext,
  type FocusEvent,
  type ForwardedRef,
  Fragment,
  forwardRef,
  isValidElement,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useAsyncAction } from "../../hooks/use-async-action.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { MoneyProvider, type MoneySettings, useMoney } from "../../hooks/use-money.js";
import { useOptimisticValue } from "../../hooks/use-optimistic-value.js";
import { useOverlayBody } from "../../hooks/use-overlay-body.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useReducedMotion } from "../../hooks/use-reduced-motion.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useSteadyPending } from "../../hooks/use-steady-pending.js";
import { cardClasses } from "../../lib/card-classes.js";
import {
  arrangeLines,
  type CartDraft,
  type CartEntry,
  type CartItem,
  type CartSum,
  cartSum,
  controlNames,
  isSameItem,
  keepLine,
  lineTotal,
  nothingKept,
  releaseLine,
  withQuantity,
} from "../../lib/cart-lines.js";
import { type MoneyAmount, multiplyMoney } from "../../lib/money.js";
import { overlayFrameClasses as frame } from "../../lib/overlay-frame.js";
import { typeOf, unwrapElement } from "../../lib/unwrap-element.js";
import { WindowLayoutContext } from "../../lib/window-layout.js";
import { Button } from "./button.js";
import {
  CartLine,
  CartLineActions,
  CartLineImage,
  type CartLineLabels,
  CartLineNote,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  type CartLinePriceProps,
  type CartLineProps,
  CartLineQuantity,
  type CartLineQuantityProps,
  CartLineRemove,
  type CartLineRemoveProps,
  CartLineTitle,
} from "./cart-line.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  type EmptyStateProps,
  EmptyStateTitle,
} from "./empty-state.js";
import { InlineMessage, type InlineMessageProps } from "./inline-message.js";
import { OrderSummaryNote, OrderSummaryTotal } from "./order-summary.js";
import type { QuantityStepperLabels } from "./quantity-stepper.js";
import { Skeleton } from "./skeleton.js";

export type { CartItem } from "../../lib/cart-lines.js";

/** What your shop says to a change: nothing, or the quantity it has taken instead. */
// biome-ignore lint/suspicious/noConfusingVoidType: what setState returns has to fit, and that is void.
export type CartAnswer = { value: number } | undefined | void;

export interface CartLabels {
  /** The heading. Default "Cart". */
  title: string;
  /** Behind the heading. It counts pieces, not lines. Default "7 items". */
  count: (count: number) => string;
  /** The name of the region, with no count while nobody knows it. Default "Cart, 7 items". */
  region: (count: number | undefined) => string;
  /** Before the sum. Default "Total". */
  total: string;
  /** Default "Your cart is empty". */
  empty: string;
  /** Below it. Default "What you put in it is shown here.". */
  emptyHint: string;
  /** Default "Loading your cart". */
  loading: string;
  /** Default "Your cart couldn't be loaded.". */
  failed: string;
  /** Default "Try again". */
  retry: string;
  /** At a line whose change wasn't saved. Default "That wasn't saved. It's as it was before.". */
  notSaved: string;
  /** What is left of a line that Undo didn't bring back. Default "Mug couldn't be put back". */
  notRestored: (name: string) => string;
  /** The heading of CartSaved. Default "Saved for later". */
  saved: string;
  /** Its button. Default "Move to cart". */
  moveToCart: string;
  /** The name of that button. Begin it with the words on it. Default "Move to cart, Mug". */
  moveToCartName: (name: string) => string;
  /** Read once somebody pauses. Default "Mug, 3. Total €147.00". Without changes only the total. */
  saidChange: (changes: readonly { name: string; quantity: number }[], total: string) => string;
  /** Read when a change wasn't saved. Default "The change to Mug wasn't saved. Total €98.00". */
  saidFailure: (name: string, total: string) => string;
  /** Read for a change from elsewhere. Default "Your cart has changed: 7 items, total €147.00". */
  saidElsewhere: (count: number, total: string) => string;
  /** The words of each CartLine. */
  line: Partial<CartLineLabels>;
  /** The words of each Quantity Stepper. */
  quantity: Partial<QuantityStepperLabels>;
}

const pieces = (count: number) => `${count} ${count === 1 ? "item" : "items"}`;

const defaultLabels: CartLabels = {
  title: "Cart",
  count: pieces,
  region: (count) => (count === undefined ? "Cart" : `Cart, ${pieces(count)}`),
  total: "Total",
  empty: "Your cart is empty",
  emptyHint: "What you put in it is shown here.",
  loading: "Loading your cart",
  failed: "Your cart couldn't be loaded.",
  retry: "Try again",
  notSaved: "That wasn't saved. It's as it was before.",
  notRestored: (name) => `${name} couldn't be put back`,
  saved: "Saved for later",
  moveToCart: "Move to cart",
  moveToCartName: (name) => `Move to cart, ${name}`,
  saidChange: (changes, total) =>
    [
      ...changes.map(({ name, quantity }) => `${name}, ${quantity}.`),
      ...(total ? [`Total ${total}`] : []),
    ].join(" "),
  saidFailure: (name, total) =>
    `The change to ${name} wasn't saved.${total ? ` Total ${total}` : ""}`,
  saidElsewhere: (count, total) =>
    `Your cart has changed: ${pieces(count)}${total ? `, total ${total}` : ""}`,
  line: {},
  quantity: {},
};

type Saving = CartAnswer | Promise<CartAnswer>;
type Density = "comfortable" | "compact";
type Layout = "page" | "panel";

const isThere = (node: ReactNode) => node != null && typeof node !== "boolean" && node !== "";
const controls = "a[href], button:not(:disabled), input:not(:disabled)";
const noItems: readonly CartItem[] = [];

const noSum: CartSum = { count: 0, goods: null, total: null };

interface Holding {
  /** Count and total in one text, or null while nobody knows them. */
  figures: string | null;
  sum: CartSum;
}

/** So long people have to pause before the cart says what has changed, in milliseconds. */
const PAUSE = 600;

/** What a line asks of its list. It stays the same while others change, so that one line is drawn and not all. */
interface Keeper {
  words: CartLabels;
  density: Density;
  currency: string | undefined;
  saveDelay: number;
  canChange: boolean;
  canRemove: boolean;
  canRestore: boolean;
  hasPictures: boolean;
  added: string | undefined;
  itemActions: ((item: CartItem) => ReactNode) | undefined;
  change: (id: string, quantity: number) => Saving;
  remove: (id: string) => Saving;
  restore: (item: CartItem) => Saving;
  /** Holds the place of a line that is being taken out. */
  keep: (item: CartItem) => void;
  /** The shop has it again. */
  release: (id: string) => void;
  /** What shows of a line while the shop has something else. */
  report: (id: string, draft: CartDraft | null) => void;
  /** Has the cart say that something was changed here. */
  tell: (change?: { id: string; name: string; quantity: number }) => void;
  tellFailure: (name: string) => void;
  /** Whether the list has been seen already: what comes from now on is new. */
  isOpen: { current: boolean };
}

const KeeperContext = createContext<Keeper | null>(null);

interface CartContextValue {
  keeper: Keeper;
  words: CartLabels;
  layout: Layout;
  density: Density;
  headingLevel: 1 | 2 | 3 | 4 | 5;
  lines: readonly CartEntry[];
  sum: CartSum;
  isLoading: boolean;
  isFailed: boolean;
  isEmpty: boolean;
  isBusy: boolean;
  onRetry: (() => void) | undefined;
}

const CartContext = createContext<CartContextValue | null>(null);

function useCart(part: string): CartContextValue {
  const cart = useContext(CartContext);
  if (!cart) throw new Error(`Glowyx UI: ${part} must be inside a Cart.`);
  return cart;
}

type Filter = (item: CartItem) => boolean;
const GroupContext = createContext<Filter | undefined>(undefined);

interface ListSettings
  extends Pick<
    Keeper,
    | "words"
    | "density"
    | "currency"
    | "saveDelay"
    | "added"
    | "itemActions"
    | "tell"
    | "tellFailure"
  > {
  onQuantityChange?: ((id: string, quantity: number) => Saving) | undefined;
  onRemove?: ((id: string) => Saving) | undefined;
  onRestore?: ((item: CartItem) => Saving) | undefined;
}

/** The lines of a list whose truth is `items`, with what was taken out here and what isn't saved yet. */
function useLines(items: readonly CartItem[], settings: ListSettings) {
  const { words, density, currency, saveDelay, added, itemActions, tell, tellFailure } = settings;
  const [kept, setKept] = useState(nothingKept);
  const [drafts, setDrafts] = useState<ReadonlyMap<string, CartDraft>>(new Map());
  const lines = useMemo(() => arrangeLines(items, kept), [items, kept]);

  const change = useStableCallback(settings.onQuantityChange);
  const remove = useStableCallback(settings.onRemove);
  const restore = useStableCallback(settings.onRestore);
  const keep = useStableCallback((item: CartItem) =>
    setKept((last) => keepLine(last, arrangeLines(items, last), item)),
  );
  const release = useCallback((id: string) => setKept((last) => releaseLine(last, id)), []);
  const report = useCallback((id: string, draft: CartDraft | null) => {
    setDrafts((last) => {
      const now = last.get(id);
      if (now?.quantity === draft?.quantity && now?.pending === draft?.pending) return last;
      const next = new Map(last);
      if (draft) next.set(id, draft);
      else next.delete(id);
      return next;
    });
  }, []);

  const isOpen = useRef(false);
  const markOpen = useCallback(() => {
    isOpen.current = true;
  }, []);
  const canChange = settings.onQuantityChange !== undefined;
  const canRemove = settings.onRemove !== undefined;
  const canRestore = settings.onRestore !== undefined;
  // Of those that were taken out too, or the names of all others would jump to the edge.
  const hasPictures = lines.some(({ item }) => item.image !== undefined);
  const keeper = useMemo(
    (): Keeper => ({
      words,
      density,
      currency,
      saveDelay,
      added,
      itemActions,
      tell,
      tellFailure,
      canChange,
      canRemove,
      canRestore,
      hasPictures,
      change,
      remove,
      restore,
      keep,
      release,
      report,
      isOpen,
    }),
    [
      words,
      density,
      currency,
      saveDelay,
      added,
      itemActions,
      tell,
      tellFailure,
      canChange,
      canRemove,
      canRestore,
      hasPictures,
      change,
      remove,
      restore,
      keep,
      release,
      report,
    ],
  );
  return { lines, drafts, keeper, markOpen };
}

/** When the line that has the focus goes, the focus goes to the one that takes its place. */
function useLineFocus(root: RefObject<HTMLElement | null>, lines: unknown) {
  const place = useRef(0);
  const all = () => [
    ...(root.current?.querySelectorAll<HTMLElement>("[data-slot=cart-line]") ?? []),
  ];
  useFocusHandover(root, lines, () => {
    const now = all();
    const next = now[Math.min(place.current, now.length - 1)]?.querySelector<HTMLElement>(controls);
    if (next || !root.current) return next;
    // Only for now, or a press on any text in it would focus the whole cart.
    const cart = root.current;
    cart.setAttribute("tabindex", "-1");
    cart.addEventListener("blur", () => cart.removeAttribute("tabindex"), { once: true });
    return cart;
  });
  return ({ target }: FocusEvent) => {
    const line = (target as Element).closest<HTMLElement>("[data-slot=cart-line]");
    if (line) place.current = all().indexOf(line);
  };
}

/** One line for a function in a CartList. Spread its props on the parts of a CartLine. */
export interface CartListLine {
  /** How many show now, also before that is saved. 0 once it is taken out. */
  quantity: number;
  /** Whether a change is being saved. */
  pending: boolean;
  /** Whether the last change wasn't saved. */
  failed: boolean;
  /** What to say then. */
  message: string | undefined;
  setQuantity: (quantity: number) => void;
  remove: () => void;
  restore: () => void;
  lineProps: Omit<CartLineProps, "children"> & RefAttributes<HTMLElement>;
  quantityProps: CartLineQuantityProps;
  priceProps: CartLinePriceProps;
  removeProps: CartLineRemoveProps;
}

/** The stepper's own sentence for each press. The cart says it with the total, once. */
const silent = () => "";

function useCartLine(keeper: Keeper, item: CartItem, isIn: boolean, name: string): CartListLine {
  const { words, density, currency, added, isOpen, report, release, tellFailure } = keeper;
  const { id } = item;
  const saved = isIn ? item.quantity : 0;
  /** What the shop has of it, by its last answer. */
  const shop = useRef(saved);
  useIsomorphicLayoutEffect(() => {
    shop.current = saved;
  }, [saved]);

  const { value, set, pending, error } = useOptimisticValue<number>({
    value: saved,
    delay: keeper.saveDelay,
    onCommit(next) {
      const took = (answer: CartAnswer) => {
        shop.current = answer?.value ?? next;
        return answer;
      };
      const answer =
        next <= 0
          ? keeper.remove(id)
          : shop.current > 0
            ? keeper.change(id, next)
            : keeper.restore(withQuantity(item, next));
      return answer && "then" in answer ? answer.then(took) : took(answer);
    },
  });
  const quantity = Math.max(value, 0);
  const isOut = quantity === 0;

  /** The last quantity that was asked for here, to tell a change from elsewhere by. */
  const asked = useRef(quantity);
  const before = useRef(item.quantity);
  const setQuantity = useStableCallback((next: number) => {
    if (!(next >= 0) || next === quantity) return;
    if (next === 0) {
      before.current = quantity;
      keeper.keep(withQuantity(item, quantity));
    }
    keeper.tell(next === 0 || isOut ? undefined : { id, name, quantity: next });
    asked.current = next;
    set(next);
  });
  const remove = useCallback(() => setQuantity(0), [setQuantity]);
  const restore = useStableCallback(() => setQuantity(before.current));

  const isDraft = pending || quantity !== saved;
  useIsomorphicLayoutEffect(() => {
    report(id, isDraft ? { quantity, pending } : null);
  }, [report, id, isDraft, quantity, pending]);
  useEffect(() => () => report(id, null), [report, id]);
  useEffect(() => {
    if (isIn && !isOut) release(id);
  }, [release, id, isIn, isOut]);

  const hasFailed = useStableCallback(() => {
    // What stays removed says so by itself.
    if (isOut) keeper.tell();
    else tellFailure(name);
  });
  const failed = error !== null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a second failure is another error.
  useEffect(() => {
    if (failed) hasFailed();
  }, [error, failed, hasFailed]);

  const root = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const mark = useStableCallback(() => {
    const tint = "color-mix(in oklab, var(--primary) 14%, transparent)";
    // Beyond its own box at both sides, or the colour would end at the letters.
    const lit = {
      backgroundColor: tint,
      boxShadow: `-0.5rem 0 ${tint}, 0.5rem 0 ${tint}`,
    };
    const plain = {
      backgroundColor: "transparent",
      boxShadow: "-0.5rem 0 transparent, 0.5rem 0 transparent",
    };
    root.current?.animate?.(reducedMotion ? [lit, lit] : [lit, { ...lit, offset: 0.4 }, plain], {
      duration: 1600,
      easing: "ease-out",
    });
  });
  const price = String(item.price);
  const seen = useRef<{ quantity: number; price: string } | null>(null);
  useEffect(() => {
    const last = seen.current;
    seen.current = { quantity, price };
    const isNew = last === null && (isOpen.current || added === id);
    const isOther =
      last !== null &&
      (last.price !== price || (last.quantity !== quantity && asked.current !== quantity));
    asked.current = quantity;
    if ((isNew || isOther) && quantity > 0) mark();
  }, [quantity, price, isOpen, added, id, mark]);

  const { notRestored } = words;
  const lineWords = words.line;
  const { min, max, step, unit, was } = item;
  return {
    quantity,
    pending,
    failed,
    message: failed ? (isOut ? notRestored(name) : words.notSaved) : undefined,
    setQuantity,
    remove,
    restore,
    lineProps: {
      ref: root,
      name,
      quantity,
      density,
      status: isOut
        ? "removed"
        : item.unavailable
          ? "unavailable"
          : pending
            ? "pending"
            : "default",
      onRestore: keeper.canRestore ? restore : undefined,
      labels: failed && isOut ? { ...lineWords, removed: notRestored } : lineWords,
    },
    quantityProps: {
      // One less than the least takes it out, and typing 0 does. Undo takes its place.
      min: min ?? (keeper.canRemove ? 0 : undefined),
      max,
      step,
      unit,
      pending,
      readOnly: !keeper.canChange,
      onValueChange(next, { event }) {
        // Held down, the minus stops at the least: only a press of its own takes the goods out.
        if (next <= 0 && event.type === "pointerdown") return;
        // The focus goes to Undo at once, and the rest of this Enter would press that.
        if (next <= 0 && event.type === "keydown") event.preventDefault();
        setQuantity(next);
      },
      labels: { ...words.quantity, changed: silent },
    },
    priceProps: {
      value: lineTotal(item, quantity, currency),
      // What is weighed has a price for a kilogram, and not for each.
      each: unit === undefined ? item.price : undefined,
      was: was == null ? was : multiplyMoney(was, quantity, currency ?? "EUR"),
    },
    removeProps: { onRemove: remove },
  };
}

type DrawLine = (item: CartItem, line: CartListLine) => ReactNode;

/** The usual line. */
function UsualLine({ item, line, children }: UsualLineProps) {
  const { hasPictures } = useContext(KeeperContext) ?? {};
  const options = Object.entries(item.options ?? {});
  return (
    <CartLine {...line.lineProps}>
      {hasPictures &&
        (isValidElement(item.image) ? (
          <CartLineImage>{item.image}</CartLineImage>
        ) : (
          <CartLineImage src={(item.image as string | null | undefined) || undefined} />
        ))}
      <CartLineTitle
        // biome-ignore lint/a11y/useAnchorContent: the title puts its words into it.
        render={item.href === undefined ? undefined : <a href={item.href} />}
      >
        {item.name}
      </CartLineTitle>
      {options.length > 0 && (
        <CartLineOptions>
          {options.map(([label, value]) => (
            <CartLineOption key={label} label={label} value={value} />
          ))}
        </CartLineOptions>
      )}
      {isThere(item.note) && <CartLineNote tone={item.noteTone}>{item.note}</CartLineNote>}
      {line.message && <CartLineNote tone="error">{line.message}</CartLineNote>}
      <CartLineQuantity {...line.quantityProps} />
      <CartLinePrice {...line.priceProps} />
      {children}
    </CartLine>
  );
}

interface UsualLineProps {
  item: CartItem;
  line: CartListLine;
  /** Its CartLineActions. */
  children?: ReactNode | undefined;
}

const drawUsual: DrawLine = (item, line) => (
  <UsualLine item={item} line={line}>
    <UsualActions item={item} line={line} />
  </UsualLine>
);

function UsualActions({ item, line }: UsualLineProps) {
  const { canRemove, itemActions } = useContext(KeeperContext) ?? {};
  const more = itemActions?.(item);
  if (!canRemove && !isThere(more)) return null;
  return (
    <CartLineActions>
      {canRemove && <CartLineRemove {...line.removeProps} />}
      {more}
    </CartLineActions>
  );
}

interface CartRowProps {
  item: CartItem;
  isIn: boolean;
  name: string;
  draw: DrawLine;
}

const CartRow = memo(
  function CartRow({ item, isIn, name, draw }: CartRowProps) {
    const keeper = useContext(KeeperContext);
    if (!keeper) throw new Error("Glowyx UI: a line must be inside a Cart.");
    const line = useCartLine(keeper, item, isIn, name);
    const drawn = draw(item, line);
    return <>{drawn === undefined ? drawUsual(item, line) : drawn}</>;
  },
  // A page may write its items anew at each render, and most of them say what they said before.
  (a, b) =>
    a.isIn === b.isIn && a.name === b.name && a.draw === b.draw && isSameItem(a.item, b.item),
);

function Rows({ lines, draw = drawUsual }: { lines: readonly CartEntry[]; draw?: DrawLine }) {
  const names = controlNames(lines);
  return (
    <>
      {lines.map(({ item, isIn }) => (
        <CartRow
          key={item.id}
          item={item}
          isIn={isIn}
          name={names.get(item.id) ?? item.name}
          draw={draw}
        />
      ))}
    </>
  );
}

export interface CartOwnProps<Item extends CartItem = CartItem>
  extends Pick<MoneySettings, "currency" | "locale"> {
  /** What is in it, as your shop knows it. Leave it undefined until you know: `[]` is an empty cart. */
  items: readonly Item[] | null | undefined;
  /**
   * Saves a new quantity. It shows at once. Return a promise, and the line goes back and says so when that
   * is rejected. Resolve with `{ value: 2 }` when your shop takes another quantity.
   */
  onQuantityChange?: ((id: string, quantity: number) => Saving) | undefined;
  /** Takes a line out, in the same way. */
  onRemove?: ((id: string) => Saving) | undefined;
  /** Puts a line back that was taken out here: the whole item, with its last quantity and the same id. */
  onRestore?: ((item: Item) => Saving) | undefined;
  /**
   * `"loading"` for the first load, `"updating"` while your shop works out new amounts, `"error"` when it
   * couldn't be loaded. Default `"ready"`.
   */
  status?: "ready" | "loading" | "updating" | "error" | undefined;
  /** Adds a button to a cart that couldn't be loaded. */
  onRetry?: (() => void) | undefined;
  /**
   * What your shop asks for all of it, where that isn't the sum of the lines, as with a discount. Until it
   * has a new one for a change, the change is added to it.
   */
  total?: MoneyAmount | null | undefined;
  /**
   * `"page"` has the total beside the lines where there is room. `"panel"` is for a Drawer or a Popover: the
   * lines scroll between head and foot. Default `"page"`.
   */
  layout?: Layout | undefined;
  /** Pictures of 88 or 56px, and the room around them. Default `"comfortable"`. */
  density?: Density | undefined;
  /** Which heading the title is. Those of groups and of an empty cart are one below. Default `2`. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | undefined;
  /** Waits so many milliseconds for further presses, and saves only the last. Default `0`. */
  saveDelay?: number | undefined;
  /** The id of what has just been put in. It is marked for a moment as the cart opens. */
  added?: string | undefined;
  /**
   * More buttons beside Remove, such as "Save for later". Keep the function outside of your component when
   * the list is long.
   */
  itemActions?: ((item: Item) => ReactNode) | undefined;
  /** What stands below the total: the way to pay. For a cart without children. */
  actions?: ReactNode | undefined;
  /** What people can do when it is empty, such as a link to what is new. For a cart without children. */
  empty?: ReactNode | undefined;
  /** The words, for another language. */
  labels?: Partial<CartLabels> | undefined;
}

export type CartProps<Item extends CartItem = CartItem> = CartOwnProps<Item> &
  Omit<PartProps<"section">, keyof CartOwnProps>;

/** The parts among the children, by where they stand. The rest is the list. */
function sortOut(children: ReactNode) {
  const found = {
    head: [] as ReactNode[],
    status: [] as ReactNode[],
    list: [] as ReactNode[],
    empty: [] as ReactNode[],
    foot: [] as ReactNode[],
    saved: [] as ReactNode[],
  };
  const places = new Map<unknown, ReactNode[]>([
    [CartHeader, found.head],
    [CartStatus, found.status],
    [CartEmpty, found.empty],
    [CartFooter, found.foot],
    [CartSaved, found.saved],
  ]);
  const look = (nodes: ReactNode, within: string) => {
    for (const [index, child] of Children.toArray(nodes).entries()) {
      const node = unwrapElement(child);
      const element = isValidElement<{ children?: ReactNode }>(node) ? node : undefined;
      const type = element && typeOf(element);
      // By its place in what the page wrote. One that comes or goes before the list would else have all
      // lines drawn anew, without what isn't saved yet and without the focus.
      const own = isValidElement(child) ? child.key : null;
      const key = `${within}${own ?? index}`;
      if (type === Fragment) look(element?.props.children, `${key}-`);
      else (places.get(type) ?? found.list).push(<Fragment key={key}>{child}</Fragment>);
    }
  };
  look(children, "");
  return found;
}

interface PanelBodyProps {
  /** Its name, for when it has to be scrolled with the keys. Undefined while there is nothing to see. */
  label: string | undefined;
  children: ReactNode;
  className: string;
}

/** The part of a panel that scrolls. */
function PanelBody({ label, children, className }: PanelBodyProps) {
  const {
    ref,
    bodyProps: { tabIndex, role, ...more },
  } = useOverlayBody<HTMLDivElement>();
  return (
    <div
      ref={ref as RefObject<HTMLDivElement>}
      data-slot="cart-body"
      {...more}
      {...(label !== undefined && tabIndex === 0 && { tabIndex, role, "aria-label": label })}
      className={cn(
        frame.body,
        // Large text on a small phone: the title and the way to pay would leave no room for the goods.
        // All of the window scrolls then.
        "min-h-20",
        label === undefined && "overflow-hidden",
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * A shopping cart. `items` is the truth and stays yours: a change shows at once, is saved by your handlers,
 * and goes back in its line when that fails. What is taken out leaves a line with Undo in its place until
 * the cart closes.
 */
export const Cart = forwardRef<HTMLElement, CartProps>(function Cart(
  {
    items,
    onQuantityChange,
    onRemove,
    onRestore,
    status = "ready",
    onRetry,
    total,
    layout = "page",
    density = "comfortable",
    headingLevel = 2,
    saveDelay = 0,
    added,
    itemActions,
    actions,
    empty,
    currency: ownCurrency,
    locale: ownLocale,
    labels,
    children,
    ...props
  },
  forwardedRef,
) {
  const words = useMemo(() => ({ ...defaultLabels, ...labels }), [labels]);
  const { currency, format } = useMoney({ currency: ownCurrency, locale: ownLocale }, "Cart");
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef);
  const { announce, region } = useAnnounce({ delay: 100 });

  /** What was changed here and hasn't been said yet. */
  const news = useRef<{
    changes: Map<string, { name: string; quantity: number }>;
    failed?: string | undefined;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** What the cart holds, and what of it has been said. */
  const latest = useRef<Holding>({ figures: null, sum: noSum });
  const known = useRef<string | null | undefined>(undefined);
  const speak = useStableCallback(() => {
    const last = news.current;
    news.current = null;
    const { figures, sum } = latest.current;
    known.current = figures;
    const amount = sum.total === null ? "" : format(sum.total);
    announce(
      !last
        ? words.saidElsewhere(sum.count, amount)
        : last.failed !== undefined
          ? words.saidFailure(last.failed, amount)
          : words.saidChange([...last.changes.values()], amount),
    );
  });
  const speakSoon = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(speak, PAUSE);
  }, [speak]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const tell = useCallback<Keeper["tell"]>(
    (change) => {
      news.current ??= { changes: new Map() };
      if (change) news.current.changes.set(change.id, change);
      speakSoon();
    },
    [speakSoon],
  );
  const tellFailure = useCallback(
    (name: string) => {
      news.current = { changes: new Map(), failed: name };
      speakSoon();
    },
    [speakSoon],
  );

  const { lines, drafts, keeper, markOpen } = useLines(items ?? noItems, {
    words,
    density,
    currency,
    saveDelay,
    added,
    itemActions,
    tell,
    tellFailure,
    onQuantityChange,
    onRemove,
    onRestore,
  });
  const sum = useMemo(
    () => cartSum(lines, drafts, currency, total),
    [lines, drafts, currency, total],
  );
  const has = lines.length > 0;
  const isFailed = status === "error";
  const isLoading = !has && !isFailed && (status === "loading" || items == null);
  const isEmpty = !has && !isFailed && !isLoading;
  const isSaving = [...drafts.values()].some((draft) => draft.pending);
  const isBusy = has && (isSaving || status === "loading" || status === "updating");
  const count = isLoading || (isFailed && !has) ? undefined : sum.count;

  // By the amounts and not by how they are written, which changes once the visitor's language is known.
  const figures = count === undefined ? null : `${count} ${sum.total}`;
  useIsomorphicLayoutEffect(() => {
    latest.current = { figures, sum };
  }, [figures, sum]);
  const hear = useStableCallback(() => {
    const last = known.current;
    known.current = figures;
    if (last === undefined || figures === last || figures === null) return;
    // It has just been loaded. Else what is changed here is said with its own words.
    if (last === null) announce(words.region(count));
    else if (!news.current) speakSoon();
  });
  useEffect(() => {
    hear();
    if (figures !== null) markOpen();
  }, [figures, hear, markOpen]);

  const onFocus = useLineFocus(root, lines);
  const context = useMemo(
    (): CartContextValue => ({
      keeper,
      words,
      layout,
      density,
      headingLevel,
      lines,
      sum,
      isLoading,
      isFailed,
      isEmpty,
      isBusy,
      onRetry,
    }),
    [
      keeper,
      words,
      layout,
      density,
      headingLevel,
      lines,
      sum,
      isLoading,
      isFailed,
      isEmpty,
      isBusy,
      onRetry,
    ],
  );

  const parts = sortOut(
    children ?? (
      <>
        <CartHeader />
        <CartList />
        <CartEmpty>{empty}</CartEmpty>
        <CartFooter>{actions}</CartFooter>
      </>
    ),
  );
  const isPanel = layout === "panel";
  const content = (
    <>
      {parts.status.length > 0 ? parts.status : <CartStatus />}
      {isLoading ? (
        <Placeholder label={words.loading} density={density} />
      ) : has ? (
        parts.list
      ) : parts.empty.length > 0 ? (
        parts.empty
      ) : (
        <CartEmpty />
      )}
      {isPanel && parts.saved}
      {region}
    </>
  );
  // The announcer needs a box of its own to be hidden in.
  const bodyClasses = "relative min-w-0";
  const hasSide = parts.foot.length > 0 && !isEmpty && !(isFailed && !has);
  const inside = (
    <MoneyProvider currency={ownCurrency} locale={ownLocale}>
      <KeeperContext.Provider value={keeper}>
        <CartContext.Provider value={context}>
          {isPanel ? (
            <>
              {parts.head}
              <PanelBody
                label={isLoading ? undefined : words.region(count)}
                className={bodyClasses}
              >
                {content}
              </PanelBody>
              {parts.foot}
            </>
          ) : (
            <div
              data-slot="cart-page"
              className={cn(
                "flex min-w-0 flex-col",
                hasSide &&
                  "@3xl/cart:grid @3xl/cart:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)] @3xl/cart:grid-rows-[auto_auto_1fr] @3xl/cart:gap-x-10",
              )}
            >
              {parts.head}
              <div data-slot="cart-body" className={cn(bodyClasses, "@3xl/cart:col-start-1")}>
                {content}
              </div>
              {parts.foot}
              {parts.saved}
            </div>
          )}
        </CartContext.Provider>
      </KeeperContext.Provider>
    </MoneyProvider>
  );

  return usePart(
    "section",
    "cart",
    cn(
      "relative w-full min-w-0 text-foreground focus-visible:outline-hidden",
      isPanel
        ? "flex max-h-full min-h-0 flex-auto flex-col"
        : // A container has no width of its own: without this one, it is 0 wide in a parent that shrinks to fit.
          "@container/cart [contain-intrinsic-inline-size:min(16rem,75vw)]",
      isPanel && density === "compact" && "[--glowyx-overlay-pad:1rem]",
    ),
    { ...props, children: inside },
    ref as ForwardedRef<HTMLElement>,
    {
      "aria-label": words.region(count),
      // Not while something is saved: a screen reader would hold back what is said about it.
      "aria-busy": isLoading || undefined,
      "data-layout": layout,
      "data-status": status,
      onFocus,
    },
  );
}) as {
  <Item extends CartItem = CartItem>(
    props: CartProps<Item> & RefAttributes<HTMLElement>,
  ): ReactElement;
  displayName?: string | undefined;
};

/** Three lines as high as those that will come. */
function Placeholder({ label, density }: { label: string; density: Density }) {
  const isCompact = density === "compact";
  return (
    <>
      <span data-slot="cart-loading" className="sr-only">
        {label}
      </span>
      <div data-slot="cart-placeholder" aria-hidden="true">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            data-slot="cart-placeholder-line"
            className={cn(
              "flex min-w-0 gap-3 border-border not-first:border-t",
              isCompact ? "py-3" : "py-4",
            )}
          >
            <Skeleton className={cn("shrink-0", isCompact ? "size-14" : "size-[4.5rem]")} />
            <div data-slot="cart-placeholder-text" className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className={cn("mt-1 w-28 rounded-full", isCompact ? "h-8" : "h-10")} />
            </div>
            <Skeleton className="h-4 w-14 shrink-0" />
          </div>
        ))}
      </div>
    </>
  );
}

export type CartHeaderProps = PartProps<"div">;

/** The head: a CartTitle, or what you put in it. */
export const CartHeader = forwardRef<HTMLElement, CartHeaderProps>(function CartHeader(
  { children, ...props },
  ref,
) {
  const { layout } = useCart("CartHeader");
  const { framed, closeButton } = useContext(WindowLayoutContext);
  return usePart(
    "div",
    "cart-header",
    cn(
      "flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2",
      layout === "panel"
        ? // Clear of the window's own close button.
          [frame.head, framed && closeButton && "pe-16 max-sm:pe-14"]
        : "pb-4 @3xl/cart:col-span-full",
    ),
    { ...props, children: children ?? <CartTitle /> },
    ref,
  );
});

export type CartTitleProps = PartProps<"h2">;

/**
 * The heading, with how many things there are. `render={<DrawerTitle />}` makes it the name of a drawer.
 * Children take the place of the word "Cart".
 */
export const CartTitle = forwardRef<HTMLHeadingElement, CartTitleProps>(function CartTitle(
  { children, ...props },
  ref,
) {
  const { words, headingLevel, layout, density, sum, isLoading, isFailed, isEmpty, lines } =
    useCart("CartTitle");
  const isKnown = !isLoading && !isEmpty && !(isFailed && lines.length === 0);
  return usePart(
    `h${headingLevel}` as "h2",
    "cart-title",
    cn(
      "m-0 min-w-0 rounded-sm font-semibold text-foreground tracking-tight wrap-anywhere focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring",
      layout === "page"
        ? "text-2xl leading-8"
        : density === "compact"
          ? "text-base leading-6"
          : "text-lg leading-snug",
    ),
    {
      ...props,
      children: (
        <>
          {/* The room between them is the title's, so that a count in a line of its own begins where that does. */}
          <span data-slot="cart-title-text" className={cn(isKnown && "me-1")}>
            {children ?? words.title}
          </span>
          {isKnown && (
            <>
              {" "}
              <span
                data-slot="cart-count"
                className="inline-block font-normal text-muted-foreground text-sm tracking-normal"
              >
                <bdi>{words.count(sum.count)}</bdi>
              </span>
            </>
          )}
        </>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
  );
});

export interface CartListOwnProps<Item extends CartItem = CartItem> {
  /** Which of the items it lists. Default: those of its CartGroup, else all. */
  filter?: ((item: Item) => boolean) | undefined;
  /**
   * Draws a line in your own way, or returns undefined for the usual one. The second argument has the props
   * for the parts of a CartLine, with all that the cart does. Keep the function outside of your component
   * when the list is long.
   */
  children?: ((item: Item, line: CartListLine) => ReactNode) | undefined;
}

export type CartListProps<Item extends CartItem = CartItem> = CartListOwnProps<Item> &
  Omit<PartProps<"ul">, "children">;

/** The lines. Without a function as its child it draws the usual ones. */
export const CartList = forwardRef<HTMLUListElement, CartListProps>(function CartList(
  { filter, children, ...props },
  ref,
) {
  const { lines } = useCart("CartList");
  const inGroup = useContext(GroupContext);
  const isShown = filter ?? inGroup;
  const shown = isShown ? lines.filter(({ item }) => isShown(item)) : lines;
  const list = usePart(
    "ul",
    "cart-list",
    "m-0 min-w-0 list-none p-0",
    { ...props, children: <Rows lines={shown} {...(children && { draw: children })} /> },
    ref as ForwardedRef<HTMLElement>,
  );
  return shown.length > 0 ? list : null;
}) as {
  <Item extends CartItem = CartItem>(
    props: CartListProps<Item> & RefAttributes<HTMLUListElement>,
  ): ReactElement | null;
  displayName?: string | undefined;
};

export interface CartGroupOwnProps<Item extends CartItem = CartItem> {
  /** Its heading: a seller, or a delivery. */
  label: ReactNode;
  /** A line below it, such as "Arrives Friday". */
  description?: ReactNode | undefined;
  /** Which of the items belong to it. A group without any isn't drawn. */
  filter: (item: Item) => boolean;
  /** Default: a CartList with its items. */
  children?: ReactNode | undefined;
}

export type CartGroupProps<Item extends CartItem = CartItem> = CartGroupOwnProps<Item> &
  Omit<PartProps<"div">, "children">;

/** Goods that belong together, by who sells them or how they are sent. */
export const CartGroup = forwardRef<HTMLDivElement, CartGroupProps>(function CartGroup(
  { label, description, filter, children, ...props },
  ref,
) {
  const { lines, headingLevel } = useCart("CartGroup");
  const id = useId();
  const Heading = `h${headingLevel + 1}` as "h3";
  const group = usePart(
    "div",
    "cart-group",
    "min-w-0 not-first:pt-8",
    {
      ...props,
      children: (
        <GroupContext.Provider value={filter}>
          <div data-slot="cart-group-header" className="border-border border-b pb-3">
            <Heading
              id={id}
              data-slot="cart-group-label"
              className="m-0 font-semibold text-sm leading-5 wrap-anywhere"
            >
              {label}
            </Heading>
            {isThere(description) && (
              <div
                data-slot="cart-group-description"
                className="text-[0.8125rem] text-muted-foreground leading-5 wrap-anywhere"
                suppressHydrationWarning
              >
                {description}
              </div>
            )}
          </div>
          {children ?? <CartList />}
        </GroupContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { role: "group", "aria-labelledby": id },
  );
  return lines.some(({ item }) => filter(item)) ? group : null;
}) as {
  <Item extends CartItem = CartItem>(
    props: CartGroupProps<Item> & RefAttributes<HTMLDivElement>,
  ): ReactElement | null;
  displayName?: string | undefined;
};

export interface CartSavedOwnProps<Item extends CartItem = CartItem> {
  /** What is kept for later. It isn't counted, and isn't in the total. */
  items: readonly Item[];
  /** Puts it into the cart again. While a promise runs, its button shows that. */
  onMoveToCart?: ((id: string) => unknown) | undefined;
  /** Takes it out. It leaves a line with Undo. */
  onRemove?: ((id: string) => Saving) | undefined;
  /** Puts a line back that was taken out here. */
  onRestore?: ((item: Item) => Saving) | undefined;
}

export type CartSavedProps<Item extends CartItem = CartItem> = CartSavedOwnProps<Item> &
  Omit<PartProps<"div">, "children">;

interface MoveValue {
  move: ((id: string) => unknown) | undefined;
}
const MoveContext = createContext<MoveValue>({ move: undefined });

const drawSaved: DrawLine = (item, line) => <SavedLine item={item} line={line} />;

function SavedLine({ item, line }: UsualLineProps) {
  const { words, canRemove } = useContext(KeeperContext) as Keeper;
  const { move } = useContext(MoveContext);
  const { run, pending, error } = useAsyncAction(async () => {
    await move?.(item.id);
  });
  const { name } = line.lineProps;
  const message = error === null ? line.message : words.notSaved;
  return (
    <UsualLine item={item} line={{ ...line, message }}>
      <CartLineActions>
        {move && (
          <Button
            size="sm"
            variant="outline"
            loading={pending}
            aria-label={words.moveToCartName(name)}
            // Its frame begins where the text does, and not its words.
            className="ms-2.5 me-1 h-auto min-h-8 min-w-0 shrink whitespace-normal py-1"
            onClick={() => run()}
          >
            {words.moveToCart}
          </Button>
        )}
        {canRemove && <CartLineRemove {...line.removeProps} />}
      </CartLineActions>
    </UsualLine>
  );
}

/** What is kept for later, below the cart. Without anything it isn't drawn. */
export const CartSaved = forwardRef<HTMLDivElement, CartSavedProps>(function CartSaved(
  { items, onMoveToCart, onRemove, onRestore, ...props },
  forwardedRef,
) {
  const { words, headingLevel, keeper: cart, layout } = useCart("CartSaved");
  const root = useRef<HTMLElement>(null);
  const ref = useMergedRefs<HTMLElement>(root, forwardedRef as ForwardedRef<HTMLElement>);
  const { lines, keeper, markOpen } = useLines(items, {
    ...cart,
    itemActions: undefined,
    onRemove,
    onRestore,
    tell: silent,
  });
  useEffect(markOpen, [markOpen]);
  const onFocus = useLineFocus(root, lines);
  const move = useStableCallback(onMoveToCart);
  const canMove = onMoveToCart !== undefined;
  const moving = useMemo(() => ({ move: canMove ? move : undefined }), [canMove, move]);
  const id = useId();
  const Heading = `h${headingLevel + 1}` as "h3";
  const saved = usePart(
    "div",
    "cart-saved",
    cn("min-w-0 pt-8", layout === "page" && "@3xl/cart:col-start-1"),
    {
      ...props,
      children: (
        <KeeperContext.Provider value={keeper}>
          <MoveContext.Provider value={moving}>
            <Heading
              id={id}
              data-slot="cart-saved-title"
              className="m-0 border-border border-b pb-3 font-semibold text-base leading-6 wrap-anywhere"
            >
              {words.saved}
            </Heading>
            <ul data-slot="cart-saved-list" className="m-0 min-w-0 list-none p-0">
              <Rows lines={lines} draw={drawSaved} />
            </ul>
          </MoveContext.Provider>
        </KeeperContext.Provider>
      ),
    },
    ref as ForwardedRef<HTMLElement>,
    { role: "group", "aria-labelledby": id, onFocus },
  );
  return lines.length > 0 ? saved : null;
}) as {
  <Item extends CartItem = CartItem>(
    props: CartSavedProps<Item> & RefAttributes<HTMLDivElement>,
  ): ReactElement | null;
  displayName?: string | undefined;
};

export type CartEmptyProps = EmptyStateProps;

/** What stands in an empty cart. Children are its buttons: tell people where to go on. */
export const CartEmpty = forwardRef<HTMLElement, CartEmptyProps>(function CartEmpty(
  { children, ...props },
  ref,
) {
  const { isEmpty, words, density, headingLevel } = useCart("CartEmpty");
  if (!isEmpty) return null;
  const Heading = `h${headingLevel + 1}` as "h3";
  return (
    <EmptyState ref={ref} size={density === "compact" ? "sm" : "md"} {...props}>
      <EmptyStateMedia>
        <ShoppingBagIcon />
      </EmptyStateMedia>
      <EmptyStateTitle render={<Heading />}>{words.empty}</EmptyStateTitle>
      <EmptyStateDescription>{words.emptyHint}</EmptyStateDescription>
      {isThere(children) && <EmptyStateActions>{children}</EmptyStateActions>}
    </EmptyState>
  );
});

export interface CartStatusOwnProps {
  /** Default `"info"`. */
  tone?: InlineMessageProps["tone"] | undefined;
  /** What is to be said about the whole cart, such as "One price has changed since your last visit." */
  children?: ReactNode | undefined;
}

export type CartStatusProps = CartStatusOwnProps & Omit<PartProps<"div">, "children">;

/**
 * A line above the list about the whole cart, seen and read out: your own words, or that it couldn't be
 * loaded. A cart has one without your doing.
 */
export const CartStatus = forwardRef<HTMLElement, CartStatusProps>(function CartStatus(
  { tone = "info", children, ...props },
  ref,
) {
  const { isFailed, words, onRetry, lines } = useCart("CartStatus");
  const isShown = isFailed || isThere(children);
  return usePart(
    "div",
    "cart-status",
    cn(
      isShown &&
        (isFailed && lines.length === 0
          ? "flex min-h-48 flex-col items-center justify-center gap-3 p-6 text-center"
          : "mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-md bg-muted px-3 py-2 forced-colors:border"),
    ),
    {
      ...props,
      children: (
        <>
          <InlineMessage
            live="polite"
            tone={isFailed ? "error" : tone}
            toneLabel={
              isFailed ? words.line.error : tone === "warning" ? words.line.warning : undefined
            }
          >
            {isFailed ? words.failed : isShown && children}
          </InlineMessage>
          {isFailed && onRetry && (
            <Button size="sm" variant="outline" onClick={onRetry}>
              {words.retry}
            </Button>
          )}
        </>
      ),
    },
    ref,
  );
});

/** What a function in CartFooter gets. */
export interface CartAmounts {
  /** Pieces, not lines. */
  count: number;
  /** All lines together, or null while a price is missing. */
  goods: MoneyAmount | null;
  /** The cart's `total`, or the goods. */
  total: MoneyAmount | null;
  /** While a change is being saved, or the shop works out new amounts. */
  busy: boolean;
}

export interface CartFooterOwnProps {
  /** A sentence below the total, such as "Delivery is added at the checkout.". */
  note?: ReactNode | undefined;
  /** What stands below the total: the way to pay. A function draws all of the foot by itself. */
  children?: ReactNode | ((amounts: CartAmounts) => ReactNode) | undefined;
}

export type CartFooterProps = CartFooterOwnProps & Omit<PartProps<"div">, "children">;

/** The foot: the total, and the way to pay. In an empty cart it isn't drawn. */
export const CartFooter = forwardRef<HTMLElement, CartFooterProps>(function CartFooter(
  { note, children, ...props },
  ref,
) {
  const { sum, words, layout, density, lines, isLoading, isBusy } = useCart("CartFooter");
  const stepsBack = useSteadyPending(isBusy);
  const summary = (
    <>
      {isLoading ? (
        <div
          data-slot="cart-total-placeholder"
          aria-hidden="true"
          className="flex h-7 items-center justify-between"
        >
          <Skeleton className="h-4 w-12" />
          <Skeleton className="h-5 w-20" />
        </div>
      ) : (
        sum.total !== null && (
          <OrderSummaryTotal
            data-slot="cart-total"
            label={words.total}
            value={sum.total}
            className={cn(stepsBack && "[&_[data-slot=price]]:text-muted-foreground")}
          />
        )
      )}
      {isThere(note) && <OrderSummaryNote className="-mt-2">{note}</OrderSummaryNote>}
    </>
  );
  const foot = usePart(
    "div",
    "cart-footer",
    layout === "page"
      ? cn(
          cardClasses,
          "mt-6 gap-4 p-5 [--glowyx-cart-line-surface:var(--card)]",
          "@3xl/cart:sticky @3xl/cart:top-[calc(var(--glowyx-sticky-top,var(--glowyx-inset-top,0px))+1.5rem)] @3xl/cart:col-start-2 @3xl/cart:row-span-2 @3xl/cart:row-start-2 @3xl/cart:mt-0 @3xl/cart:self-start",
        )
      : cn(
          frame.foot,
          "flex min-w-0 flex-col gap-4 pb-[max(var(--glowyx-overlay-pad,var(--glowyx-pad-dialog,1.5rem)),env(safe-area-inset-bottom))] max-sm:pb-[max(1rem,env(safe-area-inset-bottom))]",
          // A shadow on the lines that run under it, and nowhere else.
          "relative transition-shadow duration-150 [clip-path:inset(-1.5rem_0_0)] motion-reduce:transition-none [[data-more-below]+&]:shadow-[0_-0.5rem_1rem_-0.5rem_--theme(--color-foreground/16%)]",
          density === "compact" && "gap-3",
        ),
    {
      ...props,
      children:
        typeof children === "function" ? (
          children({ ...sum, busy: isBusy })
        ) : (
          <>
            {summary}
            {isThere(children) && (
              <div data-slot="cart-actions" className="flex min-w-0 flex-col gap-2 [&>*]:w-full">
                {children}
              </div>
            )}
          </>
        ),
    },
    ref,
    { "aria-busy": isBusy || undefined },
  );
  return lines.length > 0 || isLoading ? foot : null;
});
