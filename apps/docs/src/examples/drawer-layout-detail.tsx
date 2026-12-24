"use client";

import { Badge, Drawer, DrawerBar, DrawerBody, DrawerContent } from "glowyx-ui";
import { useRef, useState } from "react";

const orders = [
  { id: "1042", who: "Mara Lindqvist", what: "Two oak stools", state: "Packed", day: "3 March" },
  { id: "1041", who: "Tomás Rey", what: "Shelf, 120 cm", state: "Sent", day: "2 March" },
  { id: "1040", who: "Ines Okafor", what: "Bread board", state: "Sent", day: "2 March" },
  {
    id: "1039",
    who: "Jonas Weil",
    what: "Coat rack, walnut",
    state: "Delivered",
    day: "27 February",
  },
];

export default function DrawerLayoutDetail() {
  const [id, setId] = useState<string | null>(null);
  // What is shown while it slides out is what was shown last.
  const [shown, setShown] = useState(orders[0]);
  const rows = useRef<Record<string, HTMLButtonElement | null>>({});
  return (
    <>
      <ul className="w-full max-w-md divide-y divide-border rounded-lg border border-border">
        {orders.map((order) => (
          <li key={order.id}>
            <button
              ref={(row) => {
                rows.current[order.id] = row;
              }}
              type="button"
              aria-pressed={order.id === id}
              onClick={() => {
                setId(order.id);
                setShown(order);
              }}
              className="flex w-full items-center justify-between gap-4 border-s-[3px] border-transparent px-4 py-3 text-start text-sm outline-offset-[-2px] hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-muted aria-pressed:border-s-primary"
            >
              <span className="min-w-0">
                <span className="block font-medium">{order.what}</span>
                <span className="block text-muted-foreground">{order.who}</span>
              </span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{order.id}</span>
            </button>
          </li>
        ))}
      </ul>
      <Drawer
        open={id !== null}
        onOpenChange={(open) => {
          if (!open) setId(null);
        }}
        modal={false}
        disablePointerDismissal
      >
        <DrawerContent
          backdrop="none"
          scroll="body"
          finalFocus={() => rows.current[shown?.id ?? ""] ?? true}
        >
          <DrawerBar divided>{`Order ${shown?.id}`}</DrawerBar>
          <DrawerBody className="pt-5">
            <Badge variant="secondary">{shown?.state}</Badge>
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
              <dt className="text-muted-foreground">For</dt>
              <dd>{shown?.who}</dd>
              <dt className="text-muted-foreground">Contents</dt>
              <dd>{shown?.what}</dd>
              <dt className="text-muted-foreground">Ordered</dt>
              <dd>{shown?.day}</dd>
            </dl>
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </>
  );
}
