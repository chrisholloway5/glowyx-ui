import { Barcode } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/barcode.ts";

const values = {
  "code-128": "7352001846",
  "ean-13": "4006381333931",
  "ean-8": "73513537",
  "upc-a": "036000291452",
  "code-39": "A-12",
  "itf-14": "15400141288763",
};

export default function BarcodeVariant({
  format,
  value,
  rotate,
  tone,
}: CombinationOf<typeof item>) {
  return (
    <Barcode
      value={values[format]}
      format={format}
      label="Code"
      height={48}
      // The longest of them would be wider than a phone.
      moduleWidth={format === "itf-14" ? 1 : 2}
      showValue={value !== "hidden"}
      valuePosition={value === "above" ? "above" : "below"}
      rotate={rotate === "90" ? 90 : 0}
      tone={tone}
    />
  );
}
