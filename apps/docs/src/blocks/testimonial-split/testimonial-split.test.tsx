// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TestimonialSplit } from "./testimonial-split";
import * as data from "./testimonial-split-data";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

testSectionContract(TestimonialSplit, {
  level: 0,
  looks: [{ side: "end" }, { picture: null }, { results: data.results.slice(0, 1) }],
  optional: { logo: null, picture: null, results: [], story: null },
  data,
});

it("reads the words, who said them, the results and the link, wherever the picture is", () => {
  for (const side of ["start", "end"] as const) {
    const { container } = render(<TestimonialSplit side={side} />);
    const parts = ["blockquote", "figcaption", "dl", "a", "[data-slot=person-media]"].map(
      (part) => container.querySelector(part) as HTMLElement,
    );
    parts.slice(1).forEach((part, at) => {
      expect(parts[at]?.compareDocumentPosition(part)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
    cleanup();
  }
});

it("describes each result with what it was measured against", () => {
  const { container } = render(
    <TestimonialSplit
      results={[{ value: "−40%", label: "Time spent on planning", basis: "First half of 2026" }]}
    />,
  );
  const [result] = container.querySelectorAll("dl > div");
  expect(
    [...(result?.children ?? [])].map(({ tagName, textContent }) => [tagName, textContent]),
  ).toEqual([
    ["DT", "Time spent on planning"],
    ["DD", "−40%"],
    ["DD", "First half of 2026"],
  ]);
});

it("warns once while you develop when a result has no basis", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const results = [
    { value: "−40%", label: "Time spent on planning", basis: "" },
    { value: "3 of 4", label: "Classes with a bed", basis: "May 2026" },
  ];
  const { container, rerender } = render(<TestimonialSplit results={results} />);
  rerender(<TestimonialSplit results={results} />);
  expect(warn).toHaveBeenCalledTimes(1);
  expect(warn.mock.calls[0]?.[0]).toContain('"Time spent on planning" has no basis');
  // And no empty line in its place.
  expect(container.querySelectorAll("dl > div:first-child > dd")).toHaveLength(1);
});

it("shows the face once: large, or small beside the name", () => {
  const { container, rerender } = render(<TestimonialSplit />);
  const small = () => container.querySelectorAll("figcaption [data-slot=person-media]").length;
  const all = () => container.querySelectorAll("[data-slot=person-media]").length;
  expect([small(), all()]).toEqual([0, 1]);
  rerender(<TestimonialSplit picture={null} />);
  expect([small(), all()]).toEqual([1, 1]);
});

it("says that it is a sample until that line is deleted", () => {
  const { sample: _, ...real } = data.quote;
  const { rerender } = render(<TestimonialSplit />);
  expect(screen.getByText("Sample")).toBeDefined();
  rerender(<TestimonialSplit quote={real} />);
  expect(screen.queryByText("Sample")).toBeNull();
});
