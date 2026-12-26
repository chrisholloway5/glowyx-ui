import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { BoldIcon, ItalicIcon, LinkIcon } from "lucide-react";
import { createRef, forwardRef, type ReactNode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "./menu.js";
import {
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
  ToolbarInput,
  ToolbarLink,
  type ToolbarProps,
  ToolbarSeparator,
  ToolbarSpacer,
  ToolbarToggle,
  ToolbarToggleGroup,
} from "./toolbar.js";

const Text = forwardRef<HTMLDivElement, Partial<ToolbarProps>>(function Text(props, ref) {
  return (
    <Toolbar ref={ref} label="Text" {...props}>
      <ToolbarToggle tooltip="Bold" shortcut="mod+b">
        <BoldIcon />
      </ToolbarToggle>
      <ToolbarToggle tooltip="Italic">
        <ItalicIcon />
      </ToolbarToggle>
      <ToolbarSeparator />
      <ToolbarButton tooltip="Link" shortcut="mod+k">
        <LinkIcon />
      </ToolbarButton>
      <ToolbarButton>Clear</ToolbarButton>
    </Toolbar>
  );
});

const button = (name: string) => screen.getByRole("button", { name });
const stops = () =>
  [...document.querySelectorAll('[data-toolbar-item][tabindex="0"]')].map(
    (tool) => tool.getAttribute("aria-label") ?? tool.textContent,
  );

describe("Toolbar", () => {
  it("has a role, a name and an orientation", () => {
    const ref = createRef<HTMLDivElement>();
    render(<Text ref={ref} className="mine" id="text" />);
    const toolbar = screen.getByRole("toolbar", { name: "Text" });
    expect(toolbar).toHaveAttribute("aria-orientation", "horizontal");
    expect(toolbar).toBe(ref.current);
    expect(toolbar).toHaveClass("mine");
    expect(toolbar).toHaveAttribute("id", "text");
  });

  it("takes the same kind of ref on every tool", () => {
    const refs = [createRef<HTMLElement>(), createRef<HTMLElement>(), createRef<HTMLElement>()];
    render(
      <Toolbar label="Text">
        <ToolbarButton ref={refs[0]}>Undo</ToolbarButton>
        <ToolbarToggle ref={refs[1]}>Bold</ToolbarToggle>
        <ToolbarLink ref={refs[2]} href="#help">
          Help
        </ToolbarLink>
      </Toolbar>,
    );
    expect(refs.map((ref) => ref.current?.textContent)).toEqual(["Undo", "Bold", "Help"]);
  });

  it("is one Tab stop, which returns to the tool used last", async () => {
    render(
      <>
        <Text />
        <input aria-label="after" />
      </>,
    );
    await userEvent.tab();
    expect(button("Bold")).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(button("Link")).toHaveFocus();
    expect(stops()).toEqual(["Link"]);
    await userEvent.tab();
    expect(screen.getByLabelText("after")).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(button("Link")).toHaveFocus();
  });

  it("goes round at the end, unless loopFocus says no", async () => {
    const { rerender } = render(<Text />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowLeft}");
    expect(button("Clear")).toHaveFocus();
    rerender(<Text loopFocus={false} />);
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Clear")).toHaveFocus();
  });

  it("goes to the first and the last tool with Home and End", async () => {
    render(<Text />);
    await userEvent.tab();
    await userEvent.keyboard("{End}");
    expect(button("Clear")).toHaveFocus();
    expect(stops()).toEqual(["Clear"]);
    await userEvent.keyboard("{Home}");
    expect(button("Bold")).toHaveFocus();
  });

  it("moves with the up and down arrows when it stands upright", async () => {
    render(<Text orientation="vertical" />);
    expect(screen.getByRole("toolbar")).toHaveAttribute("aria-orientation", "vertical");
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Bold")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(button("Italic")).toHaveFocus();
  });

  it("takes the focus away from the text only without keepSelection", () => {
    const { rerender } = render(<Text />);
    // fireEvent says whether the browser goes on with what the press does.
    expect(fireEvent.mouseDown(button("Bold"))).toBe(true);
    rerender(<Text keepSelection />);
    expect(fireEvent.mouseDown(button("Bold"))).toBe(false);
    rerender(
      <Toolbar label="Text" keepSelection>
        <ToolbarInput label="Find" />
      </Toolbar>,
    );
    expect(fireEvent.mouseDown(screen.getByLabelText("Find"))).toBe(true);
  });

  it("lets tools out of use be reached and read, and do nothing", async () => {
    const onClick = vi.fn();
    const onPressedChange = vi.fn();
    render(
      <Toolbar label="Text" disabled>
        <ToolbarToggle tooltip="Bold" onPressedChange={onPressedChange}>
          <BoldIcon />
        </ToolbarToggle>
        <ToolbarGroup label="More">
          <ToolbarButton onClick={onClick}>Clear</ToolbarButton>
        </ToolbarGroup>
      </Toolbar>,
    );
    await userEvent.tab();
    expect(button("Bold")).toHaveFocus();
    expect(button("Bold")).toHaveAttribute("aria-disabled", "true");
    await userEvent.keyboard("{Enter}{ArrowRight}");
    expect(button("Clear")).toHaveFocus();
    await userEvent.keyboard(" ");
    await userEvent.click(button("Clear"));
    expect(onClick).not.toHaveBeenCalled();
    expect(onPressedChange).not.toHaveBeenCalled();
  });

  it("passes a tool by that is out of use and not focusable then", async () => {
    render(
      <Toolbar label="Text">
        <ToolbarButton>One</ToolbarButton>
        <ToolbarButton disabled focusableWhenDisabled={false}>
          Two
        </ToolbarButton>
        <ToolbarButton>Three</ToolbarButton>
      </Toolbar>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Three")).toHaveFocus();
  });
});

describe("ToolbarButton", () => {
  it("has the tooltip as its name with an icon, and as a description with words", () => {
    render(
      <Toolbar label="Text">
        <ToolbarButton tooltip="Link" shortcut="mod+k">
          <LinkIcon />
        </ToolbarButton>
        <ToolbarButton tooltip="Removes all styles">Clear</ToolbarButton>
        <ToolbarButton tooltip="Link" aria-label="Insert a link">
          <LinkIcon />
        </ToolbarButton>
      </Toolbar>,
    );
    expect(button("Link")).not.toHaveAccessibleDescription();
    expect(button("Link")).toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K");
    expect(button("Clear")).toHaveAccessibleDescription("Removes all styles");
    expect(button("Insert a link")).toHaveAccessibleDescription("Link");
  });

  it("shows its tooltip with the keys", async () => {
    render(<Text />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    const tooltip = await waitFor(() => {
      const found = document.querySelector("[data-slot=tooltip-content]");
      expect(found).toHaveTextContent("Link");
      return found;
    });
    expect(tooltip).toHaveTextContent(/Ctrl K|⌘K/);
  });

  it("opens a menu, and has no tooltip over it", async () => {
    render(
      <Toolbar label="Text">
        <Menu>
          <ToolbarButton tooltip="Insert a thing" render={<MenuTrigger />}>
            Insert
          </ToolbarButton>
          <MenuContent>
            <MenuItem>Table</MenuItem>
          </MenuContent>
        </Menu>
        <ToolbarButton>Clear</ToolbarButton>
      </Toolbar>,
    );
    await userEvent.tab();
    expect(button("Insert")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("menuitem", { name: "Table" })).toBeInTheDocument();
    await waitFor(() =>
      expect(document.querySelector("[data-slot=tooltip-content]")).not.toBeInTheDocument(),
    );
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(button("Insert")).toHaveFocus());
    await userEvent.keyboard("{ArrowRight}");
    expect(button("Clear")).toHaveFocus();
  });
});

describe("ToolbarToggle", () => {
  it("says whether it is pressed, alone and with an owner", async () => {
    const onPressedChange = vi.fn();
    const { rerender } = render(
      <Toolbar label="Text">
        <ToolbarToggle defaultPressed onPressedChange={onPressedChange}>
          Bold
        </ToolbarToggle>
      </Toolbar>,
    );
    expect(button("Bold")).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(button("Bold"));
    expect(button("Bold")).toHaveAttribute("aria-pressed", "false");
    expect(onPressedChange).toHaveBeenLastCalledWith(false);
    rerender(
      <Toolbar key="owned" label="Text">
        <ToolbarToggle pressed={false} onPressedChange={onPressedChange}>
          Bold
        </ToolbarToggle>
      </Toolbar>,
    );
    await userEvent.click(button("Bold"));
    expect(onPressedChange).toHaveBeenLastCalledWith(true);
    expect(button("Bold")).toHaveAttribute("aria-pressed", "false");
  });

  it("lets the click handler of the app refuse", async () => {
    render(
      <Toolbar label="Text">
        <ToolbarToggle onClick={(event) => event.preventDefault()}>Bold</ToolbarToggle>
      </Toolbar>,
    );
    await userEvent.click(button("Bold"));
    expect(button("Bold")).toHaveAttribute("aria-pressed", "false");
  });
});

describe("ToolbarToggleGroup", () => {
  const pressed = () =>
    screen.getAllByRole("button", { pressed: true }).map((tool) => tool.textContent);

  it("presses one at a time, or several", async () => {
    const onValueChange = vi.fn();
    const tools = ["left", "center", "right"].map((value) => (
      <ToolbarToggle key={value} value={value}>
        {value}
      </ToolbarToggle>
    ));
    const { rerender } = render(
      <Toolbar label="Text">
        <ToolbarToggleGroup label="Alignment" defaultValue={["left"]} onValueChange={onValueChange}>
          {tools}
        </ToolbarToggleGroup>
      </Toolbar>,
    );
    expect(screen.getByRole("group", { name: "Alignment" })).toBeInTheDocument();
    await userEvent.click(button("right"));
    expect(pressed()).toEqual(["right"]);
    expect(onValueChange).toHaveBeenLastCalledWith(["right"]);
    await userEvent.click(button("right"));
    expect(onValueChange).toHaveBeenLastCalledWith([]);
    rerender(
      <Toolbar key="several" label="Text">
        <ToolbarToggleGroup label="Styles" multiple defaultValue={["left"]}>
          {tools}
        </ToolbarToggleGroup>
      </Toolbar>,
    );
    await userEvent.click(button("right"));
    expect(pressed()).toEqual(["left", "right"]);
    await userEvent.click(button("left"));
    expect(pressed()).toEqual(["right"]);
  });
});

describe("ToolbarInput", () => {
  it("keeps the arrow keys until the caret stands at an end", async () => {
    render(
      <Toolbar label="Table">
        <ToolbarButton>Export</ToolbarButton>
        <ToolbarInput label="Filter" defaultValue="ab" />
      </Toolbar>,
    );
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Filter" });
    expect(input).toHaveFocus();
    input.setSelectionRange(1, 1);
    await userEvent.keyboard("{ArrowLeft}");
    expect(input).toHaveFocus();
    input.setSelectionRange(2, 2);
    await userEvent.keyboard("{Home}");
    expect(input).toHaveFocus();
    input.setSelectionRange(0, 0);
    await userEvent.keyboard("{ArrowLeft}");
    expect(button("Export")).toHaveFocus();
  });
});

/** jsdom lays nothing out: a tool is 40px wide, a line 10px, and the row as wide as `room`. */
function stubWidths(room: number) {
  const real = window.getComputedStyle.bind(window);
  const width = (element: Element): string => {
    const { slot } = (element as HTMLElement).dataset;
    if (slot === "toolbar-row") return `${room}px`;
    if (slot === "toolbar-more-box") return "40px";
    if (slot !== "toolbar-place") return "";
    if (element.querySelector("[data-slot=toolbar-separator]")) return "10px";
    return `${40 * Math.max(1, element.querySelectorAll("[data-toolbar-item]").length)}px`;
  };
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = real(element, pseudo);
    const own = width(element);
    return own
      ? new Proxy(style, { get: (of, name) => (name === "width" ? own : read(of, name)) })
      : style;
  });
}
const read = (style: CSSStyleDeclaration, name: string | symbol) => {
  const value = Reflect.get(style, name);
  return typeof value === "function" ? value.bind(style) : value;
};

describe("a toolbar with a menu", () => {
  afterEach(() => vi.restoreAllMocks());

  const inRow = () =>
    [
      ...document.querySelectorAll("[data-slot=toolbar-place]:not([inert]) [data-toolbar-item]"),
    ].map((tool) => tool.getAttribute("aria-label") ?? tool.textContent);
  const openMore = async () => {
    await userEvent.click(button("More tools"));
    return screen.findByRole("menu");
  };
  const lines = () =>
    [...document.querySelectorAll("[data-slot=toolbar-place]:not([inert]):not(.invisible)")].filter(
      (place) => place.querySelector("[data-slot=toolbar-separator]"),
    ).length;

  it("has none while all fits", () => {
    stubWidths(400);
    render(<Text overflow="menu" />);
    expect(inRow()).toEqual(["Bold", "Italic", "Link", "Clear"]);
    expect(screen.queryByRole("button", { name: "More tools" })).not.toBeInTheDocument();
    expect(lines()).toBe(1);
  });

  it("moves the last tools into it with their words, and the line before them away", async () => {
    stubWidths(130);
    const onClick = vi.fn();
    render(
      <Toolbar label="Text" overflow="menu">
        <ToolbarToggle tooltip="Bold">
          <BoldIcon />
        </ToolbarToggle>
        <ToolbarToggle tooltip="Italic">
          <ItalicIcon />
        </ToolbarToggle>
        <ToolbarSeparator />
        <ToolbarButton tooltip="Link" shortcut="mod+k" onClick={onClick}>
          <LinkIcon />
        </ToolbarButton>
        <ToolbarButton disabled>Clear</ToolbarButton>
      </Toolbar>,
    );
    expect(inRow()).toEqual(["Bold", "Italic"]);
    expect(lines()).toBe(0);
    const menu = await openMore();
    expect(within(menu).queryByRole("separator")).not.toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Clear" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    await userEvent.click(within(menu).getByRole("menuitem", { name: /^Link/ }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("shows and changes the state of a toggle there", async () => {
    stubWidths(90);
    const onPressedChange = vi.fn();
    render(
      <Toolbar label="Text" overflow="menu">
        <ToolbarButton>Clear</ToolbarButton>
        <ToolbarToggle defaultPressed>Italic</ToolbarToggle>
        <ToolbarToggle onPressedChange={onPressedChange}>Bold</ToolbarToggle>
      </Toolbar>,
    );
    const menu = await openMore();
    const bold = within(menu).getByRole("menuitemcheckbox", { name: "Bold" });
    expect(within(menu).getByRole("menuitemcheckbox", { name: "Italic" })).toBeChecked();
    expect(bold).not.toBeChecked();
    await userEvent.click(bold);
    expect(onPressedChange).toHaveBeenCalledWith(true);
    // It stays open, as people often change several.
    await waitFor(() => expect(bold).toBeChecked());
  });

  it("keeps a group together under its name", async () => {
    stubWidths(130);
    render(
      <Toolbar label="Text" overflow="menu">
        <ToolbarButton>Undo</ToolbarButton>
        <ToolbarToggleGroup label="Alignment" defaultValue={["left"]}>
          <ToolbarToggle value="left">Left</ToolbarToggle>
          <ToolbarToggle value="right">Right</ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSeparator />
        <ToolbarButton>Clear</ToolbarButton>
      </Toolbar>,
    );
    expect(inRow()).toEqual(["Undo"]);
    const menu = await openMore();
    const group = within(menu).getByRole("group", { name: "Alignment" });
    await userEvent.click(within(group).getByRole("menuitemcheckbox", { name: "Right" }));
    await waitFor(() =>
      expect(within(group).getByRole("menuitemcheckbox", { name: "Right" })).toBeChecked(),
    );
    expect(within(group).getByRole("menuitemcheckbox", { name: "Left" })).not.toBeChecked();
    expect(within(menu).getAllByRole("separator")).toHaveLength(1);
  });

  it("lets the tools with the lowest priority go first, also in a component of the app", () => {
    stubWidths(130);
    render(
      <Toolbar label="Text" overflow="menu">
        <ToolbarButton>One</ToolbarButton>
        <LowTool />
        <ToolbarButton priority={2}>Three</ToolbarButton>
        <ToolbarButton priority={1}>Four</ToolbarButton>
      </Toolbar>,
    );
    expect(inRow()).toEqual(["Three", "Four"]);
    // The first one had the Tab stop, and has left.
    expect(stops()).toEqual(["Three"]);
  });

  it("keeps the tool with the Tab stop, one with a popup and a field", async () => {
    stubWidths(170);
    render(
      <Toolbar label="Text" overflow="menu">
        <ToolbarButton>One</ToolbarButton>
        <ToolbarButton>Two</ToolbarButton>
        <ToolbarButton>Three</ToolbarButton>
        <Menu>
          <ToolbarButton render={<MenuTrigger />}>Insert</ToolbarButton>
          <MenuContent>
            <MenuItem>Table</MenuItem>
          </MenuContent>
        </Menu>
        <ToolbarInput label="Find" />
      </Toolbar>,
    );
    expect(inRow()).toEqual(["One", "Insert", "Find"]);
    expect(stops()).toEqual(["One"]);
  });

  it("draws in the menu what menuItem says", async () => {
    stubWidths(90);
    render(
      <Toolbar label="Text" overflow="menu">
        <ToolbarButton>One</ToolbarButton>
        <Menu>
          <ToolbarButton menuItem={<MenuItem>Insert a table</MenuItem>} render={<MenuTrigger />}>
            Insert
          </ToolbarButton>
          <MenuContent>
            <MenuItem>Table</MenuItem>
          </MenuContent>
        </Menu>
        <ToolbarLink href="#help">Help</ToolbarLink>
      </Toolbar>,
    );
    const menu = await openMore();
    expect(within(menu).getByRole("menuitem", { name: "Insert a table" })).toBeInTheDocument();
    expect(within(menu).getByRole("menuitem", { name: "Help" })).toHaveAttribute(
      "href",
      expect.stringMatching(/#help$/),
    );
  });

  it("gives the focus back to the text with keepSelection", async () => {
    stubWidths(90);
    render(
      <>
        <textarea aria-label="Note" />
        <Text overflow="menu" keepSelection />
      </>,
    );
    screen.getByLabelText("Note").focus();
    const menu = await openMore();
    await userEvent.click(within(menu).getByRole("menuitem", { name: "Clear" }));
    await waitFor(() => expect(screen.getByLabelText("Note")).toHaveFocus());
  });

  it("opens in a toolbar out of use too, so that people can read what there is", async () => {
    stubWidths(130);
    render(<Text overflow="menu" disabled />);
    const menu = await openMore();
    for (const name of [/^Link/, "Clear"]) {
      expect(within(menu).getByRole("menuitem", { name })).toHaveAttribute("aria-disabled", "true");
    }
  });

  it("follows tools that come and go", () => {
    stubWidths(130);
    const { rerender } = render(<Few names={["One", "Two", "Three", "Four"]} />);
    expect(inRow()).toEqual(["One", "Two"]);
    rerender(<Few names={["One", "Two", "Three"]} />);
    expect(inRow()).toEqual(["One", "Two", "Three"]);
  });

  it("keeps the tool with the focus in a crowded row when others come before it", async () => {
    stubWidths(130);
    const { rerender } = render(<Few names={["One", "Two", "Three", "Four"]} />);
    await userEvent.tab();
    await userEvent.keyboard("{ArrowRight}");
    const two = button("Two");
    expect(two).toHaveFocus();
    rerender(<Few names={["Zero", "Half", "One", "Two", "Three", "Four"]} />);
    // The Tab stop is told about a moment later.
    await Promise.resolve();
    expect(two).toHaveFocus();
    expect(inRow()).toContain("Two");
    expect(stops()).toEqual(["Two"]);
  });

  it("keeps the tool with the Tab stop in the row when all tools are other ones", async () => {
    stubWidths(130);
    const { rerender } = render(<Few names={["One", "Two", "Three", "Four"]} />);
    await userEvent.tab();
    await userEvent.keyboard("{End}{ArrowLeft}");
    expect(stops()).toEqual(["Two"]);
    rerender(<Few names={["Five", "Six", "Seven", "Eight"]} />);
    await waitFor(() => expect(stops()).toHaveLength(1));
    expect(inRow()).toContain(stops()[0]);
  });

  it("leaves the other tools as they are when one before them comes or goes", async () => {
    stubWidths(400);
    const styles = (
      <>
        <ToolbarToggle>Bold</ToolbarToggle>
        <ToolbarToggle>Italic</ToolbarToggle>
      </>
    );
    const tools = (isChanged: boolean) => (
      <Toolbar label="Text" overflow="menu">
        {isChanged && <ToolbarButton>Save</ToolbarButton>}
        {styles}
        <ToolbarButton>Clear</ToolbarButton>
      </Toolbar>
    );
    const { rerender } = render(tools(false));
    await userEvent.click(button("Italic"));
    const bold = button("Bold");
    bold.focus();
    rerender(tools(true));
    expect(inRow()).toEqual(["Save", "Bold", "Italic", "Clear"]);
    expect(button("Italic")).toHaveAttribute("aria-pressed", "true");
    expect(bold).toHaveFocus();
    rerender(tools(false));
    expect(button("Italic")).toHaveAttribute("aria-pressed", "true");
    expect(bold).toHaveFocus();
  });
});

function LowTool() {
  const [count] = useState(-1);
  return <ToolbarButton priority={count}>Two</ToolbarButton>;
}
function Few({ names }: { names: string[] }): ReactNode {
  return (
    <Toolbar label="Text" overflow="menu">
      {names.map((name) => (
        <ToolbarButton key={name}>{name}</ToolbarButton>
      ))}
    </Toolbar>
  );
}

it("has no accessibility faults", async () => {
  const { container } = render(
    <>
      <Text />
      <Toolbar label="Table" orientation="vertical" variant="framed">
        <ToolbarToggleGroup label="View" defaultValue={["list"]}>
          <ToolbarToggle value="list">List</ToolbarToggle>
          <ToolbarToggle value="board">Board</ToolbarToggle>
        </ToolbarToggleGroup>
        <ToolbarSpacer />
        <ToolbarLink href="#help">Help</ToolbarLink>
        <ToolbarInput label="Filter" />
      </Toolbar>
    </>,
  );
  await expectNoA11yViolations(container);
});

describe("on a server", () => {
  it("draws all tools, whatever happens to them later", () => {
    for (const overflow of ["wrap", "scroll", "menu"] as const) {
      const html = renderToString(
        <Toolbar label="Text" overflow={overflow}>
          <ToolbarButton>One</ToolbarButton>
          <ToolbarSpacer />
          <ToolbarLink href="/help">Help</ToolbarLink>
        </Toolbar>,
      );
      expect(html).toContain("One");
      expect(html).toContain("Help");
      expect(html).not.toContain("toolbar-more");
    }
  });
});
