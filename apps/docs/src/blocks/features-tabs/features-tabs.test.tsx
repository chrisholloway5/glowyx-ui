// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesTabs } from "./features-tabs";
import * as data from "./features-tabs-data";

afterEach(cleanup);

testSectionContract(FeaturesTabs, { optional: { description: null }, data });

it("shows one feature in both of its forms, the one that was chosen in either", async () => {
  render(<FeaturesTabs />);
  const part = (name: string) => screen.getByRole("button", { name });
  await userEvent.click(screen.getByRole("tab", { name: "Places" }));
  expect(part("Places").getAttribute("aria-expanded")).toBe("true");
  expect(part("Board").getAttribute("aria-expanded")).toBe("false");
  await userEvent.click(part("Calendar"));
  expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Calendar");
  const panel = screen.getByRole("tabpanel", { name: "Calendar" });
  expect(within(panel).getByRole("heading", { level: 3 }).textContent).toBe(
    "A week that knows about the evening",
  );
});

it("has a button to stop only while it goes on by itself, and choosing a tab stops it", async () => {
  const { rerender } = render(<FeaturesTabs />);
  expect(screen.queryByRole("button", { name: /Pause|Play/ })).toBeNull();
  rerender(<FeaturesTabs autoAdvance labels={{ pause: "Halt", play: "Go on" }} />);
  await userEvent.click(screen.getByRole("button", { name: "Halt" }));
  await userEvent.click(screen.getByRole("button", { name: "Go on" }));
  await userEvent.click(screen.getByRole("tab", { name: "The day" }));
  expect(screen.getByRole("button", { name: "Go on" })).toBeTruthy();
});
