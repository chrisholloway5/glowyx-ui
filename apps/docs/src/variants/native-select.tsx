import { NativeSelect, NativeSelectOption } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type nativeSelect from "../content/items/native-select.ts";

export default function NativeSelectVariant({
  size,
  variant,
  kind,
  state,
}: CombinationOf<typeof nativeSelect>) {
  const shared = {
    "aria-label": "Fruit",
    "aria-invalid": state === "invalid" || undefined,
    size,
    variant,
    disabled: state === "disabled",
    className: "w-48",
    children: ["Apple", "Pear", "Plum"].map((fruit) => (
      <NativeSelectOption key={fruit} value={fruit}>
        {fruit}
      </NativeSelectOption>
    )),
  };
  if (kind === "multiple") {
    return <NativeSelect {...shared} multiple rows={3} defaultValue={["Pear"]} />;
  }
  return (
    <NativeSelect
      {...shared}
      placeholder="Pick a fruit"
      defaultValue={state === "placeholder" ? null : "Pear"}
    />
  );
}
