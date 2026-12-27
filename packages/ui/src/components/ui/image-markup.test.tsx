import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { ImageMark } from "../../lib/image-marks.js";
import {
  ImageMarkup,
  type ImageMarkupActions,
  ImageMarkupCanvas,
  type ImageMarkupProps,
  ImageMarkupToolbar,
  useImageMarkup,
} from "./image-markup.js";

const own = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);
/** What the browser says of the pictures in the page, which jsdom doesn't load. */
function stub(values: { complete: boolean; naturalWidth: number; naturalHeight: number }) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(HTMLImageElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
}
beforeEach(() => {
  stub({ complete: true, naturalWidth: 1000, naturalHeight: 500 });
  // The picture is shown at half its size, at the window's corner.
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    DOMRect.fromRect({ width: 500, height: 250 }),
  );
});
afterEach(() => {
  for (const name of ["complete", "naturalWidth", "naturalHeight"] as const) {
    Object.defineProperty(HTMLImageElement.prototype, name, own[name] as PropertyDescriptor);
  }
  vi.restoreAllMocks();
});

const mark = (id: string, type: ImageMark["type"], more: Partial<ImageMark> = {}): ImageMark => ({
  ...{ id, type, x: 100, y: 100, width: 200, height: 100, color: "chart-2" },
  ...more,
});
const boxes = [
  mark("a", "box"),
  mark("b", "arrow", { x: 700, y: 100, width: 100, height: 100 }),
  mark("c", "number", { x: 400, y: 300, width: 44, height: 44 }),
  mark("d", "number", { x: 500, y: 300, width: 44, height: 44 }),
];

let markup: ReturnType<typeof useImageMarkup>;
function Spy() {
  markup = useImageMarkup();
  return null;
}
const Markup = ({ children, ...props }: Partial<ImageMarkupProps>) => (
  <ImageMarkup src="/screen.png" label="Screenshot of the checkout" {...props}>
    <ImageMarkupToolbar />
    <ImageMarkupCanvas />
    <Spy />
    {children}
  </ImageMarkup>
);
/** Holds the marks itself, and keeps what it was told. */
function Held({ told }: { told: (readonly ImageMark[])[] }) {
  const [marks, setMarks] = useState<readonly ImageMark[]>(boxes);
  return (
    <>
      <Markup
        marks={marks}
        onMarksChange={(next) => {
          told.push(next);
          setMarks(next);
        }}
      />
      <button type="button" onClick={() => setMarks([mark("z", "redact")])}>
        Next picture
      </button>
    </>
  );
}
/** Holds them as text, so that each answer is a copy. */
function Stored() {
  const [marks, setMarks] = useState(() => JSON.stringify(boxes));
  return (
    <Markup marks={JSON.parse(marks)} onMarksChange={(next) => setMarks(JSON.stringify(next))} />
  );
}
const canvas = () => screen.getByRole("group", { name: "Screenshot of the checkout" });
const layer = () => document.querySelector("[data-slot=image-markup-layer]") as HTMLElement;
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const names = () =>
  [...document.querySelectorAll("[data-slot=image-markup-mark]")].map((one) =>
    one.getAttribute("aria-label"),
  );
/** In px of the window, which are two pixels of the picture each. */
function drag(from: [number, number], ...way: [number, number][]) {
  const at = ([clientX, clientY]: [number, number]) => ({
    ...{ clientX, clientY, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0 },
  });
  fireEvent.pointerDown(layer(), { ...at(from), buttons: 1 });
  for (const step of way) fireEvent.pointerMove(window, { ...at(step), buttons: 1 });
  fireEvent.pointerUp(window, at(way.at(-1) ?? from));
}

it("draws where the hand goes, in the picture's own pixels, and takes a whole drag back", () => {
  const onMarksChange = vi.fn();
  render(<Markup defaultTool="box" onMarksChange={onMarksChange} />);
  drag([50, 50], [80, 60], [120, 90], [150, 100]);
  expect(markup.marks).toEqual([
    { ...mark(markup.marks[0]?.id ?? "", "box"), x: 100, y: 100, width: 200, height: 100 },
  ]);
  // Told once, and not for each move.
  expect(onMarksChange).toHaveBeenCalledTimes(1);
  expect(button("Box 1")).toHaveFocus();
  act(markup.undo);
  expect(markup.marks).toEqual([]);
  expect(markup.canUndo).toBe(false);
  act(markup.redo);
  expect(names()).toEqual(["Box 1"]);
});

it("makes nothing of a press alone, but a number", () => {
  render(<Markup defaultTool="arrow" />);
  drag([50, 50]);
  drag([50, 50], [51, 52]);
  expect(markup.marks).toEqual([]);
  act(() => markup.setTool("number"));
  drag([50, 50]);
  drag([90, 50]);
  expect(names()).toEqual(["Number 1", "Number 2"]);
});

it("breaks a drag off with Escape", () => {
  render(<Markup defaultTool="select" defaultMarks={boxes} />);
  const at = { pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, buttons: 1 };
  fireEvent.pointerDown(layer(), { ...at, clientX: 100, clientY: 75 });
  fireEvent.pointerMove(window, { ...at, clientX: 140, clientY: 75 });
  fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
  expect(markup.marks[0]?.x).toBe(100);
  expect(markup.canUndo).toBe(false);
});

it("moves, resizes and deletes a mark by key, and says so", async () => {
  render(<Markup defaultTool="select" defaultMarks={boxes} />);
  expect(names()).toEqual(["Box 1", "Arrow 1, points to the lower right", "Number 1", "Number 2"]);
  act(() => button("Box 1").focus());
  expect(markup.selected).toBe("a");
  // Keys within half a second are one step, however slow the computer is that runs this.
  const clock = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
  fireEvent.keyDown(button("Box 1"), { key: "ArrowRight" });
  fireEvent.keyDown(button("Box 1"), { key: "ArrowRight" });
  fireEvent.keyDown(button("Box 1"), { key: "ArrowDown", shiftKey: true });
  expect(markup.marks[0]).toMatchObject({ x: 120, y: 100, width: 200, height: 110 });
  clock.mockRestore();
  // The two moves are one step, the size is another.
  act(markup.undo);
  act(markup.undo);
  expect(markup.marks[0]).toMatchObject({ x: 100, height: 100 });

  act(() => button("Number 1").focus());
  fireEvent.keyDown(button("Number 1"), { key: "Delete" });
  // The numbers close up, and the focus isn't lost.
  expect(names()).toEqual(["Box 1", "Arrow 1, points to the lower right", "Number 1"]);
  expect(canvas()).toHaveFocus();
  expect(await screen.findByText("Removed: Number 1")).toBeInTheDocument();
});

it("puts a mark in the middle with Enter, and chooses tools by letter in the drawing only", async () => {
  render(<Markup />);
  act(() => canvas().focus());
  fireEvent.keyDown(canvas(), { key: "Enter" });
  expect(button("Arrow 1, points to the upper right")).toHaveFocus();
  expect(markup.marks[0]).toMatchObject({ x: 437.5, y: 312.5, width: 125, height: -125 });
  fireEvent.keyDown(document.activeElement as Element, { key: "r" });
  expect(markup.tool).toBe("redact");
  fireEvent.keyDown(canvas(), { key: "p" });
  fireEvent.keyDown(canvas(), { key: "Enter" });
  expect(markup.marks).toHaveLength(1);
  expect(await screen.findByText(/^The pen needs a hand/)).toBeInTheDocument();
  fireEvent.keyDown(document.body, { key: "b" });
  expect(markup.tool).toBe("pen");
  fireEvent.keyDown(canvas(), { key: "z", ctrlKey: true });
  expect(markup.marks).toEqual([]);
  // The Y and the Z of a Russian keyboard.
  fireEvent.keyDown(canvas(), { key: "н", code: "KeyY", ctrlKey: true });
  expect(markup.marks).toHaveLength(1);
  fireEvent.keyDown(canvas(), { key: "я", code: "KeyZ", ctrlKey: true });
  expect(markup.marks).toEqual([]);
});

it("takes a text in a field, whose letters are no commands", () => {
  render(<Markup defaultTool="text" />);
  drag([50, 50]);
  const field = screen.getByRole("textbox", { name: "Text on the picture" });
  expect(field).toHaveFocus();
  fireEvent.keyDown(field, { key: "b" });
  fireEvent.keyDown(field, { key: "Delete" });
  fireEvent.change(field, { target: { value: "Wrong total" } });
  expect(markup.tool).toBe("text");
  // Not among the marks before it is finished.
  expect(markup.marks).toEqual([]);
  fireEvent.keyDown(field, { key: "Escape" });
  expect(button("Text: Wrong total")).toHaveFocus();
  // The middle of its first line is where the hand was.
  expect(markup.marks[0]).toMatchObject({ type: "text", x: 100, y: 87, text: "Wrong total" });

  // Enter writes on in it, and without a word it goes.
  fireEvent.click(button("Text: Wrong total"));
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "  " } });
  fireEvent.blur(screen.getByRole("textbox"));
  expect(markup.marks).toEqual([]);
  act(markup.undo);
  expect(names()).toEqual(["Text: Wrong total"]);
});

it("leaves no mark and no step for an empty text", () => {
  const onMarksChange = vi.fn();
  render(<Markup defaultTool="text" onMarksChange={onMarksChange} />);
  drag([50, 50]);
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
  expect(canvas()).toHaveFocus();
  expect(markup.canUndo).toBe(false);
  expect(onMarksChange).not.toHaveBeenCalled();
});

it("gives the chosen mark another colour, but not a black bar", () => {
  render(
    <Markup defaultTool="select" defaultMarks={[boxes[0] as ImageMark, mark("r", "redact")]} />,
  );
  act(() => button("Box 1").focus());
  fireEvent.click(button("Teal"));
  expect(markup.marks[0]?.color).toBe("chart-4");
  act(() => button("Black bar 1").focus());
  expect(button("Blue")).toHaveAttribute("aria-disabled", "true");
});

it("works with marks that somebody else holds, and begins anew with others", () => {
  const told: (readonly ImageMark[])[] = [];
  render(
    <StrictMode>
      <Held told={told} />
    </StrictMode>,
  );
  act(() => markup.remove("a"));
  expect(told.map((marks) => marks.map(({ id }) => id))).toEqual([["b", "c", "d"]]);
  act(markup.undo);
  expect(markup.marks).toEqual(boxes);
  fireEvent.click(button("Next picture"));
  expect(names()).toEqual(["Black bar 1"]);
  expect(markup.canUndo).toBe(false);
  expect(told).toHaveLength(2);
});

it("only shows them with readOnly", () => {
  const { container } = render(
    <ImageMarkup src="/screen.png" label="Screenshot" readOnly marks={boxes} />,
  );
  expect(screen.queryByRole("button")).toBeNull();
  expect(
    screen.getByRole("img", {
      name: "Box 1, Arrow 1, points to the lower right, Number 1, Number 2",
    }),
  ).toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole("group"), { key: "Enter" });
  expect(container.querySelectorAll("[data-mark]")).toHaveLength(4);
});

it("shows a picture that may not be read, and says why it makes no file of it", async () => {
  const actions = createRef<ImageMarkupActions>();
  render(<Markup src="https://elsewhere.example/a.png" actionsRef={actions} />);
  const first = document.querySelector("img") as HTMLImageElement;
  expect(first.crossOrigin).toBe("anonymous");
  fireEvent.error(first);
  const second = document.querySelector("img") as HTMLImageElement;
  expect(second).not.toBe(first);
  expect(second.crossOrigin).toBeNull();
  fireEvent.load(second);
  expect(markup.status).toBe("loaded");
  await expect(actions.current?.getFile()).rejects.toMatchObject({
    name: "ImageExportError",
    reason: "cross-origin",
  });
  fireEvent.error(second);
  expect(screen.getByText("This picture can’t be shown.")).toBeInTheDocument();
});

it("frees the address of a file", async () => {
  const free = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:1");
  const { unmount } = render(<Markup src={new File(["x"], "screen.png")} />);
  expect(document.querySelector("img")).toHaveAttribute("src", "blob:1");
  unmount();
  await waitFor(() => expect(free).toHaveBeenCalledWith("blob:1"));
});

it("has its marks on the server when it knows the picture's size", () => {
  const html = renderToString(
    <ImageMarkup src="/a.png" label="Plan" readOnly width={1000} height={500} marks={boxes} />,
  );
  expect(html).toContain('data-mark="a"');
  expect(html).toContain("aspect-ratio:2");
});

it("shows the colour of the chosen mark, and gives it the one for new marks", () => {
  render(<Markup defaultTool="select" defaultMarks={[mark("a", "box", { color: "chart-1" })]} />);
  expect(button("Orange")).toHaveAttribute("aria-pressed", "true");
  act(() => button("Box 1").focus());
  expect(button("Blue")).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(button("Orange"));
  expect(markup.marks[0]?.color).toBe("chart-2");
});

it("keeps its steps when its owner answers with a copy of the marks", () => {
  render(<Stored />);
  act(() => markup.remove("a"));
  expect(markup.marks).toHaveLength(3);
  expect(markup.canUndo).toBe(true);
  act(markup.undo);
  expect(markup.marks).toEqual(boxes);
});

it("writes on in a text that is pressed with the tool for texts", () => {
  render(
    <Markup
      defaultTool="text"
      defaultMarks={[mark("t", "text", { width: 0, text: "Too small" })]}
    />,
  );
  drag([60, 55]);
  expect(screen.getByRole("textbox")).toHaveValue("Too small");
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Too large" } });
  fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
  expect(names()).toEqual(["Text: Too large"]);
});

it("shows a text that was being written once it is only shown", () => {
  const marks = [mark("t", "text", { text: "Too small" })];
  const { container, rerender } = render(<Markup defaultTool="select" defaultMarks={marks} />);
  fireEvent.click(button("Text: Too small"));
  rerender(<Markup readOnly defaultMarks={marks} />);
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(container.querySelector("[data-mark=t]")).toHaveTextContent("Too small");
});
