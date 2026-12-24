import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { NavCollapsedContext } from "../../lib/nav-collapsed.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import {
  NavList,
  NavListAction,
  NavListBadge,
  NavListGroup,
  NavListIcon,
  NavListItem,
  NavListLabel,
  NavListLink,
  type NavListProps,
  NavListSkeleton,
  NavListSub,
  NavListSubTrigger,
} from "./nav-list.js";

type Props = Partial<NavListProps>;

/** Text that a list can't see in its children, as from a component that translates. */
const Translated = ({ text }: { text: string }) => text;

function RouterLink({ href, onDraw }: { href?: string; onDraw: () => void }) {
  onDraw();
  return <a href={href}>Team</a>;
}

function Pages(props: Props) {
  return (
    <NavList label="Settings" {...props}>
      <NavListItem>
        <NavListLink href="/">Home</NavListLink>
      </NavListItem>
      <NavListItem>
        <NavListLink href="/team">
          <NavListIcon>
            <svg />
          </NavListIcon>
          Team
          <NavListBadge value={12} label="12 new" />
        </NavListLink>
      </NavListItem>
      <NavListItem>
        <NavListLink href="/teams">Teams</NavListLink>
      </NavListItem>
    </NavList>
  );
}

/** Two branches: Guides without a page of its own, Projects with one, and a branch in it. */
function Tree(props: Props) {
  return (
    <NavList label="Documentation" {...props}>
      <NavListItem value="guides">
        <NavListSubTrigger>Guides</NavListSubTrigger>
        <NavListSub>
          <NavListItem>
            <NavListLink href="/docs/theming">Theming</NavListLink>
          </NavListItem>
        </NavListSub>
      </NavListItem>
      <NavListItem value="/projects">
        <NavListLink href="/projects">Projects</NavListLink>
        <NavListSubTrigger />
        <NavListSub>
          <NavListItem value="apollo">
            <NavListSubTrigger>Apollo</NavListSubTrigger>
            <NavListSub>
              <NavListItem>
                <NavListLink href="/projects/apollo/files">Files</NavListLink>
              </NavListItem>
            </NavListSub>
          </NavListItem>
        </NavListSub>
      </NavListItem>
    </NavList>
  );
}

const link = (name: string) => screen.getByRole("link", { name });
const button = (name: string) => screen.getByRole("button", { name });
const current = () =>
  Array.from(document.querySelectorAll("[aria-current]"), (el) => el.textContent);

afterEach(() => {
  vi.useRealTimers();
});

describe("NavList", () => {
  it("is a named landmark with a list of links", () => {
    render(<Pages />);
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(within(nav).getAllByRole("listitem")).toHaveLength(3);
    expect(current()).toEqual([]);
  });

  it("finds the current page from the path, by whole segments", () => {
    const { rerender } = render(<Pages path="/team/3?tab=files" />);
    expect(link("Team, 12 new")).toHaveAttribute("aria-current", "page");
    expect(current()).toHaveLength(1);
    rerender(<Pages path="/teams" />);
    expect(link("Teams")).toHaveAttribute("aria-current", "page");
    expect(current()).toHaveLength(1);
    rerender(<Pages path="/" />);
    expect(current()).toEqual(["Home"]);
    rerender(<Pages path={null} />);
    expect(current()).toEqual([]);
  });

  it("has one current page when several links fit: the nearest, also one that comes later", () => {
    const list = (more: boolean, own?: boolean) => (
      <StrictMode>
        <NavList label="Settings" path="/settings/team/roles">
          <NavListItem>
            <NavListLink href="/settings">Overview</NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="/settings/team">Team</NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="/settings/team">Team again</NavListLink>
          </NavListItem>
          <NavListItem>
            <NavListLink href="/elsewhere" current={own}>
              Elsewhere
            </NavListLink>
          </NavListItem>
          {more && (
            <NavListItem>
              <NavListLink href="/settings/team/roles">Roles</NavListLink>
            </NavListItem>
          )}
        </NavList>
      </StrictMode>
    );
    const { rerender } = render(list(false));
    expect(current()).toEqual(["Team"]);
    rerender(list(true));
    expect(current()).toEqual(["Roles"]);
    rerender(list(false));
    expect(current()).toEqual(["Team"]);
    rerender(list(true, true));
    expect(current()).toEqual(["Elsewhere"]);
  });

  it("lets a link want the same page, or say itself that it isn't current", () => {
    render(
      <NavList label="Settings" path="/settings/team">
        <NavListItem>
          <NavListLink href="/settings" match="exact">
            Overview
          </NavListLink>
        </NavListItem>
        <NavListItem>
          <NavListLink href="/settings/team" current={false}>
            Team
          </NavListLink>
        </NavListItem>
      </NavList>,
    );
    expect(current()).toEqual([]);
  });

  it("opens and closes a branch from its row, and from the arrow beside a link", async () => {
    const onOpenGroupsChange = vi.fn();
    render(<Tree onOpenGroupsChange={onOpenGroupsChange} />);
    expect(screen.queryByRole("link", { name: "Theming" })).toBeNull();
    await userEvent.click(button("Guides"));
    expect(button("Guides")).toHaveAttribute("aria-expanded", "true");
    expect(link("Theming")).toBeVisible();
    expect(onOpenGroupsChange).toHaveBeenLastCalledWith(["guides"]);
    await userEvent.click(button("Show pages in Projects"));
    expect(onOpenGroupsChange).toHaveBeenLastCalledWith(["guides", "/projects"]);
    const panel = document.getElementById(button("Guides").getAttribute("aria-controls") as string);
    expect(panel).toContainElement(link("Theming"));
    await userEvent.click(button("Guides"));
    expect(button("Guides")).toHaveAttribute("aria-expanded", "false");
    expect(onOpenGroupsChange).toHaveBeenLastCalledWith(["/projects"]);
  });

  it("opens the branches of the current page when the path changes, and closes none", async () => {
    const onOpenGroupsChange = vi.fn();
    const props = { onOpenGroupsChange };
    const { rerender } = render(<Tree path="/" {...props} />);
    await userEvent.click(button("Guides"));
    rerender(<Tree path="/projects/apollo/files" {...props} />);
    expect(onOpenGroupsChange).toHaveBeenLastCalledWith(["guides", "/projects", "apollo"]);
    expect(link("Files")).toHaveAttribute("aria-current", "page");
    expect(button("Guides")).toHaveAttribute("aria-expanded", "true");
    // Closed by hand, it stays so until the page changes.
    await userEvent.click(button("Apollo"));
    await userEvent.click(button("Guides"));
    expect(button("Apollo")).toHaveAttribute("aria-expanded", "false");
    rerender(<Tree path="/projects/apollo/files/7" {...props} />);
    expect(button("Apollo")).toHaveAttribute("aria-expanded", "true");
    expect(button("Guides")).toHaveAttribute("aria-expanded", "false");
  });

  it("doesn't draw the links again when a branch opens or closes", async () => {
    const drawn = vi.fn();
    render(
      <NavList label="Main">
        <NavListItem>
          <NavListLink href="/team" render={<RouterLink onDraw={drawn} />} />
        </NavListItem>
        <NavListItem value="guides">
          <NavListSubTrigger>Guides</NavListSubTrigger>
          <NavListSub />
        </NavListItem>
      </NavList>,
    );
    await act(() => new Promise((done) => requestAnimationFrame(done)));
    drawn.mockClear();
    await userEvent.click(button("Guides"));
    expect(button("Guides")).toHaveAttribute("aria-expanded", "true");
    expect(drawn).not.toHaveBeenCalled();
  });

  it("lets the caller name the arrow in other words", () => {
    render(
      <NavList label="Haupt">
        <NavListItem value="/projekte">
          <NavListLink href="/projekte">Projekte</NavListLink>
          <NavListSubTrigger label="Seiten in Projekte zeigen" />
          <NavListSub />
        </NavListItem>
      </NavList>,
    );
    expect(button("Seiten in Projekte zeigen")).toBeVisible();
  });

  it("asks when it is controlled, and stays as it is told", async () => {
    const onOpenGroupsChange = vi.fn();
    render(<Tree openGroups={["guides"]} onOpenGroupsChange={onOpenGroupsChange} />);
    expect(link("Theming")).toBeVisible();
    await userEvent.click(button("Guides"));
    expect(onOpenGroupsChange).toHaveBeenLastCalledWith([]);
    expect(button("Guides")).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(button("Show pages in Projects"));
    expect(onOpenGroupsChange).toHaveBeenLastCalledWith(["guides", "/projects"]);
  });

  it("comes from a server with the branch open whose value is the address of its pages", () => {
    const html = renderToString(<Tree path="/projects/apollo/files" />);
    const page = document.createElement("div");
    page.innerHTML = html;
    const [guides, arrow] = page.querySelectorAll("button");
    expect(guides).toHaveAttribute("aria-expanded", "false");
    expect(arrow).toHaveAttribute("aria-expanded", "true");
    // The links of closed branches are there too.
    expect(html).toContain('href="/docs/theming"');
  });

  it("shows a group under its heading, and none without links", () => {
    const { container } = render(
      <NavList label="Main">
        <NavListGroup label="Account">
          <NavListItem>
            <NavListLink href="/profile">Profile</NavListLink>
          </NavListItem>
        </NavListGroup>
        <NavListGroup label="Empty">{[]}</NavListGroup>
      </NavList>,
    );
    expect(screen.getByRole("list", { name: "Account" })).toContainElement(link("Profile"));
    const groups = container.querySelectorAll("[data-slot=nav-list-group]");
    expect(groups[1]).toHaveClass("not-has-[li]:hidden");
    expect(groups[1]?.querySelector("li")).toBeNull();
  });

  it("opens and closes a group from its heading, with an action beside it", async () => {
    const add = vi.fn();
    render(
      <NavList label="Main" path="/b/2" defaultOpenGroups={["a"]}>
        <NavListGroup
          collapsible
          value="a"
          label={
            <NavListLabel
              action={
                <NavListAction aria-label="New project" onClick={add}>
                  +
                </NavListAction>
              }
            >
              Projects
            </NavListLabel>
          }
        >
          <NavListItem>
            <NavListLink href="/a">Apollo</NavListLink>
          </NavListItem>
        </NavListGroup>
        <NavListGroup collapsible value="b" label="Teams">
          <NavListItem>
            <NavListLink href="/b">Design</NavListLink>
          </NavListItem>
        </NavListGroup>
      </NavList>,
    );
    expect(button("Projects")).toHaveAttribute("aria-expanded", "true");
    // The current page is in it.
    expect(button("Teams")).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(button("New project"));
    expect(add).toHaveBeenCalledOnce();
    await userEvent.click(button("Projects"));
    expect(button("Projects")).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Apollo" })).toBeNull();
  });

  it("takes a disabled link out of use, also a router's", async () => {
    const onClick = vi.fn();
    render(
      <NavList label="Main" path="/other">
        <NavListItem>
          <NavListLink href="/billing" disabled onClick={onClick} render={<a href="/billing" />}>
            Billing
          </NavListLink>
        </NavListItem>
      </NavList>,
    );
    expect(link("Billing")).toHaveAttribute("aria-disabled", "true");
    expect(link("Billing")).not.toHaveAttribute("href");
    await userEvent.click(link("Billing"));
    expect(onClick).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(link("Billing")).not.toHaveFocus();
  });

  it("shows a spinner in the icon's place, only for a page that takes its time", () => {
    vi.useFakeTimers();
    const list = (pending: boolean) => (
      <NavList label="Main">
        <NavListItem>
          <NavListLink href="/a" pending={pending}>
            Reports
          </NavListLink>
        </NavListItem>
      </NavList>
    );
    const spinner = () => document.querySelector("[data-slot=nav-list-spinner]");
    const { rerender } = render(list(true));
    expect(link("Reports")).toHaveAttribute("aria-busy", "true");
    act(() => vi.advanceTimersByTime(140));
    expect(spinner()).toBeNull();
    act(() => vi.advanceTimersByTime(20));
    expect(link("Reports")).toContainElement(spinner() as HTMLElement);
    rerender(list(false));
    expect(spinner()).toBeNull();
    expect(link("Reports")).not.toHaveAttribute("aria-busy");
    // It waits again the next time.
    rerender(list(true));
    expect(spinner()).toBeNull();
  });

  it("wraps long names, or cuts them with the whole name in a title", () => {
    const { rerender } = render(<Pages />);
    expect(screen.getByText("Team")).not.toHaveAttribute("title");
    rerender(<Pages truncate />);
    expect(screen.getByText("Team")).toHaveAttribute("title", "Team");
    expect(screen.getByText("Team")).toHaveClass("truncate");
  });

  it("puts several pieces of text into one name", () => {
    const year = 2026;
    render(
      <NavList label="Main">
        <NavListItem>
          <NavListLink href="/a">Reports of {year}</NavListLink>
        </NavListItem>
      </NavList>,
    );
    expect(screen.getByText("Reports of 2026")).toHaveAttribute("data-slot", "nav-list-text");
  });
});

describe("NavListBadge", () => {
  const badge = (ui: React.ReactNode) =>
    render(
      <NavList label="Main">
        <NavListItem>
          <NavListLink href="/inbox">Inbox{ui}</NavListLink>
        </NavListItem>
      </NavList>,
    );

  it("shortens a large count and reads it in full", () => {
    badge(<NavListBadge value={1234} locale="en-US" />);
    expect(link("Inbox, 1,234")).toBeVisible();
    expect(screen.getByText("1.2K")).toHaveAttribute("aria-hidden", "true");
  });

  it("is read in words of the caller's own", () => {
    badge(<NavListBadge value={3} label="3 unread messages" />);
    expect(link("Inbox, 3 unread messages")).toBeVisible();
    expect(screen.getByText("3")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows 0 and leaves out null", () => {
    const { unmount } = badge(<NavListBadge value={0} />);
    expect(link("Inbox, 0")).toBeVisible();
    unmount();
    badge(<NavListBadge value={null} />);
    expect(link("Inbox")).toBeVisible();
    expect(document.querySelector("[data-slot=nav-list-badge]")).toBeNull();
  });

  it("takes a word", () => {
    badge(<NavListBadge variant="info">New</NavListBadge>);
    expect(link("Inbox, New")).toBeVisible();
  });
});

describe("NavListAction", () => {
  const list = (collapsed = false) => (
    <NavList label="Projects" collapsed={collapsed}>
      <NavListItem>
        <NavListLink href="/apollo">Apollo</NavListLink>
        <Menu>
          <MenuTrigger render={<NavListAction showOn="hover" aria-label="More for Apollo" />}>
            …
          </MenuTrigger>
          <MenuContent>
            <MenuItem>Rename</MenuItem>
          </MenuContent>
        </Menu>
      </NavListItem>
    </NavList>
  );

  it("is reached by Tab after its link, seen with the focus, and opens a menu", async () => {
    render(list());
    await userEvent.tab();
    expect(link("Apollo")).toHaveFocus();
    await userEvent.tab();
    expect(button("More for Apollo")).toHaveFocus();
    expect(button("More for Apollo")).toHaveClass(
      "opacity-0",
      "focus-visible:opacity-100",
      "peer-focus-visible/nav-row:opacity-100",
      "pointer-coarse:opacity-100",
    );
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeVisible();
  });

  it("has no room among icons, and says nothing about it", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(list(true));
    expect(screen.queryByRole("button")).toBeNull();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe("a collapsed NavList", () => {
  it("keeps the names of its links and shows them in tooltips", async () => {
    render(<Pages collapsed path="/team" />);
    expect(link("Home")).toBeVisible();
    expect(link("Team, 12 new")).toHaveAttribute("aria-current", "page");
    // The first letter stands for an icon that isn't there.
    expect(within(link("Home")).getByText("H")).toHaveAttribute("aria-hidden", "true");
    await userEvent.tab();
    expect(link("Home")).toHaveFocus();
    await waitFor(() =>
      expect(document.querySelector("[data-slot=tooltip-content]")).toHaveTextContent("Home"),
    );
  });

  it("follows the sidebar around it, unless it is told", () => {
    const { rerender } = render(
      <NavCollapsedContext.Provider value={true}>
        <Pages />
      </NavCollapsedContext.Provider>,
    );
    const nav = screen.getByRole("navigation");
    expect(nav).toHaveAttribute("data-collapsed");
    rerender(
      <NavCollapsedContext.Provider value={true}>
        <Pages collapsed={false} />
      </NavCollapsedContext.Provider>,
    );
    expect(nav).not.toHaveAttribute("data-collapsed");
  });

  it("opens a menu of a branch, its own page first", async () => {
    render(<Tree collapsed path="/projects/apollo/files" />);
    const trigger = button("Projects");
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-current", "true");
    expect(button("Guides")).not.toHaveAttribute("aria-current");
    expect(screen.queryByRole("link")).toBeNull();
    await userEvent.click(trigger);
    const menu = await screen.findByRole("menu");
    const entries = within(menu).getAllByRole("menuitem");
    expect(entries.map((entry) => entry.textContent)).toEqual(["Projects", "Files"]);
    expect(entries[0]).toHaveAttribute("href", "/projects");
    expect(entries[1]).toHaveAttribute("aria-current", "page");
    expect(entries[0]).not.toHaveAttribute("aria-current");
    expect(within(menu).getByRole("group", { name: "Apollo" })).toContainElement(
      entries[1] as HTMLElement,
    );
    await expectNoA11yViolations(document.body);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("marks the branch's own page in the menu too, and once", async () => {
    render(<Tree collapsed path="/projects" />);
    const trigger = button("Projects");
    for (const _ of ["opened", "opened again"]) {
      await userEvent.click(trigger);
      const menu = await screen.findByRole("menu");
      expect(within(menu).getByRole("menuitem", { name: "Projects" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
      expect(trigger).toHaveAttribute("aria-current", "true");
    }
  });

  it("asks once for the branch of the page in an open menu, however often it is drawn", async () => {
    const asked = vi.fn();
    // A caller that says no, so that there is something to ask for each time.
    const tree = () => (
      <Tree collapsed path="/docs/theming" openGroups={[]} onOpenGroupsChange={asked} />
    );
    const { rerender } = render(tree());
    await userEvent.click(button("Guides"));
    await screen.findByRole("menu");
    expect(asked).toHaveBeenCalledTimes(1);
    rerender(tree());
    expect(asked).toHaveBeenCalledTimes(1);
  });

  it("takes the letter and the name from the label when a component writes the text", async () => {
    render(
      <NavList label="Main" collapsed>
        <NavListItem value="/reports">
          <NavListLink href="/reports" label="Reports">
            <Translated text="Reports" />
          </NavListLink>
          <NavListSub>
            <NavListItem>
              <NavListLink href="/reports/sales">Sales</NavListLink>
            </NavListItem>
          </NavListSub>
        </NavListItem>
        <NavListItem value="/guides">
          <NavListSubTrigger label="Guides">
            <Translated text="Guides" />
          </NavListSubTrigger>
          <NavListSub />
        </NavListItem>
      </NavList>,
    );
    const letters = document.querySelectorAll("[data-slot=nav-list-letter]");
    expect(Array.from(letters, (letter) => letter.textContent)).toEqual(["R", "G"]);
    await userEvent.click(button("Reports"));
    expect(await screen.findByRole("group", { name: "Reports" })).toBeVisible();
  });

  it("shows a collapsible group even when it was closed, under a line", () => {
    render(
      <NavList label="Main" collapsed>
        <NavListGroup collapsible value="a" label="Projects">
          <NavListItem>
            <NavListLink href="/a">Apollo</NavListLink>
          </NavListItem>
        </NavListGroup>
      </NavList>,
    );
    expect(link("Apollo")).toBeVisible();
    expect(screen.getByRole("list", { name: "Projects" })).toBeVisible();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps the focus where it was when it folds and unfolds", async () => {
    const { rerender } = render(<Tree defaultOpenGroups={["guides"]} />);
    act(() => link("Projects").focus());
    rerender(<Tree collapsed />);
    expect(button("Projects")).toHaveFocus();
    rerender(<Tree />);
    expect(link("Projects")).toHaveFocus();
    // One in a branch goes to the button of that branch.
    act(() => link("Theming").focus());
    rerender(<Tree collapsed />);
    expect(button("Guides")).toHaveFocus();
  });

  it("leaves the focus alone that is somewhere else", () => {
    const page = (collapsed: boolean) => (
      <>
        <button type="button">Fold</button>
        <Tree collapsed={collapsed} />
      </>
    );
    const { rerender } = render(page(false));
    act(() => link("Projects").focus());
    act(() => button("Fold").focus());
    rerender(page(true));
    expect(button("Fold")).toHaveFocus();
  });
});

describe("NavListSkeleton", () => {
  const list = (
    <NavList label="Main">
      <NavListSkeleton count={7} />
    </NavList>
  );

  it("is the same from a server and in the browser", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = renderToString(list);
    const before = page.innerHTML;
    const root = await act(async () => hydrateRoot(page, list));
    expect(page.innerHTML).toBe(before);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
    page.remove();
    error.mockRestore();
  });

  it("says that it is loading, once", () => {
    render(list);
    expect(screen.getByRole("listitem")).toHaveTextContent(/^Loading$/);
    expect(document.querySelectorAll("[data-slot=nav-list-skeleton-row]")).toHaveLength(7);
  });
});

describe("the parts of NavList", () => {
  it("merge className last, forward refs and take render", () => {
    const nav = createRef<HTMLElement>();
    const item = createRef<HTMLElement>();
    const anchor = createRef<HTMLElement>();
    render(
      <NavList label="Main" ref={nav} className="w-40">
        <NavListItem ref={item} className="static">
          <NavListLink
            href="/a"
            ref={anchor}
            className="px-1 text-destructive"
            render={<a href="/a" data-router="" />}
          >
            Apollo
          </NavListLink>
        </NavListItem>
      </NavList>,
    );
    expect(nav.current).toHaveClass("w-40");
    expect(nav.current).not.toHaveClass("w-full");
    expect(item.current).toHaveClass("static");
    expect(anchor.current).toHaveAttribute("data-router");
    expect(anchor.current).toHaveAttribute("href", "/a");
    expect(anchor.current).toHaveClass("text-destructive");
    expect(anchor.current).not.toHaveClass("text-muted-foreground");
  });

  it("run the caller's handlers beside their own", () => {
    const onClick = vi.fn();
    render(
      <NavList label="Main">
        <NavListItem value="a">
          <NavListSubTrigger onClick={onClick}>Guides</NavListSubTrigger>
          <NavListSub>
            <NavListItem>
              <NavListLink href="/a">Theming</NavListLink>
            </NavListItem>
          </NavListSub>
        </NavListItem>
      </NavList>,
    );
    fireEvent.click(button("Guides"));
    expect(onClick).toHaveBeenCalledOnce();
    expect(button("Guides")).toHaveAttribute("aria-expanded", "true");
  });

  it("say where they belong", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<NavListLink href="/a">Apollo</NavListLink>)).toThrow("<NavList>");
    expect(() =>
      render(
        <NavList label="Main">
          <NavListItem>
            <NavListSub />
          </NavListItem>
        </NavList>,
      ),
    ).toThrow("`value`");
    error.mockRestore();
  });

  it("have no axe violations", async () => {
    render(<Tree path="/projects/apollo/files" defaultOpenGroups={["guides"]} />);
    render(<Pages collapsed label="Icons" />);
    await expectNoA11yViolations(document.body);
  });
});
