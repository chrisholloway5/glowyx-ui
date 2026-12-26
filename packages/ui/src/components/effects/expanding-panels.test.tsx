import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import {
  ExpandingPanel,
  ExpandingPanelContent,
  ExpandingPanels,
  type ExpandingPanelsProps,
} from "./expanding-panels.js";

const places = ["Coast", "Forest", "Lake"];
const panels = places.map((title) => (
  <ExpandingPanel key={title} value={title.toLowerCase()} title={title}>
    <ExpandingPanelContent>
      <a href="/go">Walks in the {title.toLowerCase()}</a>
    </ExpandingPanelContent>
  </ExpandingPanel>
));

testEffectContract({
  slug: "expanding-panels",
  render: (props) => <ExpandingPanels {...props}>{panels}</ExpandingPanels>,
});

const show = (props: Partial<ExpandingPanelsProps> = {}) =>
  render(
    <ExpandingPanels label="Places" {...props}>
      {panels}
    </ExpandingPanels>,
  );
const button = (name: string) => screen.getByRole("button", { name });
const open = () =>
  screen
    .getAllByRole("button")
    .filter((one) => one.getAttribute("aria-expanded") === "true")
    .map((one) => one.querySelector("[data-expanding-panels-title]")?.textContent);
const panelOf = (name: string) => button(name).closest("[data-slot=expanding-panel]") as Element;

describe("Expanding Panels", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts with the first one open, or the one it is told", () => {
    show().unmount();
    show({ defaultValue: "lake" });
    expect(open()).toEqual(["Lake"]);
  });

  it("opens the first one without being told", () => {
    show();
    expect(open()).toEqual(["Coast"]);
  });

  it("opens one with a press and closes the other, and says why", () => {
    const onValueChange = vi.fn();
    show({ onValueChange });
    fireEvent.click(button("Lake"));
    expect(open()).toEqual(["Lake"]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith("lake", {
      reason: "press",
      event: expect.any(MouseEvent),
    });
  });

  it("keeps the open one open when it is pressed", () => {
    const onValueChange = vi.fn();
    show({ onValueChange });
    expect(button("Coast")).toHaveAttribute("aria-disabled", "true");
    expect(button("Lake")).not.toHaveAttribute("aria-disabled");
    fireEvent.click(button("Coast"));
    expect(open()).toEqual(["Coast"]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("opens for a pointer that rests, and not for one that crosses", () => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    show({ onValueChange });
    const mouse = { pointerType: "mouse" };
    fireEvent.pointerEnter(panelOf("Forest"), mouse);
    act(() => void vi.advanceTimersByTime(60));
    fireEvent.pointerLeave(panelOf("Forest"), mouse);
    fireEvent.pointerEnter(panelOf("Lake"), mouse);
    act(() => void vi.advanceTimersByTime(60));
    expect(open()).toEqual(["Coast"]);
    act(() => void vi.advanceTimersByTime(60));
    expect(open()).toEqual(["Lake"]);
    expect(onValueChange.mock.calls.map(([value, { reason }]) => [value, reason])).toEqual([
      ["lake", "hover"],
    ]);
    // It stays open: with none open the row would fall together.
    fireEvent.pointerLeave(panelOf("Lake"), mouse);
    act(() => void vi.advanceTimersByTime(1000));
    expect(open()).toEqual(["Lake"]);
  });

  // React draws what a timer asks for a little later, and the pointer may be back by then.
  it.each([
    ["rests", () => fireEvent.pointerEnter(panelOf("Coast"), { pointerType: "mouse" })],
    ["presses", () => fireEvent.click(button("Coast"))],
  ])("opens the last one again for a pointer that %s there just as another opens", (_, back) => {
    vi.useFakeTimers();
    const onValueChange = vi.fn();
    show({ onValueChange });
    fireEvent.pointerEnter(panelOf("Forest"), { pointerType: "mouse" });
    act(() => {
      vi.advanceTimersByTime(100);
      fireEvent.pointerLeave(panelOf("Forest"), { pointerType: "mouse" });
      back();
    });
    act(() => void vi.advanceTimersByTime(100));
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["forest", "coast"]);
    expect(open()).toEqual(["Coast"]);
  });

  it.each([
    ["a finger", {}, "touch"],
    ["any pointer when only a press may", { expandOn: "press" as const }, "mouse"],
  ])("doesn't open under %s", (_, props, pointerType) => {
    vi.useFakeTimers();
    show(props);
    fireEvent.pointerEnter(panelOf("Lake"), { pointerType });
    act(() => void vi.advanceTimersByTime(1000));
    expect(open()).toEqual(["Coast"]);
  });

  it("doesn't take the panel away from under the keyboard", () => {
    vi.useFakeTimers();
    show();
    const rests = () => {
      fireEvent.pointerEnter(panelOf("Lake"), { pointerType: "mouse" });
      act(() => void vi.advanceTimersByTime(200));
      fireEvent.pointerLeave(panelOf("Lake"), { pointerType: "mouse" });
    };
    const link = screen.getByRole("link", { name: "Walks in the coast" });
    act(() => link.focus());
    rests();
    expect(open()).toEqual(["Coast"]);
    act(() => link.blur());
    rests();
    expect(open()).toEqual(["Lake"]);
  });

  it("doesn't open for the focus alone", () => {
    show();
    act(() => button("Lake").focus());
    expect(open()).toEqual(["Coast"]);
  });

  it("leaves the choice to an owner", () => {
    const { rerender } = show({ value: "coast" });
    fireEvent.click(button("Lake"));
    expect(open()).toEqual(["Coast"]);
    rerender(
      <ExpandingPanels label="Places" value="lake">
        {panels}
      </ExpandingPanels>,
    );
    expect(open()).toEqual(["Lake"]);
  });

  it("opens the first one when the open one is taken away", () => {
    render(<Shrinking />);
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    expect(open()).toEqual(["Coast"]);
  });

  it("names each button once, in a heading, and points to what it shows", () => {
    show({ headingLevel: 2 });
    expect(screen.getByRole("group")).toHaveAccessibleName("Places");
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toHaveLength(3);
    const id = button("Coast").getAttribute("aria-controls");
    expect(document.getElementById(id as string)).toHaveTextContent("Walks in the coast");
  });

  it("points to nothing when a panel has nothing to show", () => {
    render(
      <ExpandingPanels>
        <ExpandingPanel value="a" title="Alone" />
      </ExpandingPanels>,
    );
    expect(button("Alone")).not.toHaveAttribute("aria-controls");
    expect(open()).toEqual(["Alone"]);
  });

  it("has room for no panels at all", () => {
    const { container } = render(<ExpandingPanels>{[]}</ExpandingPanels>);
    expect(container.querySelector("[data-glowyx-expanding-panels]")).not.toBeNull();
  });

  it("takes a panel from a component of the caller's, as long as somebody says which is open", () => {
    render(
      <ExpandingPanels defaultValue="own">
        <Own />
      </ExpandingPanels>,
    );
    expect(open()).toEqual(["Own"]);
  });

  it("says where a part belongs", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ExpandingPanel value="a" title="A" />)).toThrow(/inside ExpandingPanels/);
    expect(() => render(<ExpandingPanelContent />)).toThrow(/inside an ExpandingPanel/);
    vi.restoreAllMocks();
  });
});

function Own() {
  return <ExpandingPanel value="own" title="Own" />;
}

function Shrinking() {
  const [all, setAll] = useState(true);
  return (
    <>
      <ExpandingPanels defaultValue="lake">{all ? panels : panels.slice(0, 2)}</ExpandingPanels>
      <button type="button" aria-label="Remove" onClick={() => setAll(false)} />
    </>
  );
}
