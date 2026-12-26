// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FeaturesProjects } from "./features-projects";
import * as data from "./features-projects-data";

afterEach(cleanup);
let page = 0;
beforeEach(() => history.replaceState(null, "", `/${++page}`));

testSectionContract(FeaturesProjects, {
  looks: [{ look: "list" }, { filter: false }],
  optional: { description: null, more: null },
  data,
  // The place shows in the list.
  later: data.projects.map(({ place }) => place ?? ""),
});

const names = () =>
  screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
const namesOf = (kind: string) =>
  data.projects.filter((project) => project.kind === kind).map(({ name }) => name);

it("makes the chips from the projects, and keeps the page's order", async () => {
  render(<FeaturesProjects />);
  const chips = within(screen.getByRole("radiogroup", { name: data.labels.kinds }));
  expect(chips.getAllByRole("radio")).toHaveLength(5);
  expect(names()).toEqual(data.projects.map(({ name }) => name));
  fireEvent.click(chips.getByRole("radio", { name: "Rooms" }));
  expect(names()).toEqual(namesOf("Rooms"));
  await waitFor(() => expect(location.search).toBe("?kind=Rooms"));
  fireEvent.click(chips.getByRole("radio", { name: data.labels.all }));
  expect(names()).toHaveLength(data.projects.length);
  await waitFor(() => expect(location.search).toBe(""));
});

it("begins with the kind in the address, and with all for one that there is no more", () => {
  history.replaceState(null, "", `/${page}?kind=Furniture`);
  const { unmount } = render(<FeaturesProjects />);
  expect(names()).toEqual(namesOf("Furniture"));
  unmount();
  history.replaceState(null, "", `/${page}?kind=Boats`);
  render(<FeaturesProjects />);
  expect(names()).toHaveLength(data.projects.length);
  expect(screen.getByRole("radio", { name: data.labels.all }).getAttribute("aria-checked")).toBe(
    "true",
  );
});

it("has no chips for one kind of work, and no link for a project without a page", () => {
  const projects = data.projects.filter(({ kind }) => kind === "Furniture");
  render(<FeaturesProjects projects={projects} more={null} />);
  expect(screen.queryByRole("radiogroup")).toBeNull();
  expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Table for ten"]);
  expect(names()).toEqual(["Table for ten", "Stands for a potter"]);
});

it("takes projects whose pages aren't there yet, all with the same address", () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(<FeaturesProjects projects={data.projects.map((each) => ({ ...each, href: "#" }))} />);
  expect(error).not.toHaveBeenCalled();
  error.mockRestore();
});
