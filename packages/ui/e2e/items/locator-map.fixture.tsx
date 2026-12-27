import { LocatorMap, type LocatorMapDrawing, LocatorMapPin, type LocatorMapProps } from "glowyx-ui";

/** A square mile of a hundred equal blocks near the equator, where degrees are the same in both ways. */
const plan: LocatorMapDrawing = {
  path: Array.from(
    { length: 100 },
    (_, i) => `M${(i % 10) * 60 + 4} ${Math.floor(i / 10) * 40 + 4}h52v32h-52Z`,
  ).join(""),
  viewBox: [0, 0, 600, 400],
  bounds: [0, 0, 0.6, 0.4],
};
/** By its point in the drawing. */
const at = (x: number, y: number) => ({ longitude: x / 1000, latitude: 0.4 - y / 1000 });

const Shops = (props: Partial<LocatorMapProps>) => (
  <main style={{ padding: 16, maxWidth: 632 }}>
    <LocatorMap label="Our shops" map={plan} view="all" list="below" {...props}>
      <LocatorMapPin value="mill" title="Mill shop" variant="pin" {...at(150, 100)}>
        <a href="#mill">Directions</a>
      </LocatorMapPin>
      <LocatorMapPin value="bakery" title="Bakery" {...at(450, 300)} />
      <LocatorMapPin value="cafe" title="Café" {...at(462, 300)} />
      <LocatorMapPin value="stall" title="Market stall" variant="dot" {...at(40, 360)} />
    </LocatorMap>
    <div style={{ height: 1200 }} />
  </main>
);

export const Still = () => <Shops />;
export const Interactive = () => <Shops interactive />;
export const RightToLeft = () => (
  <div dir="rtl">
    <Shops />
  </div>
);

export const World = () => (
  <main style={{ padding: 16, maxWidth: 900 }}>
    <LocatorMap label="Our offices" list="beside">
      <LocatorMapPin value="suva" title="Suva" latitude={-18.14} longitude={178.44} />
      <LocatorMapPin value="apia" title="Apia" latitude={-13.83} longitude={-171.76} />
      <LocatorMapPin value="auckland" title="Auckland" latitude={-36.85} longitude={174.76} />
    </LocatorMap>
  </main>
);

const picture = {
  // No picture, and nothing that a browser would write to the console.
  src: "data:image/png;base64,AAAA",
  width: 600,
  height: 400,
  bounds: [0, 0, 0.6, 0.4],
} as const;
export const Broken = () => <Shops map={picture} list="none" />;

const drawn = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="#eee"/><rect x="430" y="280" width="40" height="40" fill="#c30"/></svg>',
)}`;
export const Picture = () => (
  <main style={{ padding: 16, maxWidth: 632 }}>
    <LocatorMap label="Our shop" map={{ ...picture, src: drawn }}>
      <LocatorMapPin value="bakery" title="Bakery" variant="dot" {...at(450, 300)} />
    </LocatorMap>
  </main>
);

const long = "Donaudampfschifffahrtsgesellschaftskapitän".repeat(2);
export const Long = () => (
  <main style={{ padding: 16 }}>
    <LocatorMap label={long} map={plan} view="all" list="beside">
      <LocatorMapPin value="long" title={long} description={long} variant="label" {...at(500, 100)}>
        {long}
      </LocatorMapPin>
      <LocatorMapPin value="east" title="Harbour" variant="label" {...at(570, 300)} />
      <LocatorMapPin value="west" title="Station" variant="label" {...at(60, 300)} />
    </LocatorMap>
  </main>
);
