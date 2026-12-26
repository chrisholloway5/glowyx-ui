// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ShellSidebar } from "./shell-sidebar";
import * as data from "./shell-sidebar-data";

afterEach(cleanup);

testSectionContract(ShellSidebar, {
  landmark: "none",
  level: 1,
  looks: [{ path: "/jobs/412", title: "Clarinet, pads and corks" }, { rights: [] }],
  optional: { hint: null, help: null, notices: [], workspaces: data.workspaces.slice(0, 1) },
  data,
  // The page has one main part, and the link that skips to it knows its name.
  addresses: ["main"],
  // What only an open menu, or another workshop, shows.
  later: [
    ...data.workspaces.slice(1).flatMap(({ name, detail = "" }) => [name, detail]),
    ...data.notices.flatMap(({ subject, text }) => [subject, text]),
  ],
});

const nav = () => screen.getByRole("navigation", { name: "Main" });
/** What a screen reader hears of each link. */
const read = (link: Element) => {
  const copy = link.cloneNode(true) as Element;
  for (const drawn of copy.querySelectorAll("[aria-hidden=true]")) drawn.remove();
  return copy.textContent;
};
const linksIn = (el: HTMLElement) => within(el).getAllByRole("link").map(read);
const currentIn = (el: HTMLElement) =>
  Array.from(el.querySelectorAll("a[aria-current]"), (link) => read(link));

it("folded in the cookie means folded in the server's HTML", () => {
  const sidebar = (html: string) => {
    const page = document.createElement("div");
    page.innerHTML = html;
    return page.querySelector("[data-slot=sidebar]");
  };
  expect(sidebar(renderToString(<ShellSidebar defaultOpen={false} />))?.outerHTML).toContain(
    "data-folded",
  );
  expect(sidebar(renderToString(<ShellSidebar />))?.outerHTML).not.toContain('data-folded="');
});

it("marks the entry whose page is open, and on a page below it that entry too", () => {
  const { rerender } = render(<ShellSidebar path="/jobs" />);
  expect(currentIn(nav())).toEqual(["Jobs, 12 open"]);
  rerender(<ShellSidebar path="/jobs/412" title="Clarinet, pads and corks" />);
  expect(currentIn(nav())).toEqual(["Jobs, 12 open"]);
  expect(currentIn(screen.getByRole("navigation", { name: "Most used" }))).toHaveLength(1);
});

it("says where people are, with a way back to the page above", () => {
  render(
    <ShellSidebar
      path="/jobs/412/estimate"
      title="Estimate"
      trail={[{ label: "Clarinet, pads and corks", href: "/jobs/412" }]}
    />,
  );
  const trail = screen.getByRole("navigation", { name: "Where you are" });
  expect(linksIn(trail).slice(0, 2)).toEqual(["Jobs", "Clarinet, pads and corks"]);
  expect(within(trail).getByText("Estimate").getAttribute("aria-current")).toBe("page");
});

it("takes the focus to the heading of a new page", async () => {
  const page = (title: string) => <h1>{title}</h1>;
  const { rerender } = render(<ShellSidebar path="/jobs">{page("Jobs")}</ShellSidebar>);
  within(nav()).getByRole("link", { name: "Invoices" }).focus();
  rerender(<ShellSidebar path="/invoices">{page("Invoices")}</ShellSidebar>);
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Invoices" })),
  );
});

it("draws no entry that somebody may not open, and no group without entries", async () => {
  render(<ShellSidebar rights={["records"]} />);
  expect(linksIn(nav())).not.toContain("Team");
  expect(within(nav()).queryByText("Company")).toBeNull();
  cleanup();
  render(<ShellSidebar rights={["company"]} />);
  expect(within(nav()).getByText("Company")).toBeTruthy();
  expect(linksIn(nav())).toContain("Team");
});

it("shows no number for what isn't known yet, nor for nothing", () => {
  render(<ShellSidebar counts={{ jobs: null, parts: 0 }} />);
  expect(linksIn(nav())).toContain("Jobs");
  expect(linksIn(nav())).toContain("Parts");
});

it("has every page in the search, from the same list", async () => {
  render(<ShellSidebar rights={[]} />);
  const [search] = screen.getAllByRole("button", { name: /^Search/ });
  await act(async () => fireEvent.click(search as HTMLElement));
  const dialog = await screen.findByRole("dialog", { name: "Go to a page" });
  const found = Array.from(dialog.querySelectorAll("a"), (one) => one.getAttribute("href"));
  expect(found).toEqual(
    data.nav
      .flatMap(({ entries }) => entries.filter(({ right }) => !right))
      .map(({ href }) => href),
  );
});

it("closes the hint for good, and leaves the focus beside it", () => {
  const onHintClose = vi.fn();
  render(<ShellSidebar onHintClose={onHintClose} />);
  fireEvent.click(screen.getByRole("button", { name: "Close this hint" }));
  expect(screen.queryByText("Two steps left")).toBeNull();
  expect(onHintClose).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(within(nav()).getByRole("link", { name: "Settings" }));
});

it("shows the workshop that was chosen, unless the page says which one is open", async () => {
  const onWorkspaceChange = vi.fn();
  const choose = async () => {
    const trigger = screen.getByRole("combobox", { name: /Workshop/ });
    await act(async () => fireEvent.click(trigger));
    fireEvent.click(await screen.findByRole("option", { name: /Hill/ }));
    await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
    return trigger.textContent;
  };
  render(<ShellSidebar onWorkspaceChange={onWorkspaceChange} />);
  expect(await choose()).toMatch(/Rosin & Reed Hill/);
  expect(onWorkspaceChange.mock.calls[0]?.[0]).toBe("hill");
  cleanup();
  render(<ShellSidebar workspace="quay" onWorkspaceChange={onWorkspaceChange} />);
  expect(await choose()).not.toMatch(/Hill/);
  expect(onWorkspaceChange).toHaveBeenCalledTimes(2);
});

const bell = () => screen.getByRole("button", { name: /^Notifications/ });

it("fetches the list behind the bell with the first press, and opens it", async () => {
  const onSeen = vi.fn();
  render(<ShellSidebar onSeen={onSeen} />);
  expect(bell().getAttribute("aria-label")).toBe("Notifications, 2 new");
  bell().focus();
  fireEvent.click(bell());
  const list = await screen.findByRole("dialog", { name: "Notifications" });
  expect(onSeen).toHaveBeenCalledOnce();
  expect(within(list).getAllByRole("listitem")).toHaveLength(3);
  await waitFor(() => expect(list.contains(document.activeElement)).toBe(true));
  fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(bell()));
  expect(bell().getAttribute("aria-label")).toBe("Notifications");
});

it("doesn't open the list over somebody who has gone on while it was fetched", async () => {
  render(<ShellSidebar />);
  bell().focus();
  fireEvent.click(bell());
  const link = within(nav()).getByRole("link", { name: "Invoices" });
  link.focus();
  const first = bell();
  await waitFor(() => expect(bell()).not.toBe(first));
  expect(document.activeElement).toBe(link);
  expect(bell().getAttribute("aria-expanded")).toBe("false");
});

it("counts what comes after somebody has looked, and says so before anybody has", async () => {
  const more = (id: string): data.Notice => ({
    id,
    subject: "Jobs",
    text: id,
    href: "/",
    unread: true,
  });
  const { rerender } = render(<ShellSidebar />);
  rerender(<ShellSidebar notices={[more("one"), ...data.notices]} />);
  await waitFor(() => expect(screen.getByText("3 new notifications")).toBeTruthy());
  fireEvent.click(bell());
  await screen.findByRole("dialog", { name: "Notifications" });
  fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
  await waitFor(() => expect(bell().getAttribute("aria-label")).toBe("Notifications"));
  rerender(<ShellSidebar notices={[more("two"), more("one"), ...data.notices]} />);
  expect(bell().getAttribute("aria-label")).toBe("Notifications, 1 new");
});

it("has a plain name in place of a switch where there is one workshop alone", () => {
  render(<ShellSidebar workspaces={data.workspaces.slice(0, 1)} />);
  expect(screen.queryByRole("combobox", { name: /Workshop/ })).toBeNull();
  expect(screen.getByText("Rosin & Reed")).toBeTruthy();
});
