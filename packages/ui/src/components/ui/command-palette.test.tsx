import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Command, CommandInput, CommandItem, CommandList } from "./command.js";
import {
  CommandPalette,
  CommandPaletteContent,
  type CommandPaletteContentProps,
  CommandPalettePage,
  type CommandPaletteProps,
  CommandPaletteTrigger,
} from "./command-palette.js";
import { Dialog, DialogContent, DialogTitle } from "./dialog.js";

interface Entry {
  label: string;
  page?: string;
}
const items: Entry[] = [
  { label: "Home" },
  { label: "Settings" },
  { label: "Change theme…", page: "theme" },
];
const themes: Entry[] = [{ label: "Light" }, { label: "More themes…", page: "more" }];

function Held() {
  const [query, setQuery] = useState("");
  return (
    <>
      <Palette content={{ query, onQueryChange: setQuery }} />
      <output>{query}</output>
    </>
  );
}

function Palette({
  content,
  onTheme,
  ...props
}: CommandPaletteProps & {
  content?: Partial<Omit<CommandPaletteContentProps<Entry>, "items">>;
  onTheme?: (item: Entry) => void;
}) {
  return (
    <>
      <input aria-label="Note" />
      <CommandPalette {...props}>
        <CommandPaletteTrigger />
        <CommandPaletteContent
          items={items}
          itemToPage={(item) => item.page}
          pages={
            <>
              <CommandPalettePage
                value="theme"
                title="Theme"
                items={themes}
                itemToPage={(item) => item.page}
                onItemClick={onTheme}
              />
              <CommandPalettePage value="more" title="More themes" items={[{ label: "Sea" }]} />
            </>
          }
          {...content}
        />
      </CommandPalette>
    </>
  );
}

const dialog = () => screen.queryByRole("dialog", { name: "Search and commands" });
const trigger = () => screen.getByRole("button", { name: "Search" });
const field = (name = "Search and commands") => screen.getByRole("combobox", { name });
const options = () => screen.queryAllByRole("option").map((option) => option.textContent?.trim());
const isClosed = () => waitFor(() => expect(dialog()).not.toBeInTheDocument());

afterEach(() => vi.restoreAllMocks());

describe("CommandPalette", () => {
  it("opens with its keys from inside a field, and closes with them again", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<Palette onOpenChange={onOpenChange} />);
    const note = screen.getByRole("textbox", { name: "Note" });
    await user.click(note);
    await user.keyboard("{Control>}k{/Control}");
    expect(dialog()).toBeInTheDocument();
    await waitFor(() => expect(field()).toHaveFocus());
    expect(options()).toEqual(["Home", "Settings", "Change theme…"]);
    await user.keyboard("{Control>}k{/Control}");
    await isClosed();
    await waitFor(() => expect(note).toHaveFocus());
    expect(onOpenChange.mock.calls.map(([open, { reason }]) => [open, reason])).toEqual([
      [true, "hotkey"],
      [false, "hotkey"],
    ]);
  });

  it("stays shut while another modal dialog is open", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Dialog defaultOpen>
          <DialogContent>
            <DialogTitle>Other</DialogTitle>
          </DialogContent>
        </Dialog>
        <Palette />
      </>,
    );
    await user.keyboard("{Control>}k{/Control}");
    expect(dialog()).not.toBeInTheDocument();
  });

  it("closes when something is chosen, and is empty at the next opening", async () => {
    const onItemClick = vi.fn();
    const user = userEvent.setup();
    render(<Palette content={{ onItemClick }} />);
    await user.click(trigger());
    await user.type(field(), "sett{Enter}");
    expect(onItemClick).toHaveBeenCalledWith(items[1], expect.anything());
    await isClosed();
    await waitFor(() => expect(trigger()).toHaveFocus());
    await user.click(trigger());
    expect(field()).toHaveValue("");
  });

  it("empties a query that the caller holds, too, but not before it has closed", async () => {
    const user = userEvent.setup();
    render(<Held />);
    await user.click(trigger());
    await user.type(field(), "home");
    expect(screen.getByText("home", { selector: "output" })).toBeInTheDocument();
    await user.keyboard("{Enter}");
    await isClosed();
    expect(screen.queryByText("home", { selector: "output" })).not.toBeInTheDocument();
  });

  it("stays open where keepOpen says so, and for a link into a new tab", async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <Palette defaultOpen content={{ keepOpen: (item) => item.label === "Home" }} />,
    );
    await user.click(screen.getByRole("option", { name: "Home" }));
    expect(dialog()).toBeInTheDocument();
    const children = (
      <>
        <CommandInput />
        <CommandList<Entry>>{() => <CommandItem render={<a href="#home" />} />}</CommandList>
      </>
    );
    rerender(<Palette defaultOpen content={{ children }} />);
    const link = screen.getAllByRole("option")[0] as HTMLElement;
    await user.keyboard("{Control>}");
    await user.click(link);
    await user.keyboard("{/Control}");
    expect(dialog()).toBeInTheDocument();
    await user.click(link);
    await isClosed();
  });

  it("goes to a page and back, by Backspace in the empty field and by the button", async () => {
    const onPageChange = vi.fn();
    const onTheme = vi.fn();
    const user = userEvent.setup();
    render(<Palette defaultOpen onPageChange={onPageChange} onTheme={onTheme} />);
    await user.type(field(), "theme{Enter}");
    expect(field("Theme")).toHaveFocus();
    expect(field("Theme")).toHaveValue("");
    expect(options()).toEqual(["Light", "More themes…"]);
    // With text in it Backspace only deletes.
    await user.keyboard("l{Backspace}");
    expect(options()).toHaveLength(2);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(field("More themes")).toHaveFocus();
    await user.keyboard("{Backspace}");
    expect(field("Theme")).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(field()).toHaveFocus();
    expect(field()).toHaveValue("");
    expect(onPageChange.mock.calls).toEqual([["theme"], ["more"], ["theme"], [null]]);

    // Escape closes all of it, and the next opening begins with the first list.
    await user.keyboard("theme{Enter}{Escape}");
    await isClosed();
    await user.click(trigger());
    expect(field()).toBeInTheDocument();
  });

  it("can be held and refused from outside, and have no keys", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Palette open page="theme" />);
    expect(field("Theme")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(dialog()).toBeInTheDocument();
    rerender(<Palette open={false} page="theme" />);
    await isClosed();
    rerender(<Palette key="other" hotkey={null} />);
    await user.keyboard("{Control>}k{/Control}");
    expect(dialog()).not.toBeInTheDocument();
    rerender(<Palette key="last" onOpenChange={(_, details) => details.cancel()} />);
    await user.click(trigger());
    expect(dialog()).not.toBeInTheDocument();
  });

  it("draws nothing of the list until it is opened", () => {
    const draw = vi.fn(() => <CommandItem />);
    render(<Palette content={{ children: <CommandList>{draw}</CommandList> }} />);
    expect(draw).not.toHaveBeenCalled();
  });

  it("has a button for people without a keyboard to close it", async () => {
    const user = userEvent.setup();
    render(<Palette defaultOpen content={{ closeLabel: "Shut" }} />);
    await user.click(screen.getByRole("button", { name: "Shut" }));
    await isClosed();
  });

  it("names its triggers, with the keys for screen readers", () => {
    render(
      <CommandPalette hotkey={["mod+k", "/"]}>
        <CommandPaletteTrigger variant="icon" label="Find" />
        <CommandPaletteTrigger variant="button">Find a page</CommandPaletteTrigger>
      </CommandPalette>,
    );
    const icon = screen.getByRole("button", { name: "Find" });
    expect(icon).toHaveAttribute("aria-haspopup", "dialog");
    expect(icon).toHaveAttribute("aria-keyshortcuts", "Meta+K Control+K /");
    expect(screen.getByRole("button", { name: "Find a page" })).toBeInTheDocument();
  });

  it("has the keys of both systems in it from the server on, and shows the right ones", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(navigator, "platform", "get").mockReturnValue("MacIntel");
    const box = document.createElement("div");
    const app = (
      <CommandPalette>
        <CommandPaletteTrigger />
      </CommandPalette>
    );
    box.innerHTML = renderToString(app);
    const keys = () =>
      [...box.querySelectorAll("[data-slot=command-palette-trigger-system]")].map((it) => [
        it.textContent,
        !it.classList.contains("invisible"),
      ]);
    expect(keys().map(([, shown]) => shown)).toEqual([false, false]);
    const root = await act(async () => hydrateRoot(box, app));
    expect(keys()).toEqual([
      ["CtrlK", false],
      ["⌘K", true],
    ]);
    expect(error).not.toHaveBeenCalled();
    act(() => root.unmount());
  });

  it("passes on its ref and classes, and what is Command's to Command", async () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <CommandPalette defaultOpen>
        <CommandPaletteContent
          ref={ref}
          className="mt-2"
          items={["One"]}
          loading
          id="list"
          title="Numbers"
        />
      </CommandPalette>,
    );
    expect(ref.current).toHaveClass("mt-2");
    expect(ref.current).toHaveAttribute("role", "dialog");
    expect(document.getElementById("list")).toHaveAttribute("data-slot", "command");
    await expectNoA11yViolations(document.body);
  });

  it("throws for a part outside of it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <Command items={[]}>
          <CommandPalettePage value="a" title="A" items={[]} />
        </Command>,
      ),
    ).toThrow("inside a <CommandPalette>");
  });
});
