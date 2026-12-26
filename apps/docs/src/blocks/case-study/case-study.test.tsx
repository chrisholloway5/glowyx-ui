// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { CaseStudy } from "./case-study";
import * as data from "./case-study-data";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

testSectionContract(CaseStudy, {
  level: 1,
  looks: [{ tone: "inverse" }, { film: <img alt="" src="/yard.webp" /> }],
  addresses: data.chapters.map(({ id }) => id),
  optional: {
    back: null,
    description: null,
    picture: null,
    results: [],
    facts: [],
    pictures: [],
    call: null,
    more: [],
    paper: null,
  },
  data,
});

it("keeps the places in its chapters' addresses", () => {
  render(<CaseStudy />);
  for (const [id, title] of [
    ["how-it-was", "How it was"],
    ["what-we-did", "What we did"],
    ["what-came-of-it", "What came of it"],
  ])
    expect(screen.getByRole("heading", { level: 2, name: title as string }).id).toBe(id);
  const chapters = screen.getByRole("navigation", { name: "On this page" });
  expect(
    within(chapters)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")),
  ).toEqual(["#how-it-was", "#what-we-did", "#what-came-of-it"]);
});

it("says each result with what was measured and against what", () => {
  render(<CaseStudy />);
  const results = screen.getByRole("group", { name: "What was measured" });
  expect(within(results).getAllByRole("term")[0]?.textContent).toBe("cooler on the yard at noon");
  expect(
    within(results)
      .getAllByRole("definition")
      .slice(0, 2)
      .map((one) => one.textContent),
  ).toEqual(["0 °C", "Than when, measured on how many days"]);
});

it("warns once about a result without its basis, and leaves no empty line for it", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const results = [{ value: "300%", label: "faster", basis: "" }];
  const { rerender } = render(<CaseStudy results={results} />);
  rerender(<CaseStudy results={results} description="Again" />);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('"faster" has no basis'));
  const group = screen.getByRole("group", { name: "What was measured" });
  expect(within(group).getAllByRole("definition")).toHaveLength(1);
});

it("leaves no band without results, no facts without a value, and no list of a single chapter", () => {
  render(
    <CaseStudy
      results={[]}
      facts={[
        { term: "Size", value: "" },
        { term: "From us", value: ["", "Maud"] },
      ]}
      chapters={data.chapters.slice(0, 1)}
    />,
  );
  expect(screen.queryByRole("group", { name: "What was measured" })).toBeNull();
  expect(screen.queryByText("Size")).toBeNull();
  expect(
    within(screen.getByRole("group", { name: "The facts" })).getAllByRole("definition"),
  ).toHaveLength(1);
  expect(screen.queryByRole("navigation", { name: "On this page" })).toBeNull();
});

it("says nothing but who they are of a customer without a name", () => {
  render(<CaseStudy customer={{ about: "A bakery in the north" }} chapters={[]} more={[]} />);
  expect(screen.getByText("A bakery in the north")).toBeDefined();
  expect(screen.queryByText("Tolverby")).toBeNull();
  expect(screen.queryByText("Sample")).toBeNull();
});
