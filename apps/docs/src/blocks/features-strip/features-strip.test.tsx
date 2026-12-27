// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { sampleShop } from "glowyx-ui";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesStrip } from "./features-strip";
import * as data from "./features-strip-data";

afterEach(cleanup);

testSectionContract(FeaturesStrip, {
  looks: [{ look: "framed" }, { compact: true }, { titled: true, tone: "muted" }],
  optional: { promises: [{ title: "Free returns" }] },
  data,
});

it("is named by a title that isn't seen, and has no heading for each promise", () => {
  const { rerender } = render(<FeaturesStrip />);
  const region = screen.getByRole("region", { name: "What you can count on" });
  expect(within(region).getAllByRole("heading")).toHaveLength(1);
  expect(screen.getByRole("heading").className).toContain("sr-only");
  expect(within(region).getAllByRole("listitem")).toHaveLength(4);
  rerender(<FeaturesStrip titled />);
  expect(screen.getByRole("heading").className).not.toContain("sr-only");
});

it("makes one link of a promise that has a page, and none of the others", () => {
  render(<FeaturesStrip />);
  expect(screen.getAllByRole("link")).toHaveLength(2);
  const link = screen.getByRole("link", { name: "There in 1 to 3 working days Free from €60" });
  expect(link.getAttribute("href")).toBe("/delivery-and-returns");
});

it("leaves nothing behind without a promise", () => {
  const { container } = render(<FeaturesStrip promises={[]} />);
  expect(container.innerHTML).toBe("");
});

it("promises what the rest of the sample shop does", () => {
  const said = JSON.stringify(data.promises.map(({ title, text }) => [title, text]));
  const [standard] = sampleShop.delivery;
  expect(said).toContain(`${standard?.days.join(" to ")} working days`);
  expect(said).toContain(`€${Number(sampleShop.freeDeliveryFrom)}`);
  expect(said).toContain(`${sampleShop.returnDays} days`);
});
