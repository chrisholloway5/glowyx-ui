import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  MaskPainter,
  MaskPainterCanvas,
  type MaskPainterHandle,
  type MaskPainterProps,
  type MaskPainterTool,
  useMaskPainter,
} from "./mask-painter.js";

/** The rectangles of a canvas, which jsdom doesn't draw. Strokes are for the browser's own tests. */
function contextOf(canvas: HTMLCanvasElement) {
  let marked = new Uint8Array(0);
  let scale = { x: 1, y: 1 };
  const paint = (x: number, y: number, width: number, height: number, how: string) => {
    if (marked.length !== canvas.width * canvas.height) {
      marked = new Uint8Array(canvas.width * canvas.height);
    }
    for (let at = 0; at < marked.length; at++) {
      const [px, py] = [(at % canvas.width) + 0.5, Math.floor(at / canvas.width) + 0.5];
      const inside =
        px > x * scale.x &&
        px < (x + width) * scale.x &&
        py > y * scale.y &&
        py < (y + height) * scale.y;
      if (!inside) continue;
      if (how === "source-over") marked[at] = 1;
      if (how === "destination-out") marked[at] = 0;
      if (how === "source-out") marked[at] = marked[at] ? 0 : 1;
    }
  };
  const drawing = {
    canvas,
    globalCompositeOperation: "source-over",
    setTransform: (x: number, _b: number, _c: number, y: number) => {
      scale = { x, y };
    },
    fillRect: (x: number, y: number, width: number, height: number) =>
      paint(x, y, width, height, drawing.globalCompositeOperation),
    clearRect: (x: number, y: number, width: number, height: number) =>
      paint(x, y, width, height, "destination-out"),
    getImageData: () => {
      const data = new Uint8ClampedArray(canvas.width * canvas.height * 4);
      marked.forEach((mark, at) => {
        data[at * 4 + 3] = mark * 255;
      });
      return { data };
    },
    ...Object.fromEntries(
      ["drawImage", "save", "restore", "stroke", "setLineDash"].map((name) => [name, vi.fn()]),
    ),
  };
  return drawing;
}

const own = Object.getOwnPropertyDescriptors(HTMLImageElement.prototype);
/** What the browser says of the pictures in the page, which jsdom doesn't load. */
function stub(values: { complete?: boolean; naturalWidth?: number; naturalHeight?: number }) {
  for (const [name, value] of Object.entries(values)) {
    Object.defineProperty(HTMLImageElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
}
beforeEach(() => {
  stub({ complete: true, naturalWidth: 100, naturalHeight: 50 });
  const contexts = new WeakMap<HTMLCanvasElement, ReturnType<typeof contextOf>>();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    const context = contexts.get(this) ?? contextOf(this);
    contexts.set(this, context);
    return context as unknown as null;
  });
  vi.stubGlobal(
    "Path2D",
    class {
      moveTo() {}
      lineTo() {}
      closePath() {}
    },
  );
});
afterEach(() => {
  for (const name of ["complete", "naturalWidth", "naturalHeight"] as const) {
    Object.defineProperty(HTMLImageElement.prototype, name, own[name] as PropertyDescriptor);
  }
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const Painter = (props: Partial<MaskPainterProps>) => (
  <MaskPainter src="/room.jpg" alt="A room" {...props} />
);
function Tools() {
  const { tool, setTool, setBrushSize, brushSize, coverage, canUndo, fill, undo } =
    useMaskPainter();
  const [asked, setAsked] = useState<MaskPainterTool>();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setTool("box");
          setAsked("box");
        }}
      >
        Box, please
      </button>
      <button type="button" onClick={canUndo ? undo : fill}>
        {canUndo ? "Back" : "All"}
      </button>
      <button type="button" onClick={() => setBrushSize(60)}>
        {`Brush of ${brushSize}`}
      </button>
      <output>{`${tool} ${asked} ${coverage}`}</output>
    </>
  );
}

const area = () => screen.getByRole("application", { name: "Picture to paint on" });
const tool = (name: string) => screen.getByRole("button", { name });
const slider = () => document.querySelector("input[type=range]") as HTMLInputElement;
const box = () => document.querySelector("[data-slot=mask-painter-box]");
function press(...keys: string[]) {
  for (const key of keys) {
    const [name = "", shift] = key.split("+").reverse();
    fireEvent.keyDown(area(), { key: name, shiftKey: shift === "Shift" });
  }
}

it("marks, unmarks and announces with the keys alone", () => {
  vi.useFakeTimers();
  const onMaskChange = vi.fn();
  render(<Painter defaultTool="box" onMaskChange={onMaskChange} />);
  expect(area()).toHaveAccessibleDescription(/Arrow keys move the box/);
  press("ArrowRight");
  // The first key shows it, in the middle and three tenths of each side.
  expect(box()).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(700));
  expect(
    screen.getByText("35% from the left, 36% from the top, 30% wide, 30% high"),
  ).toBeInTheDocument();
  expect(onMaskChange).not.toHaveBeenCalled();
  press("ArrowLeft", "Shift+ArrowRight", "Shift+ArrowDown", "Enter");
  expect(box()).toBeNull();
  // 31 by 16 pixels of 100 by 50.
  expect(onMaskChange).toHaveBeenLastCalledWith({ empty: false, coverage: (31 * 16) / 5000 });
  act(() => vi.advanceTimersByTime(700));
  expect(screen.getByText("About 10% of the picture is marked")).toBeInTheDocument();
  // It comes back at the same place, to be moved on or taken away.
  press("Enter", "Delete");
  expect(onMaskChange).toHaveBeenLastCalledWith({ empty: true, coverage: 0 });
});

it("keeps the box in the picture", () => {
  const onMaskChange = vi.fn();
  render(<Painter defaultTool="box" onMaskChange={onMaskChange} />);
  press(...Array(60).fill("ArrowLeft"), ...Array(60).fill("ArrowUp"));
  press(...Array(120).fill("Shift+ArrowRight"), ...Array(60).fill("Shift+ArrowDown"), "Enter");
  expect(onMaskChange).toHaveBeenLastCalledWith({ empty: false, coverage: 1 });
});

it("puts the box away with its tool, and begins in the middle again", () => {
  const onMaskChange = vi.fn();
  render(<Painter defaultTool="box" onMaskChange={onMaskChange} />);
  press("ArrowLeft", "ArrowLeft", "ArrowUp");
  fireEvent.click(tool("Brush"));
  expect(box()).toBeNull();
  fireEvent.click(tool("Box"));
  expect(box()).toBeNull();
  press("Enter");
  expect(box()?.getAttribute("style")).toContain("100cqw");
  expect(box()?.getAttribute("style")).toContain("-0.15");
});

it("puts the box away with Escape, and leaves the next Escape to a dialog around it", () => {
  const onKeyDown = vi.fn();
  render(
    // biome-ignore lint/a11y/noStaticElementInteractions: it stands for a dialog
    <div onKeyDown={onKeyDown}>
      <Painter defaultTool="box" />
    </div>,
  );
  press("ArrowRight");
  onKeyDown.mockClear();
  press("Escape");
  expect(box()).toBeNull();
  expect(onKeyDown).not.toHaveBeenCalled();
  press("Escape");
  expect(onKeyDown).toHaveBeenCalledTimes(1);
});

it("undoes and does again every step, by buttons, keys and from outside", async () => {
  const user = userEvent.setup();
  const actions = createRef<MaskPainterHandle>();
  const shares: number[] = [];
  render(
    <StrictMode>
      <Painter actionsRef={actions} onMaskChange={({ coverage }) => shares.push(coverage)} />
    </StrictMode>,
  );
  expect(tool("Undo")).toHaveAttribute("aria-disabled", "true");
  await user.click(tool("More"));
  await user.click(await screen.findByRole("menuitem", { name: "Select all" }));
  act(() => actions.current?.clear());
  act(() => actions.current?.invert());
  expect(shares).toEqual([1, 0, 1]);
  await user.click(tool("Undo"));
  fireEvent.keyDown(area(), { key: "z", ctrlKey: true });
  fireEvent.keyDown(area(), { key: "z", metaKey: true });
  expect(shares).toEqual([1, 0, 1, 0, 1, 0]);
  // Nothing is left, and nobody is told of nothing.
  act(() => actions.current?.undo());
  expect(shares).toHaveLength(6);
  await user.click(tool("Redo"));
  fireEvent.keyDown(area(), { key: "Z", ctrlKey: true, shiftKey: true });
  expect(shares.slice(6)).toEqual([1, 0]);
  // The Z and the Y of a Russian keyboard.
  fireEvent.keyDown(area(), { key: "я", code: "KeyZ", ctrlKey: true });
  fireEvent.keyDown(area(), { key: "н", code: "KeyY", ctrlKey: true });
  expect(shares.slice(8)).toEqual([1, 0]);
  // Another step takes the place of what was undone.
  act(() => actions.current?.fill());
  expect(tool("Redo")).toHaveAttribute("aria-disabled", "true");
});

it("leaves the undo of a field beside the picture alone", () => {
  const actions = createRef<MaskPainterHandle>();
  const onMaskChange = vi.fn();
  render(
    <Painter actionsRef={actions} onMaskChange={onMaskChange}>
      <MaskPainterCanvas />
      <textarea />
    </Painter>,
  );
  act(() => actions.current?.fill());
  expect(fireEvent.keyDown(screen.getByRole("textbox"), { key: "z", ctrlKey: true })).toBe(true);
  expect(onMaskChange).toHaveBeenCalledTimes(1);
});

it("changes the tool by itself, or asks whoever holds it", () => {
  const onToolChange = vi.fn();
  const { rerender } = render(<Painter onToolChange={onToolChange} />);
  expect(screen.getAllByRole("group", { name: "Tools" })).toHaveLength(1);
  expect(tool("Brush")).toHaveAttribute("aria-pressed", "true");
  fireEvent.click(tool("Eraser"));
  expect(tool("Eraser")).toHaveAttribute("aria-pressed", "true");
  // One of them is always pressed.
  fireEvent.click(tool("Eraser"));
  expect(tool("Eraser")).toHaveAttribute("aria-pressed", "true");
  expect(onToolChange.mock.calls.map(([next]) => next)).toEqual(["eraser"]);
  rerender(<Painter key="held" tool="brush" onToolChange={onToolChange} />);
  fireEvent.click(tool("Box"));
  expect(onToolChange).toHaveBeenLastCalledWith("box");
  expect(tool("Brush")).toHaveAttribute("aria-pressed", "true");
});

it("has a brush that goes by the picture, and says its size in pixels", () => {
  stub({ naturalWidth: 4000, naturalHeight: 3000 });
  const onBrushSizeChange = vi.fn();
  render(<Painter onBrushSizeChange={onBrushSizeChange} />);
  expect(slider()).toHaveAttribute("aria-valuetext", "192 pixels");
  press("]");
  expect(onBrushSizeChange).toHaveBeenLastCalledWith(216);
  press("[");
  expect(onBrushSizeChange).toHaveBeenLastCalledWith(189);
  fireEvent.change(slider(), { target: { value: 600 } });
  expect(onBrushSizeChange).toHaveBeenLastCalledWith(600);
  expect(slider()).toHaveAttribute("aria-valuetext", "600 pixels");
  fireEvent.click(tool("Box"));
  expect(slider()).toBeDisabled();
});

it("takes a brush size before the picture is there", () => {
  stub({ complete: false, naturalWidth: 0, naturalHeight: 0 });
  render(
    <Painter>
      <Tools />
    </Painter>,
  );
  fireEvent.click(tool("Brush of 0"));
  expect(tool("Brush of 60")).toBeInTheDocument();
});

it("begins anew with another picture", () => {
  const actions = createRef<MaskPainterHandle>();
  const onMaskChange = vi.fn();
  const { rerender } = render(<Painter actionsRef={actions} onMaskChange={onMaskChange} />);
  act(() => actions.current?.fill());
  rerender(<Painter alt="The same room" actionsRef={actions} onMaskChange={onMaskChange} />);
  expect(onMaskChange).toHaveBeenCalledTimes(1);
  rerender(<Painter src="/hall.jpg" actionsRef={actions} onMaskChange={onMaskChange} />);
  expect(onMaskChange).toHaveBeenLastCalledWith({ empty: true, coverage: 0 });
  expect(document.querySelector("[data-slot=mask-painter]")).toHaveAttribute("data-empty");
});

it("says when the mask to begin with can't be read, and paints all the same", async () => {
  const onMaskError = vi.fn();
  const actions = createRef<MaskPainterHandle>();
  render(<Painter mask={new Blob([])} onMaskError={onMaskError} actionsRef={actions} />);
  await vi.waitFor(() => expect(onMaskError).toHaveBeenCalledTimes(1));
  expect(onMaskError.mock.calls[0]?.[0]).toMatchObject({ reason: "empty" });
  act(() => actions.current?.fill());
  expect(tool("Undo")).not.toHaveAttribute("aria-disabled", "true");
});

it("waits for the picture, and offers another when it can't be shown", async () => {
  stub({ complete: false, naturalWidth: 0, naturalHeight: 0 });
  const actions = createRef<MaskPainterHandle>();
  render(
    <Painter actionsRef={actions}>
      <MaskPainterCanvas errorAction={<button type="button">Choose another</button>} />
    </Painter>,
  );
  const group = screen.getByRole("group", { name: "Picture to paint on" });
  expect(group).toHaveAttribute("aria-busy", "true");
  expect(screen.getByText("Loading the picture")).toBeInTheDocument();
  await expect(actions.current?.toBlob()).rejects.toMatchObject({ reason: "empty" });
  stub({ complete: true });
  fireEvent.error(document.querySelector("[data-slot=mask-painter-image]") as Element);
  expect(screen.getByText(/can’t be shown/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Choose another" })).toBeInTheDocument();
});

it("takes nothing while it is disabled", () => {
  const onMaskChange = vi.fn();
  render(<Painter disabled defaultTool="box" onMaskChange={onMaskChange} />);
  expect(area()).not.toHaveAttribute("tabindex");
  press("ArrowRight", "Enter", "Enter");
  expect(onMaskChange).not.toHaveBeenCalled();
  for (const name of ["Brush", "Undo", "More"]) expect(tool(name)).toBeDisabled();
});

it("gives tools of your own everything", () => {
  render(
    <Painter>
      <MaskPainterCanvas />
      <Tools />
    </Painter>,
  );
  fireEvent.click(tool("Box, please"));
  fireEvent.click(tool("All"));
  expect(screen.getByText("box box 1")).toBeInTheDocument();
  fireEvent.click(tool("Back"));
  expect(screen.getByText("box box 0")).toBeInTheDocument();
});

it("renders on a server, and its parts belong inside one", () => {
  expect(renderToString(<Painter />)).toContain('alt="A room"');
  const quiet = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(() => render(<MaskPainterCanvas />)).toThrow("belong inside one");
  quiet.mockRestore();
});
