// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TestimonialsGrid } from "./testimonials-grid";
import * as data from "./testimonials-grid-data";

afterEach(cleanup);

const [featured, ...others] = data.quotes;

testSectionContract(TestimonialsGrid, {
  looks: [{ quotes: others }, { tone: "muted" }],
  optional: { description: null },
  data,
});

it("says on every quote of ours that nobody has said it", () => {
  render(<TestimonialsGrid />);
  const quotes = screen.getAllByRole("figure");
  expect(quotes).toHaveLength(data.quotes.length);
  for (const quote of quotes) expect(within(quote).getByText("Sample")).toBeTruthy();
});

it("moves the focus to the first quote that the button brings", async () => {
  render(<TestimonialsGrid />);
  const button = screen.getByRole("button", { name: "Show 2 more" });
  button.focus();
  fireEvent.click(button);
  const [, , , fourth] = screen.getAllByRole("listitem");
  await waitFor(() => expect(document.activeElement).toBe(fourth));
  expect(button.isConnected).toBe(false);
});

it("has no such button for three", () => {
  render(<TestimonialsGrid quotes={[featured, ...others].slice(0, 3) as typeof others} />);
  expect(screen.queryByRole("button", { name: /^Show \d/ })).toBeNull();
});
