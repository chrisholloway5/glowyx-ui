import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { fromServer, hasServerComponents } from "../../../test/from-server.js";
import { Button } from "./button.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.js";
import { DisabledReason, TooltipArrow, TooltipShortcut, TooltipTitle } from "./tooltip-extras.js";

const missing = "Add a title first.";
const shown = () => document.querySelector("[data-slot=tooltip-content]");

describe("TooltipContent", () => {
  it("looks as before without the new props", () => {
    render(
      <Tooltip open>
        <TooltipTrigger>B</TooltipTrigger>
        <TooltipContent>Bold</TooltipContent>
      </Tooltip>,
    );
    const classes = defaultClasses(shown()?.className ?? "");
    // As in 0.1.0. What came since only does something with a TooltipArrow.
    const before =
      "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out motion-reduce:transition-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 wrap-break-word max-w-[min(20rem,var(--available-width))] rounded-md bg-foreground px-2.5 py-1.5 text-background text-xs forced-colors:border max-h-(--available-height) overflow-y-auto [scrollbar-color:currentColor_transparent]";
    const added = classes.filter((name) => !before.split(" ").includes(name));
    expect(classes).toEqual(expect.arrayContaining(before.split(" ")));
    expect(added.filter((name) => !name.includes("tooltip-arrow"))).toEqual(["group/tooltip"]);
  });

  it("takes the popover's surface and a larger size", () => {
    render(
      <Tooltip open>
        <TooltipTrigger>B</TooltipTrigger>
        <TooltipContent variant="surface" size="md">
          Bold
        </TooltipContent>
      </Tooltip>,
    );
    expect(defaultClasses(shown())).toEqual(
      expect.arrayContaining(["bg-popover", "border-border", "text-sm"]),
    );
    expect(shown()).not.toHaveClass("bg-foreground");
    expect(shown()).not.toHaveClass("text-xs");
    expect(shown()).toHaveAttribute("data-variant", "surface");
  });
});

describe("the parts of a tooltip", () => {
  it("have a data-slot, take a className and forward their ref", () => {
    const arrow = createRef<HTMLDivElement>();
    const title = createRef<HTMLElement>();
    const shortcut = createRef<HTMLElement>();
    render(
      <Tooltip open>
        <TooltipTrigger>B</TooltipTrigger>
        <TooltipContent>
          <TooltipTitle ref={title} className="extra mb-2">
            Bold
          </TooltipTitle>
          Makes the text heavier
          <TooltipShortcut ref={shortcut} className="extra ms-4">
            Ctrl B
          </TooltipShortcut>
          <TooltipArrow ref={arrow} className="extra" />
        </TooltipContent>
      </Tooltip>,
    );
    expect(title.current).toHaveAttribute("data-slot", "tooltip-title");
    expect(title.current).toHaveClass("extra", "mb-2", "font-medium");
    expect(title.current).not.toHaveClass("mb-0.5");
    expect(shortcut.current?.tagName).toBe("KBD");
    expect(shortcut.current).toHaveAttribute("data-slot", "tooltip-shortcut");
    expect(shortcut.current).toHaveClass("extra", "ms-4");
    expect(shortcut.current).not.toHaveClass("ms-2");
    expect(arrow.current).toHaveAttribute("data-slot", "tooltip-arrow");
    expect(arrow.current).toHaveAttribute("data-side", "top");
    expect(arrow.current).toHaveClass("extra");
  });
});

function Post({ title = "" }: { title?: string }) {
  const [saved, setSaved] = useState(0);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(saved + 1);
      }}
    >
      <input aria-label="Title" />
      <DisabledReason reason={title === "" && missing}>
        <Button type="submit">Publish</Button>
      </DisabledReason>
      <output>{saved}</output>
    </form>
  );
}

const publish = () => screen.getByRole("button", { name: "Publish" });
const submissions = () => screen.getByRole("status").textContent;

describe("DisabledReason", () => {
  it("keeps the button in the Tab order, says it is disabled and shows why on focus", async () => {
    render(<Post />);
    expect(publish()).toHaveAttribute("aria-disabled", "true");
    expect(publish()).toHaveAttribute("data-disabled");
    expect(publish()).not.toHaveAttribute("disabled");
    expect(publish()).toHaveAccessibleDescription(missing);
    expect(shown()).toBeNull();
    await userEvent.tab();
    await userEvent.tab();
    expect(publish()).toHaveFocus();
    await waitFor(() => expect(shown()).toHaveTextContent(missing));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(shown()).toBeNull());
    expect(publish()).toHaveFocus();
  });

  it("answers a press with the reason, and submits nothing", async () => {
    render(<Post />);
    await userEvent.click(publish());
    await waitFor(() => expect(shown()).toHaveTextContent(missing));
    await userEvent.keyboard("{Enter} ");
    expect(shown()).toHaveTextContent(missing);
    expect(submissions()).toBe("0");
  });

  it("stops the Enter key of a field, which presses the form's button", async () => {
    render(<Post />);
    await userEvent.type(screen.getByLabelText("Title"), "{Enter}");
    expect(submissions()).toBe("0");
    await waitFor(() => expect(shown()).toHaveTextContent(missing));
  });

  it("shows on a tap, and goes away on the next", async () => {
    render(<Post />);
    const user = userEvent.setup();
    await user.pointer({ keys: "[TouchA]", target: publish() });
    await waitFor(() => expect(shown()).toHaveTextContent(missing));
    await user.pointer({ keys: "[TouchA]", target: publish() });
    await waitFor(() => expect(shown()).toBeNull());
    expect(submissions()).toBe("0");
  });

  it("shows again on a click without a pointer, as assistive technology sends, after two taps", async () => {
    render(<Post />);
    const user = userEvent.setup();
    await user.pointer({ keys: "[TouchA]", target: publish() });
    await waitFor(() => expect(shown()).toHaveTextContent(missing));
    await user.pointer({ keys: "[TouchA]", target: publish() });
    await waitFor(() => expect(shown()).toBeNull());
    fireEvent.click(publish());
    await waitFor(() => expect(shown()).toHaveTextContent(missing));
  });

  it("gives the same button back when the reason goes, with its focus", async () => {
    const { rerender } = render(<Post />);
    const button = publish();
    await userEvent.click(button);
    await waitFor(() => expect(shown()).not.toBeNull());
    rerender(<Post title="Release notes" />);
    await waitFor(() => expect(shown()).toBeNull());
    expect(publish()).toBe(button);
    expect(button).toHaveFocus();
    expect(button).not.toHaveAttribute("aria-disabled");
    expect(button).not.toHaveAttribute("data-disabled");
    expect(button).not.toHaveAccessibleDescription();
    await userEvent.click(button);
    expect(submissions()).toBe("1");
    // A reason that returns waits until it is asked for.
    rerender(<Post />);
    expect(button).toHaveAccessibleDescription(missing);
    expect(shown()).toBeNull();
  });

  it("changes the reason in place", async () => {
    const { rerender } = render(
      <DisabledReason reason={missing} open>
        <Button>Publish</Button>
      </DisabledReason>,
    );
    const tooltip = shown();
    rerender(
      <DisabledReason reason="Add a picture first." open>
        <Button>Publish</Button>
      </DisabledReason>,
    );
    expect(shown()).toBe(tooltip);
    expect(tooltip).toHaveTextContent("Add a picture first.");
    expect(publish()).toHaveAccessibleDescription("Add a picture first.");
  });

  it("keeps the button's own look, name and description, and overrules its own disabled", () => {
    render(
      <>
        <p id="hint">Everyone in the team can see it.</p>
        <DisabledReason reason={missing}>
          <Button disabled variant="outline" aria-describedby="hint">
            Publish
          </Button>
        </DisabledReason>
      </>,
    );
    expect(publish()).toHaveAttribute("data-slot", "button");
    expect(publish()).toHaveAttribute("data-variant", "outline");
    expect(publish()).not.toHaveAttribute("disabled");
    expect(publish()).toHaveAttribute("aria-disabled", "true");
    expect(publish()).toHaveAccessibleDescription(`Everyone in the team can see it. ${missing}`);
  });

  it.each([undefined, null, false, ""] as const)(
    "does nothing with %o as its reason",
    async (reason) => {
      const onClick = vi.fn();
      render(
        <DisabledReason reason={reason}>
          <Button onClick={onClick}>Publish</Button>
        </DisabledReason>,
      );
      await userEvent.click(publish());
      expect(onClick).toHaveBeenCalledOnce();
      expect(shown()).toBeNull();
      expect(publish()).not.toHaveAttribute("aria-disabled");
      expect(publish()).not.toHaveAttribute("aria-describedby");
    },
  );

  it.runIf(hasServerComponents)("does so with a button from a server component", async () => {
    const button = await fromServer(<Button disabled>Publish</Button>);
    render(<DisabledReason reason={missing}>{button}</DisabledReason>);
    expect(publish()).not.toHaveAttribute("disabled");
    expect(publish()).toHaveAccessibleDescription(missing);
  });

  it("stops a link", async () => {
    const onClick = vi.fn();
    render(
      <DisabledReason reason="Your plan has no reports.">
        <a href="/reports" onClick={onClick}>
          Reports
        </a>
      </DisabledReason>,
    );
    const link = screen.getByRole("link", { name: "Reports" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    // false: the browser was told not to follow it.
    expect(fireEvent.click(link)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
    await waitFor(() => expect(shown()).toHaveTextContent("Your plan has no reports."));
    // The middle button would open it in a new tab, and is no click.
    const middle = new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 });
    expect(fireEvent(link, middle)).toBe(false);
  });

  it("keeps a menu shut, for a press and for its keys", async () => {
    const menu = (reason?: string) => (
      <Menu>
        <DisabledReason reason={reason}>
          <MenuTrigger render={<Button />}>Export</MenuTrigger>
        </DisabledReason>
        <MenuContent>
          <MenuItem>As CSV</MenuItem>
        </MenuContent>
      </Menu>
    );
    const { rerender } = render(menu("There are no rows yet."));
    const trigger = screen.getByRole("button", { name: "Export" });
    await userEvent.click(trigger);
    await userEvent.keyboard("{Enter}{ArrowDown} ");
    expect(screen.queryByRole("menu")).toBeNull();
    await waitFor(() => expect(shown()).toHaveTextContent("There are no rows yet."));
    rerender(menu());
    await userEvent.click(trigger);
    expect(await screen.findByRole("menu")).toBeInTheDocument();
  });

  it("can be opened from outside, and says when it wants to change", async () => {
    const onOpenChange = vi.fn();
    render(
      <DisabledReason reason={missing} open onOpenChange={onOpenChange}>
        <Button>Publish</Button>
      </DisabledReason>,
    );
    expect(shown()).toHaveTextContent(missing);
    publish().focus();
    await userEvent.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
    expect(shown()).toHaveTextContent(missing);
  });

  it("is described on the server too", () => {
    const html = renderToString(<Post />);
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain(missing);
  });

  it("has no axe violations, closed and open", async () => {
    render(<Post />);
    await expectNoA11yViolations(document.body);
    await userEvent.click(publish());
    await waitFor(() => expect(shown()).not.toBeNull());
    await expectNoA11yViolations(document.body);
  });
});
