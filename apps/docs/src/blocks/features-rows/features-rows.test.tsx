// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesRows, type FeaturesRowsProps } from "./features-rows";
import * as data from "./features-rows-data";

afterEach(cleanup);

testSectionContract(FeaturesRows, {
  looks: [{ look: "connected" }],
  optional: { description: null },
  data,
});

const bare = ["One", "Two"].map((label) => ({
  label,
  title: `${label} thing`,
  description: "Why.",
}));

/** Rows that are nothing but words. */
function WordsOnly(props: FeaturesRowsProps) {
  return <FeaturesRows rows={bare} {...props} />;
}
testSectionContract(WordsOnly, { looks: [{ look: "connected" }] });

it("draws no list, no link and no plate for what a row doesn't have", () => {
  const { container } = render(<WordsOnly />);
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  expect(screen.queryAllByRole("list")).toEqual([]);
  expect(screen.queryAllByRole("link")).toEqual([]);
  expect(container.querySelector("[class*=overflow-hidden]")).toBeNull();
});
