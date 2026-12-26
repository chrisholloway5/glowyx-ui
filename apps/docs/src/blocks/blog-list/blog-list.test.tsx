// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BlogList } from "./blog-list";
import * as data from "./blog-list-data";

afterEach(cleanup);

testSectionContract(BlogList, {
  looks: [{ look: "compact" }, { look: "ranked" }, { notes: [] }],
  optional: { description: null, more: null },
  data,
  // The first is for a ranking, the second for an empty list.
  later: [data.period, data.labels.none],
});

it("has the title before its date in the page", () => {
  render(<BlogList />);
  const [first] = screen.getAllByRole("listitem");
  expect(first?.textContent).toMatch(/^Why the drawer sticks in August.*Aug 12, 20264 min$/);
  expect(first?.querySelector("time")?.dateTime).toBe("2026-08-12");
});

it("names the other site in the link, and the language of a note", () => {
  render(<BlogList />);
  expect(
    screen.getByRole("link", { name: "Eleven benches, one winter on harbour-notes.example" }),
  ).toBeTruthy();
  expect(screen.getByText("Een tafel voor tien").getAttribute("lang")).toBe("nl");
});

it("ranks five, in the order it is given, and says what was counted", () => {
  const { container } = render(<BlogList look="ranked" period="Read most this week" />);
  const list = container.querySelector("ol") as HTMLElement;
  expect(within(list).getAllByRole("listitem")).toHaveLength(5);
  expect(screen.getByText("Read most this week")).toBeTruthy();
});

it("says that there is nothing yet, without a link to more of it", () => {
  render(<BlogList notes={[]} />);
  expect(screen.getByText(data.labels.none)).toBeTruthy();
  expect(screen.queryByRole("list")).toBeNull();
  expect(screen.queryByRole("link")).toBeNull();
});

it("takes notes whose pages aren't there yet, all with the same address", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<BlogList notes={data.notes.map((each) => ({ ...each, href: "#" }))} />);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});
