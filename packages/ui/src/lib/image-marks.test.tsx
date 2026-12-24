import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { type ImageMark, ImageMarks, markColors, paintMarks } from "./image-marks.js";

const mark = (type: ImageMark["type"], more: Partial<ImageMark> = {}): ImageMark => ({
  id: type,
  type,
  x: 100,
  y: 80,
  width: 300,
  height: 120,
  color: "chart-1",
  ...more,
});
const size = { width: 1000, height: 500 };

const svg = (marks: ImageMark[], picture = size) =>
  render(<ImageMarks marks={marks} {...picture} />).container.querySelector("svg") as SVGSVGElement;
const lines = (element: Element) =>
  [...element.querySelectorAll("text")].map(({ textContent }) => textContent);

/** Every call and every value set, in order. */
function canvas(transform = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) {
  const calls: [name: string, ...values: unknown[]][] = [];
  const context = new Proxy(
    { canvas: size, filter: "blur(4px)" },
    {
      get: (target, name) =>
        name in target
          ? target[name as "canvas"]
          : name === "getTransform"
            ? () => transform
            : (...values: unknown[]) => void calls.push([String(name), ...values]),
      set: (_, name, value) => {
        calls.push([String(name), value]);
        return true;
      },
    },
  ) as unknown as CanvasRenderingContext2D;
  const of = (name: string) => calls.filter(([one]) => one === name).map(([, ...rest]) => rest);
  return { context, calls, of };
}

beforeEach(() => {
  vi.stubGlobal(
    "Path2D",
    class {
      constructor(readonly d: string) {}
    },
  );
});

describe("ImageMarks", () => {
  it("covers its parent in the picture's own pixels, and says what is on it", () => {
    svg([
      mark("arrow"),
      mark("box"),
      mark("arrow", { id: "second" }),
      mark("text", { text: "The date\nis wrong" }),
    ]);
    const image = screen.getByRole("img", { name: "2 arrows, box, text: The date is wrong" });
    expect(image).toHaveAttribute("viewBox", "0 0 1000 500");
    expect(image).toHaveClass("absolute", "inset-0", "pointer-events-none");
  });

  it("takes other words, and hides when it is told to or has nothing", () => {
    const { rerender, container } = render(
      <ImageMarks marks={[mark("box")]} {...size} label={(marks) => `${marks.length} Marke`} />,
    );
    expect(screen.getByRole("img", { name: "1 Marke" })).toBeInTheDocument();
    rerender(<ImageMarks marks={[mark("box")]} {...size} aria-hidden="true" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.firstChild).not.toHaveAttribute("aria-label");
    rerender(<ImageMarks marks={[]} {...size} />);
    expect(container.firstChild).toHaveAttribute("aria-hidden", "true");
  });

  it("leaves out what a later version drew and what is damaged, and keeps the rest", () => {
    const marks = [
      mark("stamp" as "box"),
      mark("box", { id: "bad", width: Number.NaN }),
      mark("pen", { id: "no points", points: undefined }),
      null as unknown as ImageMark,
      mark("text", { id: "no words", text: { en: "Wrong" } as unknown as string }),
      mark("number", { id: "a figure", text: 7 as unknown as string }),
      mark("box", { id: "good" }),
    ];
    const groups = [...svg(marks).querySelectorAll("g")].map((group) => group.dataset.mark);
    expect(groups).toEqual(["good"]);
    expect(screen.getByRole("img", { name: "Box" })).toBeInTheDocument();
  });

  it("makes its lines as thick as the picture's longer side asks for", () => {
    const thick = (picture: typeof size) =>
      svg([mark("box")], picture)
        .querySelector("path:last-child")
        ?.getAttribute("stroke-width");
    expect(thick(size)).toBe("4");
    expect(thick({ width: 3000, height: 4000 })).toBe("16");
    expect(thick({ width: 100, height: 100 })).toBe("1");
  });

  it("wraps a text at the width of its mark, and breaks words that are longer", () => {
    const text = (text: string, width: number) =>
      lines(svg([mark("text", { text, width })])).join("|");
    // The letters are 26 pixels high, so there is room for some twelve of them.
    expect(text("The date on this ticket is wrong", 200)).toBe("The date on|this ticket|is wrong");
    expect(text("One\n\nTwo", 300)).toBe("One|Two");
    expect(text("Donaudampfschifffahrt", 200).replaceAll("|", "")).toBe("Donaudampfschifffahrt");
    expect(text("Donaudampfschifffahrt", 200)).toContain("|");
    expect(text("日付が間違っています。直してください", 200)).toMatch(/^.{6,7}\|.{6,7}\|/);
    // The parts of one letter stay together, however little room there is.
    expect(text("👩‍🚀👩‍🚀", 5)).toBe("👩‍🚀|👩‍🚀");
    // Without a width it goes on to the edge.
    expect(text("The date on this ticket is wrong", 0)).toBe("The date on this ticket is wrong");
  });

  it("begins a text from the right where its script does", () => {
    const [text] = svg([mark("text", { text: "התאריך שגוי" })]).querySelectorAll("text");
    expect(text).toHaveAttribute("direction", "rtl");
    expect(text).toHaveAttribute("x", "400");
  });

  it("keeps markup in a text as text, and a colour as a name", () => {
    const element = svg([
      mark("text", { text: "<img src=x onerror=alert(1)>", width: 900, color: "url(//evil.test)" }),
    ]);
    expect(lines(element)).toEqual(["<img src=x onerror=alert(1)>"]);
    expect(element.querySelector("img")).toBeNull();
    expect(element.innerHTML).not.toContain("evil");
  });

  it("counts the numbers, unless one has its own text", () => {
    const marks = [mark("number"), mark("box"), mark("number", { text: "A" }), mark("number")];
    expect(lines(svg(marks))).toEqual(["1", "A", "3"]);
  });

  it("draws a bar black, in whole pixels, whichever way it was drawn", () => {
    const element = svg([
      mark("redact", { x: 100.6, y: 80.4, width: -50.2, height: -20.2, color: "chart-2" }),
    ]);
    const bar = element.querySelector("rect");
    expect(bar?.outerHTML).toBe('<rect x="50" y="60" width="51" height="21" fill="#000"></rect>');
  });

  it("draws an arrow from its first point to its last", () => {
    const end = (more: Partial<ImageMark>) =>
      svg([mark("arrow", more)])
        .querySelector("path")
        ?.getAttribute("d");
    expect(end({ width: -60, height: -40 })).toMatch(/^M100 80L40 40M/);
    expect(
      end({
        points: [
          [5, 6],
          [70, 8],
        ],
      }),
    ).toMatch(/^M5 6L70 8M/);
  });

  it("renders on a server as in the browser", () => {
    const marks = (["arrow", "box", "text", "number", "redact"] as const).map((type) =>
      mark(type, { text: "Too small" }),
    );
    const html = renderToString(<ImageMarks marks={marks} {...size} />);
    // Only the spaces in a style differ.
    const plain = (text: string) => text.replaceAll(/ style="[^"]*"/g, "");
    expect(plain(html)).toBe(plain(svg(marks).outerHTML));
  });
});

describe("paintMarks", () => {
  it("draws the shapes and lines that ImageMarks shows", () => {
    const marks = [
      mark("arrow"),
      mark("box"),
      mark("pen", {
        points: [
          [1, 2],
          [30, 40],
          [60, 20],
        ],
      }),
      mark("number"),
      mark("text", { text: "The date on this ticket is wrong", width: 200 }),
    ];
    const element = svg(marks);
    const { context, of } = canvas();
    paintMarks(context, marks);
    const drawn = [...of("stroke"), ...of("fill")].map(([path]) => (path as { d: string }).d);
    const shown = [...element.querySelectorAll("path")].map((path) => path.getAttribute("d"));
    expect(drawn.sort()).toEqual(shown.sort());
    expect(of("fillText").map(([text]) => text)).toEqual(lines(element));
  });

  it("takes its colours from the caller, and never goes on with the colour of the mark before", () => {
    const { context, of } = canvas();
    const marks = [mark("box"), mark("box", { color: "chart-9" })];
    paintMarks(context, marks, { "chart-1": "teal", foreground: "navy" });
    expect(of("strokeStyle").flat()).toEqual([
      ...["#000", "#fff", "#000", "teal"],
      ...["#000", "#fff", "#000", "navy"],
    ]);
  });

  it("covers every pixel a bar touches on a scaled canvas, whatever was drawn before", () => {
    const { context, calls, of } = canvas({ a: 0.3, b: 0, c: 0, d: 0.3, e: 0.5, f: 0 });
    paintMarks(context, [mark("redact", { x: 10, y: 10, width: 20, height: 20 })]);
    // From 3.5 to 9.5, and from 3 to 9.
    expect(of("fillRect")).toEqual([[3, 3, 7, 6]]);
    expect(of("globalAlpha")).toEqual([[1]]);
    expect(of("filter")).toEqual([["none"]]);
    expect(calls[0]).toEqual(["save"]);
    expect(calls.at(-1)).toEqual(["restore"]);
  });

  it("reads the colours that the page has", () => {
    const { container } = render(
      <div style={{ "--chart-1": "teal", "--background": "white" } as React.CSSProperties} />,
    );
    expect(markColors(container.firstElementChild as Element, [mark("box")])).toEqual({
      "chart-1": "teal",
      background: "white",
    });
  });
});
