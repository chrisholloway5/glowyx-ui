// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TeamGrid } from "./team-grid";
import * as data from "./team-grid-data";

afterEach(cleanup);

const many = (count: number) =>
  Array.from({ length: count }, (_, at) => ({ id: `p${at}`, name: `Person ${at + 1}` }));

testSectionContract(TeamGrid, {
  looks: [{ look: "round" }, { look: "over" }, { grey: true }],
  optional: { description: null },
  data,
});

it("lists everybody by name and role", () => {
  render(<TeamGrid />);
  const items = within(screen.getByRole("list")).getAllByRole("listitem");
  expect(items).toHaveLength(data.people.length);
  for (const [at, person] of data.people.entries()) {
    const item = within(items[at] as HTMLElement);
    expect(item.getByRole("heading", { level: 3 }).textContent).toBe(person.name);
    expect(item.getByText(person.role as string)).toBeDefined();
  }
});

it("takes the names out of the page's headings when there are more than twelve", () => {
  const { unmount } = render(<TeamGrid people={many(12)} />);
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(12);
  unmount();
  render(<TeamGrid people={many(13)} />);
  expect(screen.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
  expect(screen.getAllByRole("listitem")).toHaveLength(13);
});

it("shows initials for somebody without a picture, and leads to those who have a page", () => {
  render(
    <TeamGrid
      people={[
        { id: "a", name: "Ada Berg", href: "/team/ada" },
        { id: "b", name: "Bo Ek" },
      ]}
    />,
  );
  expect(screen.getByRole("link", { name: "Ada Berg" }).getAttribute("href")).toBe("/team/ada");
  expect(screen.getAllByRole("link")).toHaveLength(1);
  expect(screen.getByText("BE")).toBeDefined();
});
