import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, Fragment, forwardRef, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  MegaMenuColumn,
  MegaMenuFeature,
  MegaMenuFooter,
  MegaMenuHeading,
  MegaMenuLink,
  MegaMenuPanel,
  type MegaMenuPanelProps,
  MegaMenuTabs,
  type MegaMenuTabsProps,
} from "./mega-menu.js";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
  type NavigationMenuProps,
  NavigationMenuTrigger,
} from "./navigation-menu.js";

afterEach(() => {
  vi.useRealTimers();
});

/** jsdom can't go to another page. */
const stay = (event: { preventDefault: () => void }) => event.preventDefault();

const Menu = forwardRef<
  HTMLDivElement,
  MegaMenuPanelProps & { menu?: Partial<NavigationMenuProps>; after?: ReactNode }
>(function Menu({ children, menu, after, ...props }, ref) {
  return (
    <NavigationMenu label="Main" defaultValue="shop" {...menu}>
      <NavigationMenuList onClick={stay}>
        <NavigationMenuItem value="shop">
          <NavigationMenuTrigger>Shop</NavigationMenuTrigger>
          <MegaMenuPanel ref={ref} {...props}>
            {children}
          </MegaMenuPanel>
        </NavigationMenuItem>
        {after}
      </NavigationMenuList>
    </NavigationMenu>
  );
});

const list = (name: string) => screen.getByRole("list", { name });
const part = (name: string) => document.querySelector(`[data-slot=mega-menu-${name}]`);

describe("MegaMenuColumn", () => {
  it("ties a real heading to its list", async () => {
    render(
      <Menu>
        <MegaMenuColumn heading="Bread">
          <MegaMenuLink href="/rye" title="Rye" />
          <MegaMenuLink href="/wheat" title="Wheat" description="From our own mill." />
        </MegaMenuColumn>
      </Menu>,
    );
    expect(screen.getByRole("heading", { name: "Bread", level: 2 })).toBeInTheDocument();
    expect(within(list("Bread")).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Wheat" })).toHaveAccessibleDescription(
      "From our own mill.",
    );
    expect(screen.queryByRole("menu")).toBeNull();
    await expectNoA11yViolations(document.body);
  });

  it("holds more than one list, each with its heading", () => {
    render(
      <Menu headingLevel={3}>
        <MegaMenuColumn heading="Bread">
          <MegaMenuLink href="/rye" title="Rye" />
          <MegaMenuHeading id="cakes">Cakes</MegaMenuHeading>
          <Fragment key="more">
            <MegaMenuLink href="/plum" title="Plum cake" />
            <MegaMenuLink href="/apple" title="Apple cake" />
          </Fragment>
          <MegaMenuHeading headingLevel={4}>Nothing here</MegaMenuHeading>
          {false}
        </MegaMenuColumn>
      </Menu>,
    );
    expect(within(list("Bread")).getAllByRole("link")).toHaveLength(1);
    expect(within(list("Cakes")).getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Cakes", level: 3 })).toHaveAttribute("id", "cakes");
    expect(screen.queryByText("Nothing here")).toBeNull();
  });

  it("isn't there without links, the heading neither", () => {
    render(
      <Menu>
        <MegaMenuColumn heading="Sold out">
          {null}
          {[]}
        </MegaMenuColumn>
        <MegaMenuColumn>
          <MegaMenuLink href="/rye" title="Rye" />
        </MegaMenuColumn>
      </Menu>,
    );
    expect(screen.queryByRole("heading")).toBeNull();
    expect(document.querySelectorAll("[data-slot=mega-menu-column]")).toHaveLength(1);
    expect(part("list")).not.toHaveAttribute("aria-labelledby");
  });

  it("is never wider than the panel has columns", () => {
    render(
      <Menu columns={1}>
        <MegaMenuColumn span={3}>
          <MegaMenuLink href="/rye" title="Rye" />
        </MegaMenuColumn>
      </Menu>,
    );
    expect(part("column")?.className).not.toContain("col-span");
  });

  it("hands its attributes and its ref on", () => {
    const refs = { column: createRef<HTMLElement>(), panel: createRef<HTMLDivElement>() };
    render(
      <Menu ref={refs.panel} id="panel" className="w-100">
        <MegaMenuColumn ref={refs.column} id="column" className="gap-1">
          <MegaMenuLink href="/rye" title="Rye" />
        </MegaMenuColumn>
      </Menu>,
    );
    expect(refs.column.current).toHaveAttribute("id", "column");
    expect(refs.column.current).toHaveClass("gap-1");
    expect(refs.panel.current).toHaveAttribute("id", "panel");
    expect(refs.panel.current).toHaveClass("w-100");
    expect(refs.panel.current).not.toHaveClass("w-192");
  });
});

describe("MegaMenuLink", () => {
  it("has a badge in its name", () => {
    render(
      <Menu>
        <MegaMenuColumn>
          <MegaMenuLink href="/rye" title="Rye" badge="New" />
          <MegaMenuLink href="/oat" title="Oat" badge={0} />
          <MegaMenuLink href="/corn" title="Corn" badge="" />
        </MegaMenuColumn>
      </Menu>,
    );
    expect(screen.getByRole("link", { name: "Rye New" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Oat 0" })).toBeInTheDocument();
    // "3 left" would read "left 3" where people read from right to left.
    expect(screen.getByText("New").closest("bdi")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Corn" })).toBeInTheDocument();
  });

  it("opens a page of another site in a new tab, says so and leaves the panel open", async () => {
    const onValueChange = vi.fn();
    render(
      <Menu menu={{ onValueChange }}>
        <MegaMenuColumn>
          <MegaMenuLink href="https://example.com" title="The mill" external />
          <MegaMenuLink href="/here" title="Here" />
        </MegaMenuColumn>
      </Menu>,
    );
    const link = screen.getByRole("link", { name: /^The mill\s?\(opens in a new tab\)$/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
    expect(screen.getByRole("link", { name: "Here" })).not.toHaveAttribute("target");
    await userEvent.click(link);
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("link", { name: "Here" }));
    expect(onValueChange).toHaveBeenCalledWith(
      null,
      expect.objectContaining({ reason: "link-press" }),
    );
  });

  it("is the current page, and marks the trigger", () => {
    render(
      <Menu menu={{ path: "/rye/dark" }}>
        <MegaMenuColumn>
          <MegaMenuLink href="/rye" title="Rye" />
          <MegaMenuLink href="/oat" title="Oat" />
        </MegaMenuColumn>
      </Menu>,
    );
    expect(screen.getByRole("link", { name: "Rye" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Oat" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "Shop" })).toHaveAttribute("data-active");
  });
});

describe("MegaMenuFeature and MegaMenuFooter", () => {
  it("is one link, named by its title, with a picture that nobody hears of", async () => {
    render(
      <Menu>
        <MegaMenuFeature
          href="/course"
          title="Bake with us"
          description="Every Saturday at nine."
          image={<img src="/oven.jpg" alt="An oven" loading="lazy" />}
        />
        <MegaMenuFooter>
          <a href="/all">See all</a>
        </MegaMenuFooter>
      </Menu>,
    );
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Bake with usEvery Saturday at nine.",
      "See all",
    ]);
    expect(screen.getByRole("link", { name: "Bake with us" })).toHaveAccessibleDescription(
      "Every Saturday at nine.",
    );
    expect(screen.queryByRole("img")).toBeNull();
    // The row goes from edge to edge, so it isn't among the columns.
    expect(part("body")).not.toContainElement(part("footer") as HTMLElement);
    await expectNoA11yViolations(document.body);
  });

  it("draws no empty place for a picture or for columns", () => {
    render(
      <Menu>
        <MegaMenuFooter>Call us</MegaMenuFooter>
      </Menu>,
    );
    expect(part("body")).toBeNull();
    expect(part("picture")).toBeNull();
    expect(screen.getByText("Call us")).toBeInTheDocument();
  });
});

const items = ["Garden", "Kitchen", "Bathroom"].map((label) => ({
  value: label.toLowerCase(),
  label,
  content: (
    <MegaMenuColumn heading={`All for the ${label.toLowerCase()}`}>
      <MegaMenuLink href={`/${label}`} title={`${label} lamps`} />
    </MegaMenuColumn>
  ),
}));
const Tabs = (props: Partial<MegaMenuTabsProps>) => (
  <Menu>
    <MegaMenuTabs items={items} {...props} />
  </Menu>
);
/** jsdom knows no container queries: this is the wide one. */
const Wide = () => (
  <>
    <style>{"[data-slot=mega-menu-tabs]{display:grid}"}</style>
    <Tabs />
  </>
);

describe("MegaMenuTabs", () => {
  const button = (name: string) => screen.getByRole("button", { name });
  const opened = () =>
    screen
      .getAllByRole("button", { expanded: true })
      .map((each) => each.textContent)
      .filter((name) => name !== "Shop");

  it("has buttons that say what is open, the first one from the start, and no tabs", async () => {
    render(<Tabs />);
    expect(opened()).toEqual(["Garden"]);
    expect(screen.getByRole("group", { name: "Garden" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Garden lamps" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Kitchen lamps" })).toBeNull();
    expect(screen.queryByRole("tab")).toBeNull();
    await expectNoA11yViolations(document.body);
  });

  it("opens another by a press, and one is always open", async () => {
    const onValueChange = vi.fn();
    render(<Tabs onValueChange={onValueChange} />);
    await userEvent.click(button("Kitchen"));
    expect(opened()).toEqual(["Kitchen"]);
    expect(screen.queryByRole("link", { name: "Garden lamps" })).toBeNull();
    await userEvent.click(button("Kitchen"));
    expect(opened()).toEqual(["Kitchen"]);
    expect(onValueChange.mock.calls).toEqual([["kitchen"]]);
  });

  it("does what it is told, and falls back to the first for a section that isn't there", async () => {
    const { rerender } = render(<Tabs value="bathroom" />);
    expect(opened()).toEqual(["Bathroom"]);
    await userEvent.click(button("Garden"));
    expect(opened()).toEqual(["Bathroom"]);
    rerender(<Tabs value="cellar" />);
    expect(opened()).toEqual(["Garden"]);
    rerender(<Tabs items={[]} />);
    expect(part("tabs")).toBeNull();
    rerender(<Tabs items={[{ value: "empty", label: "Empty", content: null }, ...items]} />);
    expect(screen.queryByRole("button", { name: "Empty" })).toBeNull();
  });

  it("doesn't lose the focus with the section that it is in", async () => {
    const { rerender } = render(<Tabs value="garden" />);
    screen.getByRole("link", { name: "Garden lamps" }).focus();
    rerender(<Tabs value="kitchen" />);
    expect(button("Garden")).toHaveFocus();
    // Elsewhere it stays.
    button("Shop").focus();
    rerender(<Tabs value="garden" />);
    expect(button("Shop")).toHaveFocus();
  });

  describe("under the mouse", () => {
    const move = (name: string, clientX: number, pointerType = "mouse") =>
      fireEvent.pointerMove(button(name), { clientX, pointerType });
    const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    it("opens a section on which the mouse rests, but not one that it passes", async () => {
      vi.useFakeTimers();
      render(<Wide />);
      move("Kitchen", 40);
      await pass(100);
      expect(opened()).toEqual(["Garden"]);
      fireEvent.pointerLeave(button("Kitchen"));
      await pass(500);
      expect(opened()).toEqual(["Garden"]);
      move("Kitchen", 40);
      await pass(150);
      expect(opened()).toEqual(["Kitchen"]);
    });

    it("waits for as long as the mouse is on its way to the links", async () => {
      vi.useFakeTimers();
      render(<Wide />);
      for (const x of [40, 60, 80, 100, 120]) {
        move("Kitchen", x);
        await pass(80);
      }
      expect(opened()).toEqual(["Garden"]);
      // Going the other way is no reason to wait any longer.
      move("Kitchen", 110);
      await pass(50);
      expect(opened()).toEqual(["Kitchen"]);
    });

    it("leaves it to a press where the links are below, and for a finger", async () => {
      vi.useFakeTimers();
      const { unmount } = render(<Tabs />);
      move("Kitchen", 40);
      await pass(500);
      expect(opened()).toEqual(["Garden"]);
      unmount();
      render(<Wide />);
      move("Kitchen", 40, "touch");
      await pass(500);
      expect(opened()).toEqual(["Garden"]);
    });
  });
});

describe("MegaMenuPanel", () => {
  it("has its links in the server's HTML, those of other sections too", () => {
    const html = renderToString(
      <Menu menu={{ defaultValue: null }} columns={4} width="screen">
        <MegaMenuTabs
          items={[
            { value: "a", label: "A", content: <MegaMenuLink href="/one" title="One" /> },
            { value: "b", label: "B", content: <MegaMenuLink href="/two" title="Two" /> },
          ]}
        />
      </Menu>,
    );
    expect(html).toContain('href="/one"');
    expect(html).toContain('href="/two"');
  });

  it("is in the list of More, with nothing lost, when there is no room", async () => {
    render(
      <>
        <style>{`[data-slot=navigation-menu-list]{width:120px;column-gap:0}[data-slot=navigation-menu-item]{width:50px;box-sizing:border-box}`}</style>
        <Menu
          menu={{ defaultValue: null }}
          after={["One", "Two"].map((name) => (
            <NavigationMenuItem key={name}>
              <NavigationMenuTrigger>{name}</NavigationMenuTrigger>
              <MegaMenuPanel width="screen">
                <MegaMenuColumn heading={`${name}, first`}>
                  <MegaMenuLink href={`/${name}`} title={`${name} link`} />
                </MegaMenuColumn>
                <MegaMenuFeature href={`/${name}/feature`} title={`${name} feature`} />
                <MegaMenuFooter>
                  <a href={`/${name}/all`}>All of {name}</a>
                </MegaMenuFooter>
              </MegaMenuPanel>
            </NavigationMenuItem>
          ))}
        >
          <MegaMenuColumn>
            <MegaMenuLink href="/rye" title="Rye" />
          </MegaMenuColumn>
        </Menu>
      </>,
    );
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "One link",
      "One feature",
      "All of One",
      "Two link",
      "Two feature",
      "All of Two",
    ]);
  });
});
