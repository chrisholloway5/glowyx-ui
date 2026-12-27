import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createPortal } from "react-dom";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { readRemembered } from "../../lib/remembered.js";
import { Input } from "./input.js";
import { Menu, MenuContent, MenuLinkItem, MenuTrigger } from "./menu.js";
import {
  NavList,
  NavListIcon,
  NavListItem,
  NavListLink,
  NavListSub,
  NavListSubTrigger,
} from "./nav-list.js";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  type SidebarMemory,
  type SidebarProps,
  SidebarProvider,
  type SidebarProviderProps,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "./sidebar.js";

/** A window of a width in rem that a test sets. */
let resize: (width: number) => void;

beforeEach(() => {
  let width = 80;
  const told = new Set<() => void>();
  const matches = (query: string) => width < Number(/width < ([\d.]+)rem/.exec(query)?.[1] ?? 0);
  vi.stubGlobal("matchMedia", (query: string) => ({
    get matches() {
      return matches(query);
    },
    media: query,
    addEventListener: (_: string, listener: () => void) => told.add(listener),
    removeEventListener: (_: string, listener: () => void) => told.delete(listener),
  }));
  resize = (next) => {
    width = next;
    act(() => {
      for (const listener of [...told]) listener();
    });
  };
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
  // biome-ignore lint/suspicious/noDocumentCookie: jsdom has no other way.
  document.cookie = "app-sidebar=; path=/; max-age=0";
  window.history.replaceState(null, "", "/");
});

const stay = (event: Event) => event.preventDefault();
beforeEach(() => {
  document.addEventListener("click", stay);
  return () => document.removeEventListener("click", stay);
});

function Nav() {
  return (
    <NavList label="Main">
      <NavListItem>
        <NavListLink href="/inbox">
          <NavListIcon>
            <svg aria-hidden="true" />
          </NavListIcon>
          Inbox
        </NavListLink>
      </NavListItem>
      <NavListItem value="projects">
        <NavListSubTrigger>Projects</NavListSubTrigger>
        <NavListSub>
          <NavListItem>
            <NavListLink href="/apollo">Apollo</NavListLink>
          </NavListItem>
        </NavListSub>
      </NavListItem>
    </NavList>
  );
}

function App({ sidebar, ...provider }: SidebarProviderProps & { sidebar?: SidebarProps }) {
  return (
    <SidebarProvider {...provider}>
      <Sidebar label="App" {...sidebar}>
        <SidebarHeader>Acme</SidebarHeader>
        <SidebarContent>
          <Nav />
        </SidebarContent>
        <SidebarFooter>
          <Menu>
            <MenuTrigger>Account</MenuTrigger>
            <MenuContent>
              <MenuLinkItem href="/account">Profile</MenuLinkItem>
            </MenuContent>
          </Menu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>
      <main>
        <SidebarTrigger />
        <Input aria-label="Title" />
      </main>
    </SidebarProvider>
  );
}

function Own() {
  const { open, toggle } = useSidebar();
  return (
    <button type="button" onClick={toggle}>
      {open ? "Hide" : "Show"}
    </button>
  );
}

const trigger = () => screen.getByRole("button", { name: "Toggle sidebar", hidden: true });
const aside = (name = "main") => document.querySelector(`[data-name=${name}]`) as HTMLElement;
const panel = () => document.querySelector("[data-slot=sidebar-panel]") as HTMLElement;
const rail = () => document.querySelector("[data-slot=sidebar-rail]") as HTMLElement;

describe("the column", () => {
  it("is named, folds by its trigger and says so", async () => {
    const onOpenChange = vi.fn();
    render(<App onOpenChange={onOpenChange} />);
    expect(screen.getByRole("complementary", { name: "App" })).toBe(aside());
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(trigger()).toHaveAttribute("aria-controls", panel().id);
    await userEvent.click(trigger());
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(aside()).toHaveAttribute("data-closed");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, "main");
    // Away, and still there for what is open and typed in it.
    expect(panel()).toHaveClass("md:invisible");
    expect(screen.getByText("Inbox")).toBeInTheDocument();
    await expectNoA11yViolations(document.body);
  });

  it("folds to icons, and the Nav List follows", async () => {
    render(<App defaultOpen={false} sidebar={{ folds: "icons" }} />);
    const list = screen.getByRole("navigation");
    expect(list).toHaveAttribute("data-collapsed");
    expect(aside()).toHaveAttribute("data-folded");
    expect(panel()).not.toHaveClass("md:invisible");
    await userEvent.click(trigger());
    expect(list).not.toHaveAttribute("data-collapsed");
  });

  it("stays open when it never folds", async () => {
    render(<App defaultOpen={false} sidebar={{ folds: "never" }} />);
    expect(aside()).toHaveAttribute("data-open");
    expect(trigger()).toHaveClass("md:hidden");
    expect(rail()).toBeNull();
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(aside()).toHaveAttribute("data-open");
  });

  it("leaves the state to its owner", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<App open onOpenChange={onOpenChange} />);
    await userEvent.click(trigger());
    expect(onOpenChange).toHaveBeenCalledWith(false, "main");
    expect(aside()).toHaveAttribute("data-open");
    rerender(<App open={false} onOpenChange={onOpenChange} />);
    expect(aside()).toHaveAttribute("data-closed");
  });

  it("opens two by their names", async () => {
    const onOpenChange = vi.fn();
    render(
      <SidebarProvider defaultOpen={{ details: false }} onOpenChange={onOpenChange}>
        <Sidebar>Menu</Sidebar>
        <main>
          <SidebarTrigger />
          <SidebarTrigger sidebar="details" label="Toggle details" />
        </main>
        <Sidebar name="details" side="end" label="Details">
          More
        </Sidebar>
      </SidebarProvider>,
    );
    expect(aside()).toHaveAttribute("data-open");
    expect(aside("details")).toHaveAttribute("data-closed");
    await userEvent.click(screen.getByRole("button", { name: "Toggle details" }));
    expect(aside("details")).toHaveAttribute("data-open");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true, "details");
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(aside()).toHaveAttribute("data-closed");
    expect(aside("details")).toHaveAttribute("data-open");
  });

  it("gives the focus to the trigger when it goes with the focus in it", async () => {
    render(<App />);
    screen.getByRole("link", { name: "Inbox" }).focus();
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(aside()).toHaveAttribute("data-closed");
    expect(trigger()).toHaveFocus();
  });
});

describe("the hotkey", () => {
  it("leaves mod+b to text that has a use for it", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("textbox"));
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(aside()).toHaveAttribute("data-open");
  });

  it("is answered by the inner of two providers alone", async () => {
    render(
      <SidebarProvider>
        <Sidebar name="outer">Outer</Sidebar>
        <SidebarProvider>
          <Sidebar name="inner">Inner</Sidebar>
        </SidebarProvider>
      </SidebarProvider>,
    );
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(aside("outer")).toHaveAttribute("data-open");
    expect(aside("inner")).toHaveAttribute("data-closed");
  });

  it("can be another one or none", async () => {
    const { rerender } = render(<App hotkey="mod+." />);
    await userEvent.keyboard("{Control>}b{/Control}");
    expect(aside()).toHaveAttribute("data-open");
    await userEvent.keyboard("{Control>}.{/Control}");
    expect(aside()).toHaveAttribute("data-closed");
    rerender(<App hotkey={null} />);
    await userEvent.keyboard("{Control>}.{/Control}");
    expect(aside()).toHaveAttribute("data-closed");
    expect(trigger()).not.toHaveAttribute("aria-keyshortcuts");
  });
});

describe("the drawer", () => {
  const openDrawer = async () => {
    await userEvent.click(trigger());
    return screen.getByRole("dialog", { name: "App" });
  };

  it("opens apart from the column and gives the focus back", async () => {
    const onOpenChange = vi.fn();
    resize(30);
    render(<App onOpenChange={onOpenChange} />);
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("dialog")).toBeNull();
    const dialog = await openDrawer();
    expect(dialog).toHaveFocus();
    expect(document.querySelector("main")).toHaveAttribute("inert");
    expect(document.documentElement.style.overflow).toBe("hidden");
    await expectNoA11yViolations(document.body);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector("main")).not.toHaveAttribute("inert");
    expect(document.documentElement.style.overflow).toBe("");
    expect(trigger()).toHaveFocus();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(aside()).toHaveAttribute("data-open");
  });

  it("closes by its button and by its backdrop", async () => {
    resize(30);
    render(<App />);
    await openDrawer();
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await openDrawer();
    fireEvent.click(document.querySelector("[data-slot=sidebar-backdrop]") as Element);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes when a link is followed, and leaves a column alone", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("link", { name: "Inbox" }));
    expect(aside()).toHaveAttribute("data-open");
    resize(30);
    await openDrawer();
    // A branch isn't a page.
    await userEvent.click(screen.getByRole("button", { name: "Projects" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // A new tab leaves this page where it is.
    fireEvent.click(screen.getByRole("link", { name: "Apollo" }), { ctrlKey: true });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "Apollo" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("stays for a menu in it, and closes with a link in that menu", async () => {
    resize(30);
    render(<App />);
    await openDrawer();
    await userEvent.click(screen.getByRole("button", { name: "Account" }));
    const menu = await screen.findByRole("menu");
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard("{Escape}");
    expect(document.querySelector("[data-drawer-open]")).not.toBeNull();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await userEvent.click(screen.getByRole("button", { name: "Account" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Profile" }));
    expect(document.querySelector("[data-drawer-open]")).toBeNull();
  });

  it("stays open on a link with keepOpenOnLink", async () => {
    resize(30);
    render(<App sidebar={{ keepOpenOnLink: true }} />);
    await openDrawer();
    await userEvent.click(screen.getByRole("link", { name: "Inbox" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes when the page changes without a press", async () => {
    resize(30);
    render(<App />);
    await openDrawer();
    window.history.replaceState(null, "", "/?sort=name");
    act(() => void window.dispatchEvent(new PopStateEvent("popstate")));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    window.history.replaceState(null, "", "/elsewhere");
    act(() => void window.dispatchEvent(new PopStateEvent("popstate")));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("keeps open branches from the column to the drawer and back", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Projects" }));
    const link = screen.getByRole("link", { name: "Apollo" });
    resize(30);
    // Turning a tablet opens nothing.
    expect(screen.queryByRole("dialog")).toBeNull();
    await openDrawer();
    expect(screen.getByRole("button", { name: "Projects" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByRole("link", { name: "Apollo" })).toBe(link);
    resize(80);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.querySelector("main")).not.toHaveAttribute("inert");
    resize(30);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("shows names although the column is folded to icons", async () => {
    resize(30);
    render(<App defaultOpen={false} sidebar={{ folds: "icons" }} />);
    await openDrawer();
    expect(screen.getByRole("navigation")).not.toHaveAttribute("data-collapsed");
  });

  it("goes with a swipe to its side and not to the other", async () => {
    resize(30);
    render(<App />);
    const dialog = await openDrawer();
    vi.spyOn(dialog, "offsetWidth", "get").mockReturnValue(256);
    const swipe = (to: number) => {
      const finger = { pointerId: 1, pointerType: "touch", isPrimary: true };
      fireEvent.pointerDown(dialog, { ...finger, clientX: 200 });
      fireEvent.pointerMove(dialog, { ...finger, clientX: to });
      const moved = dialog.style.getPropertyValue("--glowyx-sidebar-swipe");
      fireEvent.pointerUp(dialog, { ...finger, clientX: to });
      return moved;
    };
    expect(swipe(300)).toBe("");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(swipe(60)).toBe("-140px");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(dialog.style.getPropertyValue("--glowyx-sidebar-swipe")).toBe("");
  });
});

describe("what comes in between", () => {
  it("opens in its place after a swipe that something else ended", async () => {
    resize(30);
    render(<App />);
    await userEvent.click(trigger());
    const finger = { pointerId: 1, pointerType: "touch", isPrimary: true };
    fireEvent.pointerDown(panel(), { ...finger, clientX: 200 });
    fireEvent.pointerMove(panel(), { ...finger, clientX: 150 });
    expect(panel()).toHaveAttribute("data-swiping");
    await userEvent.keyboard("{Escape}");
    expect(panel()).not.toHaveAttribute("data-swiping");
    expect(panel().style.getPropertyValue("--glowyx-sidebar-swipe")).toBe("");
  });

  it("gives the focus to what opened the drawer, not to what folded the column before", async () => {
    render(
      <SidebarProvider>
        <Sidebar folds="icons">Menu</Sidebar>
        <main>
          <SidebarTrigger />
          <Own />
        </main>
      </SidebarProvider>,
    );
    await userEvent.click(trigger());
    resize(30);
    const own = screen.getByRole("button", { name: "Show" });
    await userEvent.click(own);
    expect(screen.getByRole("dialog")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    expect(own).toHaveFocus();
  });

  it("is no landmark while there is nothing in it to find", async () => {
    render(<App />);
    expect(screen.getByRole("complementary", { name: "App" })).toBe(aside());
    await userEvent.click(trigger());
    expect(screen.queryByRole("complementary")).toBeNull();
    await userEvent.click(trigger());
    expect(screen.getByRole("complementary")).toBeInTheDocument();
    resize(30);
    expect(screen.queryByRole("complementary")).toBeNull();
  });
});

describe("what is remembered", () => {
  it("is nothing without saveAs", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { cookie } = document;
    render(<App />);
    fireEvent.click(trigger());
    act(() => void vi.advanceTimersByTime(1000));
    expect(document.cookie).toBe(cookie);
  });

  it("goes into a cookie that a server can read", () => {
    vi.useFakeTimers();
    const { unmount } = render(<App saveAs="app-sidebar" sidebar={{ resizable: true }} />);
    fireEvent.keyDown(screen.getByRole("separator"), { key: "ArrowRight" });
    fireEvent.click(trigger());
    act(() => void vi.advanceTimersByTime(1000));
    const saved = readRemembered<SidebarMemory>(document.cookie, "app-sidebar");
    expect(saved).toEqual({ open: { main: false }, widths: { main: 266 } });
    unmount();
    const html = renderToString(
      <App
        saveAs="app-sidebar"
        defaultOpen={saved?.open}
        defaultWidths={saved?.widths}
        sidebar={{ resizable: true }}
      />,
    );
    expect(html).toContain("data-closed");
    expect(html).toContain("266px");
  });

  it("doesn't trust what is in the cookie", () => {
    const text = JSON.stringify({ value: { open: { main: "no" }, widths: 3 }, at: Date.now() });
    // biome-ignore lint/suspicious/noDocumentCookie: jsdom has no other way.
    document.cookie = `app-sidebar=${encodeURIComponent(text)}; path=/`;
    render(<App saveAs="app-sidebar" />);
    expect(aside()).toHaveAttribute("data-open");
  });
});

describe("the edge", () => {
  it("is a pointer's shortcut that Tab passes by", () => {
    render(<App />);
    expect(screen.queryByRole("separator")).toBeNull();
    expect(rail()).toHaveAttribute("aria-hidden", "true");
    expect(rail()).not.toHaveAttribute("tabindex");
    fireEvent.click(rail());
    expect(aside()).toHaveAttribute("data-closed");
  });

  it("resizes with the keys within its limits, and folds", () => {
    render(<App sidebar={{ resizable: true, minWidth: 200, maxWidth: 300 }} />);
    const edge = screen.getByRole("separator", { name: "Resize sidebar" });
    const room = () => aside().style.getPropertyValue("--glowyx-sidebar-room");
    expect(room()).toBe("16rem");
    fireEvent.keyDown(edge, { key: "End" });
    expect(room()).toBe("300px");
    expect(edge).toHaveAttribute("aria-valuenow", "300");
    fireEvent.keyDown(edge, { key: "Home" });
    expect(room()).toBe("200px");
    fireEvent.keyDown(edge, { key: "Enter" });
    expect(aside()).toHaveAttribute("data-closed");
    fireEvent.keyDown(edge, { key: "Enter" });
    expect(aside()).toHaveAttribute("data-open");
    expect(room()).toBe("200px");
  });

  it("says that a resizable one has none", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <SidebarProvider>
        <Sidebar resizable>Menu</Sidebar>
      </SidebarProvider>,
    );
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("SidebarRail"));
  });
});

describe("peek", () => {
  it("shows a folded one while the pointer rests there, and Escape ends it", () => {
    vi.useFakeTimers();
    render(<App defaultOpen={false} sidebar={{ peek: true }} />);
    const edge = document.querySelector("[data-slot=sidebar-edge]") as Element;
    fireEvent.pointerEnter(edge, { pointerType: "mouse" });
    expect(aside()).not.toHaveAttribute("data-peek");
    act(() => void vi.advanceTimersByTime(200));
    expect(aside()).toHaveAttribute("data-peek");
    expect(panel()).not.toHaveClass("md:invisible");
    // The state is as it was: it is still folded.
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    fireEvent.keyDown(document.body, { key: "Escape", code: "Escape" });
    expect(aside()).not.toHaveAttribute("data-peek");
  });

  it("stays while somebody types in it, and goes when they have finished", () => {
    vi.useFakeTimers();
    render(
      <SidebarProvider defaultOpen={false}>
        <Sidebar peek>
          <Input aria-label="Search" />
        </Sidebar>
        <SidebarTrigger />
      </SidebarProvider>,
    );
    const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));
    fireEvent.pointerEnter(aside(), { pointerType: "mouse" });
    wait(200);
    const search = screen.getByRole("textbox", { hidden: true });
    act(() => search.focus());
    fireEvent.pointerLeave(aside(), { pointerType: "mouse" });
    wait(2000);
    expect(aside()).toHaveAttribute("data-peek");
    act(() => search.blur());
    wait(400);
    expect(aside()).not.toHaveAttribute("data-peek");
  });

  /** The browser says it to the sidebar itself. What the pointer was on says pointerout, if it is still there. */
  const leave = () =>
    act(
      () => void aside().dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" })),
    );

  it("goes when the pointer leaves as the rows take the place of the icon under it", () => {
    vi.useFakeTimers();
    render(<App defaultOpen={false} sidebar={{ peek: true, folds: "icons" }} />);
    const icon = screen.getByRole("link", { name: "Inbox" });
    fireEvent.pointerEnter(icon, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(150));
    expect(aside()).toHaveAttribute("data-peek");
    expect(icon).not.toBeInTheDocument();
    leave();
    act(() => void vi.advanceTimersByTime(300));
    expect(aside()).not.toHaveAttribute("data-peek");
  });

  it("stays while the pointer is in a dialog of its, which is drawn elsewhere", () => {
    vi.useFakeTimers();
    render(
      <SidebarProvider defaultOpen={false}>
        <Sidebar peek>
          <button type="button">Rename</button>
          {createPortal(<button type="button">Save</button>, document.body)}
        </Sidebar>
      </SidebarProvider>,
    );
    const rename = screen.getByRole("button", { name: "Rename", hidden: true });
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.pointerEnter(rename, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(150));
    fireEvent.pointerOut(rename, { pointerType: "mouse", relatedTarget: save });
    leave();
    act(() => void vi.advanceTimersByTime(1000));
    expect(aside()).toHaveAttribute("data-peek");
    fireEvent.pointerOut(save, { pointerType: "mouse", relatedTarget: document.body });
    act(() => void vi.advanceTimersByTime(300));
    expect(aside()).not.toHaveAttribute("data-peek");
  });
});

describe("on a server", () => {
  it("draws the same for every screen, and hydrates on a phone without a word", async () => {
    const wide = renderToString(<App />);
    resize(30);
    expect(renderToString(<App />)).toBe(wide);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const box = document.body.appendChild(document.createElement("div"));
    box.innerHTML = wide;
    const root = await act(async () => hydrateRoot(box, <App />));
    expect(error).not.toHaveBeenCalled();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    act(() => root.unmount());
    box.remove();
  });
});

describe("the trigger", () => {
  it("isn't there without a sidebar", () => {
    render(
      <SidebarProvider>
        <SidebarTrigger />
      </SidebarProvider>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("can be a button of one's own, by the hook", async () => {
    render(
      <SidebarProvider>
        <Sidebar>Menu</Sidebar>
        <Own />
      </SidebarProvider>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Hide" }));
    expect(aside()).toHaveAttribute("data-closed");
    expect(screen.getByRole("button", { name: "Show" })).toBeInTheDocument();
  });

  it("says where it belongs when it is alone", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SidebarTrigger />)).toThrow("SidebarProvider");
  });
});
