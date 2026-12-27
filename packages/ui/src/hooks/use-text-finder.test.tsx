import { act, cleanup, render } from "@testing-library/react";
import * as React from "react";
import { type ComponentType, type ReactNode, StrictMode, useRef } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  type UseTextFinderOptions,
  type UseTextFinderReturn,
  useTextFinder,
} from "./use-text-finder.js";

const Activity = (
  React as { Activity?: ComponentType<{ mode: "visible" | "hidden"; children: ReactNode }> }
).Activity;

/** jsdom has neither highlights nor sheets that a script makes. */
class FakeHighlight extends Set<Range> {
  priority = 0;
}
class FakeSheet {
  text = "";
  replaceSync(text: string) {
    this.text = text;
  }
}

let registry: Map<string, FakeHighlight>;
let sheets: FakeSheet[];
let finder: UseTextFinderReturn;

interface AreaProps extends UseTextFinderOptions {
  query: string;
  children: ReactNode;
  isGone?: boolean;
}

function Area({ query, children, isGone = false, ...options }: AreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  finder = useTextFinder(ref, query, options);
  return isGone ? null : (
    <div ref={ref} data-testid="area">
      {children}
    </div>
  );
}

const marked = (name: string) => [...(registry.get(name) ?? [])].map(String);
/** What is marked as found, and what as the present one, by component. */
const all = () => [...registry.keys()].filter((name) => !name.endsWith("-now")).map(marked);
const now = () => [...registry.keys()].filter((name) => name.endsWith("-now")).map(marked);
const said = () => [finder.count, finder.index];

const area = () => document.querySelector("[data-testid=area]") as HTMLElement;
/** Changes the content as something else than React would, and lets the observer hear of it. */
const change = (what: () => void) =>
  act(async () => {
    what();
    await Promise.resolve();
  });
const pass = (time: number) => act(() => vi.advanceTimersByTime(time));

beforeEach(() => {
  vi.useFakeTimers();
  registry = new Map();
  sheets = [];
  vi.stubGlobal("CSS", { highlights: registry });
  vi.stubGlobal("Highlight", FakeHighlight);
  vi.stubGlobal("CSSStyleSheet", FakeSheet);
  Object.defineProperty(document, "adoptedStyleSheets", {
    configurable: true,
    get: () => sheets,
    set: (list: FakeSheet[]) => {
      sheets = list;
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  Reflect.deleteProperty(document, "adoptedStyleSheets");
});

describe("useTextFinder", () => {
  it("counts and marks the places, also over an element in the middle of a word", () => {
    render(
      <Area query="bicycle">
        <p>
          The library lends <em>bic</em>ycles.
        </p>
        <p>Bicycles are checked first.</p>
      </Area>,
    );
    expect(said()).toEqual([2, 0]);
    expect(finder.supported).toBe(true);
    expect(all()).toEqual([["bicycle", "Bicycle"]]);
    expect(now()).toEqual([["bicycle"]]);
    expect(sheets[0]?.text).toContain([...registry.keys()][0]);
  });

  it("goes neither from one paragraph into the next nor over a line break in a word", () => {
    const { rerender } = render(
      <Area query="end of">
        <p>This is the end</p>
        <p>of it.</p>
      </Area>,
    );
    expect(said()).toEqual([0, -1]);
    rerender(
      <Area query="theend">
        the
        <br />
        end
      </Area>,
    );
    expect(finder.count).toBe(0);
    rerender(
      <Area query="the end">
        the
        <br />
        end
      </Area>,
    );
    expect(finder.count).toBe(1);
  });

  it("leaves out what nobody reads there", () => {
    render(
      <Area query="needle">
        <script>{"const needle = 1;"}</script>
        <textarea defaultValue="needle" />
        <select defaultValue="a">
          <option value="a">needle</option>
        </select>
        <p style={{ display: "none" }}>
          A <b>needle</b>
        </p>
        <p>The needle.</p>
      </Area>,
    );
    expect(finder.count).toBe(1);
  });

  it("hands its options on, and stops at the limit over all paragraphs", () => {
    const text = (
      <>
        <p>Café, cafe, cafes</p>
        <p>cafe</p>
      </>
    );
    const { rerender } = render(<Area query="cafe">{text}</Area>);
    expect(finder.count).toBe(4);
    rerender(
      <Area query="cafe" matchAccents>
        {text}
      </Area>,
    );
    expect(finder.count).toBe(3);
    rerender(
      <Area query="cafe" matchCase wholeWords>
        {text}
      </Area>,
    );
    expect(finder.count).toBe(2);
    rerender(
      <Area query="cafe" limit={3}>
        {text}
      </Area>,
    );
    expect(finder.count).toBe(3);
  });

  it("goes round at both ends", () => {
    render(
      <Area query="bike">
        <p>One bike</p>
        <p>Two BIKES</p>
      </Area>,
    );
    act(() => finder.next());
    expect(said()).toEqual([2, 1]);
    expect(now()).toEqual([["BIKE"]]);
    act(() => finder.next());
    expect(finder.index).toBe(0);
    act(() => finder.previous());
    expect(finder.index).toBe(1);
  });

  it("begins anew with another query, and takes the marks away with an empty one", () => {
    const text = <p>A bike, a bike and a car.</p>;
    const { rerender } = render(<Area query="bike">{text}</Area>);
    act(() => finder.next());
    rerender(<Area query="a">{text}</Area>);
    expect(finder.index).toBe(0);
    rerender(<Area query="  ">{text}</Area>);
    expect(said()).toEqual([0, -1]);
    expect(registry.size).toBe(0);
    act(() => finder.next());
    expect(said()).toEqual([0, -1]);
  });

  it("follows the content, and stays at its place", async () => {
    render(
      <Area query="needle">
        <p>first needle</p>
        <p>second needle</p>
      </Area>,
    );
    act(() => finder.next());
    await change(() => area().insertAdjacentHTML("afterbegin", "<p>needle, needle</p>"));
    pass(60);
    // More of it doesn't put the search off.
    await change(() => area().insertAdjacentHTML("beforeend", "<p>needle</p>"));
    pass(40);
    expect(said()).toEqual([5, 3]);
    expect(now()).toEqual([["needle"]]);
    // Its paragraph goes: then the next one is the present one.
    await change(() => area().children[2]?.remove());
    pass(100);
    expect(said()).toEqual([4, 3]);
    await change(() => area().replaceChildren());
    pass(100);
    expect(said()).toEqual([0, -1]);
    expect(registry.size).toBe(0);
  });

  it("hears when a part of it is hidden", async () => {
    render(
      <Area query="needle">
        <p>needle</p>
        <p>needle</p>
      </Area>,
    );
    await change(() => {
      const paragraph = area().children[0] as HTMLElement;
      paragraph.style.display = "none";
      paragraph.className = "hidden";
    });
    pass(100);
    expect(finder.count).toBe(1);
  });

  it("searches first when somebody goes on before it has followed", async () => {
    render(
      <Area query="needle">
        <p>needle</p>
      </Area>,
    );
    await change(() => area().insertAdjacentHTML("beforeend", "<p>needle</p>"));
    act(() => finder.next());
    expect(said()).toEqual([2, 1]);
  });

  it("leaves another one on the page alone", () => {
    const { rerender } = render(
      <>
        <Area query="bike">A bike</Area>
        <Area query="car">A car</Area>
      </>,
    );
    expect(all()).toEqual([["bike"], ["car"]]);
    rerender(
      <>
        <Area query="">A bike</Area>
        <Area query="car">A car</Area>
      </>,
    );
    expect(all()).toEqual([["car"]]);
  });

  it("counts and goes on where the browser can't mark", () => {
    vi.stubGlobal("CSS", {});
    render(<Area query="bike">A bike, a bike</Area>);
    expect(finder.supported).toBe(false);
    act(() => finder.next());
    expect(said()).toEqual([2, 1]);
    expect(sheets).toEqual([]);
  });

  it("keeps nothing when the element or the component goes", () => {
    const { rerender, unmount } = render(<Area query="bike">A bike</Area>);
    rerender(
      <Area query="bike" isGone>
        A bike
      </Area>,
    );
    expect(said()).toEqual([0, -1]);
    expect(registry.size).toBe(0);
    expect(sheets).toEqual([]);
    rerender(<Area query="bike">A bike</Area>);
    expect(said()).toEqual([1, 0]);
    unmount();
    expect(registry.size).toBe(0);
    expect(sheets).toEqual([]);
  });

  it("takes over a server's page, in StrictMode too", () => {
    const page = (
      <StrictMode>
        <Area query="bike">A bike</Area>
      </StrictMode>
    );
    const box = document.createElement("div");
    box.innerHTML = renderToString(page);
    expect([finder.count, finder.supported]).toEqual([0, false]);
    document.body.append(box);
    const onRecoverableError = vi.fn();
    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(box, page, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect([finder.count, finder.supported]).toEqual([1, true]);
    expect(registry.size).toBe(2);
    expect(sheets).toHaveLength(1);
    act(() => root?.unmount());
    expect(sheets).toEqual([]);
    box.remove();
  });

  it.skipIf(!Activity)("is at the same place when it is shown again", () => {
    const Shown = Activity as NonNullable<typeof Activity>;
    const page = (mode: "visible" | "hidden") => (
      <Shown mode={mode}>
        <Area query="bike">A bike, a bike</Area>
      </Shown>
    );
    const { rerender } = render(page("visible"));
    act(() => finder.next());
    rerender(page("hidden"));
    expect(registry.size).toBe(0);
    rerender(page("visible"));
    expect(said()).toEqual([2, 1]);
  });
});
