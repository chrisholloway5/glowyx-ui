// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { LogosRow } from "./logos-row";
import * as data from "./logos-row-data";

afterEach(cleanup);

const stories = data.logos.map((one) => ({ ...one, href: `#${one.name}` }));

testSectionContract(LogosRow, {
  landmark: "none",
  level: 0,
  looks: [
    { look: "beside" },
    { link: { label: "How they use it", href: "#stories" } },
    { logos: stories },
  ],
  data,
});

it("is a list that the sentence names", () => {
  render(<LogosRow title="They were first" />);
  expect(screen.getByRole("list", { name: "They were first" })).toBeTruthy();
  expect(screen.queryAllByRole("link")).toEqual([]);
});

it("says where a mark leads that is a link", () => {
  render(<LogosRow logos={stories} labels={{ leadsTo: "lies hier" }} />);
  expect(screen.getAllByRole("link")).toHaveLength(stories.length);
  const first = screen.getByRole("link", { name: "Osterfen, lies hier" });
  expect(first.getAttribute("href")).toBe("#Osterfen");
});

it("says beside the sentence that its customers are samples, until none of them is", () => {
  const { rerender } = render(<LogosRow />);
  expect(screen.getByText("Sample").previousElementSibling?.textContent).toBe(data.text.title);
  const [first, ...others] = data.logos.map(({ sample, ...real }) => real);
  if (!first) throw new Error("The data has a customer");
  rerender(<LogosRow logos={[{ ...first, sample: true }, ...others]} />);
  expect(screen.getAllByText("Sample")).toHaveLength(1);
  rerender(<LogosRow logos={[first, ...others]} />);
  expect(screen.queryByText("Sample")).toBeNull();
});
