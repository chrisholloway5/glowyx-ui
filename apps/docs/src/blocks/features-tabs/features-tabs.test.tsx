// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, onTestFinished } from "vitest";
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

it("sends all words and only the picture that shows, and draws the others with the script", () => {
  const root = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => root.remove());
  root.innerHTML = renderToString(<FeaturesTabs />);
  const pictures = () =>
    [...root.querySelectorAll("[role=img]")].map((picture) => picture.getAttribute("aria-label"));
  const first = "A table of places with their states";
  expect(pictures()).toEqual([first, first]);
  for (const { title, description, points = [] } of data.features)
    for (const words of [title, description, ...points]) expect(root.textContent).toContain(words);
  render(<FeaturesTabs />, { container: root, hydrate: true });
  expect(pictures()).toHaveLength(2 * data.features.length);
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
