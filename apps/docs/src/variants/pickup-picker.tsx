import {
  PickupPicker,
  PickupPickerList,
  PickupPickerMap,
  PickupPickerSearch,
  type PickupPlace,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type pickupPicker from "../content/items/pickup-picker.ts";

const places: PickupPlace[] = [
  { id: "mill", name: "Mill Lane", address: "4 Mill Lane, Cork", distance: 850, stock: "in-stock" },
  { id: "quay", name: "Harbour", address: "17 Quay Street", distance: 1240, stock: "out-of-stock" },
];

/** A search that never happens: the page of variants stands still. */
const nothing = () => {};

export default function PickupPickerVariant({
  size,
  layout,
  state,
}: CombinationOf<typeof pickupPicker>) {
  const isFilled = state === "filled" || state === "position refused";
  const hasMap = layout === "list and map";
  return (
    <PickupPicker
      className={
        hasMap ? "w-3xl max-w-full [--glowyx-pickup-picker-height:14rem]" : "w-80 max-w-full"
      }
      size={size}
      units="km"
      places={isFilled ? places : []}
      defaultValue={isFilled ? "mill" : null}
      status={state === "searching" ? "loading" : state === "failed" ? "error" : "ready"}
      // Without a search, a list without places has none.
      onSearch={state === "none near" ? undefined : nothing}
      onLocate={state === "none near" ? undefined : nothing}
    >
      {state !== "none near" && (
        <PickupPickerSearch
          error={
            state === "position refused"
              ? "Your position isn't shared. Look for a town or a postcode instead."
              : undefined
          }
        />
      )}
      <PickupPickerList />
      {hasMap && (
        <PickupPickerMap>
          {({ places }) => (
            <p className="p-4 text-muted-foreground text-sm">Your map, with {places.length} pins</p>
          )}
        </PickupPickerMap>
      )}
    </PickupPicker>
  );
}
