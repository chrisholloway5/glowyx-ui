import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, Fragment } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { MenuContent, MenuItem, MenuSub, MenuSubTrigger } from "./menu.js";
import {
  Menubar,
  MenubarMenu,
  type MenubarMenuProps,
  type MenubarProps,
  MenubarTrigger,
} from "./menubar.js";

const names = ["File", "Edit", "Format", "View"];

function OneMenu({ name, ...props }: { name: string } & MenubarMenuProps) {
  return (
    <MenubarMenu {...props}>
      <MenubarTrigger>{name}</MenubarTrigger>
      <MenuContent>
        <MenuItem>{name} one</MenuItem>
        <MenuSub>
          <MenuSubTrigger>{name} more</MenuSubTrigger>
          <MenuContent>
            <MenuItem>{name} deep</MenuItem>
          </MenuContent>
        </MenuSub>
      </MenuContent>
    </MenubarMenu>
  );
}

/** jsdom lays nothing out, but gives back a width that is set: 50px for each word. */
function Example({
  width = 800,
  menuProps,
  ...props
}: Partial<MenubarProps> & { width?: number; menuProps?: MenubarMenuProps }) {
  return (
    <>
      <style>{`[data-slot=menubar]{width:${width}px;column-gap:0}[data-slot=menubar-trigger]{width:50px;box-sizing:border-box}`}</style>
      <Menubar label="Document" {...props}>
        <OneMenu name="File" />
        <Fragment key="middle">
          <OneMenu name="Edit" />
          <OneMenu name="Format" />
        </Fragment>
        <OneMenu name="View" {...menuProps} />
      </Menubar>
    </>
  );
}

const bar = () => screen.getByRole("menubar", { name: "Document" });
const word = (name: string) => within(bar()).getByRole("menuitem", { name });
const words = () =>
  within(bar())
    .getAllByRole("menuitem")
    .map((each) => each.textContent);

describe("Menubar", () => {
  it("is a named menubar with one Tab stop", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Example />
        <button type="button">After</button>
      </>,
    );
    expect(words()).toEqual(names);
    expect(word("File")).toHaveAttribute("aria-haspopup", "menu");
    await user.tab();
    expect(word("File")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "After" })).toHaveFocus();
  });

  it("goes along the bar with the arrow keys, Home, End and letters", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard("{ArrowRight}");
    expect(word("Edit")).toHaveFocus();
    await user.keyboard("{End}{ArrowRight}");
    expect(word("File")).toHaveFocus();
    await user.keyboard("f");
    expect(word("Format")).toHaveFocus();
    await user.keyboard("F");
    expect(word("File")).toHaveFocus();
    await user.keyboard("{Control>}v{/Control}");
    expect(word("File")).toHaveFocus();
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("opens the next menu with an arrow key, and closes with Escape, back on its word", async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.tab();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("menuitem", { name: "File one" })).toBeInTheDocument();
    await user.keyboard("{ArrowRight}");
    expect(await screen.findByRole("menuitem", { name: "Edit one" })).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "File one" })).toBeNull());
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(word("Edit")).toHaveFocus();
  });

  it("moves the last menus under More when there is no room, submenus and all", async () => {
    // jsdom can't tell that the pointer is on its way into the submenu.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Example width={150} />);
    expect(words()).toEqual(["File", "Edit", "More"]);
    await user.click(word("More"));
    const format = await screen.findByRole("menuitem", { name: "Format" });
    expect(screen.getByRole("menuitem", { name: "View" })).toHaveAttribute("aria-haspopup", "menu");
    await user.click(format);
    expect(await screen.findByRole("menuitem", { name: "Format more" })).toHaveAttribute(
      "aria-haspopup",
      "menu",
    );
  });

  it("keeps the name of a word that is only an icon under More", async () => {
    const user = userEvent.setup();
    render(
      <>
        <style>{`[data-slot=menubar]{width:50px}[data-slot=menubar-trigger]{width:50px}`}</style>
        <Menubar label="Document">
          <OneMenu name="File" />
          <MenubarMenu>
            <MenubarTrigger aria-label="Account">
              <svg aria-hidden="true" />
            </MenubarTrigger>
            <MenuContent>
              <MenuItem>Sign out</MenuItem>
            </MenuContent>
          </MenubarMenu>
        </Menubar>
      </>,
    );
    await user.click(word("More"));
    expect(await screen.findByRole("menuitem", { name: "Account" })).toHaveAttribute(
      "aria-haspopup",
      "menu",
    );
  });

  it("closes a menu whose word goes out of sight, also one that the app opened", async () => {
    const onOpenChange = vi.fn();
    const menuProps = { open: true, onOpenChange };
    const example = { width: 150, menuProps, moreLabel: "Rest" };
    const { rerender } = render(<Example {...example} overflow="scroll" />);
    expect(await screen.findByRole("menuitem", { name: "View one" })).toBeInTheDocument();
    rerender(<Example {...example} />);
    expect(words()).toEqual(["File", "Edit", "Rest"]);
    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "View one" })).toBeNull());
  });

  it("scrolls instead when asked, and never folds upright", () => {
    const { unmount } = render(<Example width={60} overflow="scroll" />);
    expect(words()).toEqual(names);
    expect(bar()).toHaveAttribute("data-axis", "x");
    unmount();
    render(<Example width={60} orientation="vertical" />);
    expect(words()).toEqual(names);
    expect(bar()).toHaveAttribute("aria-orientation", "vertical");
  });

  it("puts one word or all of them out of use", () => {
    const { rerender } = render(<Example disabled />);
    for (const name of names) expect(word(name)).toBeDisabled();
    rerender(<Example menuProps={{ disabled: true }} />);
    expect(word("View")).toBeDisabled();
    expect(word("File")).toBeEnabled();
  });

  it("merges className last, forwards refs and marks every part", () => {
    const ref = createRef<HTMLDivElement>();
    const trigger = createRef<HTMLButtonElement>();
    render(
      <Menubar ref={ref} label="Document" className="w-80" variant="framed" size="sm">
        <MenubarMenu>
          <MenubarTrigger ref={trigger} className="px-6">
            File
          </MenubarTrigger>
          <MenuContent>
            <MenuItem>New</MenuItem>
          </MenuContent>
        </MenubarMenu>
      </Menubar>,
    );
    expect(ref.current).toBe(bar());
    expect(bar()).toHaveClass("w-80", "border");
    expect(bar()).not.toHaveClass("w-fit");
    expect(bar()).toHaveAttribute("data-size", "sm");
    expect(trigger.current).toBe(word("File"));
    expect(trigger.current).toHaveClass("px-6");
    expect(trigger.current).toHaveAttribute("data-slot", "menubar-trigger");
  });

  it("sends all words from the server", () => {
    const html = renderToString(<Example />);
    for (const name of names) expect(html).toContain(`>${name}<`);
    expect(html).not.toContain("More");
    // Cut off until it is known what fits, or the page would scroll sideways.
    expect(html).toContain("overflow-hidden");
  });

  it("has no axe violations", async () => {
    render(<Example width={150} />);
    await expectNoA11yViolations(document.body);
  });
});
