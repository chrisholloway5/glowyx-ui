// Films that have only sound, which the page makes itself. What it hears stands in window.told.
import { ClipFeed, ClipFeedActions, ClipFeedItem, type ClipFeedOwnProps } from "glowyx-ui";
import { useEffect, useState } from "react";

function makeSound(seconds: number) {
  const samples = new Uint8Array(8000 * seconds).fill(128);
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return URL.createObjectURL(
    new Blob([...head, ...format, "data", Uint32Array.of(length), samples], { type: "audio/wav" }),
  );
}

const colours = ["#2c3f73", "#73472c", "#2c7350", "#732c5e", "#5e732c", "#2c6b73"];
const poster = (n: number) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="90" height="160"><path fill="${colours[Math.abs(n) % 6]}" d="M0 0h90v160H0z"/></svg>`)}`;
const captions = [
  {
    src: `data:text/vtt,${encodeURIComponent("WEBVTT\n\n00:00.000 --> 00:20.000\nA line of what is said here.")}`,
    srcLang: "en",
    label: "English",
  },
];

/** What the test sends to the page. */
function useSent(name: string, act: () => void) {
  useEffect(() => {
    document.addEventListener(name, act);
    return () => document.removeEventListener(name, act);
  });
}

const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const tell = (what: string) => {
  const page = window as unknown as { told?: string[] };
  page.told = [...(page.told ?? []), what];
};

function Feed({ list, ...props }: { list: number[] } & Partial<ClipFeedOwnProps>) {
  const [src, setSrc] = useState<string>();
  useEffect(() => setSrc(makeSound(20)), []);
  return (
    <ClipFeed label="Harbour" onValueChange={tell} {...props} style={{ height: "100%" }}>
      {list.map((n) => (
        <ClipFeedItem
          key={n}
          value={`${n}`}
          label={`Clip ${n}`}
          src={src}
          poster={poster(n)}
          captions={n === 2 ? captions : undefined}
        >
          <p>What clip {n} shows</p>
          <ClipFeedActions>
            <button type="button" style={{ width: 44, height: 44 }}>
              Like
            </button>
          </ClipFeedActions>
        </ClipFeedItem>
      ))}
    </ClipFeed>
  );
}

/** In a page, with something to scroll to below. Clips come in above, and one is taken away. */
export function InAPage() {
  const [list, setList] = useState(() => range(1, 6));
  const [height, setHeight] = useState(500);
  useSent("push", () => setList((list) => [...range(-2, 0), ...list]));
  useSent("remove", () => setList((list) => list.filter((n) => n !== 2)));
  useSent("shrink", () => setHeight(300));
  return (
    <>
      <a href="#before">Before</a>
      <div style={{ height }}>
        <Feed list={list} />
      </div>
      <a href="#after">After</a>
      <div style={{ height: 1500 }} />
    </>
  );
}

/** As high as the window, with the buttons beside the clips, and more clips after a moment. */
export function Paged() {
  const [count, setCount] = useState(3);
  return (
    <div style={{ height: "100svh" }}>
      <Feed
        list={range(1, count)}
        actions="beside"
        hasMore={count < 9}
        onLoadMore={async () => {
          tell("more");
          await new Promise((done) => setTimeout(done, 300));
          setCount(count + 3);
        }}
      />
    </div>
  );
}

/** A hundred clips. */
export const Hundred = () => (
  <div style={{ height: 500 }}>
    <Feed list={range(1, 100)} defaultValue="50" />
  </div>
);
