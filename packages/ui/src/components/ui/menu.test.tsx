import type { Menu as BaseMenu } from "@base-ui/react/menu";
import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuLinkItem,
  MenuRadioGroup,
  type MenuRadioGroupProps,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubTrigger,
  MenuTrigger,
} from "./menu.js";

function Demo({
  defaultOpen,
  onDuplicate,
  subOpen,
}: {
  defaultOpen?: boolean;
  onDuplicate?: () => void;
  subOpen?: boolean;
}) {
  return (
    <Menu defaultOpen={defaultOpen}>
      <MenuTrigger>Options</MenuTrigger>
      <MenuContent>
        <MenuItem>
          Edit <MenuShortcut>⌘E</MenuShortcut>
        </MenuItem>
        <MenuItem onClick={onDuplicate}>Duplicate</MenuItem>
        <MenuSeparator />
        <MenuLinkItem href="/settings">Settings</MenuLinkItem>
        <MenuGroup>
          <MenuGroupLabel>Show</MenuGroupLabel>
          <MenuCheckboxItem>Grid</MenuCheckboxItem>
        </MenuGroup>
        <MenuRadioGroup defaultValue="name">
          <MenuRadioItem value="name">Name</MenuRadioItem>
          <MenuRadioItem value="date">Date</MenuRadioItem>
        </MenuRadioGroup>
        <MenuSub defaultOpen={subOpen}>
          <MenuSubTrigger>Send to</MenuSubTrigger>
          <MenuContent>
            <MenuItem>Email</MenuItem>
          </MenuContent>
        </MenuSub>
        <MenuItem variant="destructive">Delete</MenuItem>
      </MenuContent>
    </Menu>
  );
}

// The type checker is what tests this: see "keeps the type of a radio group's value".
type Sort = "name" | "date";
function Sorts() {
  const [sort, setSort] = useState<Sort>("name");
  const [size, setSize] = useState(10);
  const ref = createRef<HTMLDivElement>();
  return (
    <Menu defaultOpen>
      <MenuContent>
        <MenuRadioGroup ref={ref} value={sort} onValueChange={setSort} />
        <MenuRadioGroup value={size} onValueChange={(value) => setSize(value + 1)} />
        <MenuRadioGroup defaultValue="name" onValueChange={setSort} />
        <MenuRadioGroup defaultValue="name" onValueChange={(value) => value === "date"} />
        <MenuRadioGroup />
        {/* @ts-expect-error a sort has no such method */}
        <MenuRadioGroup value={sort} onValueChange={(value) => value.nonsense()} />
        {/* @ts-expect-error a sort is "name" or "date" */}
        <MenuRadioGroup<Sort> defaultValue="size" />
        {/* @ts-expect-error the value is a number, not a sort */}
        <MenuRadioGroup value={size} onValueChange={setSort} />
      </MenuContent>
    </Menu>
  );
}

describe("Menu", () => {
  it("opens from its trigger and runs an item's action", async () => {
    const onDuplicate = vi.fn();
    render(<Demo onDuplicate={onDuplicate} />);
    const trigger = screen.getByRole("button", { name: "Options" });
    await userEvent.click(trigger);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("menuitem", { name: "Duplicate" }));
    expect(onDuplicate).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("opens with the keyboard, moves with the arrow keys and closes with Escape", async () => {
    render(<Demo />);
    const trigger = screen.getByRole("button", { name: "Options" });
    trigger.focus();
    await userEvent.keyboard("{ArrowDown}");
    await screen.findByRole("menu");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: /Edit/ })).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    await waitFor(() => expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveFocus());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("checks a checkbox item and chooses a radio item", async () => {
    const onValueChange = vi.fn();
    render(
      <Menu defaultOpen>
        <MenuTrigger>View</MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem closeOnClick={false}>Grid</MenuCheckboxItem>
          <MenuRadioGroup defaultValue="name" onValueChange={onValueChange}>
            <MenuRadioItem value="name">Name</MenuRadioItem>
            <MenuRadioItem value="date">Date</MenuRadioItem>
          </MenuRadioGroup>
        </MenuContent>
      </Menu>,
    );
    const grid = await screen.findByRole("menuitemcheckbox", { name: "Grid" });
    expect(grid).toHaveAttribute("aria-checked", "false");
    await userEvent.click(grid);
    expect(grid).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("menuitemradio", { name: "Date" }));
    expect(onValueChange).toHaveBeenCalledWith("date", expect.anything());
  });

  it("keeps the type of a radio group's value", async () => {
    render(<Sorts />);
    await screen.findByRole("menu");
    expect(document.querySelectorAll("[data-slot=menu-radio-group]")).toHaveLength(8);
    const props: MenuRadioGroupProps<Sort> = { value: "date" };
    expect(props.value).toBe("date");
    // Without a type it takes any value, as Base UI's does.
    expectTypeOf<MenuRadioGroupProps>().toEqualTypeOf<BaseMenu.RadioGroup.Props>();
    expectTypeOf<MenuRadioGroupProps["value"]>().toBeAny();
  });

  it("opens a submenu with ArrowRight and closes it with ArrowLeft", async () => {
    render(<Demo defaultOpen />);
    await screen.findByRole("menu");
    const subTrigger = screen.getByRole("menuitem", { name: "Send to" });
    subTrigger.focus();
    await userEvent.keyboard("{ArrowRight}");
    const email = await screen.findByRole("menuitem", { name: "Email" });
    await waitFor(() => expect(email).toHaveFocus());
    await userEvent.keyboard("{ArrowLeft}");
    await waitFor(() => expect(screen.queryByRole("menuitem", { name: "Email" })).toBeNull());
    await waitFor(() => expect(subTrigger).toHaveFocus());
  });

  it("points a submenu's chevron the way the page reads", async () => {
    render(<Demo defaultOpen />);
    const trigger = await screen.findByRole("menuitem", { name: "Send to" });
    const chevron = trigger.querySelector("[data-slot=menu-sub-icon]");
    expect(chevron).toHaveClass("lucide-chevron-right", "rtl:rotate-180");
  });

  it("renders a link item as a link in the menu", async () => {
    render(<Demo defaultOpen />);
    const link = await screen.findByRole("menuitem", { name: "Settings" });
    expect(link.tagName).toBe("A");
    expect(link).toHaveAttribute("href", "/settings");
  });

  it("closes when a link item is chosen, unless closeOnClick is false", async () => {
    render(
      <Menu>
        <MenuTrigger>Account</MenuTrigger>
        <MenuContent>
          <MenuLinkItem href="#settings">Settings</MenuLinkItem>
          <MenuLinkItem href="#help" closeOnClick={false}>
            Help
          </MenuLinkItem>
        </MenuContent>
      </Menu>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Account" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Help" }));
    expect(window.location.hash).toBe("#help");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("menuitem", { name: "Settings" }));
    expect(window.location.hash).toBe("#settings");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    window.location.hash = "";
  });

  it("marks a destructive item", async () => {
    render(<Demo defaultOpen />);
    const item = await screen.findByRole("menuitem", { name: "Delete" });
    expect(item).toHaveAttribute("data-variant", "destructive");
    expect(item).toHaveClass("text-destructive");
    expect(screen.getByRole("menuitem", { name: "Duplicate" })).toHaveAttribute(
      "data-variant",
      "default",
    );
  });

  it("Escape inside a Dialog closes the menu but not the dialog", async () => {
    render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Order</DialogTitle>
          <Menu>
            <MenuTrigger>Open options</MenuTrigger>
            <MenuContent>
              <MenuItem>Edit</MenuItem>
            </MenuContent>
          </Menu>
        </DialogContent>
      </Dialog>,
    );
    const trigger = await screen.findByRole("button", { name: "Open options" });
    await userEvent.click(trigger);
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(screen.getByRole("dialog", { name: "Order" })).toBeInTheDocument();
    await waitFor(() => expect(trigger).toHaveFocus());
  });

  it("merges className last and forwards ref on MenuContent and MenuItem", async () => {
    const contentRef = createRef<HTMLDivElement>();
    const itemRef = createRef<HTMLDivElement>();
    render(
      <Menu defaultOpen>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent ref={contentRef} className="p-8 extra">
          <MenuItem ref={itemRef} className="py-4 extra-item">
            Edit
          </MenuItem>
        </MenuContent>
      </Menu>,
    );
    const menu = await screen.findByRole("menu");
    expect(contentRef.current).toBe(menu);
    expect(menu).toHaveClass("extra", "p-8");
    expect(menu).not.toHaveClass("p-1");
    const item = screen.getByRole("menuitem", { name: "Edit" });
    expect(itemRef.current).toBe(item);
    expect(item).toHaveClass("extra-item", "py-4");
    expect(item).not.toHaveClass("py-1.5");
  });

  it("portals into container and passes placement to the positioner", async () => {
    const host = document.createElement("div");
    document.body.append(host);
    render(
      <Menu defaultOpen>
        <MenuTrigger>Options</MenuTrigger>
        <MenuContent container={host} side="top">
          <MenuItem>Edit</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const menu = await screen.findByRole("menu");
    expect(host.contains(menu)).toBe(true);
    expect(host.querySelector("[data-slot=menu-positioner]")).toHaveAttribute("data-side", "top");
    host.remove();
  });

  it("puts data-slot on every part, open with the submenu open", async () => {
    render(<Demo defaultOpen subOpen />);
    const menus = await screen.findAllByRole("menu");
    expect(menus).toHaveLength(2);
    const slot = (el: HTMLElement) => el.getAttribute("data-slot");
    expect(slot(screen.getByRole("button", { name: "Options", hidden: true }))).toBe(
      "menu-trigger",
    );
    for (const menu of menus) {
      expect(slot(menu)).toBe("menu-content");
      expect(menu.closest("[data-slot=menu-positioner]")).not.toBeNull();
    }
    expect(slot(screen.getByRole("menuitem", { name: /Edit/ }))).toBe("menu-item");
    // The keys have an element of their own for their direction: see MenuShortcut.
    const keys = screen.getByText("⌘E");
    expect(keys.tagName).toBe("BDI");
    expect(keys.parentElement).toHaveAttribute("data-slot", "menu-shortcut");
    expect(slot(screen.getByRole("menuitem", { name: "Settings" }))).toBe("menu-link-item");
    const checkbox = screen.getByRole("menuitemcheckbox", { name: "Grid" });
    expect(slot(checkbox)).toBe("menu-checkbox-item");
    expect(slot(screen.getByRole("menuitemradio", { name: "Name" }))).toBe("menu-radio-item");
    expect(slot(screen.getByRole("menuitem", { name: "Send to" }))).toBe("menu-sub-trigger");
    expect(slot(screen.getByRole("menuitem", { name: "Email" }))).toBe("menu-item");
    expect(slot(screen.getByRole("separator"))).toBe("menu-separator");
    expect(screen.getByText("Show")).toHaveAttribute("data-slot", "menu-group-label");
    expect(screen.getByText("Show").closest("[data-slot=menu-group]")).not.toBeNull();
    expect(document.querySelector("[data-slot=menu-radio-group]")).not.toBeNull();
    // The indicators exist once their item is chosen.
    expect(document.querySelector("[data-slot=menu-radio-item-indicator]")).not.toBeNull();
  });

  it("puts data-slot on the checkbox indicator once checked", async () => {
    render(
      <Menu defaultOpen>
        <MenuTrigger>View</MenuTrigger>
        <MenuContent>
          <MenuCheckboxItem defaultChecked>Grid</MenuCheckboxItem>
        </MenuContent>
      </Menu>,
    );
    await screen.findByRole("menu");
    expect(document.querySelector("[data-slot=menu-checkbox-item-indicator]")).not.toBeNull();
  });

  it("renders nothing on the server while closed", () => {
    expect(renderToString(<Demo />)).not.toContain("Duplicate");
  });

  it("has no axe violations, closed and open", async () => {
    const { unmount } = render(<Demo />);
    await expectNoA11yViolations(document.body);
    unmount();
    render(<Demo defaultOpen />);
    await screen.findByRole("menu");
    await expectNoA11yViolations(document.body);
  });
});
