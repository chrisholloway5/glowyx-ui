import { CountrySelect } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type countrySelect from "../content/items/country-select.ts";

export default function CountrySelectVariant({
  size,
  variant,
  display,
  state,
}: CombinationOf<typeof countrySelect>) {
  return (
    <CountrySelect
      aria-label="Country"
      native={false}
      locale="en"
      size={size}
      variant={variant}
      display={display}
      defaultValue={state === "default" ? null : "PT"}
      aria-invalid={state === "invalid" || undefined}
      disabled={state === "disabled"}
      className={display === "code" ? "w-24" : "w-52"}
    />
  );
}
