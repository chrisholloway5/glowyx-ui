import { MediaText, type MediaTextProps } from "glowyx-ui";
import { type CSSProperties, useEffect, useState } from "react";

// Bold, not black: that is another font on every system.
const heavy: CSSProperties = { font: "700 96px/1 Arial, sans-serif", letterSpacing: 0 };
const svg = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${shapes}</svg>`,
  )}`;
/** Red above, blue below. */
const halves = svg('<path fill="#f00" d="M0 0h100v50H0z"/><path fill="#00f" d="M0 50h100v50H0z"/>');
const lime = <i style={{ display: "block", background: "lime" }} />;

function Page({
  children = "Hag",
  gap = 24,
  ...props
}: Partial<MediaTextProps> & { gap?: number }) {
  const [paused, setPaused] = useState(false);
  return (
    <main style={{ paddingInline: 16 }}>
      <button type="button" style={{ color: "inherit" }} onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <div style={{ marginTop: gap }}>
        <MediaText paused={paused} style={heavy} {...props}>
          {children}
        </MediaText>
      </div>
    </main>
  );
}

export const Drift = () => <Page image={halves} motion="drift" />;
/** Right below the button. */
export const Near = () => <Page image={halves} gap={0} />;
export const Layer = () => <Page media={lime} motion="drift" />;
export const Broken = () => <Page image="data:image/png;base64,AAAA" />;
export const Light = () => <Page media={lime} />;
export const Lines = () => (
  <Page image={halves}>
    HH
    <br />
    HH
  </Page>
);
export const Long = () => (
  <>
    <Page image={halves}>{"W".repeat(40)}</Page>
    <Page media={lime}>{"W".repeat(40)}</Page>
  </>
);

/** On a card, of another colour than the page. */
export const Card = () => (
  <main style={{ padding: 24, background: "var(--card)" }}>
    <MediaText media={lime} panel="card" style={heavy}>
      Hag
    </MediaText>
  </main>
);

const blue = "rgb(20, 60, 120)";
/** On a plain colour that the section round it names. */
export const Coloured = () => (
  <main
    style={{ padding: 24, background: blue, "--glowyx-media-text-panel": blue } as CSSProperties}
  >
    <MediaText media={lime} style={heavy}>
      Hag
    </MediaText>
  </main>
);

/** Letters that lean over the end of their box. */
export const Slanted = () => (
  <main style={{ padding: 24 }}>
    <MediaText media={lime} style={{ ...heavy, fontStyle: "italic" }}>
      NEVY
    </MediaText>
    <br />
    <MediaText image={halves} style={{ ...heavy, fontStyle: "italic" }}>
      NEVY
    </MediaText>
  </main>
);

/** In parents that are as wide as the words. */
export const Fitting = () => (
  <main style={{ width: 4000 }}>
    {Array.from({ length: 24 }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: a list that never changes
      <div key={i} style={{ display: "table", margin: "0 0 40px 40px" }}>
        <MediaText
          {...(i % 2 ? { image: halves } : { media: lime })}
          style={{ ...heavy, fontSize: 31.3 + i * 4.7 }}
        >
          Two words
        </MediaText>
      </div>
    ))}
  </main>
);

/** Among other words, which it doesn't push up or cover. */
export const Sentence = () => (
  <p style={{ ...heavy, margin: 24 }}>
    <span>Hx</span> <MediaText media={lime}>Hx</MediaText>
    <span>.</span> <MediaText image={halves}>Hx</MediaText>
    <span>.</span>
  </p>
);

/** Two seconds of silence, which plays in a <video> as a film does. */
function silence(): string {
  const samples = new Uint8Array(16_000).fill(128);
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(
    new Blob([...head, ...format, "data", Uint32Array.of(length), samples], { type: "audio/wav" }),
  );
}
export function Film() {
  const [src, setSrc] = useState<string>();
  useEffect(() => setSrc(silence()), []);
  return <Page media={<video src={src} poster={halves} autoPlay muted loop playsInline />} />;
}

export const Scrolled = () => (
  <main style={{ paddingBlock: 1200 }}>
    <Page image={halves} motion="scroll" />
    <Page media={lime} motion="scroll" />
  </main>
);
