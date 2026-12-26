import { useState } from "react";
import { Heading } from "../../src/components/ui/heading.js";
import {
  ImageCover,
  ImageCoverContent,
  type ImageCoverProps,
} from "../../src/components/ui/image-cover.js";
import { Link } from "../../src/components/ui/link.js";
import { LinkOverlay } from "../../src/components/ui/link-overlay.js";
import { Text } from "../../src/components/ui/text.js";

const drawn = (inside: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">${inside}</svg>`,
  )}`;
const white = drawn('<path fill="#fff" d="M0 0h1200v800H0z"/>');
const black = drawn('<path d="M0 0h1200v800H0z"/>');
/** Every letter has black and white behind it. */
const checkers = drawn(
  '<defs><pattern id="p" width="32" height="32" patternUnits="userSpaceOnUse"><path fill="#fff" d="M0 0h32v32H0z"/><path d="M0 0h16v16H0zM16 16h16v16H16z"/></pattern></defs><path fill="url(#p)" d="M0 0h1200v800H0z"/>',
);

const scrims = ["gradient", "even", "blur"] as const;
const placements = ["bottom-start", "bottom", "center", "start", "top-start"] as const;

/** Words of every kind that the cover promises to keep readable. */
const words = (
  <>
    <Heading level={3} size="title-sm">
      Kelpworth
    </Heading>
    <Text size="body-sm">Five nights above the harbour, with breakfast.</Text>
    <Text size="caption" tone="muted">
      Until the end of May
    </Text>
    <Link href="#more">More about it</Link>
  </>
);

function Every({ tone, pictures }: { tone: "dark" | "light"; pictures: Record<string, string> }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 8 }}>
      {Object.entries(pictures).flatMap(([picture, src]) =>
        scrims.flatMap((scrim) =>
          placements.map((placement) => (
            <ImageCover
              key={`${picture}-${scrim}-${placement}`}
              src={src}
              priority
              scrim={scrim}
              placement={placement}
              tone={tone}
              ratio={1}
            >
              <ImageCoverContent>{words}</ImageCoverContent>
            </ImageCover>
          )),
        ),
      )}
    </div>
  );
}

/** Light words on the pictures that are the worst for them. */
export function Dark() {
  return <Every tone="dark" pictures={{ white, checkers }} />;
}

/** And dark words on theirs. */
export function Light() {
  return <Every tone="light" pictures={{ black, checkers }} />;
}

const long = "The harbour is full of boats in May, and the first of them leaves at six. ";

/** Words at the side, in covers of three widths, with as many of them as they hold. */
export function Side() {
  return (
    <div style={{ display: "grid", gap: 8 }}>
      {[540, 800, 1200].flatMap((width) =>
        (["gradient", "blur"] as const).map((scrim) => (
          <ImageCover
            key={`${width}-${scrim}`}
            src={white}
            priority
            scrim={scrim}
            placement="start"
            minHeight={260}
            style={{ width }}
            data-testid={`${scrim}-${width}`}
          >
            <ImageCoverContent>
              <Heading level={3} size="title-md">
                Kelpworth, and the hills behind it
              </Heading>
              <Text size="body-sm">{long.repeat(2)}</Text>
            </ImageCoverContent>
          </ImageCover>
        )),
      )}
    </div>
  );
}

/** Far more words than a shape of 16 to 9 has room for. */
export function Long() {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 24 }}>
      {(["gradient", "blur"] as const).map((scrim) => (
        <ImageCover
          key={scrim}
          src={white}
          priority
          scrim={scrim}
          ratio="video"
          style={{ width: 240 }}
          data-testid={scrim}
        >
          <ImageCoverContent>
            <Heading level={3} size="title-md">
              Donaudampfschifffahrtsgesellschaft
            </Heading>
            <Text size="body-sm">{long.repeat(4)}</Text>
          </ImageCoverContent>
        </ImageCover>
      ))}
      <ImageCover src={white} priority ratio="video" style={{ width: 240 }} data-testid="short">
        <ImageCoverContent>Kelpworth</ImageCoverContent>
      </ImageCover>
    </div>
  );
}

/** A picture that never comes, and one that can't be read. After a press, so that the page itself can be ready. */
export function Without() {
  const [shown, setShown] = useState(false);
  if (!shown)
    return (
      <button type="button" onClick={() => setShown(true)}>
        Show
      </button>
    );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 }}>
      {(["dark", "light"] as const).flatMap((tone) =>
        ["/never.jpg", "data:image/png;base64,AAAA"].map((src) => (
          <ImageCover key={`${tone}-${src}`} src={src} priority tone={tone} ratio={1}>
            <ImageCoverContent>{words}</ImageCoverContent>
          </ImageCover>
        )),
      )}
    </div>
  );
}

/** A cover that leads somewhere, with a button of its own on the picture. */
export function Linked() {
  const [saved, setSaved] = useState(0);
  return (
    <div style={{ padding: 24 }}>
      <ImageCover src={checkers} priority zoomOnHover style={{ width: 360 }} data-testid="cover">
        <button
          type="button"
          onClick={() => setSaved((count) => count + 1)}
          style={{ position: "absolute", top: 12, insetInlineEnd: 12 }}
        >
          Save
        </button>
        <ImageCoverContent>
          <Heading level={3} size="title-sm">
            <LinkOverlay href="#studio">The studio</LinkOverlay>
          </Heading>
          <Text size="body-sm">For two to six people</Text>
        </ImageCoverContent>
      </ImageCover>
      <output>{saved}</output>
    </div>
  );
}

/** Covers in a row that makes them as high as the highest, once in a grid and once in a flex box. */
export function Rows() {
  const row = [
    { id: "one", text: "Short." },
    { id: "two", text: long.repeat(4) },
    { id: "three", text: "Short." },
  ];
  const cover = (
    box: string,
    { id, text }: (typeof row)[number],
    style?: ImageCoverProps["style"],
  ) => (
    <ImageCover key={id} src={white} priority ratio={2} style={style} data-testid={`${box}-${id}`}>
      <ImageCoverContent>
        <Text size="body-sm">{text}</Text>
      </ImageCoverContent>
    </ImageCover>
  );
  return (
    <div style={{ display: "grid", gap: 24, width: 720 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 16 }}>
        {row.map((each) => cover("grid", each))}
      </div>
      <div style={{ display: "flex", gap: 16 }}>
        {row.map((each) => cover("flex", each, { flex: "1 1 0" }))}
      </div>
    </div>
  );
}

/** A panel in a column, and one with room beside it. */
export function Panels() {
  const cover = (id: string, width: number) => (
    <ImageCover src={checkers} priority scrim="panel" ratio={2} style={{ width }} data-testid={id}>
      <ImageCoverContent>
        <Heading level={3} size="title-md">
          Bring the chair, take home the skill
        </Heading>
        <Text size="body-sm" tone="muted">
          {long.repeat(2)}
        </Text>
        <Link href="#sundays">The next three Sundays</Link>
      </ImageCoverContent>
    </ImageCover>
  );
  return (
    <div style={{ display: "grid", gap: 24 }}>
      {cover("narrow", 300)}
      {cover("wide", 800)}
    </div>
  );
}

/** What a page has: a cover at its head, one with a shape, and text after them. */
export function Whole() {
  return (
    <main>
      <ImageCover src={checkers} priority placement="start" minHeight="24rem" data-testid="head">
        <ImageCoverContent>{words}</ImageCoverContent>
      </ImageCover>
      <ImageCover src={checkers} scrim="panel" data-testid="panel">
        <ImageCoverContent>{words}</ImageCoverContent>
      </ImageCover>
      <ImageCover src={white} data-testid="card">
        <ImageCoverContent>{words}</ImageCoverContent>
      </ImageCover>
      <p data-testid="after">After</p>
    </main>
  );
}

/** Heights that the app has given it: a shape would make the first two higher, and the last one lower. */
export function Heights() {
  const cover = (id: string, style: ImageCoverProps["style"]) => (
    <ImageCover src={white} priority style={{ width: 400, ...style }} data-testid={id}>
      <ImageCoverContent>Kelpworth</ImageCoverContent>
    </ImageCover>
  );
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
      {cover("fixed", { height: 200 })}
      {cover("most", { maxHeight: 240 })}
      {cover("least", { minHeight: 360 })}
    </div>
  );
}

export function Screen() {
  return (
    <ImageCover src={white} priority height="screen" placement="center" data-testid="cover">
      <ImageCoverContent>{words}</ImageCoverContent>
    </ImageCover>
  );
}
