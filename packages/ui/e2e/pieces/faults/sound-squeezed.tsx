/** Two bars of a chart: the short one has no room for its number, and its label squeezes itself to nothing. */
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
    </div>
  );
}
