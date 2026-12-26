import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import type * as TabsParts from "./tabs.js";

/**
 * jsdom lays nothing out, but gives back a width that is set. A tab has 60px, the button 50: in 200px
 * two of the four tabs fit beside it.
 */
const css = (width: number) =>
  `[data-slot=tabs-list-box]{width:${width}px;padding:0;column-gap:0}[data-slot=tabs-trigger]{width:60px}[data-slot=tabs-more-box]{width:50px}`;

const names = ["Overview", "Orders", "Products", "Reports"];
const shownTabs = () => screen.getAllByRole("tab").map((tab) => tab.textContent);

let tabs: typeof TabsParts;
/** The menu's real file. It is read before each test: the first time takes a while, and none may end meanwhile. */
let file: unknown;
/** Is asked for the menu's file each time that the row is. */
let load: () => Promise<unknown>;
const asked = vi.fn();

beforeEach(async () => {
  vi.resetModules();
  asked.mockClear();
  vi.doMock("./menu.js", () => {
    asked();
    return load();
  });
  file = await vi.importActual("./menu.js");
  tabs = await import("./tabs.js");
}, 30_000);

function Shop({ width = 200 }: { width?: number }) {
  const { Tabs, TabsList, TabsTrigger } = tabs;
  return (
    <>
      <style>{css(width)}</style>
      <Tabs defaultValue="Overview">
        <TabsList aria-label="Shop" overflow="menu">
          {names.map((name) => (
            <TabsTrigger key={name} value={name}>
              {name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </>
  );
}

/** A file that comes when it is told to. */
function held() {
  let arrive = () => {};
  const wait = new Promise<void>((resolve) => {
    arrive = resolve;
  });
  load = () => wait.then(() => file);
  return () => arrive();
}

it("asks for the menu's file only when a tab has no room", async () => {
  load = () => Promise.resolve(file);
  const { rerender } = render(<Shop width={300} />);
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(shownTabs()).toEqual(names);
  expect(asked).not.toHaveBeenCalled();

  rerender(<Shop key="narrow" />);
  await vi.waitFor(() => expect(asked).toHaveBeenCalledOnce());
});

it("shows the button without the file, and opens the menu once it is there", async () => {
  const arrive = held();
  render(<Shop />);
  expect(shownTabs()).toEqual(["Overview", "Orders"]);
  const early = screen.getByRole("button", { name: "2 more tabs" });
  expect(early).toHaveTextContent("2 more");
  expect(early).toHaveAttribute("aria-haspopup", "menu");
  expect(early).toHaveAttribute("aria-expanded", "false");
  await userEvent.click(early);
  expect(screen.queryByRole("menu")).toBeNull();

  arrive();
  const items = await screen.findAllByRole("menuitem");
  expect(items.map((item) => item.textContent)).toEqual(["Products", "Reports"]);
  await userEvent.click(items[1] as HTMLElement);
  await vi.waitFor(() => expect(screen.getByRole("tab", { name: "Reports" })).toHaveFocus());
  expect(shownTabs()).toEqual(["Overview", "Reports"]);
});

it("hands the focus from that button to the menu's own, which looks the same", async () => {
  const arrive = held();
  render(<Shop />);
  const early = screen.getByRole("button", { name: "2 more tabs" });
  early.focus();
  arrive();
  await vi.waitFor(() => expect(early).not.toBeInTheDocument());
  const own = screen.getByRole("button", { name: "2 more tabs" });
  expect(own).toHaveFocus();
  expect(own.className).toBe(early.className);
  expect(own.innerHTML).toBe(early.innerHTML);
  expect(screen.queryByRole("menu")).toBeNull();
});

it("lets the row scroll when the file can't be loaded", async () => {
  load = () => Promise.reject(new Error("No network"));
  render(<Shop />);
  await vi.waitFor(() => expect(shownTabs()).toEqual(names));
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByRole("tablist").parentElement).toHaveAttribute("data-slot", "tabs");
});

it("hands the focus on in a shadow root too, where the document knows only the host", async () => {
  const arrive = held();
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" });
  // jsdom takes the page's rules for what is in a shadow root as well, and none of the root's own.
  const sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = css(200);
  const container = root.appendChild(document.createElement("div"));
  const { unmount } = render(<Shop />, { container, baseElement: container });
  const more = () => root.querySelector<HTMLElement>("[data-slot=tabs-more]");
  const early = more();
  early?.focus();
  expect(root.activeElement).toBe(early);
  arrive();
  await vi.waitFor(() => expect(early?.isConnected).toBe(false));
  expect(root.activeElement).toBe(more());
  unmount();
  host.remove();
  sheet.remove();
});
