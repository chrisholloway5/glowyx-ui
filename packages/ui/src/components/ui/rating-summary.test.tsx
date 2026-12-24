import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  RatingSummary,
  RatingSummaryAspects,
  RatingSummaryBars,
  type RatingSummaryProps,
  RatingSummaryScore,
} from "./rating-summary.js";

const spread = { 5: 218, 4: 62, 3: 19, 2: 0, 1: 13 };
const root = () => document.querySelector("[data-slot=rating-summary]") as HTMLElement;
const slot = (name: string) => document.querySelector(`[data-slot=rating-summary-${name}]`);
const seen = () => slot("average")?.querySelector("[aria-hidden]")?.textContent;

function Summary(props: RatingSummaryProps) {
  return <RatingSummary locale="en-US" {...props} />;
}

function Filter({
  onValueChange = () => {},
  ...props
}: Partial<Parameters<typeof RatingSummaryBars>[0]>) {
  return (
    <Summary distribution={spread}>
      <RatingSummaryBars onValueChange={onValueChange} {...props} />
    </Summary>
  );
}

describe("RatingSummary", () => {
  it.each([
    [4.95, "4.9"],
    [4.99, "4.9"],
    [5, "5.0"],
    [4.6, "4.6"],
    [4.1, "4.1"],
    [0.7, "0.7"],
    [7, "5.0"],
  ])("writes %d as %s", (average, written) => {
    render(<Summary average={average} count={312} />);
    expect(seen()).toBe(written);
  });

  it("reads the score once, with the number of reviews beside it", () => {
    render(<Summary average={4.6} count={312} />);
    const read = Array.from(root().querySelectorAll("*"))
      .filter((node) => node.children.length === 0 && !node.closest("[aria-hidden]"))
      .map((node) => node.textContent);
    expect(read).toEqual(["4.6 out of 5", "312 reviews"]);
  });

  it("works out the average and the count from the distribution", () => {
    render(<Summary distribution={{ 5: 1, 4: 1, 1: 0 }} />);
    expect(seen()).toBe("4.5");
    expect(slot("count")).toHaveTextContent("2 reviews");
  });

  it("shows a count and a distribution that disagree as they are given", () => {
    render(<Summary average={4.2} count={900} distribution={spread} />);
    expect(slot("count")).toHaveTextContent("900 reviews");
    expect(screen.getAllByRole("listitem")[0]).toHaveTextContent("218 reviews");
    expect(seen()).toBe("4.2");
  });

  it("has words and no 0.0 without reviews", () => {
    for (const props of [
      { count: 0, average: 0 },
      { distribution: { 5: 0, 4: 0 } },
      { average: Number.NaN, count: 0 },
      {},
    ]) {
      const { unmount } = render(
        <Summary {...props} empty={<button type="button">Write</button>} />,
      );
      expect(root()).toHaveTextContent(/^No reviews yet ?Write$/);
      expect(screen.getByRole("button", { name: "Write" })).toBeInTheDocument();
      expect(screen.queryByRole("list")).toBeNull();
      unmount();
    }
  });

  it("draws no bars beside the words for none", () => {
    render(<Summary count={0} distribution={spread} />);
    expect(root()).toHaveTextContent(/^No reviews yet ?$/);
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("takes null for a number that isn't known", () => {
    const { rerender } = render(<Summary average={null} count={null} distribution={{ 4: 2 }} />);
    expect(seen()).toBe("4.0");
    expect(slot("count")).toHaveTextContent("2 reviews");
    rerender(<Summary average={null} count={null} distribution={null} />);
    expect(root()).toHaveTextContent(/^No reviews yet ?$/);
  });

  it("keeps the score and the count apart in the name of a link around them", () => {
    render(
      <a href="/jacket">
        <Summary layout="inline" average={4.6} count={312} />
      </a>,
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("4.6 out of 5 312 reviews");
  });

  it("shortens a large count, and reads the whole one", () => {
    render(<Summary average={4.6} count={12345} />);
    expect(slot("seen")?.closest("[data-slot=rating-summary-count]")).toBeNull();
    const count = slot("count") as HTMLElement;
    expect(within(count).getByText("12.3K reviews")).toHaveAttribute("aria-hidden", "true");
    expect(within(count).getByText("12,345 reviews")).toHaveClass("sr-only");
  });

  it("writes a score out of ten instead of ten stars", () => {
    const { rerender } = render(<Summary average={8.7} count={40} max={10} layout="inline" />);
    expect(seen()).toBe("8.7/10");
    expect(slot("stars")).toBeNull();
    // Without a star nothing says what the number counts.
    expect(slot("count")).toHaveTextContent(/^40 reviews$/);
    rerender(<Summary average={4.6} count={312} layout="inline" />);
    expect(seen()).toBe("4.6");
    expect(root().tagName).toBe("SPAN");
    expect(root().querySelectorAll("svg")).toHaveLength(1);
  });

  it("makes the count a link or a button", async () => {
    const onCountClick = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
    const { rerender } = render(
      <Summary average={4.6} count={312} countHref="#reviews" onCountClick={onCountClick} />,
    );
    const link = screen.getByRole("link", { name: "312 reviews" });
    expect(link).toHaveAttribute("href", "#reviews");
    await userEvent.click(link);
    rerender(<Summary average={4.6} count={312} onCountClick={onCountClick} />);
    await userEvent.click(screen.getByRole("button", { name: "312 reviews" }));
    expect(onCountClick).toHaveBeenCalledTimes(2);
  });

  it("takes other words and numbers", () => {
    render(
      <RatingSummary
        average={4.6}
        count={312}
        locale="de-DE"
        labels={{
          score: (average, max) => `${average} von ${max}`,
          count: (_, written) => `${written} Bewertungen`,
        }}
      />,
    );
    expect(root()).toHaveTextContent("4,6 von 5");
    expect(root()).toHaveTextContent("312 Bewertungen");
  });

  it("merges className last, forwards its ref and renders on a server", () => {
    const ref = createRef<HTMLDivElement>();
    render(<RatingSummary ref={ref} average={4} count={3} className="gap-9" />);
    expect(ref.current).toHaveClass("gap-9");
    expect(ref.current).not.toHaveClass("gap-4");
    expect(renderToString(<RatingSummary distribution={spread} />)).toContain("70%");
  });
});

describe("RatingSummaryBars", () => {
  const shares = () =>
    Array.from(document.querySelectorAll("[data-slot=rating-summary-share]"), (share) =>
      Number.parseInt(share.textContent ?? "", 10),
    );

  it("has shares that make 100", () => {
    for (const distribution of [
      { 5: 1, 4: 1, 3: 1 },
      { 5: 5, 4: 5, 3: 5, 2: 5, 1: 5 },
      { 5: 995, 4: 1, 3: 1, 2: 1, 1: 1 },
      spread,
    ]) {
      const { unmount } = render(<Summary distribution={distribution} />);
      expect(shares().reduce((sum, share) => sum + share)).toBe(100);
      unmount();
    }
  });

  it("is a named list to read, the best first", async () => {
    const { container, rerender } = render(<Summary distribution={spread} />);
    expect(screen.getByRole("list", { name: "Reviews by stars" })).toBeInTheDocument();
    const rows = () => screen.getAllByRole("listitem").map((row) => row.dataset.score);
    expect(rows()).toEqual(["5", "4", "3", "2", "1"]);
    expect(screen.getByText("5 stars, 70%, 218 reviews")).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
    await expectNoA11yViolations(container);
    rerender(
      <Summary distribution={spread}>
        <RatingSummaryBars order="ascending" />
      </Summary>,
    );
    expect(rows()).toEqual(["1", "2", "3", "4", "5"]);
  });

  it("chooses a row, and clears it with a second press", async () => {
    const onValueChange = vi.fn();
    const { container } = render(<Filter onValueChange={onValueChange} />);
    expect(screen.getByRole("group", { name: "Filter by stars" })).toBeInTheDocument();
    const four = screen.getByRole("button", { name: "4 stars, 20%, 62 reviews" });
    await userEvent.click(four);
    expect(onValueChange).toHaveBeenLastCalledWith(4, expect.anything());
    expect(four).toHaveAttribute("aria-pressed", "true");
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByRole("button", { name: /^5 stars/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(5, expect.anything());
    expect(four).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(screen.getByRole("button", { name: /^5 stars/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(null, expect.anything());
    expect(screen.queryByRole("button", { pressed: true })).toBeNull();
  });

  it("keeps the lengths of all rows while one is chosen", () => {
    const widths = () =>
      Array.from(
        document.querySelectorAll<HTMLElement>("[data-slot=rating-summary-fill]"),
        (fill) => fill.style.width,
      );
    const { rerender } = render(<Filter value={null} />);
    const before = widths();
    rerender(<Filter value={3} />);
    expect(widths()).toEqual(before);
  });

  it("stays with its owner's value, and with a change that is taken back", async () => {
    const { rerender } = render(<Filter value={4} />);
    await userEvent.click(screen.getByRole("button", { name: /^5 stars/ }));
    expect(screen.getByRole("button", { pressed: true })).toHaveAttribute("data-score", "4");
    rerender(<Filter key="own" defaultValue={3} onValueChange={(_, { cancel }) => cancel()} />);
    await userEvent.click(screen.getByRole("button", { name: /^5 stars/ }));
    expect(screen.getByRole("button", { pressed: true })).toHaveAttribute("data-score", "3");
  });

  it("disables a row that nobody chose, but not one that is chosen", () => {
    const { rerender } = render(<Filter value={null} />);
    expect(screen.getByRole("button", { name: /^2 stars/ })).toBeDisabled();
    rerender(<Filter value={2} />);
    expect(screen.getByRole("button", { name: /^2 stars/ })).toBeEnabled();
  });

  it("marks the chosen row of a list to read", () => {
    render(<Filter readOnly value={4} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(document.querySelectorAll("[data-selected]")).toHaveLength(1);
    const current = screen.getAllByRole("listitem", { current: true });
    expect(current.map((row) => row.dataset.score)).toEqual(["4"]);
  });
});

describe("RatingSummaryAspects", () => {
  it("says a score, and where a mark stands", async () => {
    const fit = { label: "Fit", low: "Small", middle: "True to size", high: "Large" };
    const { container } = render(
      <Summary average={4.6} count={312}>
        <RatingSummaryScore />
        <RatingSummaryAspects items={[{ label: "Quality", value: 4.78 }]} />
        <RatingSummaryAspects
          variant="scale"
          items={[
            { ...fit, value: -0.4 },
            { ...fit, label: "Length", value: 0.1 },
            { ...fit, label: "Sleeves", value: 0.9 },
            { ...fit, label: "Unknown", value: null },
            { ...fit, label: "Broken", value: Number.NaN },
          ]}
        />
      </Summary>,
    );
    const values = Array.from(
      document.querySelectorAll("[data-slot=rating-summary-aspect-value]"),
      (value) => value.textContent,
    );
    expect(values).toEqual(["4.7 out of 54.7", "Slightly small", "True to size", "Large"]);
    await expectNoA11yViolations(container);
  });
});
