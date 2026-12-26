// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ArticleAuthor } from "./article-author";
import * as data from "./article-author-data";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

const [ines] = data.authors;
if (!ines) throw new Error("no author");
const marta = { id: "marta", name: "Marta Kovač", role: "Master boatbuilder" };

testSectionContract(ArticleAuthor, {
  // An aside with a name of its own.
  landmark: "none",
  looks: [
    { authors: [ines, { ...marta, picture: ines.picture }] },
    { authors: [{ ...marta, picture: ines.picture }], checker: null },
  ],
  optional: { checker: null },
  data,
  later: [data.labels.titleOfSeveral],
});

it("is an aside with the name of what it is", () => {
  render(<ArticleAuthor />);
  const aside = screen.getByRole("complementary", { name: data.text.title });
  expect(within(aside).getByRole("heading", { level: 2 }).textContent).toBe(data.text.title);
  expect(within(aside).getByRole("heading", { level: 3 }).textContent).toBe(ines.name);
  const more = within(aside).getByRole("list", { name: "More by Ines Haddad" });
  expect(within(more).getAllByRole("link")).toHaveLength(2);
  expect(within(aside).getByRole("link", { name: "Ines's website" })).toBeTruthy();
});

it("has no empty box for somebody without a text", () => {
  const { container } = render(<ArticleAuthor authors={[marta]} checker={null} />);
  expect(container.querySelectorAll("p")).toHaveLength(1);
  expect(container.querySelectorAll("li")).toHaveLength(1);
  // The initials stand in for a picture.
  expect(container.querySelector("[data-slot=person-media]")?.textContent).toBe("MK");
});

it("has two authors in one box, under a title for several", () => {
  render(<ArticleAuthor authors={[ines, marta]} />);
  const aside = screen.getByRole("complementary", { name: data.labels.titleOfSeveral });
  expect(within(aside).getAllByRole("heading", { level: 3 })).toHaveLength(2);
});

it("leaves out a checker without a name, a role or a date", () => {
  const whole = { name: "Marta Kovač", role: "Master boatbuilder", date: "2026-04-09" };
  const { container, rerender } = render(<ArticleAuthor checker={whole} />);
  expect(screen.getByText(data.labels.checked, { exact: false }).textContent).toBe(
    "Checked by Marta Kovač · Master boatbuilder · Apr 9, 2026",
  );
  expect(container.querySelector("time")?.dateTime).toBe("2026-04-09");
  for (const missing of ["name", "role", "date"] as const) {
    rerender(<ArticleAuthor checker={{ ...whole, [missing]: undefined }} />);
    expect(screen.queryByText(data.labels.checked, { exact: false })).toBeNull();
  }
  // Nor with a day that can't be read, which is an error only where one builds: readers would see
  // an empty place after the role.
  vi.stubEnv("NODE_ENV", "production");
  rerender(<ArticleAuthor checker={{ ...whole, date: "last spring" }} />);
  expect(screen.queryByText(data.labels.checked, { exact: false })).toBeNull();
});

it("is nothing without an author", () => {
  const { container } = render(<ArticleAuthor authors={[]} />);
  expect(container.innerHTML).toBe("");
});
