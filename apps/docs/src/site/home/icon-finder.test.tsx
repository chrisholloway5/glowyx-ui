// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { icons } from "../../generated/icons";
import { iconStyles } from "../icons/art";
import type { IconList } from "../icons/rows";
import { IconFinder } from "./icon-finder";

const load = vi.hoisted(() => ({
  loadNames: vi.fn<() => Promise<IconList>>(),
  loadTags: vi.fn<() => Promise<Record<string, string[]>>>(),
  loadShapes: vi.fn(),
  loadIcon: vi.fn(),
  iconHere: vi.fn(),
}));
vi.mock("../icons/load", () => load);

const every = (name: string) =>
  Object.fromEntries(
    iconStyles.map((style) => [style, { stroke: { d: `${name}-${style}`, width: 1.5 } }]),
  );
const first = [
  { id: "calendar", title: "Calendar", category: "time", art: { fill: "calendar-first" } },
  { id: "heart", title: "Heart", category: "health", art: { fill: "heart-first" } },
];

beforeEach(() => {
  load.loadNames.mockResolvedValue(icons);
  load.loadShapes.mockResolvedValue({});
  load.loadTags.mockResolvedValue({ trash: ["delete", "bin"] });
  load.loadIcon.mockImplementation(async (id: string) => every(id));
});
afterEach(cleanup);

const field = () => screen.getByRole("searchbox", { name: "Icon" });
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const names = () => screen.queryAllByRole("link").map((link) => link.textContent);
const show = () => render(<IconFinder first={first} sample={every("calendar") as never} />);

it("answers a job as well as a thing, twelve at most, and shows the best in five styles", async () => {
  show();
  expect(names()).toEqual(["Calendar", "Heart"]);
  type("delete");
  await waitFor(() => expect(names()[0]).toBe("Trash"));
  expect(screen.getByRole("figure", { name: "Trash in five styles" })).toBeTruthy();
  expect(names().length).toBeLessThanOrEqual(12);
  expect(screen.getByRole("status").textContent).toMatch(/^\d+ icons? answers? “delete”\.$/);
  expect(screen.getAllByRole("link")[0]?.getAttribute("href")).toMatch(
    /\/docs\/icons\/?\?icon=trash$/,
  );
});

it("goes back to what it had when the field is empty", async () => {
  show();
  type("delete");
  await waitFor(() => expect(names()[0]).toBe("Trash"));
  type("");
  expect(names()).toEqual(["Calendar", "Heart"]);
  expect(screen.getByRole("figure", { name: "Calendar in five styles" })).toBeTruthy();
});

it("shows the icon under the pointer or the focus in all styles", async () => {
  show();
  await act(async () => screen.getByRole("link", { name: "Heart" }).focus());
  expect(await screen.findByRole("figure", { name: "Heart in five styles" })).toBeTruthy();
});

it("keeps the last icons when nothing answers, and offers the nearest word", async () => {
  show();
  type("calender zebra");
  expect(await screen.findByText(/^No icon answers/)).toBeTruthy();
  expect(names()).toEqual(["Calendar", "Heart"]);
  const [button] = screen.getAllByRole("button");
  fireEvent.click(button as HTMLElement);
  await waitFor(() => expect(names()[0]).toMatch(/Calendar/));
});

it("says when the icons can't be had", async () => {
  load.loadIcon.mockRejectedValue(new Error("offline"));
  show();
  type("money");
  expect(await screen.findByText(/^The icons couldn't be loaded/)).toBeTruthy();
});
