import {
  Backdrop,
  BackdropContent,
  type BackdropContentProps,
  BackdropLayer,
  MediaBackdrop,
  type MediaBackdropProps,
} from "glowyx-ui";
import { type CSSProperties, Fragment, useState } from "react";

const svg = (shapes: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90">${shapes}</svg>`,
  )}`;
const plain = (colour: string) => svg(`<path fill="${colour}" d="M0 0h160v90H0z"/>`);
const white = plain("#fff");
const black = plain("#000");
const blue = plain("#00f");
/** Red on the left, blue on the right. */
const halves = svg('<path fill="#f00" d="M0 0h80v90H0z"/><path fill="#00f" d="M80 0h80v90H80z"/>');

const box: CSSProperties = { position: "relative", isolation: "isolate", height: 200, margin: 24 };

export const Picture = () => (
  <main style={box}>
    <MediaBackdrop poster={halves} load="eager" treatment="duotone" scrim="start" />
    <p>Every evening at nine</p>
  </main>
);

/** With nothing over it: an <img> of its own, and one that somebody wraps. */
export const Fill = () => (
  <main>
    <div style={box}>
      <MediaBackdrop poster={halves} scrim="none" load="eager" />
    </div>
    <div style={box}>
      <MediaBackdrop
        picture={
          <picture>
            <img src={halves} alt="" width={160} height={90} />
          </picture>
        }
        scrim="none"
        position="left"
      />
    </div>
    <div style={box}>
      <MediaBackdrop poster={blue} scrim="none" treatment="blurred" />
    </div>
  </main>
);

const words = "Every evening at nine, from May to September, in any weather but fog. ";

interface PageProps extends Pick<MediaBackdropProps, "scrim" | "scrimStrength"> {
  align?: BackdropContentProps["align"];
  /** How often the sentence stands there: as many lines as the place of the words has room for. */
  times: number;
  hero?: boolean;
  /** The reader has set letters of twice the size. */
  large?: boolean;
}

/** Words in the room that the veil keeps for them, over a white and over a black picture. */
function Words({ align, times, hero = false, large = false, ...veil }: PageProps) {
  const pages = [white, black].map((poster) => (
    <Fragment key={poster}>
      <Backdrop
        height={hero ? "hero" : "auto"}
        // The margins of the words stay inside in either.
        style={{
          width: "100%",
          ...(hero ? { justifyContent: "flex-end" } : { display: "flow-root" }),
        }}
      >
        <BackdropLayer>
          <MediaBackdrop poster={poster} load="eager" {...veil} />
        </BackdropLayer>
        <BackdropContent align={align}>
          <p
            className="words"
            style={{
              margin: 0,
              font: "1rem/1.5 Arial, sans-serif",
              color: veil.scrimStrength === "strong" ? "var(--muted-foreground)" : undefined,
            }}
          >
            {words.repeat(times)}
          </p>
        </BackdropContent>
      </Backdrop>
    </Fragment>
  ));
  return (
    <>
      {large && <style>{"html{font-size:200%}"}</style>}
      {pages}
    </>
  );
}

export const EvenMedium = () => <Words scrim="even" times={14} />;
export const EvenStrong = () => <Words scrim="even" scrimStrength="strong" times={14} />;
export const StartMedium = () => <Words scrim="start" times={14} />;
export const StartStrong = () => <Words scrim="start" scrimStrength="strong" times={14} />;
export const CenterMedium = () => <Words scrim="center" align="center" times={14} />;
export const CenterStrong = () => (
  <Words scrim="center" scrimStrength="strong" align="center" times={14} />
);
export const BottomMedium = () => <Words scrim="bottom" hero times={12} />;
export const BottomStrong = () => <Words scrim="bottom" scrimStrength="strong" hero times={12} />;
/** As many words as have room on a phone. */
export const CenterPhone = () => <Words scrim="center" align="center" times={4} />;
export const BottomPhone = () => <Words scrim="bottom" hero times={4} />;
/** Three words in a line, so a few sentences are higher than the window. */
export const CenterLarge = () => <Words scrim="center" align="center" times={6} large />;
export const BottomLarge = () => <Words scrim="bottom" hero times={6} large />;

/** In the middle of a wide window, where a site has its own width: the words begin far from the side. */
export const InPage = () => (
  <Backdrop style={{ width: "100%" }}>
    <BackdropLayer>
      <MediaBackdrop poster={white} load="eager" scrim="start" />
    </BackdropLayer>
    <div style={{ maxWidth: "72rem", margin: "0 auto", padding: "48px 2rem" }}>
      <p
        className="words"
        style={{ margin: 0, maxWidth: "42rem", font: "16px/24px Arial, sans-serif" }}
      >
        {words.repeat(9)}
      </p>
    </div>
  </Backdrop>
);

/** Asks for /film.wav, which the spec answers. Silence plays in a <video> as a film does. */
function Film({ above = 0, ...props }: Partial<MediaBackdropProps> & { above?: number | string }) {
  const [paused, setPaused] = useState(false);
  return (
    <main style={{ paddingTop: above }}>
      <button type="button" style={{ color: "inherit" }} onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <div style={box}>
        <MediaBackdrop poster={blue} scrim="none" paused={paused} {...props} />
      </div>
    </main>
  );
}
export const Near = () => <Film src="/film.wav" />;
export const Below = () => <Film src="/film.wav" above="300vh" />;
/** The first one is no film at all, so the browser goes on to the next. */
export const Second = () => <Film src="/film.wav" sources={[{ src: "/broken.wav" }]} />;
export function Broken() {
  const [errors, setErrors] = useState(0);
  return (
    <>
      <output>{errors}</output>
      <Film
        src="/broken.wav"
        sources={[{ src: "/broken.webm" }]}
        onError={() => setErrors(errors + 1)}
      />
    </>
  );
}

/** A film of one colour, recorded in the page. */
export function Recorded() {
  const [src, setSrc] = useState<string>();
  const record = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 90;
    const pen = canvas.getContext("2d");
    const draw = () => {
      if (!pen) return;
      pen.fillStyle = "#0f0";
      pen.fillRect(0, 0, 160, 90);
    };
    draw();
    const timer = setInterval(draw, 30);
    const recorder = new MediaRecorder(canvas.captureStream(30));
    recorder.ondataavailable = ({ data }) => setSrc(URL.createObjectURL(data));
    recorder.start();
    setTimeout(() => {
      clearInterval(timer);
      recorder.stop();
    }, 700);
  };
  return (
    <>
      <button type="button" style={{ color: "inherit" }} onClick={record}>
        Record
      </button>
      <Film src={src} />
    </>
  );
}
