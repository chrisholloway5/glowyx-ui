// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TestimonialsCarousel } from "./testimonials-carousel";
import * as data from "./testimonials-carousel-data";

afterEach(cleanup);

const { labels, quotes } = data;

testSectionContract(TestimonialsCarousel, {
  looks: [
    { look: "one" },
    { quotes: quotes.slice(0, 2) },
    { quotes: quotes.slice(0, 1) },
    { quotes: quotes.slice(0, 1), look: "one" },
  ],
  optional: { description: null },
  data,
  // The words of one look, of a quote that is cut, and those that jsdom, where nothing has a width, never shows.
  later: [labels.people, labels.more, labels.less, labels.previous, labels.next],
});

it("says on every quote of ours that nobody has said it", () => {
  render(<TestimonialsCarousel />);
  const figures = screen.getAllByRole("figure", { hidden: true });
  expect(figures).toHaveLength(quotes.length);
  for (const figure of figures) expect(within(figure).getByText("Sample")).toBeTruthy();
});

it("is a carousel whose slides say which they are, and never moves by itself", () => {
  vi.useFakeTimers();
  const onIndexChange = vi.fn();
  render(<TestimonialsCarousel onIndexChange={onIndexChange} />);
  const carousel = screen.getByRole("region", { name: labels.quotes });
  expect(carousel.getAttribute("aria-roledescription")).toBe("carousel");
  expect(within(carousel).getByRole("group", { name: "2 of 7", hidden: true })).toBeTruthy();
  vi.advanceTimersByTime(600_000);
  expect(onIndexChange).not.toHaveBeenCalled();
  vi.useRealTimers();
});

it("leads from a portrait to the words of that person", () => {
  render(<TestimonialsCarousel look="one" />);
  const people = screen.getByRole("group", { name: labels.people });
  const [first, second] = within(people).getAllByRole("button");
  expect(first?.getAttribute("aria-current")).toBe("true");
  expect(second?.getAttribute("aria-label")).toBe("Customer name, Runs the club, Osterfen");
  fireEvent.click(second as HTMLElement);
  expect(second?.getAttribute("aria-current")).toBe("true");
  expect(first?.getAttribute("aria-current")).toBeNull();
});

it("isn't there as long as nobody has said anything", () => {
  const { container } = render(<TestimonialsCarousel quotes={[]} />);
  expect(container.innerHTML).toBe("");
});

it("has no portraits to press for one quote alone", () => {
  render(<TestimonialsCarousel look="one" quotes={quotes.slice(0, 1)} />);
  expect(screen.queryByRole("group", { name: labels.people })).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});
