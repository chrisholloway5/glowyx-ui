import { act, render, renderHook } from "@testing-library/react";
import { StrictMode, Suspense } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useObjectUrl } from "./use-object-url.js";

const file = (name: string) => new File([name], name, { type: "image/png" });

/** The addresses that were made and not yet given back. Node's own function refuses jsdom's files. */
let alive: Set<string>;
let made: Blob[];

beforeEach(() => {
  vi.useFakeTimers();
  alive = new Set();
  made = [];
  vi.stubGlobal("URL", class extends URL {});
  URL.createObjectURL = (blob) => {
    made.push(blob as Blob);
    const url = `blob:test/${made.length}`;
    alive.add(url);
    return url;
  };
  URL.revokeObjectURL = (url) => {
    alive.delete(url);
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const settle = () => act(() => vi.runAllTimers());

type Source = Parameters<typeof useObjectUrl>[0];

const never = new Promise(() => {});

/** Asks for an address in a render that never gets into the page. */
function Waiting({ source }: { source: Source }): null {
  useObjectUrl(source);
  throw never;
}

function Probe({ source }: { source: Source }) {
  return <i>{String(useObjectUrl(source))}</i>;
}

/** The mistake the page warns of: a new Blob in each render. */
function Careless() {
  return <i>{useObjectUrl(new Blob(["a"]))}</i>;
}

/** Renders the hook, and keeps each answer it gave with whether the address still worked then. */
function setup(first: Source, strict = false) {
  const answers: (string | undefined)[] = [];
  const dead: string[] = [];
  const hook = renderHook(
    ({ source }: { source: Source }) => {
      const url = useObjectUrl(source);
      answers.push(url);
      if (url?.startsWith("blob:") && !alive.has(url)) dead.push(url);
      return url;
    },
    { initialProps: { source: first }, ...(strict && { wrapper: StrictMode }) },
  );
  return { ...hook, answers, dead };
}

describe("useObjectUrl", () => {
  it("makes one address for one file, however often it renders", () => {
    const source = file("a");
    const { result, rerender, answers } = setup(source);
    expect(answers[0]).toBeUndefined();
    expect(result.current).toBe("blob:test/1");
    rerender({ source });
    rerender({ source });
    settle();
    expect(result.current).toBe("blob:test/1");
    expect(made).toEqual([source]);
    expect([...alive]).toEqual(["blob:test/1"]);
  });

  it("changes the address with the file, and never hands out one that is gone", () => {
    const { result, rerender, answers, dead } = setup(file("a"));
    answers.length = 0;
    rerender({ source: file("b") });
    expect(result.current).toBe("blob:test/2");
    // No gap in between: the picture would be taken out of the page and put back.
    expect(answers).not.toContain(undefined);
    settle();
    expect([...alive]).toEqual(["blob:test/2"]);
    expect(dead).toEqual([]);
  });

  it("frees the address when the file is taken away, and starts afresh with the next", () => {
    const { result, rerender, dead } = setup(file("a"));
    for (const none of [null, undefined]) {
      rerender({ source: none });
      expect(result.current).toBeUndefined();
      settle();
      expect(alive.size).toBe(0);
      rerender({ source: file("b") });
      expect(alive).toContain(result.current);
      settle();
    }
    expect(dead).toEqual([]);
  });

  it("frees the address when the component goes, but not within the same press", () => {
    const { unmount } = setup(file("a"));
    unmount();
    expect(alive.size).toBe(1);
    settle();
    expect(alive.size).toBe(0);
  });

  it("gives a string back as it is, from the first render on", () => {
    const { result, rerender, answers, dead } = setup("/ada.png");
    expect(answers).toEqual(["/ada.png"]);
    rerender({ source: file("a") });
    expect(result.current).toBe("blob:test/1");
    rerender({ source: "" });
    expect(result.current).toBe("");
    settle();
    expect(alive.size).toBe(0);
    rerender({ source: file("b") });
    expect(result.current).toBe("blob:test/2");
    expect(dead).toEqual([]);
  });

  it("leaves none behind in StrictMode", () => {
    const { result, unmount, dead } = setup(file("a"), true);
    settle();
    expect([...alive]).toEqual([result.current]);
    unmount();
    settle();
    expect(alive.size).toBe(0);
    expect(dead).toEqual([]);
  });

  it("makes none for a render that React throws away", () => {
    render(
      <Suspense fallback="Loading">
        <Waiting source={file("a")} />
      </Suspense>,
    );
    expect(document.body).toHaveTextContent("Loading");
    settle();
    expect(made).toEqual([]);
  });

  it("ends in React's error for a Blob made while rendering, as the page says", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Careless />)).toThrow("Maximum update depth exceeded");
    error.mockRestore();
  });

  it("gives undefined on a server, and makes nothing there", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Probe source={file("a")} />)).toBe("<i>undefined</i>");
    expect(renderToString(<Probe source="/ada.png" />)).toBe("<i>/ada.png</i>");
    expect(made).toEqual([]);
    error.mockRestore();
  });
});
