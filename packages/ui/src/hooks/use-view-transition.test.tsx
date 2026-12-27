import { act, render, screen } from "@testing-library/react";
import { StrictMode, Suspense, startTransition, useEffect, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setReducedMotion } from "../../test/observers.js";
import { MotionScopeContext } from "./use-motion-scope.js";
import {
  type UseViewTransitionReturn,
  useViewTransition,
  type ViewTransitionOptions,
  type ViewTransitionResult,
} from "./use-view-transition.js";

let view: UseViewTransitionReturn;
let show: (next: string) => void;

function Page() {
  const [shown, setShown] = useState("list");
  view = useViewTransition();
  show = setShown;
  return (
    <p>
      {shown} {view.running ? "runs" : "rests"}
    </p>
  );
}

/** A page that takes the component with the hook away. */
function Site() {
  const [shown, setShown] = useState("list");
  show = setShown;
  return shown === "list" ? <Page2 /> : <p>{shown}</p>;
}

function Page2() {
  view = useViewTransition();
  return <p>list</p>;
}

/** What the next page still waits for, such as its data. */
let loading: Promise<void> | undefined;

function Detail() {
  if (loading) throw loading;
  return "detail";
}

/** As a router: the old page stays until the next one has all it needs. */
function Router() {
  const [shown, setShown] = useState("list");
  view = useViewTransition();
  show = (next) => startTransition(() => setShown(next));
  return (
    <p>
      <Suspense fallback="empty">{shown === "list" ? "list" : <Detail />}</Suspense>
    </p>
  );
}

/** Moves the page when something outside of it has changed, as an address does. */
function Follower({ at, onChange }: { at: string; onChange: (at: string) => void }) {
  const { transition } = useViewTransition();
  // biome-ignore lint/correctness/useExhaustiveDependencies: a run for each address
  useEffect(() => {
    transition(() => {
      show(at);
      onChange(at);
    });
  }, [at]);
  return null;
}

/** One run of a made-up browser, which follows the rules of the real ones. */
interface Run {
  types: readonly string[] | undefined;
  /** The next frame: the old picture is taken, and the change is made. */
  frame: () => Promise<void>;
  /** The end of what moves. */
  end: () => Promise<void>;
  skipped: boolean;
}
let runs: Run[];
let running: { skip: () => void } | undefined;

const page = document as unknown as { startViewTransition?: unknown };

type Begin = (() => Promise<void>) | { update: () => Promise<void>; types: readonly string[] };

function startViewTransition(begin: Begin) {
  running?.skip();
  const update = typeof begin === "function" ? begin : begin.update;
  let done: Promise<void> | undefined;
  let ready = () => {};
  let cut = () => {};
  const isReady = new Promise<void>((resolve, reject) => {
    ready = resolve;
    cut = () => reject(new DOMException("It was skipped.", "AbortError"));
  });
  let finish = () => {};
  const finished = new Promise<void>((resolve) => {
    finish = resolve;
  });
  const call = () => {
    done ??= update();
    return done;
  };
  const run: Run = {
    types: typeof begin === "function" ? undefined : begin.types,
    skipped: false,
    frame: async () => {
      await call();
      if (!run.skipped) ready();
    },
    end: async () => {
      await run.frame();
      finish();
    },
  };
  const skip = () => {
    if (run.skipped) return;
    run.skipped = true;
    cut();
    // The change is made all the same, only a little later.
    queueMicrotask(() => call().then(finish));
  };
  running = { skip };
  runs.push(run);
  return { ready: isReady, finished, updateCallbackDone: finished, skipTransition: skip };
}

/** Starts a run, and keeps what it ends with. */
function start(update: () => unknown, options?: ViewTransitionOptions) {
  const ended = vi.fn<(result: ViewTransitionResult | Error) => void>();
  act(() => {
    view.transition(update, options).then(ended, ended);
  });
  return ended;
}

const frame = (at = 0) => act(async () => runs[at]?.frame());
const end = (at = 0) => act(async () => runs[at]?.end());
const nameOf = (element: HTMLElement) => element.style.viewTransitionName || "";

beforeEach(() => {
  runs = [];
  running = undefined;
  page.startViewTransition = startViewTransition;
  vi.stubGlobal("ViewTransition", class {});
});

afterEach(async () => {
  // The hook keeps the newest run of the page, so none may stay open.
  for (const run of runs) await act(async () => run.end());
  Reflect.deleteProperty(document, "startViewTransition");
  setReducedMotion(false);
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("useViewTransition", () => {
  it("makes the change in the browser's own time, and has drawn it when the picture is taken", async () => {
    render(<Page />);
    const change = vi.fn(() => show("detail"));
    const ended = start(change);
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByText("list runs")).toBeInTheDocument();
    await act(async () => {
      const made = runs[0]?.frame();
      expect(screen.getByText("detail runs")).toBeInTheDocument();
      await made;
    });
    expect(ended).not.toHaveBeenCalled();
    await end();
    expect(ended).toHaveBeenCalledWith("finished");
    expect(change).toHaveBeenCalledTimes(1);
    expect(screen.getByText("detail rests")).toBeInTheDocument();
  });

  it("waits for a change that takes its time, and for what it sets at last", async () => {
    render(<Page />);
    let arrive = () => {};
    start(async () => {
      await new Promise<void>((resolve) => {
        arrive = resolve;
      });
      show("detail");
    });
    let isTaken = false;
    await act(async () => {
      runs[0]?.frame().then(() => {
        isTaken = true;
        expect(screen.getByText("detail runs")).toBeInTheDocument();
      });
    });
    expect(isTaken).toBe(false);
    await act(async () => arrive());
    expect(isTaken).toBe(true);
  });

  it.each([
    ["without view transitions", () => Reflect.deleteProperty(document, "startViewTransition")],
    [
      "in a hidden tab",
      () => vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden"),
    ],
    ["with reduced motion", () => setReducedMotion(true)],
  ])("makes the change without moving anything %s", async (_, prepare) => {
    render(<Page />);
    act(() => {
      prepare();
    });
    const change = vi.fn(() => show("detail"));
    const ended = start(change);
    await act(async () => {});
    expect(screen.getByText("detail rests")).toBeInTheDocument();
    expect(ended).toHaveBeenCalledWith("skipped");
    expect(change).toHaveBeenCalledTimes(1);
    expect(runs).toHaveLength(0);
  });

  it("moves nothing in a part of the page that is paused", async () => {
    render(
      <MotionScopeContext.Provider value={{ paused: true, setPaused: () => {} }}>
        <Page />
      </MotionScopeContext.Provider>,
    );
    start(() => show("detail"));
    await act(async () => {});
    expect(screen.getByText("detail rests")).toBeInTheDocument();
    expect(runs).toHaveLength(0);
  });

  it("gives the name to the old element, then to the new one, and takes it away", async () => {
    render(<Page />);
    const small = document.createElement("img");
    const large = document.createElement("img");
    let picture = small;
    start(
      () => {
        picture = large;
      },
      { names: { photo: () => picture, gone: () => null } },
    );
    expect(nameOf(small)).toBe("photo");
    await frame();
    expect([nameOf(small), nameOf(large)]).toEqual(["", "photo"]);
    await end();
    expect(nameOf(large)).toBe("");
  });

  it("brings a name back that was there before", async () => {
    render(<Page />);
    const box = document.createElement("div");
    box.style.viewTransitionName = "own";
    start(() => {}, { names: { photo: box } });
    expect(nameOf(box)).toBe("photo");
    await frame();
    expect(nameOf(box)).toBe("photo");
    await end();
    expect(nameOf(box)).toBe("own");
  });

  it("ends a run when another begins, and leaves the names of the newer one", async () => {
    render(<Page />);
    const box = document.createElement("div");
    const steps: string[] = [];
    const names = { photo: box };
    const first = start(() => steps.push("first"), { names });
    // The first change is still to come, and has to be there before the second begins.
    const second = start(() => steps.push("second"), { names });
    await act(async () => {});
    expect(steps).toEqual(["first"]);
    expect(first).toHaveBeenCalledWith("skipped");
    expect(view.running).toBe(true);
    expect(nameOf(box)).toBe("photo");
    await frame(1);
    expect(steps).toEqual(["first", "second"]);
    expect(nameOf(box)).toBe("photo");
    await end(1);
    expect(second).toHaveBeenCalledWith("finished");
    expect(view.running).toBe(false);
    expect(nameOf(box)).toBe("");
  });

  it("says skipped for a run that was cut short halfway", async () => {
    render(<Page />);
    const first = start(() => {});
    await frame();
    start(() => {});
    await act(async () => {});
    expect(first).toHaveBeenCalledWith("skipped");
  });

  it("fails with the error of the change, and leaves nothing behind", async () => {
    render(<Page />);
    const box = document.createElement("div");
    const error = new Error("There is no such page.");
    const thrown = start(
      () => {
        throw error;
      },
      { names: { photo: box } },
    );
    await frame();
    expect(thrown).toHaveBeenCalledWith(error);
    expect(nameOf(box)).toBe("");
    expect(view.running).toBe(false);

    const rejected = start(() => Promise.reject(error));
    await frame(1);
    expect(rejected).toHaveBeenCalledWith(error);

    act(() => setReducedMotion(true));
    const still = start(() => Promise.reject(error));
    await act(async () => {});
    expect(still).toHaveBeenCalledWith(error);
  });

  it("gives the types only to a browser that knows them", async () => {
    render(<Page />);
    start(() => {}, { types: ["back"] });
    expect(runs[0]?.types).toBeUndefined();
    await end();
    vi.stubGlobal(
      "ViewTransition",
      class {
        get types() {
          return new Set();
        }
      },
    );
    start(() => {}, { types: ["back"] });
    expect(runs[1]?.types).toEqual(["back"]);
  });

  it("ends well when the change takes its own component away", async () => {
    render(<Site />, { wrapper: StrictMode });
    const ended = start(async () => {
      await Promise.resolve();
      show("detail");
    });
    // Not waited for inside: React draws only when `act` is over.
    let isTaken = false;
    await act(async () => {
      runs[0]?.frame().then(() => {
        isTaken = true;
      });
    });
    expect(isTaken).toBe(true);
    expect(screen.getByText("detail")).toBeInTheDocument();
    await end();
    expect(ended).toHaveBeenCalledWith("finished");

    // Whoever kept the function can still use it.
    const late = start(async () => show("list"));
    await end(1);
    expect(late).toHaveBeenCalledWith("finished");
  });

  it("takes a change that itself asks for a run, as two parts of an app that each move their own", async () => {
    render(<Page />);
    const inner = vi.fn(() => show("detail"));
    let second: Promise<ViewTransitionResult> | undefined;
    const change = vi.fn(() => {
      second = view.transition(inner);
    });
    const first = start(change);
    await frame();
    await end(1);
    expect(change).toHaveBeenCalledTimes(1);
    expect(inner).toHaveBeenCalledTimes(1);
    expect(runs).toHaveLength(2);
    expect(first).toHaveBeenCalledWith("skipped");
    await expect(second).resolves.toBe("finished");
    expect(screen.getByText("detail rests")).toBeInTheDocument();
  });

  it("takes two calls out of effects, where React can't draw at once", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    const steps: string[] = [];
    const { rerender } = render(<Page />);
    const both = (at: string) => (
      <>
        <Page />
        <Follower at={at} onChange={(now) => steps.push(now)} />
      </>
    );
    rerender(both("one"));
    rerender(both("two"));
    await act(async () => {});
    await end(0);
    await end(1);
    expect(steps).toEqual(["one", "two"]);
    expect(screen.getByText("two rests")).toBeInTheDocument();
    expect(said).not.toHaveBeenCalled();
  });

  it("takes any text as a name, such as an id that begins with a digit", async () => {
    render(<Page />);
    const box = document.createElement("div");
    start(() => {}, { names: { "7/b": box } });
    expect(nameOf(box)).toBe(CSS.escape("7/b"));
    await end();
    expect(nameOf(box)).toBe("");
  });

  it("leaves nothing on an element that got two names", async () => {
    render(<Page />);
    const box = document.createElement("div");
    start(() => {}, { names: { cover: box, title: box } });
    await end();
    expect(nameOf(box)).toBe("");
  });

  it("waits for what is set with low priority, as routers do", async () => {
    render(<Page />);
    start(async () => {
      await Promise.resolve();
      startTransition(() => show("detail"));
    });
    let shown = "";
    await act(async () => {
      runs[0]?.frame().then(() => {
        shown = document.body.textContent ?? "";
      });
    });
    expect(shown).toContain("detail");
  });

  /** Makes the change, and tells what stood on the page when the picture was taken. */
  const picture = async () => {
    const taken = vi.fn<(text: string | null) => void>();
    await act(async () => {
      runs[0]?.frame().then(() => taken(document.body.textContent));
    });
    return taken;
  };
  const pass = (time: number) => act(() => vi.advanceTimersByTimeAsync(time));

  it.each([
    ["half a second with a promise", async () => show("detail"), 500],
    ["a tenth without", () => show("detail"), 100],
  ])(
    "waits for a page that is still loading, but no longer than %s",
    async (_, change, longest) => {
      vi.useFakeTimers();
      for (const comes of [true, false]) {
        runs = [];
        let arrive = () => {};
        loading = new Promise((resolve) => {
          arrive = () => {
            loading = undefined;
            resolve();
          };
        });
        const { unmount } = render(<Router />);
        start(change);
        const taken = await picture();
        await pass(longest - 1);
        expect(taken).not.toHaveBeenCalled();
        if (comes) await act(async () => arrive());
        else await pass(1);
        expect(taken).toHaveBeenCalledWith(comes ? "detail" : "list");
        await end();
        unmount();
      }
      loading = undefined;
    },
  );

  it("makes the change of the run before first, and asks for that one's elements no more", async () => {
    render(<Page />);
    const box = document.createElement("div");
    const first = vi.fn(() => box);
    start(() => show("one"), { names: { cover: first } });
    const seen: (string | null)[] = [];
    const second = () => {
      seen.push(document.body.textContent);
      return null;
    };
    await act(async () => {
      view.transition(() => show("two"), { names: { cover: second } });
    });
    await end(0);
    await end(1);
    expect(seen).toEqual(["one runs", "two runs"]);
    expect(first).toHaveBeenCalledTimes(1);
  });

  it("says skipped when the browser lets it go by itself", async () => {
    render(<Page />);
    const ended = start(() => show("detail"));
    await act(async () => running?.skip());
    await end();
    expect(ended).toHaveBeenCalledWith("skipped");
    expect(screen.getByText("detail rests")).toBeInTheDocument();
  });

  it("leaves a name alone that the app has given meanwhile", async () => {
    render(<Page />);
    const box = document.createElement("div");
    start(() => {}, { names: { cover: box } });
    await frame();
    box.style.viewTransitionName = "mine";
    await end();
    expect(nameOf(box)).toBe("mine");
  });

  it("can be asked for in an effect when nothing moves", async () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    setReducedMotion(true);
    const steps: string[] = [];
    render(
      <>
        <Page />
        <Follower at="one" onChange={(now) => steps.push(now)} />
      </>,
    );
    await act(async () => {});
    expect(steps).toEqual(["one"]);
    expect(said).not.toHaveBeenCalled();
  });

  it("leaves a router a moment when the component has gone with the old page", async () => {
    vi.useFakeTimers();
    render(<Site />);
    start(async () => show("detail"));
    const taken = await picture();
    expect(screen.getByText("detail")).toBeInTheDocument();
    await pass(99);
    expect(taken).not.toHaveBeenCalled();
    await pass(1);
    expect(taken).toHaveBeenCalledWith("detail");
  });

  it("rests on a server", () => {
    expect(renderToString(<Page />)).toContain("rests");
  });
});
