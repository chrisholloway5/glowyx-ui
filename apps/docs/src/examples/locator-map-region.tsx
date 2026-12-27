import { LocatorMap, LocatorMapPin } from "glowyx-ui";

export default function LocatorMapRegion() {
  return (
    <LocatorMap label="Where we deliver by bike" land="outline" className="max-w-xl">
      <LocatorMapPin value="porto" title="Porto" latitude={41.15} longitude={-8.61} variant="label">
        Every day but Sunday
      </LocatorMapPin>
      <LocatorMapPin
        value="lisbon"
        title="Lisbon"
        latitude={38.72}
        longitude={-9.14}
        variant="label"
      >
        Every day
      </LocatorMapPin>
      <LocatorMapPin
        value="madrid"
        title="Madrid"
        latitude={40.42}
        longitude={-3.7}
        variant="label"
      >
        Monday to Friday
      </LocatorMapPin>
    </LocatorMap>
  );
}
