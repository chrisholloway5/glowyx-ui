"use client";

import {
  DescriptionItem,
  DescriptionList,
  DescriptionTerm,
  DescriptionValue,
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  formatMoney,
  type TransactionItem,
  TransactionList,
} from "glowyx-ui";
import { useState } from "react";

const first: TransactionItem[] = [
  {
    id: "p6",
    at: "2026-12-23T19:20:00Z",
    amount: "-27.50",
    name: "LITTLE FERN KITCHEN 4471 LISBOA PT",
    detail: "Card payment",
    status: "pending",
  },
  {
    id: "p5",
    at: "2026-12-23T12:02:00Z",
    amount: "150.00",
    name: "Ben Okoro",
    detail: "For the train tickets",
  },
  {
    id: "p4",
    at: "2026-12-22T16:45:00Z",
    amount: "-9.99",
    name: "Paper Kite Radio",
    detail: "Every month",
  },
];
const older: TransactionItem[] = [
  {
    id: "p3",
    at: "2026-12-22T08:10:00Z",
    amount: "-3.20",
    name: "Tram 28",
    detail: "Card payment",
  },
  {
    id: "p2",
    at: "2026-12-20T10:30:00Z",
    amount: "-46.00",
    name: "Garden centre",
    detail: "Card payment",
  },
  { id: "p1", at: "2026-12-19T09:00:00Z", amount: "-80.00", name: "Cash machine", detail: "Cash" },
];

export default function TransactionListWithAPanel() {
  const [items, setItems] = useState(first);
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<TransactionItem>();

  return (
    <>
      <TransactionList
        items={items}
        currency="EUR"
        locale="en-IE"
        timeZone="Europe/Lisbon"
        className="max-w-xl"
        selectedValue={open ? chosen?.id : null}
        onItemClick={(item) => {
          setChosen(item);
          setOpen(true);
        }}
        hasMore={items.length < 6}
        total={6}
        onLoadMore={async () => {
          // Ask your server for the next page here.
          await new Promise((done) => setTimeout(done, 600));
          setItems([...first, ...older]);
        }}
      />
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>
              {formatMoney(chosen?.amount ?? 0, { currency: "EUR", locale: "en-IE" })}
            </DrawerTitle>
            <DrawerDescription>{chosen?.name}</DrawerDescription>
          </DrawerHeader>
          <DescriptionList layout="between">
            <DescriptionItem>
              <DescriptionTerm>For</DescriptionTerm>
              <DescriptionValue>{chosen?.detail}</DescriptionValue>
            </DescriptionItem>
            <DescriptionItem>
              <DescriptionTerm>State</DescriptionTerm>
              <DescriptionValue>
                {chosen?.status === "pending" ? "Pending" : "Booked"}
              </DescriptionValue>
            </DescriptionItem>
          </DescriptionList>
        </DrawerContent>
      </Drawer>
    </>
  );
}
