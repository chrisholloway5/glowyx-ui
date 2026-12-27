import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { describe, expect, test, vi } from "vitest";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  MentionsInput,
  type MentionsInputProps,
  type MentionsInputTrigger,
} from "./mentions-input.js";

const people = [
  { id: "user:12", label: "Ada Moreau", description: "Design" },
  { id: "user:13", label: "Adam Keller", keywords: ["finance"] },
  { id: "user:14", label: "Zoe Lindt", disabled: true },
  { id: "user:15", label: "Noor Hale" },
];
const at: MentionsInputTrigger = { char: "@", items: people, label: "People" };

const box = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const list = () => screen.queryByRole("listbox");
const options = () => screen.queryAllByRole("option").map((each) => each.textContent);
const painted = () =>
  [...document.querySelectorAll("[data-slot=mentions-input-mention]")].map((el) => el.textContent);

function setup(props: Partial<MentionsInputProps> = {}) {
  const onValueChange = vi.fn();
  const view = render(
    <MentionsInput aria-label="Comment" triggers={[at]} onValueChange={onValueChange} {...props} />,
  );
  const last = () => onValueChange.mock.lastCall?.[0];
  return { user: userEvent.setup(), onValueChange, last, ...view };
}

/** Puts the caret in the text, as a click does. */
function caretAt(from: number, to = from) {
  act(() => {
    box().focus();
    box().setSelectionRange(from, to);
  });
  fireEvent.select(box());
}

describe("choosing", () => {
  test("stores the id, shows the name and goes on after a space", async () => {
    const { user, onValueChange, last } = setup();
    await user.type(box(), "Thanks @ad");
    expect(options()).toEqual(["Ada Moreau Design", "Adam Keller"]);
    await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
    expect(box()).toHaveValue("Thanks @Ada Moreau ");
    expect(last()).toBe("Thanks @[Ada Moreau](user:12) ");
    expect(onValueChange.mock.lastCall?.[1]).toMatchObject({
      mentions: [{ trigger: "@", id: "user:12", label: "Ada Moreau" }],
      text: "Thanks @Ada Moreau ",
      reason: "item-press",
    });
    expect(painted()).toEqual(["@Ada Moreau"]);
    await waitFor(() => expect(list()).toBeNull());
    expect(box()).toHaveFocus();
    await user.keyboard("!");
    expect(last()).toBe("Thanks @[Ada Moreau](user:12) !");
  });

  test("Tab and a click take a row as well, and a name with a space is found", async () => {
    const { user, last } = setup();
    await user.type(box(), "@Ada Mor");
    expect(options()).toEqual(["Ada Moreau Design"]);
    await user.tab();
    expect(last()).toBe("@[Ada Moreau](user:12) ");
    await user.type(box(), "@finance");
    await user.click(screen.getByRole("option", { name: "Adam Keller" }));
    expect(last()).toBe("@[Ada Moreau](user:12) @[Adam Keller](user:13) ");
    expect(box()).toHaveFocus();
  });

  test("the arrow keys pass a row that is disabled, and a click on it does nothing", async () => {
    const { user, last } = setup();
    await user.type(box(), "@");
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Noor Hale");
    await user.click(screen.getByRole("option", { name: "Zoe Lindt" }));
    expect(last()).toBe("@");
    await user.keyboard("{Home}{Enter}");
    expect(last()).toBe("@[Ada Moreau](user:12) ");
  });

  test("a trigger may put in plain text, or only act", async () => {
    const onItemClick = vi.fn();
    const { user, last } = setup({
      triggers: [
        { char: "/", items: [{ id: "table", label: "table" }], insert: () => "", onItemClick },
        { char: "{", items: [{ id: "name", label: "Name" }], insert: ({ id }) => `{${id}}` },
      ],
    });
    await user.type(box(), "/ta{Enter}");
    expect(last()).toBe("");
    expect(onItemClick).toHaveBeenCalledWith({ id: "table", label: "table" });
    await user.type(box(), "Dear {{na{Enter}");
    expect(last()).toBe("Dear {name} ");
    expect(painted()).toEqual([]);
    await waitFor(() => expect(list()).toBeNull());
  });

  test("a sign with brackets takes the place of all that stands in them", async () => {
    const items = [
      { id: "customer.name", label: "Customer's name" },
      { id: "customer.city", label: "Customer's city" },
    ];
    const { user, last } = setup({
      triggers: [{ char: "{", items, insert: ({ id }) => `{${id}}` }],
      defaultValue: "Dear {customer.name}, {",
    });
    caretAt(9);
    expect(options()).toHaveLength(2);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(last()).toBe("Dear {customer.city}, {");
    // Somebody who knows the name writes it out, and is told of nothing at its end.
    caretAt(23);
    await user.keyboard("customer.name");
    expect(screen.getByText("No match")).toBeVisible();
    await user.keyboard("}");
    await waitFor(() => expect(screen.queryByText("No match")).toBeNull());
  });
});

describe("the ids stay right", () => {
  test("when text is typed before, right after and within a mention", async () => {
    const { user, last } = setup({ defaultValue: "@[Ada](1) and @[Bo](2)" });
    expect(box()).toHaveValue("@Ada and @Bo");
    caretAt(0);
    await user.keyboard("Hi ");
    expect(last()).toBe("Hi @[Ada](1) and @[Bo](2)");
    caretAt(7);
    await user.keyboard("m");
    expect(last()).toBe("Hi @[Ada](1)m and @[Bo](2)");
    caretAt(5);
    await user.keyboard("x");
    expect(last()).toBe("Hi @Axdam and @[Bo](2)");
    expect(painted()).toEqual(["@Bo"]);
  });

  test("Backspace after a mention and Delete before it take out the whole of it", async () => {
    const { user, last } = setup({ defaultValue: "Hi @[Ada](1) and @[Bo](2)" });
    caretAt(7);
    await user.keyboard("{Backspace}");
    expect(last()).toBe("Hi  and @[Bo](2)");
    caretAt(8);
    await user.keyboard("{Delete}");
    expect(last()).toBe("Hi  and ");
    await user.keyboard("{Backspace}");
    expect(last()).toBe("Hi  and");
  });

  test("the keyboard of a phone, which sends no key, does the same", () => {
    const { last } = setup({ defaultValue: "Hi @[Ada](1)" });
    caretAt(7);
    const event = new InputEvent("beforeinput", {
      inputType: "deleteContentBackward",
      cancelable: true,
      bubbles: true,
    });
    act(() => void box().dispatchEvent(event));
    expect(event.defaultPrevented).toBe(true);
    expect(last()).toBe("Hi ");
  });

  test("Undo brings the mention back with its letters", () => {
    const { last } = setup({ defaultValue: "@[Ada](1)" });
    fireEvent.change(box(), { target: { value: "@Ad" } });
    expect(last()).toBe("@Ad");
    act(() => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
      setValue?.call(box(), "@Ada");
      box().dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "historyUndo" }));
    });
    expect(last()).toBe("@[Ada](1)");
  });

  test("a mention typed as it is stored becomes one, with the caret after it", async () => {
    const { user, last } = setup();
    await user.type(box(), "Hi @[[Ada](1)");
    expect(box()).toHaveValue("Hi @Ada");
    expect(last()).toBe("Hi @[Ada](1)");
    await user.keyboard("!");
    expect(box()).toHaveValue("Hi @Ada!");
  });
});

describe("the clipboard", () => {
  test("a copy is plain elsewhere, and a mention again in a field like this", async () => {
    const { user, last } = setup({ defaultValue: "Hi @[Ada](1)!" });
    caretAt(0, 7);
    const data = new Map<string, string>();
    const clipboardData = {
      setData: (type: string, value: string) => data.set(type, value),
      getData: (type: string) => data.get(type) ?? "",
    };
    fireEvent.cut(box(), { clipboardData });
    expect(data.get("text/plain")).toBe("Hi @Ada");
    expect(last()).toBe("!");
    fireEvent.paste(box(), { clipboardData });
    expect(last()).toBe("Hi @[Ada](1)!");
    await user.keyboard("?");
    expect(last()).toBe("Hi @[Ada](1)?!");
  });

  test("a stored text that is pasted has its mentions, and any other is the browser's work", () => {
    const { last } = setup();
    caretAt(0);
    const paste = (text: string) =>
      fireEvent.paste(box(), {
        clipboardData: { getData: (type: string) => (type === "text/plain" ? text : "") },
      });
    expect(paste("plain")).toBe(true);
    expect(paste("See @[Ada](1)")).toBe(false);
    expect(last()).toBe("See @[Ada](1)");
  });
});

describe("the list", () => {
  test("opens for no e-mail address, and for a slash only at the start", async () => {
    const { user } = setup({
      triggers: [at, { char: "/", items: [{ id: "table", label: "table" }] }],
    });
    await user.type(box(), "ada@example and/or /");
    expect(list()).toBeNull();
    await user.clear(box());
    await user.type(box(), "/");
    expect(options()).toEqual(["table"]);
  });

  test("says so when nothing fits, and gives way once somebody writes on", async () => {
    const { user, last } = setup();
    await user.type(box(), "@Xu");
    expect(screen.getByText("No match")).toBeVisible();
    await user.keyboard("{Enter}");
    expect(last()).toBe("@Xu\n");
    await user.keyboard("@Xu ad");
    // It goes with the page's next frame, which can be a moment away.
    await waitFor(() => expect(screen.queryByText("No match")).toBeNull());
    await user.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}Ad");
    expect(options()).toHaveLength(2);
  });

  test("Escape closes it for this word, and not what is around the field", async () => {
    const onKeyDown = vi.fn();
    const user = userEvent.setup();
    render(
      // biome-ignore lint/a11y/noStaticElementInteractions: stands for a dialog
      <div onKeyDown={onKeyDown}>
        <MentionsInput aria-label="Comment" triggers={[at]} />
      </div>,
    );
    await user.type(box(), "@a");
    onKeyDown.mockClear();
    await user.keyboard("{Escape}");
    expect(onKeyDown).not.toHaveBeenCalled();
    await user.keyboard("d{Backspace}");
    await waitFor(() => expect(list()).toBeNull());
    await user.keyboard("{Escape}");
    expect(onKeyDown).toHaveBeenCalledTimes(3);
    await user.keyboard(" @a");
    expect(list()).not.toBeNull();
  });

  test("has the keys only while it is open", async () => {
    const onKeyDown = vi.fn();
    const { user, last } = setup({ onKeyDown });
    await user.type(box(), "a{Enter}");
    expect(last()).toBe("a\n");
    await user.keyboard("@");
    onKeyDown.mockClear();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onKeyDown).not.toHaveBeenCalled();
    await user.keyboard("{Enter}");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(last()).toBe("a\n@[Adam Keller](user:13) \n");
  });

  test("the text box stays a text box, and names the list and its row while there is one", async () => {
    const { user } = setup();
    expect(box()).not.toHaveAttribute("aria-autocomplete");
    await user.type(box(), "@");
    const row = screen.getByRole("option", { selected: true });
    expect(box()).toHaveAttribute("aria-autocomplete", "list");
    expect(box()).toHaveAttribute("aria-controls", list()?.id);
    expect(box()).toHaveAttribute("aria-activedescendant", row.id);
    expect(list()).toHaveAccessibleName("People");
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("4 suggestions, use the arrow keys"),
    );
    await user.keyboard("{Escape}");
    expect(box()).not.toHaveAttribute("aria-controls");
    expect(box()).not.toHaveAttribute("aria-activedescendant");
  });

  test("goes along with a word that is still being composed, and leaves its keys alone", async () => {
    const { user, last } = setup();
    await user.type(box(), "@");
    expect(options()).toHaveLength(4);
    // On most phones every word is composed until the space behind it.
    fireEvent.compositionStart(box());
    fireEvent.change(box(), { target: { value: "@kel" } });
    expect(options()).toEqual(["Adam Keller"]);
    fireEvent.keyDown(box(), { key: "Enter", keyCode: 229, isComposing: true });
    expect(last()).toBe("@kel");
    fireEvent.compositionEnd(box());
    await user.keyboard("{Enter}");
    expect(last()).toBe("@[Adam Keller](user:13) ");
  });

  test("closes when the focus or the caret leaves the word", async () => {
    const { user } = setup();
    await user.type(box(), "x @a");
    expect(list()).not.toBeNull();
    caretAt(1);
    await waitFor(() => expect(list()).toBeNull());
    caretAt(4);
    expect(list()).not.toBeNull();
    act(() => box().blur());
    await waitFor(() => expect(list()).toBeNull());
  });

  test("Tab that only passes through the field chooses nothing", async () => {
    const { user, last } = setup({ defaultValue: "x @ad" });
    caretAt(5);
    act(() => box().blur());
    // As with Tab, which in a browser leaves the caret where it was.
    act(() => box().focus());
    expect(list()).not.toBeNull();
    await user.tab();
    expect(box()).not.toHaveFocus();
    expect(last()).toBeUndefined();
    // Once somebody has gone to a row, it takes that.
    act(() => box().focus());
    await user.keyboard("{ArrowDown}");
    await user.tab();
    expect(last()).toBe("x @[Adam Keller](user:13) ");
  });

  test("minLength, limit and renderItem", async () => {
    const { user } = setup({
      triggers: [
        { ...at, minLength: 2, limit: 1, renderItem: ({ label }, query) => `${label} <${query}>` },
      ],
    });
    await user.type(box(), "@a");
    expect(list()).toBeNull();
    await user.keyboard("d");
    expect(options()).toEqual(["Ada Moreau <ad>"]);
  });
});

describe("a server", () => {
  test("is asked while typing, and Enter waits for its answer", async () => {
    let answer: (items: typeof people) => void = () => {};
    const load = vi.fn(
      (_: { query: string; signal: AbortSignal }) =>
        new Promise<typeof people>((resolve) => {
          answer = resolve;
        }),
    );
    const { user, last } = setup({ triggers: [{ char: "@", load }] });
    await user.type(box(), "@");
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    expect(document.querySelector("[data-slot=mentions-input-loading]")).not.toBeNull();
    await user.keyboard("no");
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
    expect(load.mock.lastCall?.[0].query).toBe("no");
    await user.keyboard("{Enter}");
    expect(last()).toBe("@no");
    await act(async () => answer([people[3] as (typeof people)[0]]));
    expect(options()).toEqual(["Noor Hale"]);
    await user.keyboard("{Enter}");
    expect(last()).toBe("@[Noor Hale](user:15) ");
  });

  test("that fails says so, and Enter tries again", async () => {
    const load = vi.fn(async () => people).mockRejectedValueOnce(new Error("offline"));
    const { user, last } = setup({ triggers: [{ char: "@", load }] });
    await user.type(box(), "@");
    expect(await screen.findByText("Could not load")).toBeVisible();
    expect(options()).toEqual(["Try again"]);
    await user.keyboard("{Enter}");
    await waitFor(() => expect(options()).toHaveLength(4));
    expect(last()).toBe("@");
  });
});

const owned = createRef<HTMLTextAreaElement>();
function Owner() {
  const [value, setValue] = useState("@[Ada](1)");
  return (
    <MentionsInput
      ref={owned}
      aria-label="Comment"
      triggers={[at]}
      value={value}
      onValueChange={(next) => next.length < 12 && setValue(next)}
    />
  );
}

describe("in a form", () => {
  test("sends the stored text, is required, and starts again with the form", async () => {
    const sent = vi.fn();
    const user = userEvent.setup();
    render(
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          sent(new FormData(event.currentTarget).getAll("comment"));
        }}
      >
        <Field name="comment">
          <FieldLabel>Comment</FieldLabel>
          <MentionsInput required triggers={[at]} />
          <FieldError>Write something</FieldError>
        </Field>
        <button type="submit">Send</button>
        <button type="reset">Clear</button>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(sent).not.toHaveBeenCalled();
    expect(screen.getByText("Write something")).toBeVisible();
    expect(box()).toHaveFocus();
    expect(box()).toHaveAccessibleName("Comment");
    expect(box()).toBeInvalid();
    await user.keyboard("@noor{Enter}");
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(sent).toHaveBeenCalledWith(["@[Noor Hale](user:15) "]);
    await user.click(screen.getByRole("button", { name: "Clear" }));
    await waitFor(() => expect(box()).toHaveValue(""));
    expect(painted()).toEqual([]);
  });

  test("disabled and read-only open nothing and keep the text", async () => {
    const { rerender, last } = setup({ defaultValue: "@[Ada](1) @a", readOnly: true });
    caretAt(4);
    fireEvent.keyDown(box(), { key: "Backspace" });
    expect(box().selectionStart).toBe(4);
    caretAt(7);
    expect(list()).toBeNull();
    rerender(<MentionsInput aria-label="Comment" triggers={[at]} disabled />);
    expect(box()).toBeDisabled();
    expect(last()).toBeUndefined();
  });

  test("is controlled, also by an owner who refuses", async () => {
    const user = userEvent.setup();
    render(<Owner />);
    expect(owned.current).toBe(box());
    caretAt(4);
    await user.keyboard("abcdef");
    expect(box()).toHaveValue("@Adaab");
    expect(painted()).toEqual(["@Ada"]);
  });
});

test("what is painted has the direction and the language of the text", () => {
  setup({ dir: "auto", lang: "ar", defaultValue: "@[Ada](1) مرحبا" });
  const layer = document.querySelector("[data-slot=mentions-input-layer]");
  expect(box()).toHaveAttribute("dir", "auto");
  expect(layer).toHaveAttribute("dir", "auto");
  expect(layer).toHaveAttribute("lang", "ar");
});

test("each sign has its own list, with items of its own form", async () => {
  const chosen = vi.fn();
  const user = userEvent.setup();
  render(
    <MentionsInput
      aria-label="Comment"
      triggers={[
        at,
        {
          char: "#",
          label: "Topics",
          items: ["launch", "budget"],
          onItemClick: (topic) => chosen(topic.toUpperCase()),
        },
      ]}
    />,
  );
  await user.type(box(), "#b");
  const topics = screen.getByRole("listbox", { name: "Topics" });
  expect(within(topics).getAllByRole("option")).toHaveLength(1);
  await user.keyboard("{Enter}");
  expect(box()).toHaveValue("#budget ");
  expect(chosen).toHaveBeenCalledWith("BUDGET");
});
