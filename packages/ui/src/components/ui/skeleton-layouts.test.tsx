import { render, screen } from "@testing-library/react";
import { createRef, StrictMode, useEffect } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { SkeletonCards, SkeletonFit, SkeletonRows, SkeletonText } from "./skeleton-layouts.js";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "./table.js";

const slots = (name: string) => [
  ...document.querySelectorAll<HTMLElement>(`[data-slot="${name}"]`),
];
function Content({ name, mounted }: { name: string; mounted: () => void }) {
  useEffect(mounted, [mounted]);
  return <p>{name}</p>;
}
const widths = () => slots("skeleton").map((bar) => bar.style.width);

describe("SkeletonText", () => {
  it("draws three lines, the last one shorter, hidden from screen readers", () => {
    render(<SkeletonText data-testid="text" />);
    expect(screen.getByTestId("text")).toHaveAttribute("aria-hidden", "true");
    expect(slots("skeleton-line")).toHaveLength(3);
    expect(widths().at(-1)).toBe("60%");
  });

  it("takes the number of lines and the length of the last one", () => {
    const { rerender } = render(<SkeletonText lines={5} lastLine={0.25} />);
    expect(widths()).toHaveLength(5);
    expect(widths().at(-1)).toBe("25%");
    rerender(<SkeletonText lines={1} lastLine={4} />);
    expect(widths()).toEqual(["100%"]);
    rerender(<SkeletonText lines={2.7} />);
    expect(widths()).toHaveLength(2);
  });

  it.each([0, -2, Number.NaN])("draws nothing for %s lines", (lines) => {
    const { container } = render(<SkeletonText lines={lines} animation="shimmer" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("merges className last, so a text size of the caller's wins", () => {
    const ref = createRef<HTMLElement>();
    render(<SkeletonText ref={ref} size="lg" className="text-3xl" />);
    expect(ref.current).toHaveClass("text-3xl");
    expect(ref.current).not.toHaveClass("text-lg");
  });

  it("pulses, shimmers or holds still", () => {
    const { rerender } = render(<SkeletonText lines={1} data-testid="text" />);
    expect(slots("skeleton")[0]).toHaveClass("animate-pulse", "motion-reduce:animate-none");
    rerender(<SkeletonText lines={1} animation="shimmer" data-testid="text" />);
    expect(slots("skeleton")[0]).not.toHaveClass("animate-pulse");
    expect(screen.getByTestId("text")).toHaveAttribute("data-animation", "shimmer");
    rerender(<SkeletonText lines={1} animation="none" data-testid="text" />);
    expect(slots("skeleton")[0]).not.toHaveClass("animate-pulse");
    expect(screen.getByTestId("text")).toHaveAttribute("data-animation", "none");
  });
});

describe("SkeletonRows", () => {
  it("draws five rows of one line", () => {
    render(<SkeletonRows data-testid="rows" />);
    expect(screen.getByTestId("rows")).toHaveAttribute("aria-hidden", "true");
    expect(slots("skeleton-row")).toHaveLength(5);
    expect(slots("skeleton")).toHaveLength(5);
    expect(slots("skeleton-media")).toHaveLength(0);
  });

  it("puts a picture and a second line into the first column only", () => {
    render(<SkeletonRows rows={2} media="circle" lines={2} columns={3} />);
    expect(slots("skeleton-media")).toHaveLength(2);
    expect(slots("skeleton-media")[0]).toHaveClass("rounded-full");
    expect(slots("skeleton-cell")).toHaveLength(6);
    // Two bars, then one in each of the other two columns.
    expect(slots("skeleton")).toHaveLength(8);
  });

  it("gives the columns the widths of the list", () => {
    render(<SkeletonRows rows={1} columns={["2fr", "1fr", "6rem"]} />);
    expect(slots("skeleton-row")[0]?.style.gridTemplateColumns).toBe(
      "minmax(0px, 2fr) minmax(0px, 1fr) 6rem",
    );
    expect(slots("skeleton-cell")).toHaveLength(3);
  });

  it("draws nothing for no rows, in a table too", () => {
    const { container } = render(<SkeletonRows rows={0} animation="shimmer" />);
    expect(container).toBeEmptyDOMElement();
    render(
      <table>
        <tbody>
          <SkeletonRows inTable rows={0} columns={2} />
        </tbody>
      </table>,
    );
    expect(document.querySelector("tr")).toBeNull();
  });

  it("stands in a real table body without breaking its markup", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const ref = createRef<HTMLElement>();
    render(
      <StrictMode>
        <Table aria-label="Orders" aria-busy="true">
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Customer</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <SkeletonRows ref={ref} inTable rows={3} columns={2} animation="shimmer" id="wait" />
          </TableBody>
        </Table>
      </StrictMode>,
    );
    const rows = [...document.querySelectorAll("tbody > tr")];
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toHaveAttribute("aria-hidden", "true");
      expect([...row.children].map(({ tagName }) => tagName)).toEqual(["TD", "TD"]);
    }
    // An id can only be there once.
    expect(rows.map(({ id }) => id)).toEqual(["wait", "", ""]);
    expect(ref.current).toBe(rows[0]);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
    await expectNoA11yViolations(document.body);
  });
});

describe("SkeletonCards", () => {
  it("draws three cards without pictures", () => {
    render(<SkeletonCards data-testid="cards" />);
    expect(screen.getByTestId("cards")).toHaveAttribute("aria-hidden", "true");
    expect(slots("skeleton-card")).toHaveLength(3);
    expect(slots("skeleton-media")).toHaveLength(0);
  });

  it("takes the count, a picture on top and the least width of a card", () => {
    render(<SkeletonCards data-testid="cards" count={4} media="top" minWidth="12rem" />);
    expect(slots("skeleton-media")).toHaveLength(4);
    expect(
      screen.getByTestId("cards").style.getPropertyValue("--glowyx-skeleton-cards-min-width"),
    ).toBe("12rem");
  });

  it("keeps the caller's style beside its own", () => {
    render(<SkeletonCards data-testid="cards" style={{ marginTop: 8 }} />);
    const { style } = screen.getByTestId("cards");
    expect(style.marginTop).toBe("8px");
    expect(style.getPropertyValue("--glowyx-skeleton-cards-min-width")).toBe("16rem");
  });

  it("draws nothing for a count of 0", () => {
    const { container } = render(<SkeletonCards count={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("SkeletonFit", () => {
  it("takes the sample content out of reach while it loads", () => {
    const { rerender } = render(
      <SkeletonFit loading data-testid="fit">
        <button type="button">Reply to Ada</button>
      </SkeletonFit>,
    );
    const fit = screen.getByTestId("fit");
    expect(fit).toHaveAttribute("inert");
    expect(fit).toHaveAttribute("aria-hidden", "true");
    expect(fit).toHaveAttribute("data-loading");
    expect(screen.queryByRole("button")).toBeNull();

    rerender(
      <SkeletonFit loading={false} data-testid="fit">
        <button type="button">Reply to Grace</button>
      </SkeletonFit>,
    );
    expect(screen.getByTestId("fit")).toBe(fit);
    for (const attribute of ["inert", "aria-hidden", "data-loading", "data-animation"]) {
      expect(fit).not.toHaveAttribute(attribute);
    }
    expect(screen.getByRole("button", { name: "Reply to Grace" })).toBeVisible();
  });

  it("shows the content in place, without mounting it again", () => {
    const mounted = vi.fn();
    const { rerender } = render(
      <SkeletonFit loading>
        <Content name="Sample" mounted={mounted} />
      </SkeletonFit>,
    );
    const paragraph = screen.getByText("Sample");
    rerender(
      <SkeletonFit loading={false}>
        <Content name="Ada Lovelace" mounted={mounted} />
      </SkeletonFit>,
    );
    expect(screen.getByText("Ada Lovelace")).toBe(paragraph);
    expect(mounted).toHaveBeenCalledTimes(1);
  });

  it("adds nothing beside the content once it has loaded", () => {
    render(
      <SkeletonFit loading={false} data-testid="fit">
        <p>Ready</p>
      </SkeletonFit>,
    );
    expect(screen.getByTestId("fit").innerHTML).toBe("<p>Ready</p>");
  });
});

const all = (
  <>
    <SkeletonText lines={4} animation="shimmer" />
    <SkeletonRows rows={9} media="square" lines={2} columns={3} />
    <SkeletonCards count={5} media="top" />
    <SkeletonFit loading animation="shimmer">
      <p>Sample</p>
    </SkeletonFit>
  </>
);

it("draws the same on the server and in the browser, in widths that differ", () => {
  expect(renderToString(all)).toBe(renderToString(all));
  render(<SkeletonRows rows={5} />);
  expect(new Set(widths()).size).toBe(5);
});

it("writes a stylesheet that every server sends as it is", () => {
  // React 18 escapes these characters in the text of a style element.
  for (const [, css] of renderToString(all).matchAll(/<style[^>]*>(.*?)<\/style>/gs)) {
    expect(css).toContain("@keyframes glowyx-skeleton-layouts-");
    expect(css).not.toMatch(/[&<>"']/);
  }
});

it("has no axe violations", async () => {
  render(all);
  await expectNoA11yViolations(document.body);
});
