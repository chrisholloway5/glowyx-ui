import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type MockAnimation, recordAnimate, setReducedMotion } from "../../../test/observers.js";
import { SmoothList, SmoothListItem, type SmoothListProps } from "./smooth-list.js";

/** An item with a state of its own, which only the same element keeps. */
function Task({ name, onDone }: { name: string; onDone?: () => void }) {
  const [count, setCount] = useState(0);
  return (
    <SmoothListItem>
      <span>{name}</span>
      <button type="button" onClick={() => setCount(count + 1)}>
        {`${name} counted ${count}`}
      </button>
      <button type="button" onClick={onDone}>{`${name} done`}</button>
    </SmoothListItem>
  );
}

const Names = ({ names, ...props }: { names: string[] } & SmoothListProps) => (
  <SmoothList data-testid="list" {...props}>
    {names.map((name) => (
      <Task key={name} name={name} />
    ))}
  </SmoothList>
);

/** Its value is a price, and says nothing about which share it is. */
const Share = ({ value }: { value: number }) => (
  <SmoothListItem>
    <span>{value}</span>
  </SmoothListItem>
);

const items = () => [...screen.getByTestId("list").querySelectorAll<HTMLElement>("li")];
const nameOf = (item: Element) => item.querySelector("span")?.textContent;
const staying = () => items().filter((el) => !el.hasAttribute("data-leaving"));
const leaving = () => items().filter((el) => el.hasAttribute("data-leaving"));

let made: MockAnimation[];
/** Ends what has begun until now, as the browser does. */
const finish = () =>
  act(() => {
    for (const animation of made.splice(0)) {
      if (animation.cancel.mock.calls.length === 0) {
        animation.onfinish?.call(animation as Animation, {} as AnimationPlaybackEvent);
      }
    }
  });
const madeFor = (item: Element | undefined) =>
  made.filter(({ target }) => target === item).map(({ keyframes }) => keyframes as Keyframe[]);

describe("SmoothList", () => {
  beforeEach(() => {
    made = recordAnimate();
    // Each item is 100 px wide and 20 px high, and stands below the one before it that is in the flow.
    const topOf = (el: Element) => {
      const row = [...(el.parentElement?.children ?? [])].filter(
        (one) => one.localName === "li" && !one.hasAttribute("data-leaving"),
      );
      return Math.max(0, row.indexOf(el)) * 20;
    };
    vi.spyOn(Element.prototype, "getClientRects").mockReturnValue([{}] as unknown as DOMRectList);
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return topOf(this);
    });
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (
      this: Element,
    ) {
      return this.localName === "li"
        ? new DOMRect(8, 50 + topOf(this), 100, 20)
        : new DOMRect(8, 50, 100, 200);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    setReducedMotion(false);
  });

  it("is a list with its items on the server, and nothing else", () => {
    const html = renderToString(<Names names={["Oak", "Elm"]} />);
    expect(html.match(/<li/g)).toHaveLength(2);
    expect(html).toContain('role="list"');
    expect(html).not.toMatch(/inert|data-leaving|<style/);
    expect(
      renderToString(
        <SmoothList render={<div />} empty={<p>None</p>}>
          {[]}
        </SmoothList>,
      ),
    ).toMatch(/^<div[^>]*><p>None<\/p><\/div>$/);
  });

  it("moves nothing on the first render, and passes the rest on", () => {
    const ref = createRef<HTMLElement>();
    render(
      <SmoothList ref={ref} className="grid" id="trees">
        <Task key="Oak" name="Oak" />
        <Task key="Elm" name="Elm" />
      </SmoothList>,
    );
    expect(made).toEqual([]);
    expect(ref.current).toBe(screen.getByRole("list"));
    expect(ref.current).toHaveClass("grid");
    expect(ref.current).toHaveAttribute("id", "trees");
  });

  it("lets an item that is sorted start at its old place", () => {
    const { rerender } = render(<Names names={["Oak", "Elm", "Ash"]} />);
    const [oak, elm, ash] = items();
    rerender(<Names names={["Ash", "Elm", "Oak"]} />);
    // The page has the new order at once.
    expect(items()).toEqual([ash, elm, oak]);
    expect(madeFor(ash)[0]?.[0]).toMatchObject({ translate: "0px 40px" });
    expect(madeFor(oak)[0]?.[0]).toMatchObject({ translate: "0px -40px" });
    expect(madeFor(elm)).toEqual([]);
  });

  it("knows its items by their value also where the key is their place", () => {
    const byPlace = (names: string[]) => (
      <SmoothList data-testid="list">
        {names.map((name, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: that is what this test is about
          <SmoothListItem key={i} value={name}>
            <span>{name}</span>
          </SmoothListItem>
        ))}
      </SmoothList>
    );
    const { rerender } = render(byPlace(["Oak", "Elm"]));
    const [oak, elm] = items();
    rerender(byPlace(["Elm", "Oak"]));
    expect(items()).toEqual([elm, oak]);
  });

  it("knows a component round an item by its key, whatever its own value means", () => {
    const at = (price: number) => (
      <SmoothList data-testid="list">
        <Share key="oak" value={price} />
        <Share key="elm" value={7} />
      </SmoothList>
    );
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(at(5));
    const before = items();
    rerender(at(6));
    rerender(at(7));
    expect(items()).toEqual(before);
    expect(items().map(nameOf)).toEqual(["7", "7"]);
    expect(warn).not.toHaveBeenCalled();
  });

  it("holds an item that leaves at its old place, inert, until it has faded", () => {
    const onSettled = vi.fn();
    const { rerender } = render(<Names names={["Oak", "Elm", "Ash"]} onSettled={onSettled} />);
    const [oak, elm, ash] = items();
    rerender(<Names names={["Oak", "Ash"]} onSettled={onSettled} />);
    expect(staying()).toEqual([oak, ash]);
    expect(leaving()).toEqual([elm]);
    expect(elm).toHaveAttribute("inert");
    expect(elm).toHaveClass("absolute!");
    expect(elm?.style.getPropertyValue("--glowyx-smooth-list-y")).toBe("20px");
    expect(elm?.style.getPropertyValue("--glowyx-smooth-list-width")).toBe("100px");
    expect(madeFor(elm)[0]?.[1]).toMatchObject({ opacity: "0" });
    // The next one closes the gap in the same step.
    expect(madeFor(ash)[0]?.[0]).toMatchObject({ translate: "0px 20px" });
    expect(onSettled).not.toHaveBeenCalled();
    finish();
    expect(items()).toEqual([oak, ash]);
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("turns an item round that comes back while it leaves, with its state", async () => {
    const { rerender } = render(<Names names={["Oak", "Elm"]} />);
    await userEvent.click(screen.getByRole("button", { name: "Elm counted 0" }));
    const elm = items()[1];
    rerender(<Names names={["Oak"]} />);
    const [exit] = made.filter(({ target }) => target === elm);
    const late = [...made];
    rerender(<Names names={["Elm", "Oak"]} />);
    expect(items()[0]).toBe(elm);
    expect(elm).not.toHaveAttribute("inert");
    expect(elm).not.toHaveAttribute("data-leaving");
    expect(exit?.cancel).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Elm counted 1" })).toBeInTheDocument();
    // The end of the first change, which is still to come, doesn't take it out.
    act(() => {
      for (const one of late) one.onfinish?.call(one as Animation, {} as AnimationPlaybackEvent);
    });
    finish();
    expect(items()).toHaveLength(2);
  });

  it("ends in the right list after quick typing", () => {
    const all = ["Oak", "Elm", "Ash", "Fir", "Yew"];
    const onSettled = vi.fn();
    const list = (letters: string) => (
      <Names
        names={all.filter((name) => name.toLowerCase().includes(letters))}
        onSettled={onSettled}
      />
    );
    const { rerender } = render(list(""));
    for (const letters of ["a", "as", "ash", "as", "", "e", "ew"]) rerender(list(letters));
    expect(staying().map(nameOf)).toEqual(["Yew"]);
    finish();
    expect(items().map(nameOf)).toEqual(["Yew"]);
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("lets an item that a render leaves in its place go on with its glide", () => {
    const { rerender } = render(<Names names={["Oak", "Elm"]} />);
    rerender(<Names names={["Elm", "Oak"]} />);
    const before = made.length;
    rerender(<Names names={["Elm", "Oak"]} />);
    expect(made).toHaveLength(before);
    expect(made.every(({ cancel }) => cancel.mock.calls.length === 0)).toBe(true);
  });

  it.each(["fade", "zoom"] as const)("brings a new item in with a %s", (variant) => {
    const { rerender } = render(<Names names={["Oak"]} variant={variant} />);
    rerender(<Names names={["Oak", "Elm"]} variant={variant} />);
    expect(madeFor(items()[1])[0]?.[0]).toMatchObject({
      opacity: "0",
      scale: variant === "zoom" ? "0.96" : "1",
    });
    expect(madeFor(items()[0])).toEqual([]);
  });

  it("changes more than 200 items at once", () => {
    const names = Array.from({ length: 201 }, (_, i) => `Tree ${i}`);
    const { rerender } = render(<Names names={names} />);
    rerender(<Names names={names.slice(0, 1)} />);
    expect(items()).toHaveLength(1);
    expect(made).toEqual([]);
    rerender(<Names names={names.slice(0, 200)} />);
    expect(made.length).toBeGreaterThan(0);
  });

  it.each([
    ["animate is false", { animate: false }, () => {}],
    ["there is no time", { duration: 0 }, () => {}],
    ["the time is no number", { duration: Number.NaN }, () => {}],
    ["people ask for less motion", {}, () => setReducedMotion(true)],
    ["the browser can't", {}, () => Reflect.deleteProperty(Element.prototype, "animate")],
  ])("changes at once when %s", (_, props, prepare) => {
    prepare();
    const onSettled = vi.fn();
    const { rerender } = render(<Names names={["Oak", "Elm"]} {...props} onSettled={onSettled} />);
    rerender(<Names names={["Ash", "Oak"]} {...props} onSettled={onSettled} />);
    expect(items().map(nameOf)).toEqual(["Ash", "Oak"]);
    expect(leaving()).toEqual([]);
    expect(made).toEqual([]);
    expect(onSettled).toHaveBeenCalledTimes(1);
    rerender(<Names names={["Ash", "Oak"]} {...props} onSettled={onSettled} />);
    expect(onSettled).toHaveBeenCalledTimes(1);
  });

  it("shows what stands for no items once the last one has faded", () => {
    const empty = <li>Nothing found</li>;
    const { rerender } = render(<Names names={["Oak"]} empty={empty} />);
    rerender(<Names names={[]} empty={empty} />);
    expect(screen.queryByText("Nothing found")).toBeNull();
    expect(screen.getByTestId("list")).toHaveAttribute("data-emptying");
    finish();
    expect(screen.getByText("Nothing found")).toBeInTheDocument();
    expect(screen.getByTestId("list")).not.toHaveAttribute("data-emptying");
    rerender(<Names names={["Oak"]} empty={empty} />);
    expect(screen.queryByText("Nothing found")).toBeNull();
  });

  describe("the focus", () => {
    const button = (name: string) => screen.getByRole("button", { name });

    it("stays on an item that moves", async () => {
      const { rerender } = render(<Names names={["Oak", "Elm"]} />);
      act(() => button("Elm done").focus());
      rerender(<Names names={["Elm", "Oak"]} />);
      expect(button("Elm done")).toHaveFocus();
    });

    it.each([true, false])("goes on when its item leaves, animate %s", (animate) => {
      const { rerender } = render(<Names names={["Oak", "Elm", "Ash"]} animate={animate} />);
      act(() => button("Elm done").focus());
      rerender(<Names names={["Oak", "Ash"]} animate={animate} />);
      expect(button("Ash done")).toHaveFocus();
      rerender(<Names names={["Oak"]} animate={animate} />);
      expect(button("Oak done")).toHaveFocus();
      rerender(<Names names={[]} animate={animate} />);
      expect(screen.getByTestId("list")).toHaveFocus();
    });

    it("goes on to the next item where the items are buttons themselves", () => {
      const list = (names: string[]) => (
        <SmoothList render={<div />}>
          {names.map((name) => (
            <SmoothListItem key={name} render={<button type="button" />}>
              {name}
            </SmoothListItem>
          ))}
        </SmoothList>
      );
      const { rerender } = render(list(["Oak", "Elm", "Ash"]));
      act(() => button("Elm").focus());
      rerender(list(["Oak", "Ash"]));
      expect(button("Ash")).toHaveFocus();
      rerender(list(["Oak"]));
      expect(button("Oak")).toHaveFocus();
    });

    it("is left where the page has put it", () => {
      const { rerender } = render(
        <>
          <Names names={["Oak", "Elm"]} />
          <input />
        </>,
      );
      act(() => screen.getByRole("textbox").focus());
      rerender(
        <>
          <Names names={["Oak"]} />
          <input />
        </>,
      );
      expect(screen.getByRole("textbox")).toHaveFocus();
    });
  });

  it("warns once of two items with one value, and shows both", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const twins = (names: string[]) => (
      <SmoothList data-testid="list">
        {names.map((name, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: two have the same name
          <SmoothListItem key={i} value={name}>
            <span>{name}</span>
          </SmoothListItem>
        ))}
      </SmoothList>
    );
    const { rerender } = render(twins(["Twin", "Twin"]));
    expect(items()).toHaveLength(2);
    rerender(twins(["Twin", "Twin", "Oak"]));
    expect(items()).toHaveLength(3);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"Twin"');
  });

  it("looks into fragments, and works in strict mode", () => {
    const list = (more: boolean) => (
      <StrictMode>
        <SmoothList data-testid="list">
          <Task key="oak" name="Oak" />
          {more && (
            <>
              <Task key="elm" name="Elm" />
              <Task key="ash" name="Ash" />
            </>
          )}
        </SmoothList>
      </StrictMode>
    );
    const { rerender } = render(list(true));
    rerender(list(false));
    expect(leaving().map(nameOf)).toEqual(["Elm", "Ash"]);
    finish();
    expect(items().map(nameOf)).toEqual(["Oak"]);
  });

  it("says nothing once it is gone", () => {
    const onSettled = vi.fn();
    const { rerender, unmount } = render(<Names names={["Oak"]} onSettled={onSettled} />);
    rerender(<Names names={["Oak", "Elm"]} onSettled={onSettled} />);
    const running = [...made];
    unmount();
    act(() => {
      for (const one of running) one.onfinish?.call(one as Animation, {} as AnimationPlaybackEvent);
    });
    expect(onSettled).not.toHaveBeenCalled();
  });
});
