/**
 * Two bars of a chart: the short one has no room for its number, and its label squeezes itself to nothing. So does the
 * turned name of a slice, whose box is still a few pixels wide and high on the page.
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
      <span
        aria-hidden="true"
        style={{ display: "block", maxWidth: 0, overflow: "clip", rotate: "40deg" }}
      >
        Power
      </span>
      <span className="sr-only">Power, 12 percent</span>
    </div>
  );
}
