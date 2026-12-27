// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NumbersSplit } from "./numbers-split";
import * as data from "./numbers-split-data";

afterEach(cleanup);

testSectionContract(NumbersSplit, {
  looks: [
    { lead: false },
    { eyebrow: "After the opening", picture: <svg aria-hidden="true" /> },
    { figures: data.figures.slice(1) },
  ],
  optional: { story: [], link: null, figures: [] },
  data,
});

/** Each as "what is counted: the number". */
const said = () =>
  screen.getAllByRole("term").map((term) => {
    const number = term.parentElement?.querySelector("dd")?.textContent ?? "";
    return `${term.textContent}: ${number.replace(/\s/g, " ")}`;
  });

it("says what is counted, then the number with its unit and its whole", () => {
  render(<NumbersSplit />);
  expect(said()).toEqual([
    "places are used the way they were drawn: 43 of 46",
    "less lawn to mow: 60%",
    "trees came through their third winter: 212 of 230",
    "from the first walk to three plans: 9 weeks",
    "benches had to be mended: Not counted yet",
  ]);
});

it("writes numbers as the language has them", () => {
  render(
    <NumbersSplit
      locale="de-DE"
      labels={{ of: (whole) => `von ${whole}` }}
      figures={[
        { label: "a", value: 0.605, format: { style: "percent", maximumFractionDigits: 1 } },
        { label: "b", value: 1234, of: 5678 },
        { label: "c", value: 1200, format: { style: "currency", currency: "EUR" } },
        { label: "d", value: 0 },
      ]}
    />,
  );
  expect(said()).toEqual(["a: 60,5 %", "b: 1.234 von 5.678", "c: 1.200,00 €", "d: 0"]);
});

it("writes the digits large and the currency small, also below zero", () => {
  const eur = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const;
  const { container } = render(
    <NumbersSplit
      figures={[
        { label: "a", value: -1200, format: eur },
        { label: "b", value: -0.12, format: { style: "percent" } },
      ]}
    />,
  );
  const parts = Array.from(container.querySelectorAll("bdi"), (one) =>
    Array.from(
      one.childNodes,
      (part) => `${part.nodeName === "SPAN" ? "small" : "large"} ${part.textContent}`,
    ),
  );
  expect(parts).toEqual([
    ["small -€", "large 1,200"],
    ["large -12", "small %"],
  ]);
});

it("gives the first the whole width only where the others make pairs", () => {
  const isLarge = () => {
    const first = screen.getAllByRole("term")[0]?.parentElement;
    return first?.className.includes("border-foreground");
  };
  const { rerender } = render(<NumbersSplit />);
  expect(isLarge()).toBe(true);
  rerender(<NumbersSplit figures={data.figures.slice(0, 4)} />);
  expect(isLarge()).toBe(false);
  rerender(<NumbersSplit lead={false} />);
  expect(isLarge()).toBe(false);
});
