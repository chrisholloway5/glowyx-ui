import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Fragment, StrictMode, useState } from "react";
import { createPortal } from "react-dom";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { setAnimations } from "../../../test/observers.js";
import { ViewSwap, ViewSwapPanel, type ViewSwapProps } from "./view-swap.js";

testEffectContract({
  slug: "view-swap",
  render: (props) => (
    <ViewSwap value="a" {...props}>
      <ViewSwapPanel value="a">First</ViewSwapPanel>
    </ViewSwap>
  ),
});

/** Makes every way out last until `end` is called. */
function lasting() {
  let end = () => {};
  const finished = new Promise<Animation>((resolve) => {
    end = () => resolve({} as Animation);
  });
  const effect = { getComputedTiming: () => ({ endTime: 200 }) } as unknown as AnimationEffect;
  setAnimations([{ playState: "running", finished, effect, finish: vi.fn() }]);
  return async () => {
    setAnimations([]);
    await act(async () => end());
  };
}

function Steps({ keepMounted, ...props }: { keepMounted?: boolean } & ViewSwapProps) {
  return (
    <ViewSwap {...props}>
      <ViewSwapPanel value="plan" keepMounted={keepMounted}>
        <input aria-label="Name" />
      </ViewSwapPanel>
      <Fragment key="rest">
        <ViewSwapPanel value="pay">Pay</ViewSwapPanel>
        <ViewSwapPanel value="done">Done</ViewSwapPanel>
      </Fragment>
    </ViewSwap>
  );
}

function Wizard() {
  const [value, setValue] = useState("plan");
  return (
    <>
      <button type="button" onClick={() => setValue(value === "plan" ? "pay" : "done")}>
        Next
      </button>
      <Steps value={value} />
    </>
  );
}

const panels = () => [...document.querySelectorAll<HTMLElement>("[data-view-swap-panel]")];
const way = () => panels().map((el) => el.style.getPropertyValue("--glowyx-view-swap-way"));

afterEach(() => {
  setAnimations([]);
  vi.restoreAllMocks();
});

describe("View Swap", () => {
  it("shows the view of its value alone, on a server too", () => {
    // React 18 leaves the CSS that comes along where it was drawn, and that names more than this view.
    const html = renderToString(<Steps value="pay" />).replace(/<style.*?<\/style>/gs, "");
    const views = html.match(/<div data-view-swap-panel.*/)?.[0];
    expect(views).toContain("Pay");
    expect(views).not.toMatch(/Done|Name|data-starting-style/);
  });

  it("makes the leaving view inert at once, and takes it away when it has gone", async () => {
    const onSettled = vi.fn();
    const { rerender } = render(<Steps value="pay" onSettled={onSettled} />);
    const end = lasting();
    rerender(<Steps value="done" onSettled={onSettled} />);
    const [pay, done] = panels();
    expect(pay).toHaveAttribute("inert");
    expect(pay).toHaveAttribute("aria-hidden", "true");
    expect(pay).toHaveAttribute("data-ending-style");
    expect(done).not.toHaveAttribute("inert");
    expect(onSettled).not.toHaveBeenCalled();
    await end();
    expect(panels()).toEqual([done]);
    expect(onSettled).toHaveBeenCalledExactlyOnceWith("done");
  });

  it("has two views on the page at most, however fast they change", async () => {
    const onSettled = vi.fn();
    const { rerender } = render(<Steps value="plan" onSettled={onSettled} />);
    const end = lasting();
    rerender(<Steps value="pay" onSettled={onSettled} />);
    rerender(<Steps value="done" onSettled={onSettled} />);
    expect(panels().map((el) => el.textContent)).toEqual(["Pay", "Done"]);
    await end();
    expect(panels().map((el) => el.textContent)).toEqual(["Done"]);
    expect(onSettled).toHaveBeenCalledExactlyOnceWith("done");
  });

  it("turns the same two round when it goes back on the way", async () => {
    const { rerender } = render(<Steps value="pay" />);
    const pay = panels()[0];
    const end = lasting();
    rerender(<Steps value="done" />);
    rerender(<Steps value="pay" />);
    expect(panels()[0]).toBe(pay);
    expect(pay).not.toHaveAttribute("inert");
    expect(panels()[1]).toHaveAttribute("inert");
    await end();
    expect(panels()).toEqual([pay]);
  });

  describe("which way", () => {
    it("follows the order in which the panels are written", () => {
      const { rerender } = render(<Steps value="plan" />);
      rerender(<Steps value="done" />);
      expect(way()).toEqual(["1"]);
      rerender(<Steps value="pay" />);
      expect(way()).toEqual(["-1"]);
    });

    it("follows `order` before that", () => {
      const order = ["done", "pay", "plan"];
      const { rerender } = render(<Steps value="plan" order={order} />);
      rerender(<Steps value="done" order={order} />);
      expect(way()).toEqual(["-1"]);
    });

    it("is what `direction` says", () => {
      const { rerender } = render(<Steps value="plan" />);
      rerender(<Steps value="done" direction="back" />);
      expect(way()).toEqual(["-1"]);
      rerender(<Steps value="plan" direction="forward" />);
      expect(way()).toEqual(["1"]);
    });

    it.runIf(hasServerComponents)("knows the order of panels from a server component", async () => {
      const views = await Promise.all(
        ["plan", "pay"].map((name) =>
          fromServer(
            <ViewSwapPanel key={name} value={name}>
              {name}
            </ViewSwapPanel>,
          ),
        ),
      );
      const { rerender } = render(<ViewSwap value="pay">{views}</ViewSwap>);
      rerender(<ViewSwap value="plan">{views}</ViewSwap>);
      expect(way()).toEqual(["-1"]);
    });

    it("takes a view that isn't in the list for a new one", () => {
      const { rerender } = render(<Steps value="pay" order={["pay"]} />);
      rerender(<Steps value="done" order={["pay"]} />);
      expect(way()).toEqual(["1"]);
    });
  });

  describe("the focus", () => {
    it("goes from the view that leaves to the new one", () => {
      const { rerender } = render(<Steps value="plan" />);
      act(() => screen.getByRole("textbox").focus());
      rerender(<Steps value="pay" />);
      expect(panels()[0]).toHaveTextContent("Pay");
      expect(panels()[0]).toHaveFocus();
    });

    it("goes to the new one from a list that the view had opened elsewhere on the page", () => {
      const page = (value: string) => (
        <ViewSwap value={value}>
          <ViewSwapPanel value="plan">
            {createPortal(<button type="button">Norway</button>, document.body)}
          </ViewSwapPanel>
          <ViewSwapPanel value="pay">Pay</ViewSwapPanel>
        </ViewSwap>
      );
      const { rerender } = render(page("plan"));
      act(() => screen.getByRole("button", { name: "Norway" }).focus());
      rerender(page("pay"));
      expect(panels()[0]).toHaveTextContent("Pay");
      expect(panels()[0]).toHaveFocus();
    });

    it("stays where it is outside", () => {
      const page = (value: string) => (
        <>
          <button type="button">Next</button>
          <Steps value={value} />
        </>
      );
      const { rerender } = render(page("plan"));
      const next = screen.getByRole("button", { name: "Next" });
      act(() => next.focus());
      rerender(page("pay"));
      expect(next).toHaveFocus();
    });
  });

  describe("views that stay", () => {
    it("keeps the words of a panel with keepMounted, and hides it", async () => {
      const { rerender } = render(<Steps value="plan" keepMounted />);
      await userEvent.type(screen.getByRole("textbox"), "Ada");
      rerender(<Steps value="pay" keepMounted />);
      expect(panels()).toHaveLength(2);
      expect(panels()[0]).toHaveAttribute("hidden");
      expect(screen.queryByRole("textbox")).toBeNull();
      rerender(<Steps value="plan" keepMounted />);
      expect(screen.getByRole("textbox")).toHaveValue("Ada");
      expect(panels()).toHaveLength(1);
    });

    it("has every view on the page with height tallest, the others held out of sight", () => {
      render(<Steps value="pay" height="tallest" />);
      expect(panels().map((el) => el.getAttribute("data-tallest"))).toEqual(["held", "", "held"]);
      expect(panels().some((el) => el.hidden)).toBe(false);
    });

    it("lets nobody into those, even where something in them makes itself visible", () => {
      render(<Steps value="pay" height="tallest" />);
      const away = (name: string) => panels().map((el) => el.hasAttribute(name));
      expect(away("inert")).toEqual([true, false, true]);
      expect(away("aria-hidden")).toEqual([true, false, true]);
    });
  });

  it("changes under StrictMode as it does without", async () => {
    render(<Wizard />, { wrapper: StrictMode });
    const next = screen.getByRole("button", { name: "Next" });
    await userEvent.click(next);
    expect(panels().map((el) => el.textContent)).toEqual(["Pay"]);
    await userEvent.click(next);
    expect(panels().map((el) => el.textContent)).toEqual(["Done"]);
  });

  it("warns of a value without a panel, and goes on from there", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const onSettled = vi.fn();
    const { rerender } = render(<Steps value="nowhere" onSettled={onSettled} />);
    expect(panels()).toEqual([]);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('"nowhere"'));
    rerender(<Steps value="pay" onSettled={onSettled} />);
    expect(panels()).toHaveLength(1);
    expect(onSettled).toHaveBeenCalledExactlyOnceWith("pay");
  });

  it("takes a value that is not a number like any other", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Steps value={Number.NaN} />);
    expect(panels()).toEqual([]);
    rerender(<Steps value="pay" />);
    expect(panels()).toHaveLength(1);
  });

  it("asks for a View Swap around a panel", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ViewSwapPanel value="a" />)).toThrow("must be inside a ViewSwap");
  });
});
