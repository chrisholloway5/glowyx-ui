import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  ImageCompare,
  ImageCompareAfter,
  ImageCompareBefore,
  ImageCompareHandle,
  type ImageCompareProps,
} from "./image-compare.js";

const Room = (props: ImageCompareProps) => (
  <ImageCompare data-testid="compare" label="The room, before and after" {...props}>
    <ImageCompareBefore>
      <img src="/before.jpg" alt="An empty room" />
      <a href="#old">The old floor</a>
    </ImageCompareBefore>
    <ImageCompareAfter>
      <img src="/after.jpg" alt="The room with a sofa" />
      <a href="#new">The new floor</a>
    </ImageCompareAfter>
  </ImageCompare>
);
function Held({ asked, refuse = false }: { asked: number[]; refuse?: boolean }) {
  const [value, setValue] = useState(40);
  return (
    <Room
      value={value}
      onValueChange={(next) => {
        asked.push(next);
        if (!refuse) setValue(next);
      }}
    />
  );
}
const slider = () => screen.getByRole<HTMLInputElement>("slider");
const root = () => screen.getByTestId("compare");
const at = () => root().style.getPropertyValue("--glowyx-image-compare-at");

/** The whole is 200 by 100, the two links are 40 wide: from 20 to 60, and from 140 to 180. */
beforeEach(() => {
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const text = this.tagName === "A" ? this.textContent : "";
    if (text === "The old floor") return new DOMRect(20, 60, 40, 20);
    if (text === "The new floor") return new DOMRect(140, 60, 40, 20);
    return new DOMRect(0, 0, 200, 100);
  });
});
afterEach(() => {
  vi.restoreAllMocks();
});
const pointer = (type: string, x: number, y = 50, more: PointerEventInit = {}) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    pointerType: "mouse",
    buttons: type === "pointerup" ? 0 : 1,
    clientX: x,
    clientY: y,
    ...more,
  });
const press = (target: Element, ...events: PointerEvent[]) =>
  act(() => {
    for (const event of events) target.dispatchEvent(event);
  });

it("names the control and says how much of the first side shows", () => {
  render(<Room defaultValue={60} />);
  expect(screen.getByRole("slider", { name: "The room, before and after" })).toHaveAttribute(
    "aria-valuetext",
    "Before 60%",
  );
  expect(at()).toBe("60%");
  expect(screen.getByRole("img", { name: "An empty room" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "The room with a sofa" })).toBeInTheDocument();
});

it("moves by a step with the arrows, by ten with the page keys, and shows one side with Home and End", async () => {
  const user = userEvent.setup();
  const [onValueChange, onValueCommitted] = [vi.fn(), vi.fn()];
  render(<Room step={2} onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
  act(() => slider().focus());
  await user.keyboard("{ArrowRight}{ArrowUp}{ArrowLeft}{PageUp}{End}{End}{PageDown}{Home}");
  const values = [52, 54, 52, 62, 100, 90, 0];
  expect(onValueChange.mock.calls.flat()).toEqual(values);
  expect(onValueCommitted.mock.calls.flat()).toEqual(values);
  expect(slider()).toHaveValue("0");
});

it("mirrors the keys and the pointer from right to left", async () => {
  const user = userEvent.setup();
  render(
    <div dir="rtl" style={{ direction: "rtl" }}>
      <Room />
    </div>,
  );
  act(() => slider().focus());
  await user.keyboard("{ArrowLeft}{ArrowLeft}{ArrowRight}");
  expect(slider()).toHaveValue("51");
  press(root(), pointer("pointerdown", 40), pointer("pointerup", 40));
  expect(slider()).toHaveValue("80");
});

it("goes down with the down arrow when it is upright, and the other way in a fade", async () => {
  const user = userEvent.setup();
  const { rerender } = render(<Room orientation="vertical" />);
  act(() => slider().focus());
  await user.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}");
  expect(slider()).toHaveValue("51");
  expect(slider()).toHaveAttribute("aria-orientation", "vertical");

  // The first side's label is at the start, so that is where all of it shows.
  rerender(<Room mode="fade" />);
  await user.keyboard("{ArrowLeft}{ArrowLeft}");
  expect(slider()).toHaveValue("53");
  expect(at()).toBe("47%");
  await user.keyboard("{Home}");
  expect(slider()).toHaveValue("100");
});

it("follows a drag between two steps, and says whole ones", () => {
  const [onValueChange, onValueCommitted] = [vi.fn(), vi.fn()];
  render(<Room onValueChange={onValueChange} onValueCommitted={onValueCommitted} />);
  press(root(), pointer("pointerdown", 60));
  expect(slider()).toHaveValue("30");
  expect(slider()).toHaveFocus();
  press(root(), pointer("pointermove", 81));
  expect(at()).toBe("40.5%");
  expect(onValueCommitted).not.toHaveBeenCalled();
  press(root(), pointer("pointerup", 81));
  expect(onValueChange.mock.calls.flat()).toEqual([30, 41]);
  expect(onValueCommitted.mock.calls).toEqual([[41]]);
});

it("puts back the value from before when a drag is broken off", () => {
  const onValueCommitted = vi.fn();
  render(<Room onValueCommitted={onValueCommitted} />);
  press(root(), pointer("pointerdown", 60), pointer("pointermove", 90));
  expect(slider()).toHaveValue("45");
  fireEvent.keyDown(window, { key: "Escape" });
  expect(slider()).toHaveValue("50");
  expect(onValueCommitted).not.toHaveBeenCalled();
});

it("doesn't jump when the handle is taken beside its middle", () => {
  render(<Room />);
  const handle = document.querySelector("[data-slot=image-compare-handle]") as Element;
  press(handle, pointer("pointerdown", 110));
  expect(slider()).toHaveValue("50");
  press(handle, pointer("pointermove", 130));
  expect(slider()).toHaveValue("61");
  press(handle, pointer("pointerup", 130));
});

it("goes from one end to the other in one drag, wherever the handle was taken", () => {
  render(<Room defaultValue={0} />);
  const handle = document.querySelector("[data-slot=image-compare-handle]") as Element;
  // At an end the whole handle is within the picture, and its middle beside the line.
  press(handle, pointer("pointerdown", 24), pointer("pointermove", 200));
  press(handle, pointer("pointerup", 200));
  expect(slider()).toHaveValue("100");
  press(handle, pointer("pointerdown", 176), pointer("pointermove", 0));
  press(handle, pointer("pointerup", 0));
  expect(slider()).toHaveValue("0");
});

it("waits with a finger until it is no scroll, and takes a tap", () => {
  const touch = { pointerType: "touch" };
  render(<Room />);
  press(root(), pointer("pointerdown", 60, 50, touch), pointer("pointermove", 62, 80, touch));
  press(root(), pointer("pointercancel", 62, 80, touch));
  expect(slider()).toHaveValue("50");
  press(root(), pointer("pointerdown", 60, 50, touch), pointer("pointerup", 60, 50, touch));
  expect(slider()).toHaveValue("30");
});

it("scrolls the page with a finger on an upright one, but on the handle", () => {
  const touch = { pointerType: "touch" };
  render(<Room orientation="vertical" />);
  expect(root().style.touchAction).toBe("auto");
  press(root(), pointer("pointerdown", 60, 20, touch), pointer("pointermove", 60, 70, touch));
  press(root(), pointer("pointercancel", 60, 70, touch));
  expect(slider()).toHaveValue("50");
  const handle = document.querySelector("[data-slot=image-compare-handle]") as Element;
  press(handle, pointer("pointerdown", 100, 50, touch), pointer("pointermove", 100, 70, touch));
  expect(slider()).toHaveValue("70");
  press(handle, pointer("pointerup", 100, 70, touch));
});

it("leaves a press on a link to the link, and a drag that begins on it to the line", () => {
  render(<Room />);
  const link = screen.getByRole("link", { name: "The new floor" });
  const onClick = vi.fn((event: Event) => event.preventDefault());
  link.addEventListener("click", onClick);
  press(link, pointer("pointerdown", 150), pointer("pointermove", 152), pointer("pointerup", 152));
  fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);
  expect(slider()).toHaveValue("50");

  press(link, pointer("pointerdown", 150), pointer("pointermove", 120), pointer("pointerup", 120));
  expect(slider()).toHaveValue("60");
  fireEvent.click(link);
  expect(onClick).toHaveBeenCalledTimes(1);
});

it("moves the line until what has the focus shows", () => {
  render(<Room defaultValue={10} />);
  act(() => screen.getByRole("link", { name: "The old floor" }).focus());
  expect(slider()).toHaveValue("32");
  act(() => screen.getByRole("link", { name: "The new floor" }).focus());
  expect(slider()).toHaveValue("32");
});

it("fades the side in that has the focus, and lets only that one be pressed", () => {
  render(<Room mode="fade" defaultValue={80} />);
  const after = document.querySelector("[data-slot=image-compare-after]") as Element;
  expect(after).toHaveClass("pointer-events-none");
  act(() => screen.getByRole("link", { name: "The new floor" }).focus());
  expect(slider()).toHaveValue("0");
  expect(after).not.toHaveClass("pointer-events-none");
});

it("follows its owner, also one that refuses", async () => {
  const user = userEvent.setup();
  const asked: number[] = [];
  const { unmount } = render(<Held asked={asked} />);
  act(() => slider().focus());
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect(slider()).toHaveValue("42");
  unmount();
  asked.length = 0;
  render(<Held asked={asked} refuse />);
  act(() => slider().focus());
  await user.keyboard("{ArrowRight}{ArrowRight}");
  expect(asked).toEqual([41, 41]);
  expect(slider()).toHaveValue("40");
  expect(at()).toBe("40%");
});

it("is in the form's data, and starts again when the form does", async () => {
  const user = userEvent.setup();
  render(
    <form data-testid="form">
      <Room name="share" defaultValue={30} />
      <button type="reset">Start again</button>
    </form>,
  );
  const sent = () => new FormData(screen.getByTestId<HTMLFormElement>("form")).get("share");
  act(() => slider().focus());
  await user.keyboard("{PageUp}");
  expect(sent()).toBe("40");
  await user.click(screen.getByRole("button", { name: "Start again" }));
  await vi.waitFor(() => expect(sent()).toBe("30"));
  expect(at()).toBe("30%");
});

it("does nothing while it is disabled, by itself or by a fieldset", () => {
  const onValueChange = vi.fn();
  const { rerender } = render(<Room disabled onValueChange={onValueChange} />);
  expect(slider()).toBeDisabled();
  press(root(), pointer("pointerdown", 60), pointer("pointerup", 60));
  rerender(
    <fieldset disabled>
      <Room onValueChange={onValueChange} />
    </fieldset>,
  );
  press(root(), pointer("pointerdown", 60), pointer("pointerup", 60));
  act(() => screen.getByRole("link", { name: "The new floor" }).focus());
  expect(onValueChange).not.toHaveBeenCalled();
});

it("keeps a value outside of its limits, or none at all, within them", () => {
  const { rerender } = render(<Room value={140} />);
  expect(at()).toBe("100%");
  rerender(<Room value={Number.NaN} />);
  expect(at()).toBe("50%");
});

it("has no control side by side", () => {
  render(<Room mode="side-by-side" />);
  expect(screen.queryByRole("slider")).toBeNull();
  expect(screen.getAllByRole("img")).toHaveLength(2);
});

it("draws both sides, cut, on a server, with a look of the owner's for the handle", () => {
  const html = renderToString(
    <ImageCompare defaultValue={30} beforeLabel="2019" afterLabel="2025">
      <ImageCompareBefore>One</ImageCompareBefore>
      <ImageCompareAfter>Two</ImageCompareAfter>
      <ImageCompareHandle>
        <b>Drag</b>
      </ImageCompareHandle>
    </ImageCompare>,
  );
  const page = document.createElement("div");
  page.innerHTML = html;
  expect(page.textContent).toBe("2019One2025TwoDrag");
  expect(html).toContain("--glowyx-image-compare-at:30%");
  // One control, whatever its look.
  expect(page.querySelectorAll("input")).toHaveLength(1);
  expect(page.querySelector("input")).toHaveAttribute("aria-valuetext", "2019 30%");
});
