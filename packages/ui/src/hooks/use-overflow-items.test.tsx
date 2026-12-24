import { act, render, screen } from "@testing-library/react";
import { type CSSProperties, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { MockResizeObserver, triggerResize } from "../../test/observers.js";
import { type UseOverflowItemsOptions, useOverflowItems } from "./use-overflow-items.js";

const names = ["Reply", "Forward", "Archive", "Move", "Delete"];

/** jsdom lays nothing out, but it does give back a width that is set: 50px for each item, 30px for "More". */
function Row({
  width = 290,
  labels = names,
  itemWidth = 50,
  itemStyle,
  moreWidth = () => 30,
  withMore = true,
  ...options
}: Partial<UseOverflowItemsOptions> & {
  width?: number | "auto";
  labels?: readonly string[];
  itemWidth?: number | "auto";
  itemStyle?: CSSProperties;
  moreWidth?: (hidden: number) => number;
  withMore?: boolean;
}) {
  const { ref, itemRef, moreRef, hidden } = useOverflowItems({ count: labels.length, ...options });
  return (
    <>
      <div ref={ref} data-testid="row" style={{ display: "flex", columnGap: 10, width }}>
        {labels.map((label, index) => (
          <button
            key={label}
            ref={itemRef(index)}
            type="button"
            style={{ boxSizing: "border-box", width: itemWidth, ...itemStyle }}
          >
            {label}
          </button>
        ))}
        {withMore && hidden.size > 0 && (
          <button
            ref={moreRef}
            type="button"
            style={{ boxSizing: "border-box", width: moreWidth(hidden.size) }}
          >
            More
          </button>
        )}
      </div>
      <output>{[...hidden].map((index) => labels[index]).join()}</output>
    </>
  );
}

const hidden = () => screen.getByRole("status").textContent;
const item = (name: string) => screen.getByText(name, { selector: "button" });
const more = () => screen.queryByText("More");

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useOverflowItems", () => {
  it("hides nothing and asks for no button when everything fits", () => {
    render(<Row />);
    expect(hidden()).toBe("");
    expect(more()).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(5);
  });

  it("hides from the end what doesn't fit beside the button, before the first paint", () => {
    // 3 × (50 + 10) + 30 = 210
    render(<Row width={210} />);
    expect(hidden()).toBe("Move,Delete");
    expect(more()).toBeVisible();
    expect(item("Archive")).toBeVisible();
    expect(item("Move")).not.toBeVisible();
    expect(item("Move")).toHaveAttribute("inert");
    expect(item("Move").style.position).toBe("fixed");
  });

  it("brings the last item back when exactly its width is free", () => {
    const { rerender } = render(<Row width={289} />);
    expect(hidden()).toBe("Delete");
    rerender(<Row width={290} />);
    act(() => triggerResize(screen.getByTestId("row")));
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("");
    expect(more()).toBeNull();
    expect(item("Delete")).toBeVisible();
    expect(item("Delete")).not.toHaveAttribute("inert");
  });

  it("gives a hidden item its own style back", () => {
    const style: CSSProperties = { position: "relative", visibility: "visible" };
    const { rerender } = render(<Row width={210} itemStyle={style} />);
    expect(item("Delete").style.position).toBe("fixed");
    rerender(<Row width={210} itemStyle={style} labels={["Reply", "Delete"]} />);
    expect(hidden()).toBe("");
    expect(item("Delete").style.position).toBe("relative");
    expect(item("Delete").style.left).toBe("");
  });

  it("puts what it hides where no box can be scrolled to, whatever the item's own direction", () => {
    const { unmount } = render(<Row width={210} itemStyle={{ direction: "rtl" }} />);
    expect(item("Delete").style.position).toBe("fixed");
    expect(item("Delete").style.left).toBe("-99999px");
    unmount();
    const from = document.body.appendChild(document.createElement("div"));
    from.style.direction = "rtl";
    render(<Row width={210} itemStyle={{ direction: "ltr" }} />, { container: from });
    expect(item("Delete").style.right).toBe("-99999px");
    expect(item("Delete").style.left).toBe("auto");
  });

  it("comes to rest when the button gets narrower with more hidden", () => {
    // As "+11" is narrower than "+10": either answer asks for the other one.
    const moreWidth = (hidden: number) => (hidden === 2 ? 31 : 30);
    render(<Row width={210} moreWidth={moreWidth} />);
    const seen: (string | null)[] = [];
    for (let i = 0; i < 8; i++) {
      const button = more();
      if (button) act(() => triggerResize(button));
      act(() => vi.advanceTimersByTime(16));
      seen.push(hidden());
    }
    expect(new Set(seen.slice(4))).toEqual(new Set(["Archive,Move,Delete"]));
  });

  it.each([
    // Each as wide as the row while it shows, as in a list that isn't laid out in a line.
    [290, 50, "Reply,Forward,Archive,Move,Delete"],
    // Each with a `flex-basis`, which only holds in the row. Two of them and the button fit.
    [100, 20, "Archive,Move,Delete"],
  ])(
    "comes to rest when an item %dpx wide is %dpx wide once it is hidden",
    (seen, away, expected) => {
      const style = document.head.appendChild(document.createElement("style"));
      style.textContent = `button { width: ${seen}px } button[inert] { width: ${away}px }`;
      onTestFinished(() => style.remove());
      render(<Row itemStyle={{ width: "" }} />);
      const button = more();
      expect(button).toBeVisible();
      for (let i = 0; i < 4; i++) {
        expect(hidden()).toBe(expected);
        // Nobody could press a button that is a new one in each frame.
        expect(more()).toBe(button);
        act(() => triggerResize(item("Delete")));
        act(() => vi.advanceTimersByTime(16));
      }
      expect(vi.getTimerCount()).toBe(0);
    },
  );

  it("lets a long row go on in the next frame when each item that goes makes the button wider", () => {
    // Each time the button has room for all but one of what it names. React gives up on fifty in a row.
    const labels = Array.from({ length: 60 }, (_, index) => `Item ${index}`);
    render(<Row labels={labels} width={3589} moreWidth={(hidden) => 61 * hidden} />);
    act(() => vi.advanceTimersByTime(16 * 15));
    expect(hidden()).toBe(labels.join());
    expect(vi.getTimerCount()).toBe(0);
  });

  it("comes to rest when it takes many answers to get back to the first", () => {
    // It hides 21, 22, 23, 24 and 25, each time for a wider button. Then all seem to fit, as each is
    // only 10px wide out of the row, and it starts again.
    const style = document.head.appendChild(document.createElement("style"));
    style.textContent = "button { width: 90px } button[inert] { width: 10px }";
    onTestFinished(() => style.remove());
    const labels = Array.from({ length: 40 }, (_, index) => `Item ${index}`);
    const moreWidth = (hidden: number) => (hidden < 25 ? 100 * hidden - 1960 : 1);
    render(<Row labels={labels} width={1990} itemStyle={{ width: "" }} moreWidth={moreWidth} />);
    act(() => vi.advanceTimersByTime(16 * 5));
    expect(hidden()).toBe(labels.slice(15).join());
    expect(vi.getTimerCount()).toBe(0);
  });

  it("follows an item that gets wider and narrower time after time", () => {
    render(<Row width={270} />);
    for (const [width, expected] of Array.from({ length: 4 }).flatMap(
      () =>
        [
          [50, "Delete"],
          [60, "Move,Delete"],
        ] as const,
    )) {
      item("Reply").style.width = `${width}px`;
      act(() => triggerResize(item("Reply")));
      act(() => vi.advanceTimersByTime(16));
      expect(hidden()).toBe(expected);
    }
  });

  it("measures an item whose size changes, once a frame", () => {
    render(<Row />);
    item("Reply").style.width = "60px";
    act(() => triggerResize(item("Reply")));
    act(() => triggerResize(item("Forward")));
    expect(hidden()).toBe("");
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("Delete");
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps an item with a higher priority when others go", () => {
    render(<Row width={150} priority={(index) => (index === 4 ? 1 : 0)} />);
    expect(hidden()).toBe("Forward,Archive,Move");
  });

  it("never hides an item with the priority Infinity", () => {
    render(<Row width={40} priority={(index) => (index === 1 ? Infinity : 0)} />);
    expect(hidden()).toBe("Reply,Archive,Move,Delete");
  });

  it.each([
    ["start", 210, "Reply,Forward"],
    ["middle", 210, "Forward,Archive"],
    ["middle", 90, "Reply,Forward,Archive,Move"],
    ["middle", 80, "Reply,Forward,Archive,Move,Delete"],
    ["end", 0, "Reply,Forward,Archive,Move,Delete"],
  ] as const)("goes from the %s at %dpx", (direction, width, expected) => {
    render(<Row width={width} direction={direction} />);
    expect(hidden()).toBe(expected);
  });

  it("copes with one item and with none", () => {
    const { rerender } = render(<Row width={40} labels={["Reply"]} direction="middle" />);
    expect(hidden()).toBe("Reply");
    rerender(<Row width={40} labels={[]} />);
    expect(hidden()).toBe("");
  });

  it("keeps the room that is asked for", () => {
    render(<Row width={210} reserve={31} />);
    expect(hidden()).toBe("Archive,Move,Delete");
  });

  it("measures again with a new priority, and with a shorter list", () => {
    const { rerender } = render(<Row width={210} />);
    rerender(<Row width={210} priority={(index) => -index} />);
    expect(hidden()).toBe("Move,Delete");
    rerender(<Row width={210} priority={(index) => index} />);
    expect(hidden()).toBe("Reply,Forward");
    rerender(<Row width={210} labels={names.slice(0, 3)} />);
    expect(hidden()).toBe("");
  });

  it("moves the focus from an item that gets hidden to the button, and back", () => {
    const { rerender } = render(<Row />);
    item("Move").focus();
    const resize = (width: number) => {
      rerender(<Row width={width} />);
      act(() => triggerResize(screen.getByTestId("row")));
      act(() => vi.advanceTimersByTime(16));
    };
    resize(210);
    expect(more()).toHaveFocus();
    resize(200);
    expect(more()).toHaveFocus();
    resize(290);
    expect(item("Archive")).toHaveFocus();
  });

  it("leaves the focus where somebody took it when the button only comes later", () => {
    const { rerender } = render(<Row withMore={false} />);
    act(() => item("Delete").focus());
    rerender(<Row withMore={false} width={210} />);
    act(() => triggerResize(screen.getByTestId("row")));
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("Move,Delete");
    act(() => item("Reply").focus());
    rerender(<Row width={210} />);
    expect(more()).toBeVisible();
    expect(item("Reply")).toHaveFocus();
  });

  it("leaves the focus where it is when another item goes", () => {
    const { rerender } = render(<Row />);
    item("Reply").focus();
    rerender(<Row width={210} />);
    act(() => triggerResize(screen.getByTestId("row")));
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("Move,Delete");
    expect(item("Reply")).toHaveFocus();
  });

  it("measures a row in a hidden parent when it shows", () => {
    // What a browser says of an element that isn't laid out.
    const { rerender } = render(<Row width="auto" itemWidth="auto" />);
    expect(hidden()).toBe("");
    rerender(<Row width={210} itemWidth="auto" />);
    act(() => triggerResize(screen.getByTestId("row")));
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("");
    rerender(<Row width={210} />);
    expect(hidden()).toBe("Move,Delete");
  });

  it("takes no notice of an item that the app itself leaves out", () => {
    render(<Row width={290} labels={[...names, "Print"]} itemStyle={{}} />);
    expect(hidden()).toBe("Delete,Print");
    item("Print").style.cssText = "display: none; width: auto";
    act(() => triggerResize(item("Print")));
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("");
  });

  it("shows everything on a server, and wakes up without a word", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.createElement("div");
    document.body.append(box);
    box.innerHTML = renderToString(<Row width={210} />);
    expect(hidden()).toBe("");
    const root = await act(async () => hydrateRoot(box, <Row width={210} />));
    expect(hidden()).toBe("Move,Delete");
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    box.remove();
    error.mockRestore();
  });

  it("works under StrictMode and leaves nothing behind", () => {
    const { unmount } = render(<Row width={210} />, { wrapper: StrictMode });
    expect(hidden()).toBe("Move,Delete");
    act(() => vi.advanceTimersByTime(16));
    expect(hidden()).toBe("Move,Delete");
    unmount();
    expect([...MockResizeObserver.instances].flatMap((one) => [...one.elements])).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
