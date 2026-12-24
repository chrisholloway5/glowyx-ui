import { TileMap, tileLayouts } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/tile-map.ts";

const kinds = ["team", "partner", "online"];
/** A number between 0 and 1 for each place, always the same one. */
const rows = (layout: keyof typeof tileLayouts) =>
  tileLayouts[layout].map(({ id, column, row }) => {
    const share = ((column * 7 + row * 11) % 23) / 25;
    return { id, share, change: share - 0.4, kind: kinds[(column + row) % 3] };
  });

export default function TileMapVariant({
  tile,
  layout,
  showValues,
  scale,
  size,
  state,
}: CombinationOf<typeof item>) {
  return (
    <TileMap
      data={state === "empty" ? [] : rows(layout)}
      index="id"
      series={{
        key: scale === "categories" ? "kind" : scale === "diverging" ? "change" : "share",
        label: "Share",
      }}
      layout={layout}
      tile={tile}
      showValues={showValues === "yes"}
      scale={{ type: scale === "diverging" ? "diverging" : "sequential" }}
      categories={
        scale === "categories"
          ? [
              { key: "team", label: "Team" },
              { key: "partner", label: "Partner" },
              { key: "online", label: "Online" },
            ]
          : undefined
      }
      value={state === "selected" ? (layout === "europe" ? "CH" : "CO") : undefined}
      size={size}
      label="Share by place"
      format={{ style: "percent" }}
      locale="en-US"
      className={
        {
          sm: "w-[24.75rem] max-w-[80vw]",
          md: "w-[34rem] max-w-[80vw]",
          lg: "w-[46rem] max-w-[80vw]",
        }[size]
      }
    />
  );
}
