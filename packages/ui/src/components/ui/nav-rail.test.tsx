import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  NavRail,
  NavRailContent,
  NavRailFooter,
  NavRailHeader,
  NavRailItem,
  NavRailPanel,
  type NavRailProps,
} from "./nav-rail.js";
import { SidebarProvider, SidebarTrigger } from "./sidebar.js";

/** Whether the window is a phone's. */
let narrow = false;
beforeEach(() => {
  narrow = false;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: narrow && query.includes("width <"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function App(props: NavRailProps) {
  return (
    <SidebarProvider>
      <NavRail {...props}>
        <NavRailHeader>Logo</NavRailHeader>
        <NavRailContent>
          <NavRailItem href="/home" label="Home" icon={<svg aria-hidden="true" />} />
          <NavRailItem value="/mail" label="Mail" badge={3} />
          <NavRailItem value="/files" label="Files" badge badgeLabel="changed" />
        </NavRailContent>
        <NavRailFooter>
          <NavRailItem href="/settings" label="Settings" />
        </NavRailFooter>
        <NavRailPanel value="/mail" label="Mail">
          <a href="/mail/inbox">Inbox</a>
        </NavRailPanel>
        <NavRailPanel value="/files" label="Files" title={null}>
          <a href="/files/new">New</a>
        </NavRailPanel>
      </NavRail>
      <main>
        <SidebarTrigger />
      </main>
    </SidebarProvider>
  );
}

const button = (name: RegExp) => screen.getByRole("button", { name });
const shownPanel = () =>
  document.querySelector("[data-slot=nav-rail-panel][data-shown]")?.getAttribute("aria-label") ??
  null;

describe("NavRail", () => {
  it("follows the path to the area and its panel", () => {
    const { rerender } = render(<App path="/mail/inbox" />);
    expect(shownPanel()).toBe("Mail");
    expect(button(/^Mail/)).toHaveAttribute("aria-current", "true");
    expect(button(/^Mail/)).toHaveAttribute("aria-expanded", "true");

    rerender(<App path="/files/new" />);
    expect(shownPanel()).toBe("Files");
    rerender(<App path="/home" />);
    expect(shownPanel()).toBeNull();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(button(/^Mail/)).not.toHaveAttribute("aria-current");
  });

  it("shows another area without leaving the page, until the page is another one", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<App path="/mail/inbox" onValueChange={onValueChange} />);
    await userEvent.click(button(/^Files/));
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("/files");
    expect(shownPanel()).toBe("Files");
    // The page is still in the other one.
    expect(button(/^Mail/)).toHaveAttribute("aria-current", "true");
    expect(button(/^Files/)).not.toHaveAttribute("aria-current");

    rerender(<App path="/mail/drafts" onValueChange={onValueChange} />);
    expect(shownPanel()).toBe("Mail");
    expect(onValueChange).toHaveBeenCalledOnce();
  });

  it("folds the panel when its area is pressed again, and brings it back with any", async () => {
    const onPanelOpenChange = vi.fn();
    render(<App path="/mail/inbox" onPanelOpenChange={onPanelOpenChange} />);
    const column = document.querySelector<HTMLElement>("[data-slot=sidebar]");
    expect(column?.style.getPropertyValue("--glowyx-sidebar-room")).toBe("19rem");
    await userEvent.click(button(/^Mail/));
    expect(shownPanel()).toBeNull();
    expect(button(/^Mail/)).toHaveAttribute("aria-expanded", "false");
    expect(column?.style.getPropertyValue("--glowyx-sidebar-room")).toBe("4rem");
    // It stays in the page with all that is in it.
    expect(document.querySelector("a[href='/mail/inbox']")).toBeInTheDocument();

    await userEvent.click(button(/^Files/));
    expect(shownPanel()).toBe("Files");
    expect(onPanelOpenChange.mock.calls).toEqual([[false], [true]]);
  });

  it("leaves the area and the panel to an owner who holds them", async () => {
    const onValueChange = vi.fn();
    const onPanelOpenChange = vi.fn();
    render(
      <App
        value="/mail"
        panelOpen
        onValueChange={onValueChange}
        onPanelOpenChange={onPanelOpenChange}
      />,
    );
    await userEvent.click(button(/^Files/));
    expect(onValueChange).toHaveBeenCalledWith("/files");
    expect(shownPanel()).toBe("Mail");
    await userEvent.click(button(/^Mail/));
    expect(onPanelOpenChange).toHaveBeenCalledWith(false);
    expect(shownPanel()).toBe("Mail");
  });

  it("names a button's panel, which is a region of that name", () => {
    render(<App path="/mail" />);
    const id = button(/^Mail/).getAttribute("aria-controls") ?? "";
    expect(id).not.toMatch(/\s/);
    expect(document.getElementById(id)).toBe(screen.getByRole("region", { name: "Mail" }));
  });

  it("reads every name, with its badge, where only the icons are seen", () => {
    render(<App labels="tooltip" path="/home" />);
    expect(screen.getByRole("link", { name: "Home" })).toBeInTheDocument();
    expect(button(/^Mail\s?, 3 new$/)).toBeInTheDocument();
    expect(button(/^Files\s?, changed$/)).toBeInTheDocument();
    expect(screen.getByText("Home")).toHaveClass("sr-only");
  });

  it("shows two letters in place of an icon, unread", () => {
    render(<App />);
    const settings = screen.getByRole("link", { name: "Settings" });
    expect(within(settings).getByText("Se").closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("gives the focus to the item when the panel goes that had it", () => {
    const { rerender } = render(<App value="/mail" panelOpen />);
    act(() => screen.getByRole("link", { name: "Inbox" }).focus());
    rerender(<App value="/mail" panelOpen={false} />);
    expect(button(/^Mail/)).toHaveFocus();
  });

  it("marks the chosen one of an app without addresses and panels", async () => {
    render(
      <SidebarProvider>
        <NavRail defaultValue="a">
          <NavRailContent>
            <NavRailItem value="a" label="Notes" />
            <NavRailItem value="b" label="Tasks" />
          </NavRailContent>
        </NavRail>
      </SidebarProvider>,
    );
    await userEvent.click(button(/Tasks/));
    expect(button(/Tasks/)).toHaveAttribute("aria-current", "true");
    expect(button(/Tasks/)).not.toHaveAttribute("aria-expanded");
    expect(button(/Notes/)).not.toHaveAttribute("aria-current");
  });

  it("calls the caller's onClick first, who can keep it from choosing", async () => {
    const onValueChange = vi.fn();
    render(
      <SidebarProvider>
        <NavRail onValueChange={onValueChange}>
          <NavRailContent>
            <NavRailItem value="a" label="Notes" onClick={(event) => event.preventDefault()} />
          </NavRailContent>
        </NavRail>
      </SidebarProvider>,
    );
    await userEvent.click(button(/Notes/));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("draws its items once more as a bar for a phone, which opens the drawer", async () => {
    narrow = true;
    render(<App phone="bottom" path="/home" />);
    const bar = document.querySelector<HTMLElement>("[data-slot=bottom-nav]");
    if (!bar) throw new Error("There is no bar");
    expect(within(bar).getAllByRole("listitem")).toHaveLength(3);
    expect(within(bar).getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll("[data-slot=nav-rail-panel]")).toHaveLength(2);

    await userEvent.click(within(bar).getByRole("button", { name: /^Mail/ }));
    expect(screen.getByRole("dialog", { name: "Main" })).toBeInTheDocument();
    expect(shownPanel()).toBe("Mail");
  });

  it("lists the names beside the icons in a drawer without a panel", async () => {
    narrow = true;
    render(<App labels="tooltip" path="/home" />);
    await userEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }));
    expect(screen.getByText("Home")).not.toHaveClass("sr-only");
    await userEvent.click(button(/^Mail/));
    expect(shownPanel()).toBe("Mail");
    expect(screen.getByText("Home")).toHaveClass("sr-only");
  });

  it("has the second column in the server's page already, and hydrates to the same", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = <App path="/mail/inbox" phone="bottom" />;
    const host = document.createElement("div");
    host.innerHTML = renderToString(page);
    document.body.append(host);
    expect(host.querySelector("[data-slot=nav-rail-panel][data-shown]")).toHaveAttribute(
      "aria-label",
      "Mail",
    );
    expect(host.innerHTML).toContain("--glowyx-sidebar-room:19rem");
    const root = await act(async () => hydrateRoot(host, page));
    expect(shownPanel()).toBe("Mail");
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    host.remove();
  });

  it("tells where its parts belong", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<NavRailItem label="Home" />)).toThrow(
      /NavRailItem goes inside a <NavRail>/,
    );
  });

  it("has no accessibility violations", async () => {
    const { container } = render(<App path="/mail/inbox" />);
    await expectNoA11yViolations(container);
  });
});
