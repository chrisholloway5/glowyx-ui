import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseListPlaceOptions, useListPlace } from "./use-list-place.js";

const ROW = 100;
const HEIGHT = 600;

interface ListProps extends Pick<UseListPlaceOptions, "returning"> {
  address?: string;
  /** The numbers of the goods the shop has. */
  goods?: number[];
  /** What stands above the list, in px. */
  banner?: number;
  /** How onNeed loads. By default nothing comes. */
  load?: (show: (count: number) => void, wanted: number) => unknown;
}

const goodsUpTo = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
const asked = vi.fn();

function List({
  address = "/coats",
  goods = goodsUpTo(96),
  banner = 0,
  load,
  returning,
}: ListProps) {
  const [count, setCount] = useState(24);
  const products = goods.slice(0, count);
  const { restore, remember } = useListPlace({
    key: address,
    count: products.length,
    onNeed: (wanted) => {
      asked(wanted);
      return load?.(setCount, wanted);
    },
    returning,
  });
  return (
    <>
      <button type="button" onClick={() => setCount((last) => last + 24)}>
        Load more
      </button>
      <ul ref={restore} data-banner={banner}>
        {products.map((id) => (
          <li key={id}>
            <a href={`#${id}`} {...remember(id)}>
              Coat {id}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

const coat = (id: number) => screen.getByRole("link", { name: `Coat ${id}` });
const page = () => document.documentElement;
const scrollTo = (top: number) => {
  page().scrollTop = top;
};
/** What Back does. The first look at the history has been taken by the list that was left. */
const goBack = () => act(() => void window.dispatchEvent(new PopStateEvent("popstate")));

/** Opens a product with the keyboard, 250 px below the top of the window, from a list of 72. */
function leaveFrom(id: number, props?: ListProps) {
  render(<List {...props} />);
  for (let i = 0; i < 2; i += 1) fireEvent.click(screen.getByRole("button"));
  scrollTo((id - 1) * ROW - 250);
  coat(id).focus();
  fireEvent.click(coat(id));
  cleanup();
  scrollTo(0);
}

const loadNow: ListProps["load"] = (show, wanted) => show(wanted);

describe("useListPlace", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has none.
    Object.assign(history, { scrollRestoration: "auto" });
    asked.mockClear();
    sessionStorage.clear();
    // The list as a column of rows, in a page that scrolls.
    const rows = () => [...document.querySelectorAll("li")];
    const banner = () => Number(document.querySelector("ul")?.dataset.banner ?? 0);
    let top = 0;
    vi.spyOn(page(), "clientHeight", "get").mockReturnValue(HEIGHT);
    Object.defineProperty(page(), "scrollTop", {
      configurable: true,
      get: () => top,
      set: (next: number) => {
        const most = Math.max(0, banner() + rows().length * ROW - HEIGHT);
        top = document.querySelector("ul") ? Math.min(most, Math.max(0, next)) : 0;
      },
    });
    page().scrollTo = ((options: ScrollToOptions) =>
      scrollTo(options.top ?? 0)) as typeof page.prototype.scrollTo;
    vi.spyOn(HTMLAnchorElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      const at = rows().findIndex((row) => row.contains(this));
      return new DOMRect(0, banner() + at * ROW - top, 200, 40);
    });
  });
  afterEach(() => {
    cleanup();
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    Reflect.deleteProperty(page(), "scrollTop");
    Reflect.deleteProperty(page(), "scrollTo");
  });

  it("returns to the product after 72 were loaded, as high as it was", () => {
    leaveFrom(60);
    goBack();
    render(<List load={loadNow} />);
    expect(asked.mock.calls).toEqual([[72]]);
    expect(coat(60).getBoundingClientRect().top).toBe(250);
    expect(document.activeElement).toBe(coat(60));
  });

  it("goes to the product and not to the pixel", () => {
    leaveFrom(60);
    goBack();
    render(<List load={loadNow} banner={340} goods={goodsUpTo(96).slice(5)} />);
    expect(coat(60).getBoundingClientRect().top).toBe(250);
  });

  it("does nothing on a first visit", () => {
    leaveFrom(60);
    render(<List load={loadNow} />);
    expect(asked).not.toHaveBeenCalled();
    expect(page().scrollTop).toBe(0);
    expect(document.activeElement).toBe(document.body);
    expect(history.scrollRestoration).toBe("auto");
  });

  it("takes a link pressed after Back for a new visit", () => {
    leaveFrom(60);
    goBack();
    fireEvent.pointerDown(document.body);
    render(<List load={loadNow} />);
    expect(asked).not.toHaveBeenCalled();
  });

  it.each(["pointerDown", "wheel", "keyDown", "click"] as const)(
    "forgets the product when somebody has gone on in the list with a %s",
    (event) => {
      leaveFrom(60);
      // A new visit, which they leave by another link than a product's.
      render(<List load={loadNow} />);
      fireEvent[event](document.body);
      cleanup();
      goBack();
      render(<List load={loadNow} />);
      expect(asked).not.toHaveBeenCalled();
      expect(page().scrollTop).toBe(0);
    },
  );

  it("keeps the product when somebody scrolls on while its page is on its way", () => {
    render(<List />);
    fireEvent.pointerDown(coat(20));
    fireEvent.click(coat(20));
    fireEvent.wheel(document.body);
    cleanup();
    goBack();
    render(<List />);
    expect(coat(20).getBoundingClientRect().top).toBeLessThan(HEIGHT);
  });

  it("knows the product still after Forward and Back again", () => {
    leaveFrom(60);
    for (let i = 0; i < 2; i += 1) {
      goBack();
      render(<List load={loadNow} />);
      expect(coat(60).getBoundingClientRect().top).toBe(250);
      // The keys of a browser for Forward.
      fireEvent.keyDown(document.body, { key: "Alt", altKey: true });
      fireEvent.keyDown(document.body, { key: "ArrowRight", altKey: true });
      cleanup();
    }
  });

  it("believes a router's flag, either way", () => {
    leaveFrom(60);
    render(<List load={loadNow} returning />);
    expect(coat(60).getBoundingClientRect().top).toBe(250);
    cleanup();
    goBack();
    render(<List load={loadNow} returning={false} />);
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("keeps the lists apart by their filters", () => {
    leaveFrom(60);
    goBack();
    const { rerender } = render(<List load={loadNow} address="/coats?brand=a" />);
    expect(asked).not.toHaveBeenCalled();
    // Back through the filters, in a list that stays.
    rerender(<List load={loadNow} address="/coats" />);
    expect(coat(60).getBoundingClientRect().top).toBe(250);
  });

  it("waits for products that come page by page", () => {
    let show: (count: number) => void = () => {};
    leaveFrom(60);
    goBack();
    render(
      <List
        load={(next) => {
          show = next;
        }}
      />,
    );
    expect(page().scrollTop).toBe(0);
    act(() => show(48));
    expect(page().scrollTop).toBe(0);
    act(() => show(72));
    expect(coat(60).getBoundingClientRect().top).toBe(250);
  });

  it.each(["wheel", "touchMove", "keyDown", "pointerDown"] as const)(
    "gives up at a %s before the products are there",
    (event) => {
      let show: (count: number) => void = () => {};
      leaveFrom(60);
      goBack();
      render(
        <List
          load={(next) => {
            show = next;
          }}
        />,
      );
      fireEvent[event](document.body);
      act(() => show(72));
      act(() => vi.advanceTimersByTime(20_000));
      expect(page().scrollTop).toBe(0);
      expect(document.activeElement).toBe(document.body);
      expect(history.scrollRestoration).toBe("auto");
    },
  );

  it("takes the neighbour of a product that is gone", () => {
    leaveFrom(60);
    goBack();
    const goods = goodsUpTo(96).filter((id) => id !== 60 && id !== 61);
    render(<List load={loadNow} goods={goods} />);
    // 61 would be the nearest. 59 comes before 62.
    expect(coat(59).getBoundingClientRect().top).toBe(250);
    expect(document.activeElement).toBe(coat(59));
  });

  it("takes the neighbour when the shop has fewer than before", async () => {
    leaveFrom(60);
    goBack();
    render(
      <List
        goods={goodsUpTo(58)}
        load={async (show, wanted) => {
          show(wanted);
        }}
      />,
    );
    await act(() => vi.advanceTimersByTimeAsync(400));
    // The last of the list, which can't be scrolled any higher.
    expect(page().scrollTop).toBe(58 * ROW - HEIGHT);
  });

  it("goes as far as it can when the list below has become shorter", () => {
    leaveFrom(60);
    goBack();
    render(<List goods={goodsUpTo(62)} load={loadNow} />);
    act(() => vi.advanceTimersByTime(3000));
    expect(page().scrollTop).toBe(62 * ROW - HEIGHT);
    expect(document.activeElement).toBe(coat(60));
  });

  it("starts at the top when nothing of it is left", () => {
    leaveFrom(60);
    goBack();
    render(<List load={loadNow} goods={goodsUpTo(196).slice(100)} />);
    act(() => vi.advanceTimersByTime(20_000));
    expect(page().scrollTop).toBe(0);
    expect(document.activeElement).toBe(document.body);
  });

  it("does nothing without storage", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Turned off", "SecurityError");
    });
    leaveFrom(60);
    goBack();
    render(<List load={loadNow} />);
    expect(asked).not.toHaveBeenCalled();
    cleanup();
    vi.stubGlobal("sessionStorage", undefined);
    render(<List load={loadNow} returning />);
    expect(asked).not.toHaveBeenCalled();
  });

  it.each(["{", "7", '[["/coats"]]', '[["/coats",{"ids":3,"top":1}],null]'])(
    "is not put out by %s in the store",
    (text) => {
      sessionStorage.setItem("glowyx-list-place", text);
      render(<List load={loadNow} returning />);
      expect(page().scrollTop).toBe(0);
    },
  );

  it("remembers 20 lists, and nothing for a new tab", () => {
    const stored = () => JSON.parse(sessionStorage.getItem("glowyx-list-place") ?? "[]");
    const { rerender } = render(<List />);
    fireEvent.click(coat(3), { ctrlKey: true });
    expect(stored()).toEqual([]);
    for (let i = 0; i < 22; i += 1) {
      rerender(<List address={`/list-${i}`} />);
      fireEvent.click(coat(3));
    }
    rerender(<List address="/list-5" />);
    fireEvent.click(coat(4));
    const lists = stored().map(([address]: [string]) => address);
    expect(lists).toHaveLength(20);
    expect([lists[0], lists.at(-1)]).toEqual(["/list-2", "/list-5"]);
  });

  it("restores once and asks once in StrictMode, and gives the browser its part back", () => {
    leaveFrom(60);
    goBack();
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(
      <StrictMode>
        <List load={loadNow} />
      </StrictMode>,
    );
    expect(asked).toHaveBeenCalledTimes(1);
    expect(focus).toHaveBeenCalledTimes(1);
    expect(coat(60).getBoundingClientRect().top).toBe(250);
    expect(history.scrollRestoration).toBe("manual");
    act(() => vi.advanceTimersByTime(1000));
    expect(history.scrollRestoration).toBe("auto");
  });

  it("leaves a focus alone that is in use", () => {
    leaveFrom(60);
    goBack();
    const field = document.body.appendChild(document.createElement("input"));
    field.focus();
    render(<List load={loadNow} />);
    expect(document.activeElement).toBe(field);
    expect(coat(60).getBoundingClientRect().top).toBe(250);
    field.remove();
  });

  it("draws the list on a server", () => {
    expect(renderToString(<List />)).toContain('data-list-place="24"');
  });
});
