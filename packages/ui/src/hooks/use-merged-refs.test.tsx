import { render, renderHook } from "@testing-library/react";
import {
  Component,
  createRef,
  type ForwardedRef,
  forwardRef,
  type ReactNode,
  type Ref,
  type RefCallback,
  type RefObject,
  StrictMode,
  useRef,
} from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { useMergedRefs } from "./use-merged-refs.js";

type Refs = (Ref<HTMLElement> | undefined)[];

function Box({ refs, tag: Tag = "div" }: { refs: Refs; tag?: "div" | "p" }) {
  return <Tag ref={useMergedRefs<HTMLElement>(...refs)} data-testid="box" />;
}

/** A ref function that writes down what happens to it. */
function logged(log: string[], name: string, withCleanUp = false): RefCallback<HTMLElement> {
  return (element) => {
    log.push(element ? `${name} set` : `${name} null`);
    return withCleanUp ? () => void log.push(`${name} clean`) : undefined;
  };
}

/** Its second ref is another function in every render. */
function Inline({ name, log, own, seen }: InlineProps) {
  const ref = useMergedRefs<HTMLElement>(own, logged(log, name));
  seen.add(ref);
  return <div ref={ref} />;
}
interface InlineProps {
  name: string;
  log: string[];
  own: Ref<HTMLElement>;
  seen: Set<unknown>;
}

const Field = forwardRef(function Field(_: object, forwarded: ForwardedRef<HTMLInputElement>) {
  const own = useRef<HTMLInputElement>(null);
  const ref = useMergedRefs(forwarded, own);
  expectTypeOf(ref).toEqualTypeOf<RefCallback<HTMLInputElement>>();
  return <input ref={ref} />;
});

class Boundary extends Component<{ children: ReactNode }, { message: string }> {
  override state = { message: "" };
  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }
  override render() {
    return this.state.message || this.props.children;
  }
}

describe("useMergedRefs", () => {
  it("sets objects and functions, skips what is missing, and lets go at the end", () => {
    const object = createRef<HTMLElement>();
    const set = vi.fn<(element: HTMLElement | null) => void>();
    const { getByTestId, unmount } = render(<Box refs={[object, undefined, set, null]} />);
    const box = getByTestId("box");
    expect(object.current).toBe(box);
    expect(set.mock.calls).toEqual([[box]]);
    unmount();
    expect(object.current).toBeNull();
    expect(set.mock.calls).toEqual([[box], [null]]);
  });

  it("sets in the order given and lets go in reverse", () => {
    const log: string[] = [];
    const refs = [logged(log, "a"), logged(log, "b", true), logged(log, "c")];
    const { unmount } = render(<Box refs={refs} />);
    unmount();
    expect(log).toEqual(["a set", "b set", "c set", "c null", "b clean", "a null"]);
  });

  it("is the same function in every render, and leaves refs that stay alone", () => {
    const log: string[] = [];
    const seen = new Set<unknown>();
    const own = logged(log, "own", true);
    const props = { log, own, seen };
    const { rerender } = render(<Inline name="first" {...props} />);
    log.length = 0;
    rerender(<Inline name="second" {...props} />);
    expect(log).toEqual(["first null", "second set"]);
    expect(seen.size).toBe(1);
  });

  it("takes a ref that comes, goes or moves to another place", () => {
    const [a, b] = [createRef<HTMLElement>(), createRef<HTMLElement>()];
    const { getByTestId, rerender } = render(<Box refs={[a, undefined]} />);
    const box = getByTestId("box");
    rerender(<Box refs={[undefined, a, b]} />);
    expect([a.current, b.current]).toEqual([box, box]);
    rerender(<Box refs={[b]} />);
    expect([a.current, b.current]).toEqual([null, box]);
  });

  it("leaves a ref that moves between components with the right one, in either direction", () => {
    const active = createRef<HTMLElement>();
    const list = (chosen: string) =>
      ["one", "two"].map((id) => (
        <section key={id} data-testid={id}>
          <Box refs={[id === chosen ? active : undefined]} />
        </section>
      ));
    const { getByTestId, rerender } = render(list("one"));
    for (const id of ["two", "one"]) {
      rerender(list(id));
      expect(active.current).toBe(getByTestId(id).firstChild);
    }
  });

  it("follows when React puts another element in its place", () => {
    const log: string[] = [];
    const object = createRef<HTMLElement>();
    const refs = [object, logged(log, "a", true)];
    const { getByTestId, rerender } = render(<Box refs={refs} />);
    rerender(<Box refs={refs} tag="p" />);
    expect(object.current).toBe(getByTestId("box"));
    expect(log).toEqual(["a set", "a clean", "a set"]);
  });

  it("runs clean-ups by itself and returns nothing, so React 18 is content too", () => {
    const log: string[] = [];
    const { result } = renderHook(() =>
      useMergedRefs<HTMLElement>(logged(log, "a", true), logged(log, "b")),
    );
    const merged = result.current;
    // As React 18 does it: the element, and later null.
    expect(merged(document.body)).toBeUndefined();
    expect(merged(null)).toBeUndefined();
    expect(log).toEqual(["a set", "b set", "b null", "a clean"]);
  });

  it("sets the others when one throws, and passes the error on", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const seen: string[] = [];
    const wrong = (element: HTMLElement | null) => {
      if (element) throw new Error("no room");
    };
    const { container } = render(
      <Boundary>
        <Box refs={[wrong, logged(seen, "other")]} />
      </Boundary>,
    );
    expect(container).toHaveTextContent("no room");
    expect(seen).toEqual(["other set", "other null"]);
    error.mockRestore();
  });

  it("ends with each ref set once in StrictMode", () => {
    let held = 0;
    const count = () => {
      held += 1;
      return () => {
        held -= 1;
      };
    };
    const { rerender, unmount } = render(<Box refs={[count]} />, { wrapper: StrictMode });
    expect(held).toBe(1);
    rerender(<Box refs={[count, undefined]} />);
    expect(held).toBe(1);
    unmount();
    expect(held).toBe(0);
  });

  it("renders on a server", () => {
    expect(renderToString(<Box refs={[createRef<HTMLElement>()]} />)).toContain("<div");
  });

  it("takes a forwarded ref beside one of your own", () => {
    const outer: RefObject<HTMLInputElement | null> = createRef();
    render(<Field ref={outer} />);
    expect(outer.current).toBeInstanceOf(HTMLInputElement);
  });
});
