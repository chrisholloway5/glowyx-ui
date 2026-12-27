// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { SamplePicture } from "glowyx-ui";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { StepsRow } from "./steps-row";
import * as data from "./steps-row-data";

afterEach(cleanup);

const many = (count: number) =>
  Array.from({ length: count }, (_, at) => ({ title: `Step number ${at + 1}` }));

testSectionContract(StepsRow, {
  looks: [
    { current: 2 },
    {
      steps: data.steps.map((step) => ({
        ...step,
        picture: <SamplePicture scene="street" label="" />,
      })),
    },
  ],
  optional: { description: null, action: null },
  data,
  later: [data.labels.here],
});

it("is an ordered list with a heading for each step, and says no number twice", () => {
  render(<StepsRow />);
  const steps = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(screen.getByRole("list").tagName).toBe("OL");
  expect(steps).toHaveLength(3);
  for (const step of steps) {
    expect(within(step).getByRole("heading", { level: 3 })).toBeDefined();
    expect(step.querySelector("[aria-hidden=true]")?.textContent).toMatch(/^\d$/);
  }
});

it("has the button in the last step, after its text", () => {
  render(<StepsRow />);
  const last = screen.getAllByRole("listitem").at(-1) as HTMLElement;
  expect(within(last).getByRole("link", { name: "Book a visit" })).toBeDefined();
  expect(screen.getAllByRole("link")).toHaveLength(1);
});

it("marks the step that the reader has reached, in words too", () => {
  render(<StepsRow current={2} />);
  const marked = screen
    .getAllByRole("listitem")
    .filter((step) => step.getAttribute("aria-current") === "step");
  expect(marked).toHaveLength(1);
  expect(marked[0]?.textContent).toContain("You are here");
  expect(marked[0]?.textContent).toContain("We come to where it stands");
});

it("draws steps with a title alone", () => {
  for (const count of [3, 4, 5]) {
    const { container, unmount } = render(<StepsRow steps={many(count)} action={null} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(count);
    expect(container.querySelector("li div")).toBeNull();
    unmount();
  }
});
