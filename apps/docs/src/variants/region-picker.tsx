import { RegionPicker, RegionPickerContent, RegionPickerTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type regionPicker from "../content/items/region-picker.ts";

const regions = [
  { country: "DE", languages: ["de", "en"], currencies: ["EUR"] },
  { country: "CH", languages: ["de", "fr", "it", "en"], currencies: ["CHF", "EUR"] },
  { country: "GB", languages: ["en"], currencies: ["GBP"] },
];

export default function RegionPickerVariant({
  variant,
  show,
  size,
}: CombinationOf<typeof regionPicker>) {
  return (
    <div className="flex w-72 max-w-full justify-center">
      <RegionPicker
        variant={variant}
        size={size}
        regions={regions}
        defaultValue={{ country: "CH", language: "en", currency: "CHF" }}
        locale="en-GB"
      >
        {variant !== "inline" && <RegionPickerTrigger show={show} />}
        <RegionPickerContent />
      </RegionPicker>
    </div>
  );
}
