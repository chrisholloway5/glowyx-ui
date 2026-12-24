import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ImageMagnifier, type ImageMagnifierProps } from "./image-magnifier.js";

const Fabric = (props: Partial<ImageMagnifierProps>) => (
  <ImageMagnifier
    data-testid="picture"
    src="/fabric.jpg"
    alt="Blue wool"
    width={200}
    height={100}
    {...(props as object)}
  />
);
const slot = (name: string) =>
  document.querySelector<HTMLElement>(`[data-slot=image-magnifier${name}]`);
const root = () => slot("") as HTMLElement;
const button = () => screen.getByRole("button", { name: "Magnify" });
const isShown = () => slot("-lens")?.hasAttribute("data-shown") ?? false;
const place = () =>
  ["x", "y"].map((axis) => root().style.getPropertyValue(`--glowyx-image-magnifier-${axis}`));
const sources = () =>
  Array.from(document.querySelectorAll("[data-slot=image-magnifier-copy] img"), (image) =>
    image.getAttribute("src"),
  );

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(100, 100, 200, 100),
  );
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const move = (x: number, y: number, more: PointerEventInit = {}, type = "pointerMove") =>
  fireEvent[type as "pointerMove"](root(), {
    pointerId: 1,
    pointerType: "mouse",
    clientX: x,
    clientY: y,
    ...more,
  });
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

it("shows the detail once the mouse rests, and not while it passes by", () => {
  render(<Fabric />);
  move(110, 150);
  wait(50);
  move(200, 150);
  wait(40);
  expect(isShown()).toBe(false);
  move(290, 150);
  fireEvent.pointerLeave(root(), { pointerType: "mouse" });
  wait(300);
  expect(isShown()).toBe(false);

  move(150, 125);
  wait(90);
  expect(isShown()).toBe(true);
  expect(place()).toEqual(["25.00%", "25.00%"]);
  // Nobody pressed the button.
  expect(button()).toHaveAttribute("aria-pressed", "false");
  fireEvent.pointerLeave(root(), { pointerType: "mouse" });
  expect(isShown()).toBe(false);
});

it.each([
  ["Escape", () => fireEvent.keyDown(document.body, { key: "Escape" })],
  ["scrolling", () => fireEvent.scroll(document)],
  ["a window that loses the focus", () => fireEvent.blur(window)],
])("takes the lens away with %s, until the mouse moves again", (_, end) => {
  render(<Fabric />);
  move(150, 125);
  wait(90);
  expect(isShown()).toBe(true);
  end();
  expect(isShown()).toBe(false);
  move(151, 125);
  wait(90);
  expect(isShown()).toBe(true);
});

it("moves with the arrow keys once the button is on, and ends with Escape", async () => {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  const [onActiveChange, onOuterKey] = [vi.fn(), vi.fn()];
  render(
    // biome-ignore lint/a11y/noStaticElementInteractions: it stands for the dialog around it
    <div onKeyDown={onOuterKey}>
      <Fabric onActiveChange={onActiveChange} />
    </div>,
  );
  act(() => button().focus());
  await user.keyboard("{ArrowLeft}");
  expect(place()).toEqual(["", ""]);
  await user.keyboard("{Enter}");
  expect(button()).toHaveAttribute("aria-pressed", "true");
  expect(button()).toHaveAccessibleDescription("Move with the arrow keys. Escape ends it.");
  expect(place()).toEqual(["50.00%", "50.00%"]);
  await user.keyboard("{ArrowRight}{ArrowUp}{ArrowUp}{Shift>}{ArrowLeft}{ArrowDown}{/Shift}");
  expect(place()).toEqual(["58.00%", "32.00%"]);
  // It stops at the edge.
  await user.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}{ArrowUp}");
  expect(place()[1]).toBe("0.00%");

  onOuterKey.mockClear();
  await user.keyboard("{Escape}");
  expect(isShown()).toBe(false);
  expect(button()).toHaveFocus();
  expect(onActiveChange.mock.calls).toEqual([[true], [false]]);
  // The dialog around it stays open.
  expect(onOuterKey).not.toHaveBeenCalled();
  await user.keyboard("{Escape}");
  expect(onOuterKey).toHaveBeenCalled();
});

it("leaves a finger to the page until the button is on", async () => {
  const touch = { pointerType: "touch" };
  render(<Fabric />);
  expect(root()).not.toHaveClass("touch-none");
  move(150, 125, touch, "pointerDown");
  move(170, 125, touch);
  wait(300);
  expect(slot("-lens")).toBeNull();

  fireEvent.click(button());
  expect(root()).toHaveClass("touch-none");
  expect(place()).toEqual(["50.00%", "50.00%"]);
  move(150, 125, touch, "pointerDown");
  move(200, 175, touch);
  expect(place()).toEqual(["50.00%", "75.00%"]);
  // Above the finger, until it is lifted.
  expect(slot("-lens")?.style.getPropertyValue("translate")).toMatch(/ -\d+px$/);
  move(200, 175, touch, "pointerUp");
  expect(slot("-lens")?.style.getPropertyValue("translate")).toBe("");
  move(110, 110, touch);
  expect(place()).toEqual(["50.00%", "75.00%"]);
  expect(isShown()).toBe(true);
});

it("asks for the large file on first use, once, and keeps the small one when it fails", () => {
  render(<Fabric largeSrc="/fabric-large.jpg" />);
  expect(document.querySelectorAll("img")).toHaveLength(1);
  move(150, 125);
  wait(90);
  expect(sources()).toEqual(["/fabric.jpg", "/fabric-large.jpg"]);
  const large = document.querySelector("img[src='/fabric-large.jpg']") as Element;
  fireEvent.pointerLeave(root(), { pointerType: "mouse" });
  move(160, 125);
  wait(90);
  expect(document.querySelector("img[src='/fabric-large.jpg']")).toBe(large);
  fireEvent.error(large);
  expect(sources()).toEqual(["/fabric.jpg"]);
  expect(isShown()).toBe(true);
});

it("asks for the large file of another picture only when somebody looks at that one", () => {
  const { rerender } = render(<Fabric largeSrc="/fabric-large.jpg" />);
  move(150, 125);
  wait(90);
  fireEvent.pointerLeave(root(), { pointerType: "mouse" });
  rerender(<Fabric src="/silk.jpg" largeSrc="/silk-large.jpg" />);
  expect(sources()).toEqual(["/silk.jpg"]);
  move(150, 125);
  wait(90);
  expect(sources()).toEqual(["/silk.jpg", "/silk-large.jpg"]);
});

it("shows a panel beside it where there is room, and the detail inside where there is none", () => {
  const width = vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  render(<Fabric view="beside" defaultActive zoom={4} />);
  expect(slot("-panel")).toHaveStyle({ width: "200px", height: "100px" });
  expect(slot("-area")).toHaveStyle({ width: "25%", height: "25%" });
  width.mockReturnValue(500);
  fireEvent(window, new Event("resize"));
  expect(slot("-panel")).toBeNull();
  expect(slot("-inside")).toHaveAttribute("data-shown");
  expect(root()).toHaveAttribute("data-view", "inside");
});

it("measures the other side for a panel at the start", () => {
  vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1000);
  render(<Fabric view="beside" side="start" defaultActive />);
  expect(root()).toHaveAttribute("data-view", "inside");
});

it("does nothing while it is disabled, nor without a picture", () => {
  const { rerender } = render(<Fabric disabled defaultActive />);
  expect(button()).toBeDisabled();
  expect(button()).toHaveAttribute("aria-pressed", "false");
  move(150, 125);
  wait(90);
  expect(slot("-copy")).toBeNull();
  rerender(<Fabric src={undefined} />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("img", { name: "Blue wool" })).toBeInTheDocument();
});

it("loses its button when the picture can't be loaded, and tells the owner all the same", () => {
  const onStatusChange = vi.fn();
  render(<Fabric onStatusChange={onStatusChange} />);
  fireEvent.error(screen.getByRole("img", { name: "Blue wool" }));
  expect(onStatusChange).toHaveBeenLastCalledWith("error");
  expect(screen.queryByRole("button")).toBeNull();
});

it("magnifies what is in it in place of a picture, and keeps the copy from screen readers", () => {
  render(
    <ImageMagnifier defaultActive>
      <svg role="img" aria-label="A map of the harbour" />
    </ImageMagnifier>,
  );
  expect(document.querySelectorAll("svg[aria-label]")).toHaveLength(2);
  expect(screen.getAllByRole("img", { name: "A map of the harbour" })).toHaveLength(1);
});

it("follows its owner, and leaves the change to them", () => {
  const onActiveChange = vi.fn();
  render(<Fabric active={false} onActiveChange={onActiveChange} />);
  fireEvent.click(button());
  expect(onActiveChange).toHaveBeenCalledWith(true);
  expect(isShown()).toBe(false);
});

it("says in development that a small picture will look soft", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(200);
  const size = vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(200);
  vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
  const { unmount } = render(<Fabric defaultActive />);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining("largeSrc"));
  unmount();
  warn.mockClear();
  size.mockReturnValue(900);
  render(<Fabric defaultActive />);
  expect(warn).not.toHaveBeenCalled();
});

it("sends the picture and the button from a server", () => {
  const html = renderToString(<Fabric />);
  expect(html).toContain('src="/fabric.jpg"');
  expect(html).toContain('aria-label="Magnify"');
  expect(html).not.toContain("magnifier-copy");
});
