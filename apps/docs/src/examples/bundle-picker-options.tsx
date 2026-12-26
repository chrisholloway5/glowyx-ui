"use client";

import { BundlePicker, BundlePickerItem, BundlePickerTotal, NativeSelect } from "glowyx-ui";
import { useState } from "react";

export default function BundlePickerOptions() {
  const [size, setSize] = useState("");
  return (
    <BundlePicker
      className="w-full max-w-lg"
      layout="list"
      label="Complete the kit"
      currency="EUR"
      locale="en-IE"
      defaultValue={["gloves", "bottle"]}
    >
      <BundlePickerItem value="helmet" name="Road helmet" price="79.00" required />
      <BundlePickerItem
        value="gloves"
        name="Cycling gloves"
        price="29.00"
        missing={size === "" && "Choose a size"}
      >
        <NativeSelect
          aria-label="Size of the gloves"
          size="sm"
          value={size}
          onChange={(event) => setSize(event.target.value)}
        >
          <option value="">Size</option>
          <option value="s">Small</option>
          <option value="m">Medium</option>
          <option value="l">Large</option>
        </NativeSelect>
      </BundlePickerItem>
      <BundlePickerItem value="bottle" name="Steel bottle, 600 ml" price="18.50" />
      <BundlePickerItem
        value="lights"
        name="Pair of lights"
        price="32.00"
        disabled
        reason="Sold out, back in March"
      />
      <BundlePickerTotal onAdd={() => new Promise((resolve) => setTimeout(resolve, 600))} />
    </BundlePicker>
  );
}
