// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesGrid } from "./features-grid";
import * as data from "./features-grid-data";

afterEach(cleanup);

testSectionContract(FeaturesGrid, {
  looks: [{ head: "center" }, { head: "beside" }, { look: "cards" }],
  optional: { eyebrow: null, description: null },
  data,
});

it("is a list of names, whose icons are for the eye alone", () => {
  render(<FeaturesGrid />);
  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items).toHaveLength(data.features.length);
  for (const [index, item] of items.entries()) {
    const { title } = data.features[index] ?? {};
    expect(within(item).getByRole("heading", { level: 3 }).textContent).toBe(title);
    expect(item.querySelector("svg")?.closest("[aria-hidden=true]")).not.toBeNull();
  }
});

it("does without links", () => {
  render(<FeaturesGrid features={data.features.map(({ link: _, ...feature }) => feature)} />);
  expect(screen.queryByRole("link")).toBeNull();
});
