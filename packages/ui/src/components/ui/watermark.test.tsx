import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Watermark } from "./watermark.js";

const marks = () => document.querySelector<SVGElement>("[data-slot=watermark-marks]");
const width = () =>
  Number.parseFloat(marks()?.querySelector("pattern")?.getAttribute("width") ?? "");
const quiet = () => vi.spyOn(console, "warn").mockImplementation(() => {});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Watermark", () => {
  it("is whole in the server's markup, with its text escaped", () => {
    const html = renderToString(<Watermark text="<b>Draft</b>">Report</Watermark>);
    expect(html).toContain("&lt;b&gt;Draft&lt;/b&gt;</text>");
    expect(html).toContain('fill="currentColor"');
    expect(html).toContain("text-foreground");
  });

  it("says its word once, before the content, and hides the marks", async () => {
    const { container } = render(
      <Watermark text={["Confidential", "Mira Holt"]}>
        <p>Quarterly figures</p>
      </Watermark>,
    );
    expect(marks()).toHaveAttribute("aria-hidden", "true");
    const label = screen.getByText("Confidential, Mira Holt");
    expect(label.compareDocumentPosition(screen.getByText("Quarterly figures"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    await expectNoA11yViolations(container);
  });

  it("says a label of its own", () => {
    render(<Watermark image="data:image/svg+xml,x" label="Sample from the archive" />);
    expect(screen.getByText("Sample from the archive")).toBeInTheDocument();
    expect(marks()?.querySelectorAll("image")).toHaveLength(3);
  });

  it("draws nothing for an empty text", () => {
    const { rerender } = render(<Watermark text="  ">Report</Watermark>);
    expect(marks()).toBeNull();
    rerender(<Watermark>Report</Watermark>);
    expect(marks()).toBeNull();
    rerender(<Watermark text={[]}>Report</Watermark>);
    expect(marks()).toBeNull();
    expect(document.querySelector("[data-slot=watermark]")).toHaveTextContent(/^Report$/);
  });

  it("keeps to three lines", () => {
    render(<Watermark text={["One", "Two", "Three", "Four"]} />);
    expect(marks()?.querySelector("g")?.textContent).toBe("OneTwoThree");
  });

  it("has larger tiles for longer words, and for letters that are wide", () => {
    const { rerender } = render(<Watermark text="Draft" />);
    const short = width();
    rerender(<Watermark text="alexandra.constantinou@longcompanyname.example" />);
    expect(width()).toBeGreaterThan(short * 4);
    rerender(<Watermark text="社外秘社外" />);
    expect(width()).toBeGreaterThan(short);
  });

  it("makes room when the font turns out wider than expected", () => {
    const wide = 400;
    Object.assign(SVGElement.prototype, { getComputedTextLength: () => wide });
    try {
      render(<Watermark text="Draft" />);
      // jsdom's letters are 16px high, and the gap is four of them.
      expect(width()).toBeCloseTo(wide / 16 + 4);
    } finally {
      Reflect.deleteProperty(SVGElement.prototype, "getComputedTextLength");
    }
  });

  it("gives two on one page patterns of their own", () => {
    render(
      <>
        <Watermark text="Draft" />
        <Watermark text="Copy" />
      </>,
    );
    const ids = [...document.querySelectorAll("pattern")].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    const fills = [...document.querySelectorAll("rect")].map((rect) => rect.getAttribute("fill"));
    expect(fills).toEqual(ids.map((id) => `url(#${id})`));
  });

  it("keeps to the screen, or to paper", () => {
    const { rerender } = render(<Watermark text="Draft" print={false} />);
    expect(marks()).toHaveClass("print:hidden");
    rerender(<Watermark text="Draft" print="only" />);
    expect(marks()).toHaveClass("hidden", "print:block");
    // Nobody is told of what isn't on the screen.
    expect(document.querySelector("[data-slot=watermark-label]")).toBeNull();
  });

  it("holds its strength within what can be read", () => {
    const warn = quiet();
    const { rerender } = render(<Watermark text="Draft" strength={0} />);
    expect(marks()?.getAttribute("style")).toContain("0.04 *");
    expect(warn).not.toHaveBeenCalled();
    rerender(<Watermark text="Draft" strength={0.15} layer="under" />);
    expect(warn).not.toHaveBeenCalled();
    rerender(<Watermark text="Draft" strength={1} />);
    expect(marks()?.getAttribute("style")).toContain("0.2 *");
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("hard to read"));
  });

  it("warns when it scrolls itself", () => {
    const warn = quiet();
    render(<Watermark text="Draft" style={{ overflowY: "auto" }} />);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("box that scrolls"));
  });

  it("takes className last, a ref, another element and its attributes", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Watermark
        ref={ref}
        text="Draft"
        className="static"
        render={<article />}
        aria-label="Bill"
      />,
    );
    const root = screen.getByRole("article", { name: "Bill" });
    expect(ref.current).toBe(root);
    expect(root).toHaveClass("static", "isolate");
    expect(root).not.toHaveClass("relative");
  });
});
