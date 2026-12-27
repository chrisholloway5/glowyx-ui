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

/** A template at an address of its own: this page can't look into it, so each tells the other. */
function elsewhere() {
  const told = vi.fn();
  const place = vi.fn((): string => {
    throw new DOMException("Blocked a frame", "SecurityError");
  });
  const inside = {
    postMessage: told,
    location: {
      replace: vi.fn(),
      get href() {
        return place();
      },
    },
  };
  // Safari writes an error into the console for each look.
  const look = vi.spyOn(HTMLIFrameElement.prototype, "contentDocument", "get");
  vi.spyOn(HTMLIFrameElement.prototype, "contentWindow", "get").mockReturnValue(
    inside as unknown as Window,
  );
  const live = "https://live.example.com";
  const say = (data: object, { origin = live, source = inside as unknown } = {}) =>
    act(
      () =>
        void dispatchEvent(new MessageEvent("message", { data, origin, source: source as Window })),
    );
  return { told, inside, say, place, look, live, href: `${live}/templates/shop/` };
}

it("shows a template at an address of its own as soon as it is there, and tells it the mode", () => {
  document.documentElement.className = "dark";
  const { told, say, look, live, href } = elsewhere();
  frame({ href });
  expect(look).not.toHaveBeenCalled();
  // It came before this page woke up, so it is asked which page it shows.
  expect(screen.getByTitle("Shop preview").className).not.toContain("opacity-0");
  expect(told).toHaveBeenCalledWith({ asks: true }, live);
  expect(told).toHaveBeenLastCalledWith({ mode: "dark" }, live);
  expect(told).not.toHaveBeenCalledWith({ mode: "light" }, live);
  say({ page: "/templates/shop/pricing/" });
  expect(pressed()).toEqual(["Dark", "Prices"]);
  expect(screen.getByRole("link", { name: "Open the site" }).getAttribute("href")).toBe(
    `${href}pricing/`,
  );
  told.mockClear();
  fireEvent.click(screen.getByRole("button", { name: "Light" }));
  expect(told.mock.calls).toEqual([[{ mode: "light" }, live]]);
});

it("follows the switch and the links of a template at an address of its own, and nobody else's word", () => {
  const { told, inside, say, live, href } = elsewhere();
  frame({ href });
  say({ mode: "dark" }, { origin: "https://example.org" });
  say({ page: "/templates/shop/pricing/" }, { source: window });
  expect(pressed()).toEqual(["Light", "Home"]);
  say({ mode: "dark" });
  say({ page: "/templates/shop/pricing/", awake: true });
  expect(told).toHaveBeenLastCalledWith({ mode: "dark" }, live);
  expect(pressed()).toEqual(["Dark", "Prices"]);
  fireEvent.click(screen.getByRole("button", { name: "Home" }));
  expect(inside.location.replace).toHaveBeenLastCalledWith(href);
});

it("knows that a silent page in the frame is somebody else's", () => {
  const { say, href } = elsewhere();
  frame({ href });
  const box = screen.getByTitle("Shop preview");
  say({ page: "/templates/shop/", awake: true });
  fireEvent.load(box);
  expect(pressed()).toEqual(["Light", "Home"]);
  fireEvent.load(box);
  expect(pressed()).toEqual(["Light"]);
});

it("says nothing to a frame that has no template in it yet", () => {
  const { told, place, href } = elsewhere();
  place.mockReturnValue("about:blank");
  frame({ href });
  fireEvent.click(screen.getByRole("button", { name: "Dark" }));
  expect(told).not.toHaveBeenCalled();
});
