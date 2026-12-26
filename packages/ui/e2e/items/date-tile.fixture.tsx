import { DateTile } from "glowyx-ui";

export function Column() {
  return (
    <div style={{ display: "grid", justifyItems: "start", gap: 8 }}>
      <DateTile value="2026-01-01" locale="en-GB" />
      <DateTile value="2026-12-24" locale="en-GB" />
      <DateTile value={null} locale="en-GB" />
      <DateTile value="2026-12-24" end="2026-12-26" locale="en-GB" />
      <DateTile value="2026-12-30" end="2027-01-02" locale="en-GB" />
    </div>
  );
}

export function Kinds() {
  return (
    <>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} data-size-row="" style={{ display: "flex", gap: 8 }}>
          {(["split", "soft", "solid"] as const).map((variant) => (
            <DateTile key={variant} value="2026-12-24" locale="en-GB" {...{ size, variant }} />
          ))}
          <DateTile value={null} size={size} locale="en-GB" />
          {/* Its sign for the day comes from another font. */}
          <DateTile value="2026-12-24" size={size} locale="ja" />
        </div>
      ))}
    </>
  );
}

export function Row() {
  return (
    <div id="room" style={{ display: "flex", gap: 12, width: 220 }}>
      <DateTile value="2026-12-24" locale="ta" size="sm" />
      <p style={{ margin: 0, minWidth: 0, overflowWrap: "anywhere" }}>
        An evening of carols by candlelight in the old harbour chapel, with mulled apple juice
      </p>
    </div>
  );
}
