"use client";

import {
  ActivityFeed,
  Button,
  confirm,
  DescriptionList,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
  IconButton,
  LocalTime,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  ShortcutKeys,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  useHotkey,
  usePrint,
} from "glowyx-ui";
import { CirclePause, Ellipsis, PackageX } from "lucide-react";
import dynamic from "next/dynamic";
import { Suspense, useEffect, useRef, useState } from "react";
import { customerHref, orderHref, pages } from "@/content/site";
import { act, undoOne } from "@/lib/act";
import { holdReasons, isHere, states } from "@/lib/orders";
import { cancelOrders, getOrder, holdOrders, type OrderDetail, stepOrders } from "@/lib/server";
import type { Change, HoldReason, Order } from "@/lib/types";
import { prepare, useAnswer } from "@/lib/use-answer";
import { useGo } from "@/lib/use-go";
import { useMe } from "@/lib/use-me";
import { useSearchText } from "@/lib/use-search-text";
import { useSettings } from "@/lib/use-settings";
import { END, FIRST, listOf, markDone, readOrders, useWalk } from "@/lib/walk";
import { Failure } from "./failure";
import { Money, numberText } from "./money";
import { DueText, OrderStatus } from "./order-parts";
import { gutter } from "./page-top";
import { nextOf, WalkBar, WalkEnd } from "./walk-bar";

const EditOrder = dynamic(() => import("./edit-order").then((file) => file.EditOrder));

const keyOf = (id: string) => `order:${id}`;

export function OrderPage() {
  return (
    <Suspense fallback={<OrderAt id={null} list={null} />}>
      <OrderHere />
    </Suspense>
  );
}

function OrderHere() {
  const [search] = useSearchText();
  const params = new URLSearchParams(search);
  const id = params.get("id") ?? "";
  params.delete("id");
  // Read and written again, so that what isn't a list's isn't taken for one.
  const list = params.size > 0 ? listOf(readOrders(params.toString())) : null;
  return <OrderAt id={id} list={list} />;
}

function OrderAt({ id, list }: { id: string | null; list: string | null }) {
  const go = useGo();
  const me = useMe();
  const { letters, goOn } = useSettings();
  const walk = useWalk(list);
  const isEnd = id === END;
  const isNumber = id !== null && !isEnd && !(id === FIRST && list);
  const answer = useAnswer(isNumber ? keyOf(id) : null, (signal) => getOrder(id ?? "", signal));
  const [editing, setEditing] = useState<boolean>();
  const [holding, setHolding] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const { print } = usePrint(sheet, { title: `Order ${id}`, page: "A4", margin: "14mm" });

  const order = answer.data?.order;
  const { step } = order ? states[order.state] : {};
  const mayChange = me.may("orders:change");
  const at = walk && id !== null ? walk.ids.indexOf(id) : -1;
  const next = walk?.ids[at + 1];
  const previous = at > 0 ? walk?.ids[at - 1] : undefined;
  const open = (to: string) => go(orderHref(to, list ?? ""));

  const first = id === FIRST && walk ? (walk.ids[0] ?? END) : null;
  useEffect(() => {
    if (first) go(orderHref(first, list ?? ""), { replace: true });
  }, [first, go, list]);

  // The one that comes next is there before anybody asks for it.
  useEffect(() => {
    for (const each of [next, previous]) {
      if (each) prepare(keyOf(each), (signal) => getOrder(each, signal));
    }
  }, [next, previous]);

  // Another order on the same page: whoever listens to it, or goes by keys, begins at its number.
  const [shown, setShown] = useState(id);
  useEffect(() => {
    if (id === shown) return;
    if (shown !== null) {
      title.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
    setShown(id);
  }, [id, shown]);

  const goNext = (from: string) => {
    if (walk) open(nextOf(walk, from) ?? END);
  };

  async function change(work: () => ReturnType<typeof stepOrders>, moves: boolean) {
    if (!order) return;
    const { id: mine } = order;
    const done = await act(work, {
      onUndone: () => {
        if (!list || !moves) return;
        markDone(list, mine, false);
        open(mine);
      },
    });
    if (!done?.change || !list || !moves) return;
    markDone(list, mine, true);
    if (goOn) goNext(mine);
  }

  const [busy, setBusy] = useState(false);
  async function doStep() {
    if (!order || !step || !mayChange || busy) return;
    setBusy(true);
    await change(() => stepOrders({ ids: [order.id] }, order.state), true);
    setBusy(false);
  }
  const hold = (reason: HoldReason) =>
    order && change(() => holdOrders({ ids: [order.id] }, reason), true);
  async function cancel() {
    if (!order) return;
    const yes = await confirm({
      title: `Cancel order ${order.id}?`,
      description: "It leaves the lists of what waits. You can take it back afterwards.",
      action: "Cancel the order",
      cancel: "Keep it",
      variant: "destructive",
    });
    if (yes) await change(() => cancelOrders({ ids: [order.id] }), true);
  }

  const back = `${pages.orders.href}${list ? `?${list}` : ""}`;
  const mayHold = mayChange && order !== undefined && isHere(order);
  useHotkey(letters && step && mayChange ? "e" : null, () => void doStep());
  useHotkey(letters && next ? "j" : null, () => next && open(next));
  useHotkey(letters && previous ? "k" : null, () => previous && open(previous));
  useHotkey(letters && mayHold ? "h" : null, () => setHolding(true));
  useHotkey(letters && mayChange && order ? "c" : null, () => setEditing(true));
  useHotkey(letters ? "u" : null, () => go(back));

  const bar = list && (
    <WalkBar
      walk={walk}
      list={list}
      id={isEnd ? null : id}
      back={back}
      onOpen={open}
      keys={letters}
    />
  );

  if (isEnd && list) {
    return (
      <>
        {bar}
        <WalkEnd walk={walk} list={list} titleRef={title} />
      </>
    );
  }

  if (answer.status === "error" || (answer.status === "success" && !order)) {
    return (
      <>
        {bar}
        <h1 ref={title} tabIndex={-1} className="sr-only">
          Order {id}
        </h1>
        {answer.status === "error" ? (
          <Failure of={answer} />
        ) : (
          <EmptyState live>
            <EmptyStateMedia>
              <PackageX />
            </EmptyStateMedia>
            <EmptyStateTitle>{id ? `There is no order ${id}` : "Which order?"}</EmptyStateTitle>
            <EmptyStateDescription>
              {id
                ? "The number may have a slip in it, or the order has been removed."
                : "This page shows one order, and its address names none."}
            </EmptyStateDescription>
            <EmptyStateActions>
              <Button size="sm" variant="outline" render={<a href={pages.orders.href} />}>
                All orders
              </Button>
            </EmptyStateActions>
          </EmptyState>
        )}
      </>
    );
  }

  return (
    <>
      {bar}
      <header
        className={`${gutter} flex min-h-17 flex-wrap items-center gap-x-6 gap-y-2 border-border border-b py-3`}
      >
        <div className="min-w-0 flex-1 basis-56">
          <h1
            ref={title}
            tabIndex={-1}
            className="flex flex-wrap items-center gap-x-3 font-mono font-semibold text-2xl tabular-nums leading-8 focus-visible:outline-hidden"
          >
            <span>
              <span className="sr-only">Order </span>
              {isNumber ? id : "\u00a0"}
            </span>
            {order && (
              <span className="font-normal font-sans text-sm">
                <OrderStatus order={order} size="md" />
              </span>
            )}
          </h1>
          <p className="min-h-5 text-muted-foreground text-sm">
            {order && (
              <>
                {order.hold ? (
                  <span className="text-foreground">{holdReasons[order.hold]}. </span>
                ) : (
                  <>
                    {isHere(order) ? "Has to leave: " : ""}
                    <DueText order={order} />
                    {". "}
                  </>
                )}
                Came in{" "}
                <LocalTime
                  value={order.placed}
                  parts={{ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }}
                />
              </>
            )}
          </p>
        </div>
        {order && (
          <div className="flex items-center gap-2 max-sm:w-full print:hidden">
            {mayHold && (
              <Menu open={holding} onOpenChange={setHolding}>
                <MenuTrigger render={<Button variant="outline" />}>
                  <CirclePause /> Hold
                </MenuTrigger>
                <MenuContent align="end">
                  <MenuGroup>
                    <MenuGroupLabel>Because…</MenuGroupLabel>
                    {Object.entries(holdReasons).map(([reason, words]) => (
                      <MenuItem
                        key={reason}
                        disabled={reason === order.hold}
                        onClick={() => void hold(reason as HoldReason)}
                      >
                        {words}
                      </MenuItem>
                    ))}
                  </MenuGroup>
                </MenuContent>
              </Menu>
            )}
            <Menu>
              <MenuTrigger
                render={
                  <IconButton label="More" variant="outline" shape="square">
                    <Ellipsis />
                  </IconButton>
                }
              />
              <MenuContent align="end">
                {mayChange && (
                  <MenuItem onClick={() => setEditing(true)}>Change address or note</MenuItem>
                )}
                <MenuItem onClick={() => void print()}>Print the packing list</MenuItem>
                {mayHold && (
                  <>
                    <MenuSeparator />
                    <MenuItem variant="destructive" onClick={() => void cancel()}>
                      Cancel the order
                    </MenuItem>
                  </>
                )}
              </MenuContent>
            </Menu>
            {step && mayChange && (
              <Button onClick={() => void doStep()} loading={busy} className="max-sm:flex-1">
                {step.label}
                {letters && (
                  <ShortcutKeys
                    keys="e"
                    className="max-sm:hidden [&_kbd]:border-current/30 [&_kbd]:bg-transparent [&_kbd]:text-current"
                  />
                )}
              </Button>
            )}
          </div>
        )}
      </header>

      {answer.data ? (
        <Sheet
          detail={answer.data}
          sheetRef={sheet}
          onEdit={mayChange ? () => setEditing(true) : undefined}
        />
      ) : (
        <Waiting />
      )}
      {order && editing !== undefined && (
        <EditOrder key={order.id} order={order} open={editing} onOpenChange={setEditing} />
      )}
    </>
  );
}

function Waiting() {
  return (
    <div className={`${gutter} flex flex-col gap-4 py-5`} aria-busy>
      {[72, 60, 66, 40].map((width) => (
        <Skeleton key={width} className="h-4" style={{ width: `${width}%` }} />
      ))}
    </div>
  );
}

const heading = "font-medium text-muted-foreground text-sm";

function Sheet({
  detail: { order, customer, history },
  sheetRef,
  onEdit,
}: {
  detail: OrderDetail;
  sheetRef: React.RefObject<HTMLDivElement | null>;
  onEdit: (() => void) | undefined;
}) {
  const me = useMe();
  return (
    <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0 lg:border-border lg:border-e">
        <div ref={sheetRef}>
          {/* On paper only: the page above isn't printed with it. */}
          <div className="hidden px-6 pb-4 print:block">
            <p className="font-mono font-semibold text-2xl">{order.id}</p>
            <p>{order.customer}</p>
            <p>{order.address}</p>
            {order.note && <p className="mt-2">Note: {order.note}</p>}
          </div>
          <Lines order={order} />
        </div>
        <section aria-labelledby="history" className={`${gutter} border-border border-t py-4`}>
          <h2 id="history" className={`${heading} mb-3`}>
            What has happened
          </h2>
          <ActivityFeed
            aria-labelledby="history"
            size="sm"
            sticky={false}
            items={history.map((change) => entryOf(change, me.may("orders:change")))}
            labels={{ system: "The order" }}
          />
        </section>
      </div>
      <div className="max-lg:order-first max-lg:border-border max-lg:border-b">
        <section aria-labelledby="where" className={`${gutter} py-4 lg:px-5`}>
          <div className="mb-2 flex items-center justify-between">
            <h2 id="where" className={heading}>
              Where it goes
            </h2>
            {onEdit && (
              <Button variant="ghost" size="sm" onClick={onEdit} className="-me-2">
                Change
              </Button>
            )}
          </div>
          <DescriptionList
            size="sm"
            aria-labelledby="where"
            items={[
              {
                term: "Customer",
                value: customer ? (
                  me.may("customers") ? (
                    <a
                      className="font-medium underline underline-offset-4"
                      href={customerHref(customer.id)}
                    >
                      {customer.name}
                    </a>
                  ) : (
                    customer.name
                  )
                ) : (
                  order.customer
                ),
              },
              { term: "Address", value: order.address, copy: order.address },
              {
                term: "Contact",
                value: customer && (
                  <>
                    {customer.contact}
                    <a
                      className="block underline underline-offset-4"
                      href={`tel:${customer.phone.replaceAll(" ", "")}`}
                    >
                      {customer.phone}
                    </a>
                  </>
                ),
              },
              { term: "Note", value: order.note, empty: "None" },
            ].map(({ empty, ...item }) =>
              item.value || !empty ? item : { ...item, value: empty },
            )}
          />
        </section>
      </div>
    </div>
  );
}

function entryOf(change: Change, mayUndo: boolean) {
  const { id, at, by, did, count, fields, undone, canUndo } = change;
  return {
    id,
    actor: by ? { name: by } : null,
    action: count > 1 ? `${did}, with ${numberText(count - 1)} more` : did,
    time: at,
    changes: fields.map(({ field, from, to }) => ({ field, from, to })),
    ...(undone
      ? { detail: <span className="text-muted-foreground">Taken back</span> }
      : canUndo &&
        mayUndo && {
          detail: (
            <Button variant="outline" size="sm" onClick={() => void undoOne(change)}>
              Take back
            </Button>
          ),
        }),
  };
}

function Lines({ order }: { order: Order }) {
  const goods = order.total - order.delivery;
  const cell = "first:ps-4 last:pe-4 lg:first:ps-6 lg:last:pe-6";
  return (
    <Table aria-label="What is in it" size="sm" containerClassName="rounded-none">
      <TableHeader>
        <TableRow>
          <TableHead className={cell} numeric>
            Pieces
          </TableHead>
          <TableHead className={cell}>Product</TableHead>
          <TableHead className={`${cell} max-sm:hidden print:table-cell`}>Number</TableHead>
          <TableHead className={`${cell} max-sm:hidden`} numeric>
            Each
          </TableHead>
          <TableHead className={cell} numeric>
            Sum
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {order.lines.map(({ sku, name, quantity, price }) => (
          <TableRow key={sku}>
            <TableCell numeric className={`${cell} w-16 font-medium font-mono`}>
              {quantity}
            </TableCell>
            <TableHead
              scope="row"
              className={`${cell} whitespace-normal font-normal text-foreground`}
            >
              {name}
              <span className="block font-mono text-muted-foreground text-xs sm:hidden print:hidden">
                {sku}
              </span>
            </TableHead>
            <TableCell
              className={`${cell} font-mono text-[0.94em] text-muted-foreground max-sm:hidden print:table-cell`}
            >
              {sku}
            </TableCell>
            <TableCell numeric className={`${cell} max-sm:hidden`}>
              <Money cents={price} />
            </TableCell>
            <TableCell numeric className={cell}>
              <Money cents={price * quantity} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        {(
          [
            ["Goods", goods],
            ["Delivery", order.delivery],
            ["Total, without tax", order.total],
          ] as const
        ).map(([name, cents], at) => (
          <TableRow key={name} className={at === 2 ? "font-semibold" : "font-normal"}>
            <TableCell className={cell} />
            <TableHead
              scope="row"
              className={`${cell} text-foreground ${at === 2 ? "font-semibold" : "font-normal"}`}
            >
              {name}
            </TableHead>
            <TableCell className={`${cell} max-sm:hidden print:table-cell`} />
            <TableCell className={`${cell} max-sm:hidden`} />
            <TableCell numeric className={cell}>
              <Money cents={cents} />
            </TableCell>
          </TableRow>
        ))}
      </TableFooter>
    </Table>
  );
}
