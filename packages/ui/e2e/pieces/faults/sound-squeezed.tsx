/**
 * Two bars of a chart: the short one has no room for its number, and its label squeezes itself to nothing. So does the
 * turned name of a slice, whose box is still a few pixels wide and high on the page. The name of another slice is whole:
 * only its line is taller than its box.
 */
export default function SoundSqueezed() {
  return (
    <div style={{ width: 200 }}>
      {[80, 4].map((share) => (
        <div key={share} style={{ position: "relative", height: "1.5rem" }}>
          <div style={{ width: `${share}%`, height: "100%", background: "var(--muted)" }} />
          <span
            aria-hidden="true"
            style={{
              position: "absolute",
              insetBlock: 0,
              insetInlineStart: 0,
              maxWidth: share > 20 ? "20rem" : 0,
              overflow: "hidden",
            }}
          >
            {share}%
          </span>
          <span className="sr-only">{share} percent</span>
        </div>
      ))}
      {["Power", "Rent"].map((name, i) => (
        <span
          key={name}
          aria-hidden="true"
          style={{
            display: "block",
            width: "fit-content",
            maxWidth: i ? "20rem" : 0,
            margin: "2rem",
            overflowX: "clip",
            lineHeight: 1,
            rotate: "80deg",
          }}
        >
          <bdi>{name}</bdi>
        </span>
      ))}
      <span className="sr-only">Power 12 percent, rent 30 percent</span>
    </div>
  );
}
