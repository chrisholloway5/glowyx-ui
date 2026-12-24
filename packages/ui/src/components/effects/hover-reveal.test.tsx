import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { forwardRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  HoverReveal,
  HoverRevealContent,
  HoverRevealMedia,
  type HoverRevealProps,
} from "./hover-reveal.js";

const Card = forwardRef<HTMLElement, HoverRevealProps>(function Card(props, ref) {
  return (
    <HoverReveal ref={ref} {...props}>
      <HoverRevealMedia>
        <img src="data:," alt="A boathouse" />
      </HoverRevealMedia>
      <HoverRevealContent aside="Boathouse">
        <button type="button">Read on</button>
      </HoverRevealContent>
    </HoverReveal>
  );
});

testEffectContract({ slug: "hover-reveal", render: (props) => <Card {...props} /> });

afterEach(() => {
  vi.restoreAllMocks();
});

const frame = () => document.querySelector("[data-glowyx-hover-reveal]") as HTMLElement;
const pane = () => document.querySelector("[data-hover-reveal-content]") as HTMLElement;
const mouse = { pointerType: "mouse" };

describe("HoverReveal", () => {
  it("opens under a pointer, stays on the content, and closes when the pointer goes", () => {
    const onOpenChange = vi.fn();
    render(<Card onOpenChange={onOpenChange} />);
    expect(pane()).not.toHaveAttribute("data-open");
    fireEvent.pointerEnter(frame(), mouse);
    expect(pane()).toHaveAttribute("data-open");
    fireEvent.pointerMove(screen.getByRole("button"), mouse);
    expect(pane()).toHaveAttribute("data-open");
    fireEvent.pointerLeave(frame(), mouse);
    expect(pane()).not.toHaveAttribute("data-open");
    expect(onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason])).toEqual([
      [true, "hover"],
      [false, "hover"],
    ]);
  });

  it("is read by a screen reader while it is closed", () => {
    render(<Card />);
    expect(screen.getByRole("button", { name: "Read on" })).toBeInTheDocument();
    expect(screen.getByText("Boathouse")).toBeInTheDocument();
  });

  it("opens for the focus inside, and keeps it while the pointer goes elsewhere", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Card />
        <button type="button">After</button>
      </>,
    );
    await user.tab();
    expect(screen.getByRole("button", { name: "Read on" })).toHaveFocus();
    expect(pane()).toHaveAttribute("data-open");
    fireEvent.pointerEnter(frame(), mouse);
    fireEvent.pointerLeave(frame(), mouse);
    expect(pane()).toHaveAttribute("data-open");
    await user.tab();
    expect(pane()).not.toHaveAttribute("data-open");
  });

  it("closes with Escape until the next hover, and keeps that press from a dialog around it", () => {
    const around = vi.fn();
    document.addEventListener("keydown", around);
    render(<Card />);
    fireEvent.pointerEnter(frame(), mouse);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(pane()).not.toHaveAttribute("data-open");
    expect(around).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(around).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", around);
    fireEvent.pointerLeave(frame(), mouse);
    fireEvent.pointerEnter(frame(), mouse);
    expect(pane()).toHaveAttribute("data-open");
  });

  it("leaves Escape alone when nobody points at a card that is open from the start", () => {
    render(<Card defaultOpen />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(pane()).toHaveAttribute("data-open");
  });

  it("lets Escape through once its owner has kept it open", () => {
    const around = vi.fn();
    document.addEventListener("keydown", around);
    render(<Card open />);
    fireEvent.pointerEnter(frame(), mouse);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(around).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(around).toHaveBeenCalledTimes(1);
    document.removeEventListener("keydown", around);
  });

  it.each([false, null, ""])("has no line that stays for an aside of %j", (aside) => {
    render(
      <HoverReveal>
        <HoverRevealContent aside={aside}>Words</HoverRevealContent>
      </HoverReveal>,
    );
    expect(pane()).not.toHaveAttribute("data-aside");
  });

  it("does what its owner says", () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<Card open={false} onOpenChange={onOpenChange} />);
    fireEvent.pointerEnter(frame(), mouse);
    expect(onOpenChange).toHaveBeenCalledWith(true, expect.objectContaining({ reason: "hover" }));
    expect(pane()).not.toHaveAttribute("data-open");
    rerender(<Card open onOpenChange={onOpenChange} />);
    expect(pane()).toHaveAttribute("data-open");
  });

  it.each([
    ["a wide card", 400, 100, 60, 20, "left"],
    ["a wide card", 400, 100, 60, 2, "top"],
    ["a tall card", 100, 400, 5, 90, "left"],
    ["a tall card", 100, 400, 60, 395, "bottom"],
  ])("comes into %s by the edge the pointer came in by", (_, width, height, x, y, edge) => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, width, height),
    );
    render(<Card from="pointer" />);
    fireEvent.pointerEnter(frame(), { ...mouse, clientX: x, clientY: y });
    expect(pane()).toHaveAttribute("data-edge", edge);
    fireEvent.pointerLeave(frame(), { ...mouse, clientX: width + 1, clientY: height / 2 });
    expect(pane()).toHaveAttribute("data-edge", "right");
  });

  it("has a button for touch and the keyboard that says whether it is open", async () => {
    const user = userEvent.setup();
    render(<Card touch="tap" label="About the boathouse" />);
    const button = screen.getByRole("button", { name: "About the boathouse" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    act(() => button.focus());
    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(pane()).toHaveAttribute("data-open");
    await user.keyboard("{Enter}");
    expect(pane()).not.toHaveAttribute("data-open");
  });

  it("opens under a finger, and closes with a press elsewhere", () => {
    render(<Card />);
    fireEvent.pointerUp(frame(), { pointerType: "touch" });
    expect(pane()).toHaveAttribute("data-open");
    fireEvent.pointerDown(document.body, { pointerType: "touch", isPrimary: true });
    fireEvent.pointerUp(document.body, { pointerType: "touch", isPrimary: true });
    fireEvent.click(document.body);
    expect(pane()).not.toHaveAttribute("data-open");
  });

  it("has no button in a link, and says why in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <HoverReveal touch="tap" render={<a href="#walk" />}>
        <HoverRevealContent>Four days on foot</HoverRevealContent>
      </HoverReveal>,
    );
    expect(screen.queryByRole("button")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(pane()).toHaveAttribute("data-touch", "shown");
    fireEvent.pointerUp(frame(), { pointerType: "touch" });
    expect(pane()).not.toHaveAttribute("data-open");
  });
});
