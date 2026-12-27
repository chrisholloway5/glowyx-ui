import { cleanup, render, screen, within } from "@testing-library/react";
import { createRef, type ReactNode, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Clause, ClauseRef, Clauses, type ClausesProps } from "./numbered-clauses.js";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const numbers = (root: ParentNode = document) =>
  [...root.querySelectorAll("[data-slot=clause-number]")].map((one) => one.textContent);
const refs = (root: ParentNode = document) =>
  [...root.querySelectorAll("[data-slot=clause-ref]")].map((one) =>
    one.textContent?.replace("\u00a0", " "),
  );
/** The words as a server sends them, before any script. */
const served = (node: ReactNode) => {
  const page = document.createElement("div");
  page.innerHTML = renderToString(node);
  return page;
};

const Ours = () => (
  <Clause title="Ours" id="ours">
    <Clause>first</Clause>
  </Clause>
);

const terms = (props?: ClausesProps, more?: ReactNode) => (
  <Clauses {...props}>
    <Clause title="Your account" id="account">
      <Clause>
        One account for each person. What it costs says <ClauseRef to="fees">clause</ClauseRef>.
      </Clause>
      <Clause id="closing">
        We close an account
        <Clause id="unpaid">that isn't paid for, and</Clause>
        <Clause>
          that is used
          <Clause>to send mail that nobody wants, or</Clause>
          <Clause id="harm">to do harm.</Clause>
        </Clause>
      </Clause>
    </Clause>
    {more}
    <Clause title="Payment" id="payment">
      <Clause id="fees">Prices are in the list.</Clause>
      <Clause>
        See <ClauseRef to="harm" /> and <ClauseRef to="unpaid" />.
      </Clause>
    </Clause>
  </Clauses>
);

describe("the numbers", () => {
  const legal = ["1", "1.1", "1.2", "(a)", "(b)", "(i)", "(ii)", "2", "2.1", "2.2"];

  it("follow what stands in what, on a server as in the page", () => {
    expect(numbers(served(terms()))).toEqual(legal);
    render(<StrictMode>{terms()}</StrictMode>);
    expect(numbers()).toEqual(legal);
  });

  it.each([
    ["decimal", ["1", "1.1", "1.2", "1.2.1", "1.2.2", "1.2.2.1", "1.2.2.2", "2", "2.1", "2.2"]],
    [
      "articles",
      ["Article\u00a01", "1.", "2.", "(a)", "(b)", "(i)", "(ii)", "Article\u00a02", "1.", "2."],
    ],
    [
      (path: readonly number[], inFull: boolean) => `${inFull ? "" : "§"}${path.join("-")}`,
      undefined,
    ],
  ] as const)("are written as %s", (scheme, expected) => {
    render(terms({ scheme }));
    if (expected) expect(numbers()).toEqual(expected);
    else {
      expect(numbers().slice(0, 4)).toEqual(["§1", "§1-1", "§1-2", "§1-2-1"]);
      expect(refs()).toEqual(["clause 2-1", "1-2-2-2", "1-2-1"]);
    }
  });

  it("go on with letters after z, and from the number they are given", () => {
    render(
      <Clauses start={4}>
        <Clause>
          <Clause value={7}>
            <Clause value={26}>z</Clause>
            <Clause>aa</Clause>
            <Clause value={14}>
              <Clause value={14}>xiv</Clause>
            </Clause>
          </Clause>
          <Clause>next</Clause>
        </Clause>
        <Clause>five</Clause>
      </Clauses>,
    );
    expect(numbers()).toEqual(["4", "4.7", "(z)", "(aa)", "(n)", "(xiv)", "4.8", "5"]);
  });

  it("change with the text, and so do the references", () => {
    const { rerender } = render(terms());
    expect(refs()).toEqual(["clause 2.1", "1.2(b)(ii)", "1.2(a)"]);
    rerender(terms({}, <Clause title="Your data">Stays yours.</Clause>));
    expect(refs()[0]).toBe("clause 3.1");
    expect(numbers().slice(7, 9)).toEqual(["2", "3"]);
  });

  it("stay as they are when a clause is taken out", () => {
    render(
      <Clauses removedLabel="No longer applies">
        <Clause title="One">1</Clause>
        <Clause title="Two" removed>
          Old words <Clause id="old">and older ones</Clause>
        </Clause>
        <Clause title="Three">3</Clause>
      </Clauses>,
    );
    expect(numbers()).toEqual(["1", "2", "3"]);
    expect(screen.getByText("No longer applies")).toBeInTheDocument();
    expect(screen.queryByText(/Old words/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Two" })).toBeNull();
  });

  it("are right for a clause in a component of one's own", () => {
    render(
      <Clauses>
        <Clause title="One">
          See <ClauseRef to="ours" />.
        </Clause>
        <Ours />
        <Clause title="Three">3</Clause>
      </Clauses>,
    );
    expect(numbers()).toEqual(["1", "2", "2.1", "3"]);
    expect(refs()).toEqual(["2"]);
    // A list item stands in a list, wherever it comes from.
    for (const item of document.querySelectorAll("li"))
      expect(item.parentElement?.tagName).toBe("OL");
  });
});

describe("a reference", () => {
  it("knows a clause that comes later, on a server too", () => {
    const page = served(terms());
    expect(refs(page)).toEqual(["clause 2.1", "1.2(b)(ii)", "1.2(a)"]);
    expect(page.querySelector("[data-slot=clause-ref]")?.getAttribute("href")).toBe("#fees");
  });

  it("wakes up without a change or a complaint", () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = served(terms());
    document.body.append(page);
    const before = page.textContent;
    render(terms(), { container: page, hydrate: true });
    expect(page.textContent).toBe(before);
    expect(complaint).not.toHaveBeenCalled();
  });

  it("puts its words around the number, as a language needs them", () => {
    render(
      <Clauses scheme="articles" articleLabel="Artikel">
        <Clause id="a">
          <Clause id="b">1</Clause>
        </Clause>
        <Clause>
          <ClauseRef to="b" /> und <ClauseRef to="a">{(number) => <b>{number} oben</b>}</ClauseRef>
        </Clause>
      </Clauses>,
    );
    expect(refs()).toEqual(["Artikel 1(1)", "Artikel 1 oben"]);
  });

  it("says in development which clause it misses, and leaves the page whole", () => {
    vi.useFakeTimers();
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Clauses>
        <Clause>
          As in <ClauseRef to="nowhere" />.
        </Clause>
      </Clauses>,
    );
    expect(refs()).toEqual(["[nowhere]"]);
    vi.runAllTimers();
    expect(warning).toHaveBeenCalledOnce();
    expect(warning.mock.calls[0]?.[0]).toContain('"nowhere"');
  });

  it("needs its clauses around it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<ClauseRef to="a" />)).toThrow(/no <Clauses> around it/);
  });
});

describe("the page", () => {
  it("keeps clauses in a fragment in the list around them", () => {
    render(
      <Clauses>
        <Clause>
          <>
            Before
            <Clause id="first">1</Clause>
            <>
              <Clause>2</Clause>
              <Clause>3</Clause>
            </>
          </>
        </Clause>
      </Clauses>,
    );
    expect(numbers()).toEqual(["1", "1.1", "1.2", "1.3"]);
    expect(screen.getAllByRole("list")).toHaveLength(2);
  });

  it("has lists in lists, titles by their depth, and no link without an address", () => {
    render(terms({ headingLevel: 2 }));
    const [list] = screen.getAllByRole("list");
    expect(list?.children).toHaveLength(2);
    for (const item of document.querySelectorAll("li"))
      expect(item.parentElement?.tagName).toBe("OL");
    expect(screen.getAllByRole("heading", { level: 2 }).map((one) => one.textContent)).toEqual([
      "Your account",
      "Payment",
    ]);
    const own = screen.getByRole("link", { name: "1.2" });
    expect(own.getAttribute("href")).toBe("#closing");
    expect(document.getElementById("closing")?.contains(own)).toBe(true);
    expect(screen.queryByRole("link", { name: "1.1" })).toBeNull();
  });

  it("gives a title in a clause the next level, and the number stands before the words", () => {
    render(
      <Clauses anchors={false}>
        <Clause title="Outer" id="outer">
          <Clause title="Inner">Words</Clause>
        </Clause>
      </Clauses>,
    );
    expect(screen.getByRole("heading", { level: 4, name: "Inner" })).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    const inner = screen.getAllByRole("listitem")[1] as HTMLElement;
    expect(inner.textContent).toBe("1.1 InnerWords");
    expect(within(inner).queryByText("Outer")).toBeNull();
  });

  it("costs a server four times the work for four times as many, and not sixteen times", () => {
    /** All that is written into a Map while a text with so many clauses is made. */
    const work = (count: number) => {
      const set = vi.spyOn(Map.prototype, "set");
      served(
        <Clauses>
          {Array.from({ length: count }, (_, i) => `c${i}`).map((id) => (
            <Clause key={id} id={id}>
              <Clause>Words</Clause>
            </Clause>
          ))}
        </Clauses>,
      );
      const calls = set.mock.calls.length;
      set.mockRestore();
      return calls;
    };
    expect(work(200)).toBeLessThan(5 * work(50));
  });

  it("takes refs, classes and an element of one's own", () => {
    const [list, item, link] = [createRef<never>(), createRef<never>(), createRef<never>()];
    render(
      <Clauses ref={list} className="opacity-50">
        <Clause ref={item} id="a" className="opacity-60" data-test="yes">
          <ClauseRef ref={link} to="a" className="opacity-70" />
        </Clause>
      </Clauses>,
    );
    expect(list.current).toHaveClass("opacity-50");
    expect(item.current).toHaveClass("opacity-60");
    expect(item.current).toHaveAttribute("data-test", "yes");
    expect(link.current).toHaveClass("opacity-70");
  });

  it("has no axe violations", async () => {
    render(terms());
    await expectNoA11yViolations(document.body);
  });
});
