"use client";

import { LocatorMap, type LocatorMapDrawing, LocatorMapPin } from "glowyx-ui";

/** The blocks between the streets, with a river through them. The edges are what the plan was drawn for. */
const town: LocatorMapDrawing = {
  viewBox: [0, 0, 640, 400],
  bounds: [13.0, 47.79, 13.08, 47.823],
  path: [
    "M0 0H120V70L0 90Z M136 0H236V52L136 67Z M252 0H330L322 40L252 50Z M0 106L120 86V180H0Z",
    "M136 83L236 68V120L136 180Z M252 66L318 56L300 104L252 112Z M0 196H112L60 300H0Z",
    "M130 196L236 136V230L96 262Z M252 128L292 120L270 224L252 228Z M52 316L84 280L236 246V400H30Z",
    "M252 244L264 242L250 400H252Z M420 0H520V96L388 118Z M536 0H640V76L536 93Z",
    "M384 134L520 112V210L352 226Z M536 109L640 92V196L536 208Z M348 242L520 226V310L330 322Z",
    "M536 224L640 212V300L536 309Z M328 338L520 326V400H318Z M536 325L640 316V400H536Z",
  ].join(" "),
};

const shops = [
  ["Bakery", "Bread from six in the morning", 47.8122, 13.0235],
  ["Mill shop", "Flour and grain", 47.8015, 13.0166],
  ["Market stall", "Thursdays and Saturdays", 47.8093, 13.0563],
  ["Farm shop", "In the next village", 47.861, 13.105],
] as const;

export default function LocatorMapTown() {
  return (
    <LocatorMap label="Our shops in town" map={town} view="all" list="below" interactive>
      {shops.map(([name, what, latitude, longitude]) => (
        <LocatorMapPin
          key={name}
          value={name}
          title={name}
          description={what}
          latitude={latitude}
          longitude={longitude}
        />
      ))}
    </LocatorMap>
  );
}
