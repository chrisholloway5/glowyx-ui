// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { sampleShop } from "glowyx-ui";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderShop } from "./site-header-shop";
import * as data from "./site-header-shop-data";
import { suggest } from "./site-header-shop-suggest";

afterEach(cleanup);

testSectionContract(SiteHeaderShop, {
  landmark: "banner",
  level: 0,
  looks: [{ cartCount: 0 }, { cartCount: 3, onOpenCart: () => {} }],
  optional: { sale: null, account: null, saved: null, departments: [] },
  data,
});

const badge = () => document.querySelector("[data-slot=cart-button-badge]");

it("says no number before it knows one", () => {
  const { rerender } = render(<SiteHeaderShop />);
  expect(screen.getByRole("link", { name: "Cart" }).getAttribute("href")).toBe("/cart");
  expect(badge()).toBeNull();
  rerender(<SiteHeaderShop cartCount={0} />);
  expect(screen.getByRole("link", { name: "Cart, empty" })).toBeTruthy();
  expect(badge()).toBeNull();
  rerender(<SiteHeaderShop cartCount={1} />);
  expect(screen.getByRole("link", { name: "Cart, 1 item" })).toBeTruthy();
  expect(badge()?.getAttribute("data-count")).toBe("1");
});

it("reads a new count out once, and not the first one it learns", () => {
  vi.useFakeTimers();
  try {
    const { rerender } = render(<SiteHeaderShop />);
    const said = () => document.querySelector("[data-slot=announcer]")?.textContent;
    const wait = () => act(() => vi.advanceTimersByTime(1500));
    rerender(<SiteHeaderShop cartCount={2} />);
    wait();
    expect(said()).toBe("");
    rerender(<SiteHeaderShop cartCount={3} />);
    rerender(<SiteHeaderShop cartCount={4} />);
    wait();
    expect(said()).toBe("Cart, 4 items");
    cleanup();
    const quiet = render(<SiteHeaderShop cartCount={1} announceCart={false} />);
    quiet.rerender(<SiteHeaderShop cartCount={2} announceCart={false} />);
    wait();
    expect(said()).toBe("");
  } finally {
    vi.useRealTimers();
  }
});

it("opens the cart beside the page where there is one, and takes a button of your own", () => {
  const open = vi.fn();
  const { rerender } = render(<SiteHeaderShop cartCount={2} onOpenCart={open} />);
  fireEvent.click(screen.getByRole("button", { name: "Cart, 2 items" }));
  expect(open).toHaveBeenCalledOnce();
  rerender(<SiteHeaderShop cart={<button type="button">Mine</button>} />);
  expect(screen.getByRole("button", { name: "Mine" })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Cart/ })).toBeNull();
});

it("marks the department people are in, by its own page and by one of its sorts", () => {
  const { rerender } = render(<SiteHeaderShop path="/c/lamps" />);
  const row = () => screen.getByRole("navigation", { name: "Departments" });
  const active = () =>
    within(row())
      .getAllByRole("button")
      .filter((button) => button.hasAttribute("data-active"))
      .map((button) => button.textContent);
  expect(active()).toEqual(["Lamps"]);
  rerender(<SiteHeaderShop path="/c/chairs/armchairs" />);
  expect(active()).toEqual(["Chairs"]);
});

it("leads straight to a department that has no sorts", () => {
  render(
    <SiteHeaderShop
      departments={[
        { label: "Clocks", href: "/c/clocks", all: "All clocks", sorts: [] },
        ...data.departments.slice(0, 1),
      ]}
    />,
  );
  const row = screen.getByRole("navigation", { name: "Departments" });
  expect(within(row).getByRole("link", { name: "Clocks" }).getAttribute("href")).toBe("/c/clocks");
  expect(within(row).queryByRole("button", { name: "Clocks" })).toBeNull();
  expect(within(row).getByRole("button", { name: "Bowls and mugs" })).toBeTruthy();
});

it("still leads to all results when a server answers with something else than a list", async () => {
  const answer = { error: "The search is asleep" } as unknown as readonly data.SuggestionGroup[];
  const suggest = vi.fn(async () => answer);
  render(<SiteHeaderShop suggest={suggest} />);
  const [field] = screen.getAllByRole("combobox", { name: "Search the shop" });
  await userEvent.type(field as HTMLElement, "lamp");
  await waitFor(() => expect(suggest).toHaveBeenCalled());
  // What comes back is drawn a moment later.
  await act(() => new Promise((done) => setTimeout(done, 50)));
  const options = await screen.findAllByRole("option");
  expect(options.map((one) => one.textContent)).toEqual(["All results for “lamp”"]);
});

it("is a form that works without its script, and has every department as a link then", () => {
  const html = renderToString(<SiteHeaderShop />);
  const page = new DOMParser().parseFromString(html, "text/html");
  const forms = [...page.querySelectorAll("form")];
  expect(forms).toHaveLength(2);
  for (const form of forms) {
    expect(form.getAttribute("action")).toBe("/search");
    expect(form.querySelector("input[name=q]")).not.toBeNull();
  }
  for (const { href } of data.departments) {
    expect(page.querySelector(`a[href="${href}"]`), href).not.toBeNull();
  }
});

it("finds goods and places in the shop by any of their words", async () => {
  const names = async (query: string) =>
    Object.fromEntries(
      (await suggest({ query })).map(({ label, items }) => [label, items.map((one) => one.label)]),
    );
  const lamps = await names("lamp read");
  expect(lamps.Goods).toEqual(["Reading lamp"]);
  expect(lamps.Departments).toEqual(["Reading lamps"]);
  expect(await names("submarine")).toEqual({});
});

it("has the departments of the sample shop", () => {
  expect(data.departments.map(({ label, href }) => [label, href])).toEqual(
    sampleShop.departments.map(({ id, name }) => [name, `/c/${id}`]),
  );
});
