import { LocatorMap, LocatorMapPin } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type locatorMap from "../content/items/locator-map.ts";

export default function LocatorMapVariant({
  land,
  variant,
  list,
  state,
}: CombinationOf<typeof locatorMap>) {
  return (
    <LocatorMap
      label="Our offices"
      land={land}
      list={list}
      interactive={state === "interactive"}
      defaultValue="rome"
      className={list === "beside" ? "w-3xl max-w-full" : "w-72"}
    >
      <LocatorMapPin
        value="lyon"
        title="Lyon"
        description="Workshop"
        latitude={45.76}
        longitude={4.84}
        variant={variant}
      />
      <LocatorMapPin
        value="rome"
        title="Rome"
        description="Head office"
        latitude={41.9}
        longitude={12.5}
        variant={variant}
      />
    </LocatorMap>
  );
}
