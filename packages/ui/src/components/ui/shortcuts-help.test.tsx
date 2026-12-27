import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ShortcutsHelp,
  ShortcutsHelpContent,
  type ShortcutsHelpContentProps,
  type ShortcutsHelpGroup,
  type ShortcutsHelpProps,
  ShortcutsHelpTrigger,
} from "./shortcuts-help.js";

const groups: ShortcutsHelpGroup[] = [
  {
    title: "Everywhere",
    items: [
      { keys: "mod+k", label: "Find a page", description: "Or a person" },
      { keys: ["mod+shift+p", "f1"], label: "Run a command" },
    ],
  },
  { title: "In a list", items: [{ keys: "g then i", label: "Go to the inbox" }] },
];

function Help({
  hotkey,
  open,
  defaultOpen,
  onOpenChange,
  ...props
}: Partial<ShortcutsHelpContentProps> & ShortcutsHelpProps) {
  return (
    <>
      <input aria-label="Note" />
      <ShortcutsHelp {...{ hotkey, open, defaultOpen, onOpenChange }}>
        <ShortcutsHelpTrigger showOnTouch />
        <ShortcutsHelpContent groups={groups} {...props} />
      </ShortcutsHelp>
    </>
  );
}

const dialog = () => screen.queryByRole("dialog", { name: "Keyboard shortcuts" });
const trigger = () => screen.getByRole("button", { name: "Keyboard shortcuts" });
const labels = () => screen.queryAllByRole("term").map((term) => term.textContent);
afterEach(() => vi.restoreAllMocks());

describe("ShortcutsHelp", () => {
  it("opens with the question mark and closes with it again", async () => {
    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(<Help onOpenChange={onOpenChange} />);
    expect(trigger()).toHaveAttribute("aria-keyshortcuts", "?");
    await user.keyboard("?");
    expect(dialog()).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenLastCalledWith(
      true,
      expect.objectContaining({ reason: "hotkey" }),
    );
    await waitFor(() => expect(dialog()).toContainElement(document.activeElement as HTMLElement));
    await user.keyboard("?");
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
  });

  it("closes with it from its empty search field, where it is typed after other letters", async () => {
    const user = userEvent.setup();
    render(<Help search />);
    await user.keyboard("?");
    const field = screen.getByRole("searchbox", { name: "Search shortcuts" });
    await waitFor(() => expect(field).toHaveFocus());
    await user.keyboard("a?");
    expect(field).toHaveValue("a?");
    await user.clear(field);
    await user.keyboard("?");
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
  });

  it("leaves the question mark to a text field", async () => {
    const user = userEvent.setup();
    render(<Help />);
    await user.type(screen.getByRole("textbox", { name: "Note" }), "why?");
    expect(screen.getByRole("textbox", { name: "Note" })).toHaveValue("why?");
    expect(dialog()).not.toBeInTheDocument();
  });

  it("opens with its trigger, and can be held and refused from outside", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Help hotkey={null} />);
    await user.keyboard("?");
    expect(dialog()).not.toBeInTheDocument();
    expect(trigger()).not.toHaveAttribute("aria-keyshortcuts");
    await user.click(trigger());
    expect(dialog()).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    await waitFor(() => expect(trigger()).toHaveFocus());

    rerender(<Help onOpenChange={(_, details) => details.cancel()} />);
    await user.keyboard("?");
    expect(dialog()).not.toBeInTheDocument();
  });

  it("lists each group under its heading, a meaning with its keys", () => {
    render(<Help defaultOpen />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((it) => it.textContent)).toEqual([
      "Everywhere",
      "In a list",
    ]);
    expect(labels()).toEqual(["Find a pageOr a person", "Run a command", "Go to the inbox"]);
    const keys = screen.getAllByRole("definition")[1];
    expect(keys?.querySelector("[data-slot=shortcut-keys-text]")?.textContent).toBe(
      "Control, Shift, P or F1",
    );
  });

  it("shows a search field from twelve shortcuts on", () => {
    const many = (count: number) => [
      {
        title: "Many",
        items: Array.from({ length: count }, (_, i) => ({ keys: `f${i + 1}`, label: `Do ${i}` })),
      },
    ];
    const { unmount } = render(<Help defaultOpen groups={many(11)} />);
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    unmount();
    render(<Help defaultOpen groups={many(12)} />);
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
  });

  it.each([
    ["inbox", ["Go to the inbox"]],
    ["person", ["Find a pageOr a person"]],
    ["ctrl k", ["Find a pageOr a person"]],
    ["Ctrl+K", ["Find a pageOr a person"]],
    ["⌘k", ["Find a pageOr a person"]],
    ["command shift", ["Run a command"]],
    ["shift p", ["Run a command"]],
    ["ctrl", ["Find a pageOr a person", "Run a command"]],
    ["g then i", ["Go to the inbox"]],
    ["zzz", []],
  ])("finds %s", async (query, expected) => {
    const user = userEvent.setup();
    render(<Help defaultOpen search />);
    await user.type(screen.getByRole("searchbox"), query);
    expect(labels()).toEqual(expected);
    if (expected.length === 0) expect(dialog()).toHaveTextContent("No shortcut matches “zzz”.");
  });

  it("begins a new search with each opening", async () => {
    const user = userEvent.setup();
    render(<Help search />);
    await user.click(trigger());
    await user.type(screen.getByRole("searchbox"), "inbox");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(dialog()).not.toBeInTheDocument());
    await user.click(trigger());
    expect(screen.getByRole("searchbox")).toHaveValue("");
    expect(labels()).toHaveLength(3);
  });

  it("has a place for a switch at its foot, and warns of an empty list", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(
      <Help defaultOpen footer={<button type="button">Letters</button>} />,
    );
    expect(within(dialog() as HTMLElement).getByRole("button", { name: "Letters" })).toBeVisible();
    expect(warn).not.toHaveBeenCalled();
    unmount();
    render(<Help defaultOpen groups={[]} />);
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("has no accessibility problems", async () => {
    render(<Help defaultOpen search />);
    await expectNoA11yViolations(document.body);
  });
});
