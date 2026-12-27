import { BundlePicker, BundlePickerItem, BundlePickerTotal } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type bundlePicker from "../content/items/bundle-picker.ts";

type Combination = CombinationOf<typeof bundlePicker>;

export default function BundlePickerVariant({ layout, size, state }: Combination) {
  const isOut = state === "one sold out";
  return (
    <BundlePicker
      className={layout === "list" ? "w-80 max-w-full" : "w-lg max-w-full"}
      currency="EUR"
      locale="en-IE"
      layout={layout}
      size={size}
      defaultValue={state === "one left out" ? ["lid"] : ["lid", "spatula"]}
    >
      <BundlePickerItem value="pan" name="Cast iron pan" price="59.00" required />
      <BundlePickerItem value="lid" name="Glass lid" price="22.00" />
      <BundlePickerItem
        value="spatula"
        name="Beech spatula"
        price="11.00"
        disabled={isOut}
        reason={isOut ? "Sold out" : undefined}
      />
      <BundlePickerTotal
        total={state === "all taken" ? "78.20" : undefined}
        pending={state === "working out the price"}
        onAdd={() => {}}
      />
    </BundlePicker>
  );
}
