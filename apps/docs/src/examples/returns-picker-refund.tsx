"use client";

import {
  type OrderSummaryRowOwnProps,
  ReturnsPicker,
  ReturnsPickerSummary,
  type ReturnsPickerValue,
} from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

const items = [
  { id: "sheet", name: "Fitted sheet", quantity: 1, price: "59.00" },
  { id: "cases", name: "Pillow cases", quantity: 1, price: "39.00" },
];

type Refund = { total: string; rows: OrderSummaryRowOwnProps[] };

const sheet = { label: "Fitted sheet", value: "59.00" };
const cases = { label: "Pillow cases", value: "39.00" };
const set = {
  label: "Set price",
  value: "-15.00",
  hint: "The two cost €15 less together. That is taken off when only one goes back.",
};

/** What your server answers, by what goes back. */
const answers: Record<string, Refund> = {
  sheet: { total: "44.00", rows: [sheet, set] },
  cases: { total: "24.00", rows: [cases, set] },
  "sheet cases": { total: "83.00", rows: [sheet, cases, { ...set, hint: undefined }] },
};

export default function ReturnsPickerRefund() {
  const [refund, setRefund] = useState<Refund | undefined>(answers.sheet);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function ask(value: ReturnsPickerValue) {
    clearTimeout(timer.current);
    setBusy(true);
    timer.current = setTimeout(() => {
      setRefund(answers[value.map(({ id }) => id).join(" ")]);
      setBusy(false);
    }, 900);
  }

  return (
    <ReturnsPicker
      items={items}
      defaultValue={[{ id: "sheet", quantity: 1 }]}
      onValueChange={ask}
      currency="EUR"
      locale="en-IE"
      className="max-w-4xl"
    >
      <ReturnsPickerSummary total={refund?.total} rows={refund?.rows} busy={busy}>
        <p className="text-muted-foreground text-xs">
          On your card within five days after it has arrived.
        </p>
      </ReturnsPickerSummary>
    </ReturnsPicker>
  );
}
