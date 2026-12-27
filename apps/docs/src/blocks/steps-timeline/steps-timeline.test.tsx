// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { StepsTimeline } from "./steps-timeline";
import * as data from "./steps-timeline-data";

afterEach(cleanup);

testSectionContract(StepsTimeline, {
  looks: [
    { steps: data.steps.map(({ title }) => ({ title })) },
    { steps: data.steps.slice(0, 1), end: { title: "Done" } },
  ],
  optional: { description: null, end: null },
  data,
});

const steps = () => {
  const [list] = screen.getAllByRole("list");
  return Array.from((list as HTMLElement).children) as HTMLElement[];
};
const bars = () =>
  steps().map((step) => {
    const bar = step.querySelector<HTMLElement>("[style*='--share']");
    return bar && [bar.style.getPropertyValue("--from"), bar.style.getPropertyValue("--share")];
  });

it("is an ordered list, and reads when before what", () => {
  render(<StepsTimeline />);
  expect(steps()[0]?.parentElement?.tagName).toBe("OL");
  expect(steps()).toHaveLength(data.steps.length);
  const [, second] = steps();
  expect(second?.textContent).toMatch(/^Months 2 and 3Three plans on one table/);
  expect(within(second as HTMLElement).getByRole("heading", { level: 3 })).toBeDefined();
});

it("draws each step's share of the whole time, to scale", () => {
  render(
    <StepsTimeline
      steps={[
        { title: "a", span: [0, 1] },
        { title: "b", span: [1, 4] },
        { title: "c", span: [4, 10] },
      ]}
    />,
  );
  expect(bars()).toEqual([
    ["0.00%", "10.00%"],
    ["10.00%", "30.00%"],
    ["40.00%", "60.00%"],
  ]);
});

it("draws no bar at all when the time of one step isn't known", () => {
  render(<StepsTimeline steps={[{ title: "a", span: [0, 1] }, { title: "b" }]} />);
  expect(bars()).toEqual([null, null]);
});

it("ends with what people have, outside of the steps", () => {
  render(<StepsTimeline />);
  const last = screen.getByRole("heading", { name: "Then it is yours" });
  expect(last.closest("li")).toBeNull();
  expect(screen.getByRole("link", { name: "Ask for a walk" })).toBeDefined();
});
