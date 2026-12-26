import { PassThrough } from "node:stream";
import { act, render, screen } from "@testing-library/react";
import { lazy, memo, type ReactNode, StrictMode, Suspense } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToPipeableStream, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { hasServerComponents } from "../../test/from-server.js";
import {
  DocumentOrder,
  type OrderLookup,
  useDocumentOrder,
  useOrderLookup,
} from "./use-document-order.js";

const renders = vi.fn();

function Item({ id, kind = "note", title }: { id?: string; kind?: string; title?: string }) {
  const { ref, index } = useDocumentOrder({ kind, id, data: title && { title } });
  renders(id);
  return (
    <b ref={ref} data-testid={kind}>
      {index + 1}
    </b>
  );
}
const MemoItem = memo(Item);

function Pointer({ to, kind = "note" }: { to: string; kind?: string }) {
  const item = useOrderLookup<{ title: string }>(kind).get(to);
  return <i>{item ? `${item.data?.title ?? "Item"} ${item.index + 1}` : "somewhere"}</i>;
}

function All({ kind = "note" }: { kind?: string }) {
  const { items } = useOrderLookup(kind);
  return <output>{items.map(({ id, index }) => `${id}:${index}`).join(" ")}</output>;
}

/** As the docs say for a part that wakes up later than the rest. */
function Told({ id }: { id: string }) {
  const { ref, index } = useDocumentOrder({ kind: "note", id });
  return (
    <b ref={ref} data-testid="note" suppressHydrationWarning>
      {index + 1}
    </b>
  );
}

function Lost() {
  return <b>{useDocumentOrder({ kind: "note" }).index}</b>;
}

function Look({ onRender }: { onRender: (found: unknown) => void }) {
  onRender(useOrderLookup("note"));
  return null;
}

const numbers = (kind = "note") =>
  screen.queryAllByTestId(kind).map((element) => Number(element.textContent));
const all = () => screen.getByRole("status").textContent;
const inOrder = (children: ReactNode) => <DocumentOrder>{children}</DocumentOrder>;

afterEach(() => {
  renders.mockClear();
  vi.restoreAllMocks();
});

describe("useDocumentOrder", () => {
  it("numbers each kind by the place in the page, wherever the things stand", () => {
    render(
      inOrder(
        <>
          <section>
            <Item id="a" />
            <Item kind="figure" id="x" />
          </section>
          <p>
            <Item id="b" />
          </p>
          <Item kind="figure" id="y" />
        </>,
      ),
    );
    expect(numbers()).toEqual([1, 2]);
    expect(numbers("figure")).toEqual([1, 2]);
  });

  it("numbers what is put in between, and draws only those after it again", () => {
    const { rerender } = render(
      inOrder(["a", "b", "c"].map((id) => <MemoItem key={id} id={id} />)),
    );
    renders.mockClear();
    rerender(inOrder(["a", "new", "b", "c"].map((id) => <MemoItem key={id} id={id} />)));
    // Without waiting: a number put right later would be seen wrong first.
    expect(numbers()).toEqual([1, 2, 3, 4]);
    expect(renders.mock.calls.flat()).not.toContain("a");
    expect(renders.mock.calls.flat().filter((id) => id === "c")).toHaveLength(1);
  });

  it("leaves no gap when one is taken out", () => {
    const { rerender } = render(
      inOrder(["a", "b", "c"].map((id) => <MemoItem key={id} id={id} />)),
    );
    rerender(inOrder(["a", "c"].map((id) => <MemoItem key={id} id={id} />)));
    expect(numbers()).toEqual([1, 2]);
  });

  it("counts anew when things change places, though none of them renders", async () => {
    const list = (ids: string[]) => inOrder(ids.map((id) => <MemoItem key={id} id={id} />));
    const { rerender } = render(
      <>
        {list(["a", "b", "c"])}
        <span />
      </>,
    );
    renders.mockClear();
    await act(async () =>
      rerender(
        <>
          {list(["c", "a", "b"])}
          <span />
        </>,
      ),
    );
    expect(numbers()).toEqual([1, 2, 3]);
  });

  it("counts nothing twice in Strict Mode, with ids of its own or of the app", () => {
    render(
      <StrictMode>
        {inOrder(
          <>
            <Item />
            <Item id="b" />
            <Item />
            <All />
          </>,
        )}
      </StrictMode>,
    );
    expect(numbers()).toEqual([1, 2, 3]);
    expect(all()?.split(" ")).toHaveLength(3);
  });

  it("gives the browser the numbers that the server sent", async () => {
    const page = (
      <StrictMode>
        {inOrder(
          <>
            <Pointer to="b" />
            <Item id="a" title="First" />
            <Item />
            <Item id="b" title="Last" />
            <Pointer to="b" />
            <All />
          </>,
        )}
      </StrictMode>
    );
    vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    document.body.append(host);
    expect(numbers()).toEqual([1, 2, 3]);
    // What is asked for before it was rendered isn't known yet.
    expect([...host.querySelectorAll("i")].map((i) => i.textContent)).toEqual([
      "somewhere",
      "Last 3",
    ]);
    vi.mocked(console.error).mockClear();
    const problem = vi.fn();
    const root = await act(async () => hydrateRoot(host, page, { onRecoverableError: problem }));
    expect(problem).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
    expect(numbers()).toEqual([1, 2, 3]);
    expect(host.querySelector("i")?.textContent).toBe("Last 3");
    act(() => root.unmount());
    host.remove();
  });

  it("puts the numbers right once a part that came late wakes up", async () => {
    const page = inOrder(
      <>
        <Item id="a" />
        <Suspense>
          <Told id="late" />
        </Suspense>
        <Told id="after" />
      </>,
    );
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    document.body.append(host);
    const problem = vi.fn();
    const root = await act(async () => hydrateRoot(host, page, { onRecoverableError: problem }));
    expect(problem).not.toHaveBeenCalled();
    expect(numbers()).toEqual([1, 2, 3]);
    act(() => root.unmount());
    host.remove();
  });

  it("gives two things with one id one number, and warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(
      inOrder(["1", "2", "3"].map((key) => <Item key={key} id={key === "3" ? "b" : "a"} />)),
    );
    expect(numbers()).toEqual([1, 1, 2]);
    expect(warn).toHaveBeenCalledOnce();
    expect(warn.mock.calls[0]?.[0]).toContain('id "a"');
    // The second one stays when the first goes.
    rerender(inOrder(["2", "3"].map((key) => <Item key={key} id={key === "3" ? "b" : "a"} />)));
    expect(numbers()).toEqual([1, 2]);
  });

  it("says when its ref is on nothing", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(inOrder(<Lost />));
    expect(warn.mock.calls[0]?.[0]).toContain("Put its ref on one");
  });

  it("says what is missing outside of a DocumentOrder", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<Item />)).toThrow(/no <DocumentOrder> around it.*"note"/);
    expect(() => render(<DocumentOrder kinds={["figure"]}>{<Item />}</DocumentOrder>)).toThrow(
      /"note"/,
    );
  });

  it("counts only its own kinds, and leaves the others to the one around it", () => {
    render(
      inOrder(
        <>
          <Item id="a" />
          <Item kind="figure" id="x" />
          <DocumentOrder kinds={["note"]}>
            <Item id="b" />
            <Item kind="figure" id="y" />
          </DocumentOrder>
          <Item id="c" />
        </>,
      ),
    );
    expect(numbers()).toEqual([1, 1, 2]);
    expect(numbers("figure")).toEqual([1, 2]);
  });

  it("compares the places of 500 things a few times for each change, not for each thing", () => {
    const ids = Array.from({ length: 500 }, (_, i) => `n${i}`);
    const compare = vi.spyOn(Node.prototype, "compareDocumentPosition");
    const list = (ids: string[]) => inOrder(ids.map((id) => <MemoItem key={id} id={id} />));
    const { rerender } = render(list(ids));
    // They come in the order of the page: one look along the row.
    expect(compare.mock.calls.length).toBeLessThan(1_000);
    compare.mockClear();
    rerender(list(["first", ...ids]));
    expect(numbers().slice(0, 3)).toEqual([1, 2, 3]);
    expect(numbers().at(-1)).toBe(501);
    expect(compare.mock.calls.length).toBeLessThan(10_000);
  });
});

/** A part of a text that a server component has sent, and that is still on its way when React comes to it. */
function onItsWay(element: ReactNode, wait = 5): ReactNode {
  const part = lazy(
    () =>
      new Promise<never>((resolve) => {
        setTimeout(() => resolve({ default: element } as never), wait);
      }),
  );
  return part as unknown as ReactNode;
}

const Odd = ({ children }: { children: unknown }) => (
  <i>{typeof children === "function" ? children() : Object.keys(children as object)}</i>
);

/** What a server sends in all. It has no document, which jsdom has. */
async function sent(page: ReactNode): Promise<HTMLElement> {
  vi.stubGlobal("document", undefined);
  try {
    const html = await new Promise<string>((resolve, reject) => {
      let text = "";
      const out = new PassThrough();
      out.on("data", (chunk) => {
        text += chunk;
      });
      out.on("end", () => resolve(text));
      const { pipe } = renderToPipeableStream(page, {
        onAllReady: () => pipe(out),
        onError: reject,
      });
    });
    vi.unstubAllGlobals();
    const place = document.createElement("div");
    place.innerHTML = html;
    return place;
  } finally {
    vi.unstubAllGlobals();
  }
}

// React 18 has no server components, so nothing comes to it in parts.
describe.runIf(hasServerComponents)("a text that comes to a server in parts", () => {
  const marks = (page: HTMLElement) =>
    [...page.querySelectorAll("b")].map(({ textContent }) => textContent).join("");

  it("is counted in its order, and a list behind it has all", async () => {
    const page = await sent(
      inOrder(
        <>
          <p>
            <Item id="a" />
          </p>
          <section>
            {onItsWay(
              <p>
                <Item id="b" />
                {onItsWay(<Item id="c" />)}
              </p>,
              20,
            )}
            {onItsWay(<Item id="d" />)}
          </section>
          <Item id="e" />
          <All />
        </>,
      ),
    );
    expect(marks(page)).toBe("12345");
    expect(page.textContent).toContain("a:0 b:1 c:2 d:3 e:4");
  });

  it("doesn't wait for what has a fallback of its own", async () => {
    let seen = "";
    await sent(
      inOrder(
        <>
          <Item id="a" />
          <Suspense fallback={<i>Soon</i>}>{onItsWay(<Item id="b" />, 20)}</Suspense>
          <Look
            onRender={(found) => {
              seen ||= (found as OrderLookup).items.map(({ id }) => id).join("");
            }}
          />
        </>,
      ),
    );
    expect(seen).toBe("a");
  });

  it("leaves a function and other things among the children alone", async () => {
    const page = await sent(
      inOrder(
        <>
          <Odd>{() => <Item id="a" />}</Odd>
          <Odd>{{ made: true }}</Odd>
          {onItsWay(<Item id="b" />)}
          <Item id="c" />
        </>,
      ),
    );
    expect(marks(page)).toBe("123");
    expect(page.textContent).toContain("made");
  });
});

describe("useOrderLookup", () => {
  it("finds what stands further down, and hears of new data", () => {
    const page = (title: string) =>
      inOrder(
        <>
          <Pointer to="b" />
          <Item id="a" />
          <Item id="b" title={title} />
          <All />
        </>,
      );
    const { rerender, container } = render(page("Harbour"));
    expect(container.querySelector("i")?.textContent).toBe("Harbour 2");
    expect(all()).toBe("a:0 b:1");
    rerender(page("Lighthouse"));
    expect(container.querySelector("i")?.textContent).toBe("Lighthouse 2");
  });

  it("keeps the same answer while nothing changes", () => {
    const seen = new Set<unknown>();
    const page = () =>
      inOrder(
        <>
          <Item id="a" title="Same" />
          <Look onRender={(found) => seen.add(found)} />
        </>,
      );
    const { rerender } = render(page());
    const first = seen.size;
    // The data is another object each time, with the same words.
    rerender(page());
    rerender(page());
    expect(seen.size).toBe(first);
  });

  it("gives a server's part what came before it, and that doesn't grow later", () => {
    const seen: OrderLookup[] = [];
    const look = <Look onRender={(found) => seen.push(found as OrderLookup)} />;
    renderToString(
      inOrder(
        <>
          {look}
          <Item id="a" />
          {look}
          {look}
          <Item id="b" />
          {look}
        </>,
      ),
    );
    expect(seen.map(({ items }) => items.map(({ id }) => id).join(""))).toEqual([
      "",
      "a",
      "a",
      "ab",
    ]);
    expect(seen.map(({ get }) => get("b")?.index)).toEqual([undefined, undefined, undefined, 1]);
    expect(seen[1]).toBe(seen[2]);
    expect(seen[1]?.items).toBe(seen[2]?.items);
    expect(seen[3]?.get("a")).toBe(seen[3]?.items[0]);
  });

  it("costs a server four times the work for four times as many, and not sixteen times", () => {
    /** All that is written into a Map while a page with so many marks is made. */
    const work = (count: number) => {
      const set = vi.spyOn(Map.prototype, "set");
      renderToString(
        inOrder(
          Array.from({ length: count }, (_, i) => `n${i}`).map((id) => (
            <p key={id}>
              <Item id={id} />
              <Pointer to={id} />
            </p>
          )),
        ),
      );
      const calls = set.mock.calls.length;
      set.mockRestore();
      return calls;
    };
    expect(work(400)).toBeLessThan(5 * work(100));
  });
});
