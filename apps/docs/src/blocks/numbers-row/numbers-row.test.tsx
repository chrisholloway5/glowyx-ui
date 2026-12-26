// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NumbersRow } from "./numbers-row";
import * as data from "./numbers-row-data";

afterEach(cleanup);

testSectionContract(NumbersRow, {
  looks: [{ align: "center" }, { animate: true }, { figures: data.figures.slice(0, 3) }],
  optional: { description: null },
  data,
});

const terms = () =>
  screen.getAllByRole("term").map((term) => {
    const amount = term.parentElement?.querySelector("dd")?.cloneNode(true) as HTMLElement;
    for (const drawn of amount.querySelectorAll("[aria-hidden]")) drawn.remove();
    return `${term.textContent}: ${amount.textContent}`;
  });

it("reads each number once and in full, after what it counts", () => {
  render(<NumbersRow />);
  expect(terms()).toEqual([
    "lockers, open day and night: 1,240",
    "of parcels there by ten the next morning: 98.2 percent",
    "on foot to the nearest one, on average: 6 minutes",
    "parcels since the first locker: 31 million",
  ]);
});

it("writes numbers, units and currencies as the language has them", () => {
  const { container } = render(
    <NumbersRow
      locale="de-DE"
      figures={[
        { label: "a", value: 1234.5, format: { style: "currency", currency: "EUR" } },
        { label: "b", value: 98.2, format: { style: "unit", unit: "percent" } },
      ]}
    />,
  );
  const drawn = Array.from(container.querySelectorAll("dd > [aria-hidden]"), (one) =>
    one.textContent?.replace(/\s/g, " "),
  );
  expect(drawn).toEqual(["98,2 %"]);
  expect(container.querySelector("dd")?.textContent?.replace(/\s/g, " ")).toBe("1.234,50 €");
});

it("counts to the same words that stand there without a count", () => {
  const ways: [number, Intl.NumberFormatOptions, string, string][] = [
    [0.982, { style: "percent", maximumFractionDigits: 1 }, "en-US", "98.2%"],
    [31_000_000, { notation: "compact" }, "de-DE", "31 Mio."],
    [1_900_000, { notation: "compact", style: "currency", currency: "EUR" }, "de-DE", "1,9 Mio. €"],
    [2015, { useGrouping: false }, "en-US", "2015"],
    [12, { style: "unit", unit: "percent", signDisplay: "always" }, "en-US", "+12%"],
    [-5, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }, "en-US", "-€5"],
  ];
  for (const [value, format, locale, written] of ways) {
    for (const animate of [false, true]) {
      const { container, unmount } = render(
        <NumbersRow figures={[{ label: "a", value, format }]} {...{ animate, locale }} />,
      );
      const drawn = container.querySelector("dd bdi")?.cloneNode(true) as HTMLElement;
      for (const other of drawn.querySelectorAll(".sr-only, style, [data-count-up-reel]")) {
        other.remove();
      }
      expect(drawn.textContent?.replace(/\s/g, " "), `${locale}, ${animate}`).toBe(written);
      unmount();
    }
  }
});

it("holds the final numbers in the server's HTML when they are to be counted", () => {
  const html = renderToString(<NumbersRow animate />);
  document.body.innerHTML = html;
  expect(document.body.textContent).toContain("1,240");
  expect(document.body.textContent).toContain("31 million");
  document.body.innerHTML = "";
});

it("is no region without a title", () => {
  render(<NumbersRow title={null} />);
  expect(screen.queryByRole("region")).toBeNull();
  expect(screen.queryByRole("heading")).toBeNull();
});
