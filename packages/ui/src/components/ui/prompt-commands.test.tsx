import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  PromptCommands,
  PromptCommandsEmpty,
  PromptCommandsGroup,
  PromptCommandsItem,
  type PromptCommandsProps,
  usePromptCommands,
} from "./prompt-commands.js";
import {
  PromptInput,
  type PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "./prompt-input.js";

const commands = [
  { label: "summarise", description: "Shorten the text above", keywords: ["shorter"] },
  { label: "translate", shortcut: "mod+k" },
  { label: "archive", disabled: true },
  { label: "title" },
];
type Command = (typeof commands)[number];

function Open({ trigger }: { trigger: string }) {
  const { openList } = usePromptCommands();
  return (
    <button type="button" onClick={() => openList(trigger)}>
      Open
    </button>
  );
}

function Prompt({
  prompt,
  items = commands,
  ...props
}: Partial<PromptCommandsProps<Command>> & { prompt?: PromptInputProps }) {
  return (
    <PromptInput {...prompt}>
      {/* Either form will do, which only a written-out prop has a type for. */}
      <PromptCommands trigger="/" items={items as readonly Command[]} {...props} />
      <PromptInputTextarea />
      <PromptInputToolbar>
        <Open trigger={props.trigger ?? "/"} />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const list = () => screen.queryByRole("listbox", { name: "Suggestions" });
const options = () => screen.queryAllByRole("option").map((each) => each.id && nameOf(each));
const nameOf = (each: Element) =>
  each.querySelector("[data-slot=prompt-commands-item-name]")?.textContent;
const highlighted = () => {
  const id = box().getAttribute("aria-activedescendant");
  const row = id ? document.getElementById(id) : null;
  return row?.getAttribute("aria-selected") === "true" ? nameOf(row) : null;
};
const type = (text: string) => userEvent.type(box(), text);

describe("when it opens", () => {
  it("shows all behind the sign, then those that fit, and the focus stays", async () => {
    const onQueryChange = vi.fn();
    render(<Prompt onQueryChange={onQueryChange} />);
    expect(list()).toBeNull();
    await type("/");
    expect(options()).toEqual(["summarise", "translate", "archive", "title"]);
    await type("t");
    expect(options().slice(0, 2)).toEqual(["translate", "title"]);
    await type("i");
    expect(options()).toEqual(["title"]);
    expect(document.activeElement).toBe(box());
    expect(onQueryChange.mock.calls).toEqual([[""], ["t"], ["ti"]]);
    await type(" ");
    await waitFor(() => expect(list()).toBeNull());
  });

  it("finds an item by its keywords, and cuts the list at the limit", async () => {
    render(<Prompt limit={2} />);
    await type("/");
    expect(options()).toEqual(["summarise", "translate"]);
    await type("shorter");
    expect(options()).toEqual(["summarise"]);
  });

  it("takes a slash only at the start, and an @ only where a word begins", async () => {
    const { unmount } = render(<Prompt />);
    await type("and/");
    expect(list()).toBeNull();
    await type(" /");
    expect(list()).toBeNull();
    unmount();

    render(<Prompt trigger="@" />);
    await type("user@example.org");
    expect(list()).toBeNull();
    for (const before of ["ask ", "(", "请问"]) {
      fireEvent.change(box(), { target: { value: "" } });
      await type(`${before}@`);
      expect(list(), before).toBeTruthy();
    }
  });

  it("looks at the word before the caret, wherever that goes", async () => {
    render(<Prompt trigger="@" prompt={{ defaultValue: "ask @ti about it" }} />);
    box().focus();
    box().setSelectionRange(7, 7);
    fireEvent.click(box());
    expect(options()).toEqual(["title"]);
    box().setSelectionRange(10, 10);
    fireEvent.keyUp(box(), { key: "ArrowRight" });
    await waitFor(() => expect(list()).toBeNull());
  });

  it("waits while a word is composed, and doesn't choose with its Enter", async () => {
    const onItemClick = vi.fn();
    render(<Prompt onItemClick={onItemClick} />);
    box().focus();
    fireEvent.compositionStart(box());
    fireEvent.change(box(), { target: { value: "/" } });
    expect(list()).toBeNull();
    fireEvent.compositionEnd(box());
    expect(list()).toBeTruthy();
    fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 229 });
    expect(onItemClick).not.toHaveBeenCalled();
  });

  it("closes when the focus goes elsewhere", async () => {
    render(<Prompt />);
    await type("/");
    act(() => screen.getByRole("button", { name: "Open" }).focus());
    await waitFor(() => expect(list()).toBeNull());
  });
});

describe("the keys", () => {
  it("move over what can be used, round at the ends", async () => {
    render(<Prompt />);
    await type("/");
    expect(highlighted()).toBe("summarise");
    await type("{ArrowDown}{ArrowDown}");
    expect(highlighted()).toBe("title");
    await type("{ArrowDown}");
    expect(highlighted()).toBe("summarise");
    await type("{ArrowUp}");
    expect(highlighted()).toBe("title");
    fireEvent.keyDown(box(), { key: "Home" });
    expect(highlighted()).toBe("summarise");
    fireEvent.keyDown(box(), { key: "End" });
    expect(highlighted()).toBe("title");
  });

  it.each(["Enter", "Tab"])("%s chooses, and doesn't send or leave", async (key) => {
    const onSubmit = vi.fn();
    const onItemClick = vi.fn();
    render(<Prompt onItemClick={onItemClick} prompt={{ onSubmit }} />);
    await type(`/tra{${key}}`);
    expect(box().value).toBe("/translate ");
    expect(box().selectionStart).toBe("/translate ".length);
    expect(onItemClick.mock.calls).toEqual([[commands[1]]]);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(box());
    await waitFor(() => expect(list()).toBeNull());
    // Held down, it does no more than that.
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("send with Enter when nothing fits, and with Ctrl+Enter always", async () => {
    const onSubmit = vi.fn();
    render(<Prompt prompt={{ onSubmit }} />);
    await type("/xyz");
    expect(screen.getByText("No results")).toBeTruthy();
    await type("{Enter}");
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ text: "/xyz" });
    await type("/t{Control>}{Enter}{/Control}");
    expect(onSubmit.mock.calls[1]?.[0]).toEqual({ text: "/t" });
  });

  it("close with Escape, for as long as the word is there, and nobody else hears it", async () => {
    const onKeyDown = vi.fn();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog that Escape closes
      <div onKeyDown={onKeyDown}>
        <Prompt />
      </div>,
    );
    await type("/");
    onKeyDown.mockClear();
    await type("{Escape}");
    expect(onKeyDown).not.toHaveBeenCalled();
    await waitFor(() => expect(list()).toBeNull());
    await type("ti");
    expect(list()).toBeNull();
    await userEvent.clear(box());
    await type("/ti");
    expect(options()).toEqual(["title"]);
  });
});

describe("choosing", () => {
  it("works with the mouse, replaces the whole word, and adds no second space", async () => {
    render(<Prompt trigger="@" prompt={{ defaultValue: "ask @title now" }} />);
    box().focus();
    box().setSelectionRange(6, 6);
    fireEvent.click(box());
    await userEvent.click(screen.getByRole("option", { name: /translate/ }));
    expect(box().value).toBe("ask @translate now");
    expect(box().selectionStart).toBe("ask @translate".length);
    expect(document.activeElement).toBe(box());
    // It is a finished word now.
    await waitFor(() => expect(list()).toBeNull());
  });

  it("puts in what insert gives, or only takes the word out", async () => {
    const onItemClick = vi.fn();
    const insert = ({ label }: Command) => (label === "title" ? null : `<${label}>`);
    render(<Prompt trigger="@" insert={insert} onItemClick={onItemClick} />);
    await type("a @tr{Enter}");
    expect(box().value).toBe("a <translate> ");
    await type("@ti{Enter}");
    expect(box().value).toBe("a <translate> ");
    expect(onItemClick).toHaveBeenLastCalledWith(commands[3]);
  });

  it("opens again for the next one after a command that only acts", async () => {
    render(<Prompt insert={() => null} />);
    await type("/ti{Enter}");
    expect(box().value).toBe("");
    await waitFor(() => expect(list()).toBeNull());
    await type("/ti");
    expect(options()).toEqual(["title"]);
  });

  it("leaves a disabled one alone", async () => {
    const onItemClick = vi.fn();
    render(<Prompt onItemClick={onItemClick} />);
    await type("/archive");
    const option = screen.getByRole("option", { name: "archive" });
    expect(option.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(option);
    expect(onItemClick).not.toHaveBeenCalled();
  });
});

describe("a server that searches", () => {
  it("keeps Enter from taking a row of the query before, or sending", async () => {
    const onSubmit = vi.fn();
    const props = { filter: null, prompt: { onSubmit } };
    const { rerender } = render(<Prompt {...props} />);
    await type("/tr");
    expect(options()).toHaveLength(4);
    rerender(<Prompt {...props} loading />);
    await type("{Enter}");
    expect(box().value).toBe("/tr");
    // Somebody has gone to this one.
    await type("{ArrowDown}{Enter}");
    expect(box().value).toBe("/translate ");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("holds the room while the first results are on their way", async () => {
    render(<Prompt items={[]} loading filter={null} />);
    await type("/");
    expect(list()).toBeNull();
    expect(document.querySelectorAll("[data-slot=prompt-commands-placeholder]")).toHaveLength(3);
    expect(screen.queryByText("No results")).toBeNull();
  });
});

describe("for screen readers", () => {
  it("the text box is never a combobox, and names the list only while there is one", async () => {
    render(<Prompt />);
    await type("/");
    expect(box().hasAttribute("role")).toBe(false);
    expect(box().hasAttribute("aria-expanded")).toBe(false);
    expect(box().getAttribute("aria-autocomplete")).toBe("list");
    expect(box().getAttribute("aria-controls")).toBe(list()?.id);
    expect(screen.queryByRole("dialog")).toBeNull();
    await type("{Escape}");
    for (const name of ["autocomplete", "controls", "activedescendant"])
      expect(box().hasAttribute(`aria-${name}`)).toBe(false);
  });

  it("says that it is there, and later how many there are", async () => {
    render(<Prompt />);
    const said = (text: string) => waitFor(() => expect(screen.getByText(text)).toBeTruthy());
    await type("/");
    await said("4 suggestions, use the arrow keys");
    await type("ti");
    await said("1 suggestion");
  });
});

describe("groups and parts of your own", () => {
  const groups = [
    { label: "People", items: [{ label: "Tilda" }] },
    { label: "Files", items: [{ label: "tide-tables.csv" }, { label: "notes.md" }] },
  ];

  it("have names, and none shows without an item", async () => {
    render(
      <PromptInput>
        <PromptCommands trigger="@" items={groups} />
        <PromptInputTextarea />
      </PromptInput>,
    );
    await type("@");
    expect(screen.getAllByRole("group").map((g) => g.getAttribute("aria-label"))).toEqual([
      "People",
      "Files",
    ]);
    await type("notes");
    expect(screen.getAllByRole("group")).toHaveLength(1);
  });

  it("draw an item, a group and the empty list", async () => {
    render(
      <PromptInput>
        <PromptCommands
          trigger="@"
          items={groups}
          renderGroup={(group, rows) => (
            <PromptCommandsGroup data-testid={group.label}>{rows}</PromptCommandsGroup>
          )}
          empty={
            <PromptCommandsEmpty>{(query) => `Nobody is called ${query}`}</PromptCommandsEmpty>
          }
        >
          {(item) => <PromptCommandsItem description={`About ${item.label}`} />}
        </PromptCommands>
        <PromptInputTextarea />
      </PromptInput>,
    );
    await type("@til");
    expect(screen.getByTestId("People").textContent).toContain("About Tilda");
    await type("xx");
    expect(screen.getByText("Nobody is called tilxx")).toBeTruthy();
  });

  it("closes without a match when there is nothing to say", async () => {
    render(<Prompt empty={null} />);
    await type("/xyz");
    await waitFor(() => expect(list()).toBeNull());
    expect(box().hasAttribute("aria-autocomplete")).toBe(false);
  });
});

describe("usePromptCommands", () => {
  it("opens the list from a button, with the sign in the text", async () => {
    render(<Prompt trigger="@" prompt={{ defaultValue: "ask" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(box().value).toBe("ask @");
    expect(document.activeElement).toBe(box());
    await waitFor(() => expect(options()).toHaveLength(4));
    await type("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Open" }));
    expect(box().value).toBe("ask @");
    await waitFor(() => expect(options()).toHaveLength(4));
  });
});
