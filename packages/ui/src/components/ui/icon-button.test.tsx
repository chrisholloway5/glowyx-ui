import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { Bell, Copy } from "lucide-react";
import { createElement, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { IconButton, IconToggle } from "./icon-button.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import { ToggleGroup } from "./toggle-group.js";

const tooltip = () => document.querySelector("[data-slot=tooltip-content]");
const badge = () => document.querySelector("[data-slot=icon-button-badge]");
const button = (name = "Copy") => screen.getByRole("button", { name });

// The type checker is what tests this: a button without a name doesn't compile.
const unnamed = [
  // @ts-expect-error `label` is missing
  <IconButton key="button" />,
  // @ts-expect-error `label` is missing
  <IconToggle key="toggle" />,
];

describe("IconButton", () => {
  it("can't be written without a label", () => {
    expect(unnamed).toHaveLength(2);
  });

  it("has its label as its name, and shows it on focus until Escape", async () => {
    render(
      <IconButton label="Copy">
        <Copy />
      </IconButton>,
    );
    expect(tooltip()).toBeNull();
    await userEvent.tab();
    expect(button()).toHaveFocus();
    await waitFor(() => expect(tooltip()).toHaveTextContent("Copy"));
    // The name is not read a second time.
    expect(button()).not.toHaveAccessibleDescription();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(tooltip()).toBeNull());
    expect(button()).toHaveFocus();
  });

  it("shows other words, tells them as a description too, or shows none", async () => {
    const { rerender } = render(
      <IconButton label="Copy" tooltip="Copies the address" aria-describedby="more" />,
    );
    render(<p id="more">For guests.</p>);
    expect(button()).toHaveAccessibleDescription("For guests. Copies the address");
    await userEvent.tab();
    await waitFor(() => expect(tooltip()).toHaveTextContent("Copies the address"));
    rerender(<IconButton label="Copy" tooltip={false} />);
    await waitFor(() => expect(tooltip()).toBeNull());
    expect(button()).not.toHaveAccessibleDescription();
  });

  it("shows no tooltip while its menu is open, and opens the menu as its trigger", async () => {
    render(
      <Menu>
        <MenuTrigger render={<IconButton label="More" />}>…</MenuTrigger>
        <MenuContent>
          <MenuItem>Rename</MenuItem>
        </MenuContent>
      </Menu>,
    );
    await userEvent.tab();
    await waitFor(() => expect(tooltip()).toHaveTextContent("More"));
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: "Rename" })).toBeVisible();
    await waitFor(() => expect(tooltip()).toBeNull());
    expect(document.querySelector("[aria-label=More]")).toHaveAttribute("aria-expanded", "true");
  });

  it("shows a count, up to the most, a dot, and nothing for 0 and below", () => {
    const { rerender } = render(<IconButton label="Copy" badge={3} />);
    const show = (value: number | true, max?: number) => {
      rerender(<IconButton label="Copy" badge={value} badgeMax={max} />);
      return badge()?.getAttribute("data-count");
    };
    expect(show(3)).toBe("3");
    expect(button()).toHaveAccessibleDescription("3 new");
    expect(show(99)).toBe("99");
    expect(show(120)).toBe("99+");
    // The eye gets the short one, and a screen reader the whole.
    expect(button()).toHaveAccessibleDescription("120 new");
    expect(show(10, 9)).toBe("9+");
    expect(show(true)).toBeNull();
    expect(button()).toHaveAccessibleDescription("New");
    for (const none of [0, -2, Number.NaN]) {
      expect(show(none)).toBeUndefined();
      expect(button()).not.toHaveAccessibleDescription();
    }
  });

  it("keeps its name while the badge changes, and says the badge in the caller's words", () => {
    const { rerender } = render(<IconButton label="Copy" badge={1} />);
    const same = button();
    rerender(
      <IconButton
        label="Copy"
        badge={2}
        badgeLabel={(count) => `${count} ungelesene Nachrichten`}
      />,
    );
    expect(button()).toBe(same);
    expect(same).toHaveAccessibleDescription("2 ungelesene Nachrichten");
  });

  it("shows the shortcut and tells it, but doesn't listen for it", async () => {
    const onClick = vi.fn();
    render(<IconButton label="Copy" shortcut="mod+shift+c" onClick={onClick} />);
    expect(button()).toHaveAttribute("aria-keyshortcuts", "Meta+Shift+C Control+Shift+C");
    await userEvent.tab();
    await waitFor(() => expect(tooltip()).toHaveTextContent("CopyCtrl Shift C"));
    await userEvent.keyboard("{Control>}{Shift>}c{/Shift}{/Control}");
    expect(onClick).not.toHaveBeenCalled();
  });

  it("keeps focus and name while it loads, and ignores presses", async () => {
    const onClick = vi.fn();
    const props = { label: "Copy", onClick, children: <Copy /> };
    const { rerender } = render(<IconButton {...props} />);
    act(() => button().focus());
    rerender(<IconButton {...props} loading />);
    expect(button()).toHaveFocus();
    expect(button()).toHaveAttribute("aria-busy", "true");
    expect(document.querySelector("[data-slot=button-spinner]")).toBeInTheDocument();
    await userEvent.click(button());
    expect(onClick).not.toHaveBeenCalled();
  });

  it("gives no tooltip when disabled, unless it can still be reached", async () => {
    const { rerender } = render(<IconButton label="Copy" disabled />);
    await userEvent.hover(button(), { pointerEventsCheck: 0 });
    await userEvent.tab();
    expect(button()).not.toHaveFocus();
    rerender(<IconButton label="Copy" disabled focusableWhenDisabled tooltip="Nothing to copy" />);
    await userEvent.tab();
    expect(button()).toHaveFocus();
    await waitFor(() => expect(tooltip()).toHaveTextContent("Nothing to copy"));
  });

  it.runIf(hasServerComponents)("stays a link when a server component hands it over", async () => {
    const link = await fromServer(createElement("a", { href: "/code" }));
    render(<IconButton label="Our code" render={link} />);
    expect(screen.getByRole("link", { name: "Our code" })).toHaveAttribute("href", "/code");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders as a link, which stays one and has the button's looks", async () => {
    const ref = createRef<HTMLElement>();
    render(
      <IconButton
        ref={ref}
        label="Our code"
        variant="outline"
        className="ms-4"
        render={<a href="https://example.com/code" />}
      >
        <Copy />
      </IconButton>,
    );
    const link = screen.getByRole("link", { name: "Our code" });
    expect(ref.current).toBe(link);
    expect(link).toHaveAttribute("href", "https://example.com/code");
    expect(link).not.toHaveAttribute("type");
    expect(defaultClasses(link)).toEqual(
      expect.arrayContaining(["glowyx", "size-10", "rounded-full", "ms-4"]),
    );
    expect(link.querySelector("svg")).toBeInTheDocument();
    await userEvent.tab();
    await waitFor(() => expect(tooltip()).toHaveTextContent("Our code"));
  });

  it("keeps the tooltip of a link that is told to be disabled, and hands it no prop of a button", async () => {
    const onError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <IconButton label="Our code" disabled nativeButton={false} render={<a href="#code" />} />,
    );
    expect(onError).not.toHaveBeenCalled();
    onError.mockRestore();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "Our code" })).toHaveFocus();
    await waitFor(() => expect(tooltip()).toHaveTextContent("Our code"));
  });

  it("passes its size, shape, id, slot, ref, classes and props on", () => {
    const ref = createRef<HTMLElement>();
    render(<IconButton ref={ref} label="Copy" size="xs" shape="square" id="copy" name="copy" />);
    expect(ref.current).toBe(button());
    expect(defaultClasses(button())).toEqual(
      expect.arrayContaining(["size-6", "rounded-[calc(var(--radius)*0.375)]"]),
    );
    expect(button()).toHaveAttribute("id", "copy");
    expect(button()).toHaveAttribute("name", "copy");
    expect(button()).toHaveAttribute("type", "button");
    expect(button()).toHaveAttribute("data-slot", "icon-button");
    expect(button()).toHaveAttribute("data-size", "xs");
  });

  it("renders on a server with its name and its badge", () => {
    const html = renderToString(<IconButton label="Alerts" badge={3} shortcut="mod+k" />);
    expect(html).toContain('aria-label="Alerts"');
    expect(html).toContain("3 new");
  });

  it("has no axe violations", async () => {
    const { container } = render(
      <div>
        <IconButton label="Alerts" badge={3} tooltip="What is new">
          <Bell />
        </IconButton>
        <IconToggle label="Mute" defaultPressed badge>
          <Bell />
        </IconToggle>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
});

describe("IconToggle", () => {
  it("is pressed and released, and keeps its name", async () => {
    const onPressedChange = vi.fn();
    render(<IconToggle label="Mute" onPressedChange={onPressedChange} />);
    const mute = button("Mute");
    expect(mute).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(mute);
    expect(mute).toHaveAttribute("aria-pressed", "true");
    expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(button("Mute")).toBe(mute);
  });

  it("is controlled by pressed", async () => {
    render(<IconToggle label="Mute" pressed={false} />);
    await userEvent.click(button("Mute"));
    expect(button("Mute")).toHaveAttribute("aria-pressed", "false");
  });

  it("takes variant and size from a ToggleGroup until it has its own", async () => {
    render(
      <ToggleGroup aria-label="Text" variant="outline" size="sm" defaultValue={["bold"]}>
        <IconToggle label="Bold" value="bold" />
        <IconToggle label="Italic" value="italic" variant="ghost" size="lg" />
      </ToggleGroup>,
    );
    expect(button("Bold")).toHaveAttribute("aria-pressed", "true");
    expect(button("Bold")).toHaveAttribute("data-variant", "outline");
    expect(defaultClasses(button("Bold"))).toEqual(expect.arrayContaining(["size-8"]));
    expect(button("Italic")).toHaveAttribute("data-variant", "ghost");
    expect(defaultClasses(button("Italic"))).toEqual(expect.arrayContaining(["size-11"]));
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Italic")).toHaveFocus();
  });
});
