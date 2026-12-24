import { act, cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  type ImageColors,
  imageColors,
  type UseImageColorsOptions,
  useImageColors,
} from "./use-image-colors.js";

/** The pictures that have been asked for, each waiting for its answer. */
let asked: { src: string; crossOrigin: string | null; answer: (found: boolean) => Promise<void> }[];
/** What a canvas reads of the picture that was drawn last: one plain colour. */
let paint: readonly [number, number, number];
let locked = false;

const plain = ([r, g, b]: typeof paint) =>
  Uint8ClampedArray.from({ length: 48 * 48 * 4 }, (_, at) => [r, g, b, 255][at % 4] as number);
const blue = [30, 70, 200] as const;
const orange = [240, 130, 30] as const;

beforeEach(() => {
  asked = [];
  paint = blue;
  locked = false;
  vi.stubGlobal(
    "Image",
    class {
      src = "";
      crossOrigin: string | null = null;
      decode() {
        return new Promise<void>((resolve, reject) => {
          const answer = (found: boolean) =>
            act(async () => (found ? resolve() : reject(new Error("no picture"))));
          asked.push({ src: this.src, crossOrigin: this.crossOrigin, answer });
        });
      }
    },
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    drawImage: () => {},
    getImageData: () => {
      if (locked) throw new DOMException("tainted", "SecurityError");
      return { data: plain(paint) };
    },
  } as never);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function Card({ src, ...options }: UseImageColorsOptions & { src?: string }) {
  const { status, main, style } = useImageColors(src, options);
  return <output style={style}>{`${status} ${main}`}</output>;
}
const said = () => screen.getByRole("status").textContent;
const surface = () => screen.getByRole("status").style.getPropertyValue("--glowyx-image-surface");

const ofBlue = imageColors(plain(blue), 48, 48);
const ofOrange = imageColors(plain(orange), 48, 48);

it("gives the colours once the picture is there", async () => {
  render(<Card src="/one.jpg" />);
  expect(said()).toBe("loading undefined");
  expect(surface()).toBe("var(--muted)");
  await asked[0]?.answer(true);
  expect(said()).toBe(`loaded ${ofBlue.main}`);
  expect(surface()).toContain("oklch");
});

it("looks at a picture once, however many ask for it, and knows it at once later", async () => {
  const { unmount } = render(
    <StrictMode>
      <Card src="/two.jpg" />
    </StrictMode>,
  );
  await asked[0]?.answer(true);
  unmount();
  render(<Card src="/two.jpg" />);
  expect(said()).toBe(`loaded ${ofBlue.main}`);
  expect(asked).toHaveLength(1);
});

it("keeps the old colours until the new ones are there", async () => {
  const { rerender } = render(<Card src="/three.jpg" />);
  await asked[0]?.answer(true);
  rerender(<Card src="/four.jpg" />);
  expect(said()).toBe(`loading ${ofBlue.main}`);
  paint = orange;
  await asked[1]?.answer(true);
  expect(said()).toBe(`loaded ${ofOrange.main}`);
  rerender(<Card />);
  expect(said()).toBe("idle undefined");
});

it("doesn't show the colours of a picture that is no longer wanted", async () => {
  const { rerender } = render(<Card src="/slow.jpg" />);
  rerender(<Card src="/fast.jpg" />);
  paint = orange;
  await asked[1]?.answer(true);
  paint = blue;
  await asked[0]?.answer(true);
  expect(said()).toBe(`loaded ${ofOrange.main}`);
});

it("says that a picture is blocked, and shows the fallback without loading it again", async () => {
  const stored: ImageColors = ofOrange;
  render(<Card src="https://other.example/a.jpg" fallback={stored} />);
  expect(said()).toBe(`loading ${stored.main}`);
  expect(asked[0]?.crossOrigin).toBe("anonymous");
  await asked[0]?.answer(false);
  expect(said()).toBe(`blocked ${stored.main}`);
  expect(asked).toHaveLength(1);
});

it("says that it is blocked when the canvas doesn't give the pixels", async () => {
  locked = true;
  render(<Card src="https://other.example/b.jpg" crossOrigin={null} />);
  expect(asked[0]?.crossOrigin).toBeNull();
  await asked[0]?.answer(true);
  expect(said()).toBe("blocked undefined");
});

it("gives up the old colours for the fallback when the new picture is missing", async () => {
  const { rerender } = render(<Card src="/five.jpg" />);
  await asked[0]?.answer(true);
  rerender(<Card src="/gone.jpg" />);
  await asked[1]?.answer(false);
  expect(said()).toBe("error undefined");
});

it("gives the server the fallback", () => {
  expect(renderToString(<Card src="/six.jpg" fallback={ofOrange} />)).toContain(
    `loading ${ofOrange.main}`,
  );
});
