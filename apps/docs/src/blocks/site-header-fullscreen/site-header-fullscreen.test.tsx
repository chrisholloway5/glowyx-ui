// @vitest-environment jsdom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderFullscreen } from "./site-header-fullscreen";
import * as data from "./site-header-fullscreen-data";

afterEach(cleanup);

testSectionContract(SiteHeaderFullscreen, {
  landmark: "banner",
  level: 0,
  looks: [{ stage: "default" }, { variant: "clear", tone: "light" }],
  optional: { foot: null },
  data,
  later: [
    data.labels.elsewhere,
    ...data.links.map(({ note = "" }) => note),
    ...(data.foot?.address ?? []),
    ...(data.foot?.links ?? []).map(({ label }) => label),
  ],
});

const open = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Menu" }));
  return { user, menu: await screen.findByRole("dialog", { name: "Menu" }) };
};

it("opens a dialog with every link, its note and what is at the foot, and begins at the first link", async () => {
  render(<SiteHeaderFullscreen />);
  const { menu } = await open();
  const main = within(menu).getByRole("navigation", { name: "Main" });
  const links = within(main).getAllByRole("link");
  expect(links.map((link) => link.getAttribute("href"))).toEqual(
    data.links.map(({ href }) => href),
  );
  expect(links[1]?.textContent).toContain("What each one costs");
  await waitFor(() => expect(document.activeElement).toBe(links[0]));
  expect(within(menu).getByText("9000 Ghent")).toBeDefined();
  expect(
    within(within(menu).getByRole("navigation", { name: "Elsewhere" })).getAllByRole("link"),
  ).toHaveLength(3);
  // The first thing in it is the way out.
  expect(menu.querySelector("a, button")?.getAttribute("aria-label")).toBe("Close");
});

it("closes by Escape and by its own button, and gives the focus back", async () => {
  render(<SiteHeaderFullscreen />);
  const { user } = await open();
  await user.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await waitFor(() =>
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Menu" })),
  );
  const { menu } = await open();
  await user.click(within(menu).getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("marks the page people are on", async () => {
  const pages = [
    { label: "Work", href: "/work" },
    { label: "People", href: "/people" },
  ];
  render(<SiteHeaderFullscreen path="/people/maud" links={pages} foot={null} />);
  const { menu } = await open();
  const current = within(menu)
    .getAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");
  expect(current.map((link) => link.textContent)).toEqual(["People"]);
});

it("has all links in the server's HTML, for whoever runs no scripts", () => {
  // A server has no window to measure anything in.
  vi.stubGlobal("DOMRect", undefined);
  const html = renderToString(<SiteHeaderFullscreen />);
  vi.unstubAllGlobals();
  for (const { href, label } of data.links) {
    expect(html).toContain(`href="${href}"`);
    expect(html).toContain(label);
  }
  expect(html).not.toContain("46 places");
});
