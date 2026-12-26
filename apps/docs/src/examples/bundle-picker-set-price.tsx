"use client";

import { BundlePicker, BundlePickerItem, BundlePickerTotal } from "glowyx-ui";
import { useState } from "react";

const start = ["pan", "lid", "spatula"];

/** Stands for your server, which knows the rules: 10% off two, and 15% off all three. */
async function priceOf(ids: readonly string[]): Promise<string | null> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  if (ids.length === 3) return "78.20";
  if (ids.length < 2) return null;
  return ids.includes("lid") ? "72.90" : "64.80";
}

export default function BundlePickerSetPrice() {
  const [taken, setTaken] = useState<readonly string[]>(start);
  const [total, setTotal] = useState<string | null>("78.20");
  const [pending, setPending] = useState(false);
  return (
    <BundlePicker
      className="w-full max-w-lg"
      layout="list"
      label="Cheaper as a set"
      currency="EUR"
      locale="en-IE"
      value={taken}
      onValueChange={async (ids) => {
        setTaken(ids);
        setPending(true);
        setTotal(await priceOf(ids));
        setPending(false);
      }}
    >
      <BundlePickerItem value="pan" name="Cast iron pan, 28 cm" price="59.00" required />
      <BundlePickerItem value="lid" name="Glass lid" price="22.00" />
      <BundlePickerItem value="spatula" name="Beech spatula" price="11.00" />
      <BundlePickerTotal
        total={total}
        pending={pending}
        saving="percent"
        onAdd={() => new Promise((resolve) => setTimeout(resolve, 600))}
      />
    </BundlePicker>
  );
}
