// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { pathInside, TemplateFrame } from "./template-frame";

const pages = [
  { path: "/", title: "Home" },
  { path: "/pricing", title: "Prices" },
];
const frame = (more: object = {}) =>
  render(<TemplateFrame href="/templates/shop/" label="Shop preview" pages={pages} {...more} />);
const pressed = () =>
  screen
    .getAllByRole("button", { pressed: true })
    .map(({ textContent }) => textContent)
    .filter((title) => title !== "Desktop");

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: false,
    media,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  cleanup();
  document.documentElement.className = "";
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("knows a page of a template by its address, and leaves other addresses alone", () => {
  const inside = (address: string) => pathInside(address, "/templates/shop/");
  expect(inside("/templates/shop/")).toBe("/");
  expect(inside("/templates/shop/pricing/")).toBe("/pricing");
  expect(inside("/templates/shop/goods/cup")).toBe("/goods/cup");
  expect(inside("/docs/")).toBeUndefined();
});

it("shows the template in the mode of the page around it, until somebody chooses the other", async () => {
  document.documentElement.className = "dark";
  frame();
  // Where every live template looks, so the one in the frame follows.
  expect(localStorage.getItem("theme")).toBe("dark");
  expect(pressed()).toEqual(["Dark", "Home"]);
  fireEvent.click(screen.getByRole("button", { name: "Light" }));
  expect(localStorage.getItem("theme")).toBe("light");
  expect(pressed()).toEqual(["Light", "Home"]);

  // The template's own switch writes there too.
  localStorage.setItem("theme", "dark");
  act(() => void dispatchEvent(new StorageEvent("storage", { key: "theme" })));
  expect(pressed()).toEqual(["Dark", "Home"]);
});

it("opens a page for one of many things with one of them", () => {
  const order = { path: "/orders/order", query: "?id=7", title: "An order" };
  const replace = vi.fn();
  const inside = { location: { pathname: "/templates/shop/", replace } };
  vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockReturnValue(
    inside as unknown as Window,
  );
  frame({ pages: [...pages, order] });
  fireEvent.click(screen.getByRole("button", { name: "An order" }));
  expect(replace).toHaveBeenLastCalledWith("/templates/shop/orders/order/?id=7");
  fireEvent.click(screen.getByRole("button", { name: "Prices" }));
  expect(replace).toHaveBeenLastCalledWith("/templates/shop/pricing/");
});

it("offers the command only when there is one, and always the site itself", () => {
  frame();
  expect(screen.queryByRole("button", { name: "Copy command" })).toBeNull();
  expect(screen.getByRole("link", { name: "Open the site" }).getAttribute("href")).toBe(
    "/templates/shop/",
  );
  cleanup();
  frame({ command: "npx create-next-app@latest my-site" });
  expect(screen.getByRole("button", { name: "Copy command" }).title).toContain("my-site");
});
