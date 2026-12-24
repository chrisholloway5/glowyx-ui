import { act, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  AppShell,
  AppShellBody,
  AppShellFooter,
  AppShellHeader,
  type AppShellHeaderProps,
  AppShellMain,
  type AppShellMainProps,
  type AppShellProps,
} from "./app-shell.js";
import { Sidebar, SidebarContent, SidebarRail, SidebarTrigger } from "./sidebar.js";

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
  document.documentElement.removeAttribute("style");
});

interface SceneProps extends AppShellProps {
  header?: AppShellHeaderProps;
  main?: AppShellMainProps;
  stickyFooter?: boolean;
}
function Scene({ header, main, stickyFooter, ...props }: SceneProps) {
  return (
    <AppShell {...props}>
      <AppShellHeader {...header}>
        <SidebarTrigger />
        <a href="/">Harbour Books</a>
      </AppShellHeader>
      <AppShellBody>
        <Sidebar label="Shop">
          <SidebarContent>
            <a href="/orders">Orders</a>
          </SidebarContent>
        </Sidebar>
        <AppShellMain {...main}>
          {main?.children ?? <button type="button">In the page</button>}
        </AppShellMain>
        <Sidebar name="details" side="end" label="Details">
          <SidebarContent>
            <a href="/facts">Facts</a>
          </SidebarContent>
        </Sidebar>
      </AppShellBody>
      <AppShellFooter sticky={stickyFooter}>
        <a href="/help">Help</a>
      </AppShellFooter>
    </AppShell>
  );
}

/** Gives every element with the slot a height, which jsdom hasn't. */
function heights(of: Record<string, number>) {
  const slot = (element: HTMLElement) => of[element.dataset.slot ?? ""] ?? 0;
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
    this: HTMLElement,
  ) {
    return slot(this);
  });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    return new DOMRect(0, 0, 100, slot(this));
  });
}
const shellOf = (container: HTMLElement) => container.firstElementChild as HTMLElement;

describe("AppShell", () => {
  it("has each landmark once, in the order of the page", async () => {
    const { container } = render(<Scene />);
    const found = [
      screen.getByRole("banner"),
      screen.getByRole("complementary", { name: "Shop" }),
      screen.getByRole("main"),
      screen.getByRole("complementary", { name: "Details" }),
      screen.getByRole("contentinfo"),
    ];
    for (const [index, each] of found.slice(1).entries()) {
      expect(found[index]?.compareDocumentPosition(each)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
    await expectNoA11yViolations(container);
  });

  it("begins with a link that goes to the main part, whatever its id", async () => {
    render(<Scene main={{ id: "content" }} skipLabel="Zum Inhalt" />);
    await userEvent.tab();
    const link = screen.getByRole("link", { name: "Zum Inhalt" });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute("href", "#content");
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("leaves the link out", () => {
    render(<Scene skipLabel={null} />);
    expect(screen.queryByRole("link", { name: "Skip to content" })).toBeNull();
  });

  it("is also there without a header, a sidebar or a footer", () => {
    render(
      <AppShell>
        <AppShellHeader>
          <SidebarTrigger />
        </AppShellHeader>
        <AppShellMain>Page</AppShellMain>
      </AppShell>,
    );
    expect(screen.getByRole("main")).toHaveTextContent("Page");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("holds the state of its sidebars", async () => {
    const onOpenChange = vi.fn();
    render(<Scene defaultOpen={{ details: false }} onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole("button", { name: "Toggle sidebar" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange).toHaveBeenCalledWith(false, "main");
  });

  it("says what is missing around a part", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<AppShellMain />)).toThrow("goes inside an <AppShell>");
  });

  it("is the same on the server and in the browser", async () => {
    const errors = vi.spyOn(console, "error");
    const scene = <Scene scroll="main" headerHeight={{ base: 12, md: 16 }} regionKey="f6" />;
    const container = document.createElement("div");
    document.body.append(container);
    container.innerHTML = renderToString(scene);
    const root = await act(async () => hydrateRoot(container, scene));
    expect(errors).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });

  it("passes refs and props on to every part", () => {
    const seen: (string | undefined)[] = [];
    const ref = (element: HTMLElement | null) => {
      if (element) seen.push(element.id);
    };
    render(
      <AppShell ref={ref} id="shell" className="h-96">
        <AppShellHeader ref={ref} id="header" />
        <AppShellBody ref={ref} id="body">
          <AppShellMain ref={ref} id="page" render={<section />} />
        </AppShellBody>
        <AppShellFooter ref={ref} id="footer" />
      </AppShell>,
    );
    expect(seen.sort()).toEqual(["body", "footer", "header", "page", "shell"]);
    expect(document.getElementById("page")?.tagName).toBe("SECTION");
    expect(document.getElementById("shell")).toHaveClass("h-96");
  });
});

describe("the header", () => {
  it("tells the shell its height when it isn't the planned one", () => {
    heights({ "app-shell-header": 88 });
    const { container, unmount } = render(<Scene />);
    const shell = shellOf(container);
    expect(shell.style.getPropertyValue("--glowyx-app-shell-measured")).toBe("88px");
    unmount();
    expect(shell.style.getPropertyValue("--glowyx-app-shell-measured")).toBe("");
  });

  it("lets go when it takes more than a third of the window", () => {
    heights({ "app-shell-header": window.innerHeight / 2 });
    render(<Scene />);
    expect(screen.getByRole("banner")).not.toHaveAttribute("data-sticky");
  });

  it("keeps what is jumped to clear of it, only when the shell is the page", () => {
    heights({ "app-shell": window.innerHeight, "app-shell-header": 56 });
    const { rerender } = render(<Scene />);
    const { style } = document.documentElement;
    expect(style.getPropertyValue("--glowyx-inset-top")).toBe("56px");
    rerender(<Scene header={{ sticky: false }} />);
    expect(style.getPropertyValue("--glowyx-inset-top")).toBe("");
  });

  it("leaves the page alone in a box", () => {
    heights({ "app-shell": 200, "app-shell-header": 56, "app-shell-footer": 40 });
    render(<Scene stickyFooter />);
    expect(document.documentElement.style.length).toBe(0);
  });
});

describe("the main part", () => {
  it("has the focus at first where it scrolls by itself, so that keys scroll it", () => {
    heights({ "app-shell": window.innerHeight });
    render(<Scene scroll="main" />);
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("takes the focus from nobody, and none in a box", () => {
    heights({ "app-shell": window.innerHeight });
    const first = render(
      // biome-ignore lint/a11y/noAutofocus: what an app may do.
      <Scene scroll="main" main={{ children: <input aria-label="Search" autoFocus /> }} />,
    );
    expect(screen.getByRole("main")).not.toHaveFocus();
    first.unmount();
    heights({ "app-shell": 200 });
    render(<Scene scroll="main" />);
    expect(document.body).toHaveFocus();
  });

  it("is a stop of Tab with a name while there is something to scroll", async () => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(900);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(300);
    render(<Scene scroll="main" main={{ label: "Orders" }} />);
    await waitFor(() =>
      expect(screen.getByRole("main", { name: "Orders" })).toHaveAttribute("tabindex", "0"),
    );
  });

  it("is none while the page scrolls", () => {
    render(<Scene />);
    expect(screen.getByRole("main")).not.toHaveAttribute("tabindex");
  });

  it("holds its content to a width", () => {
    render(<Scene main={{ width: "prose" }} />);
    const button = within(screen.getByRole("main")).getByRole("button");
    expect(button.closest("[data-slot=container]")).not.toBeNull();
  });
});

describe("the region key", () => {
  const where = () => {
    const region = document.activeElement?.closest("header,aside,main,footer");
    return region?.getAttribute("aria-label") ?? region?.tagName.toLowerCase();
  };

  it("goes round the regions and back", async () => {
    render(<Scene regionKey="f6" />);
    const seen: (string | undefined)[] = [];
    for (let at = 0; at < 6; at++) {
      await userEvent.keyboard("{F6}");
      seen.push(where());
    }
    expect(seen).toEqual(["header", "Shop", "main", "Details", "footer", "header"]);
    await userEvent.keyboard("{Shift>}{F6}{/Shift}");
    expect(where()).toBe("footer");
    await userEvent.keyboard("{Shift>}{F6}{/Shift}");
    expect(where()).toBe("Details");
  });

  it("passes by a folded sidebar, also when its edge is still there to drag", async () => {
    render(
      <AppShell regionKey="f6">
        <AppShellBody>
          <Sidebar resizable>
            <SidebarRail style={{ visibility: "visible" }} />
          </Sidebar>
          <AppShellMain>Page</AppShellMain>
        </AppShellBody>
      </AppShell>,
    );
    // As the class says it, which jsdom has no styles for.
    const panel = document.querySelector("[data-slot=sidebar-panel]") as HTMLElement;
    panel.style.visibility = "hidden";
    await userEvent.keyboard("{F6}");
    expect(screen.getByRole("main")).toHaveFocus();
  });

  it("does nothing unless it is set", async () => {
    render(<Scene />);
    await userEvent.keyboard("{F6}");
    expect(document.body).toHaveFocus();
  });
});
