import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PromptInput, PromptInputTextarea } from "./prompt-input.js";
import {
  PromptQueue,
  type PromptQueueEntry,
  PromptQueueItem,
  type PromptQueueProps,
} from "./prompt-queue.js";

const three: PromptQueueEntry[] = [
  { id: "a", text: "Add a test" },
  { id: "b", text: "Fix the types", attachments: 2 },
  { id: "c", text: "Write the notes" },
];

/** A chat of the caller's own: the queue above the box. */
function Chat({
  start = three,
  text = "",
  onChange,
  ...props
}: Partial<PromptQueueProps> & {
  start?: PromptQueueEntry[];
  text?: string;
  onChange?: PromptQueueProps["onItemsChange"];
}) {
  const [items, setItems] = useState(start);
  const [draft, setDraft] = useState(text);
  return (
    <div>
      <PromptQueue
        items={items}
        onItemsChange={(next, details) => {
          onChange?.(next, details);
          setItems(next);
        }}
        onSendNow={() => {}}
        onEdit={(item) => {
          setDraft(item.text);
          return draft;
        }}
        {...props}
      />
      <PromptInput value={draft} onValueChange={setDraft}>
        <PromptInputTextarea />
      </PromptInput>
      <button type="button" onClick={() => setItems((all) => all.slice(1))}>
        Answer ends
      </button>
    </div>
  );
}

const button = (name: string) => screen.getByRole("button", { name });
const lines = () =>
  [...document.querySelectorAll("[data-slot=prompt-queue-item-text]")].map((el) => el.textContent);
const box = () => screen.getByRole("textbox", { name: "Message" });

afterEach(() => vi.useRealTimers());

describe("PromptQueue", () => {
  it("draws nothing for an empty queue", () => {
    const { container } = render(<PromptQueue items={[]} paused onResume={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("lists the prompts in order, named, with their count and their files", () => {
    render(<Chat />);
    const list = screen.getByRole("list", { name: "Up next" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(button("3 up next")).toHaveAttribute("aria-expanded", "true");
    expect(within(list).getByText("2 files")).toBeInTheDocument();
  });

  it("folds two and more, and always shows a single one", async () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(<PromptQueue items={three} onOpenChange={onOpenChange} />);
    await userEvent.click(button("3 up next"));
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByRole("list")).toBeNull();
    rerender(<PromptQueue items={three.slice(0, 1)} />);
    expect(lines()).toEqual(["Add a test"]);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("obeys an open of the owner's", async () => {
    render(<PromptQueue items={three} open={false} />);
    await userEvent.click(button("3 up next"));
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("gives a prompt to the box and takes it out, when the box was empty", async () => {
    const onChange = vi.fn();
    render(<Chat onChange={onChange} />);
    await userEvent.click(button("Edit: Fix the types"));
    expect(box()).toHaveValue("Fix the types");
    expect(box()).toHaveFocus();
    expect(lines()).toEqual(["Add a test", "Write the notes"]);
    expect(onChange).toHaveBeenCalledExactlyOnceWith([three[0], three[2]], { reason: "edit" });
  });

  it("changes the two over when there is text in the box", async () => {
    render(<Chat text="Half a thought" />);
    await userEvent.click(button("Edit: Fix the types"));
    expect(box()).toHaveValue("Fix the types");
    expect(lines()).toEqual(["Add a test", "Half a thought", "Write the notes"]);
    // The files went into the box with their prompt.
    expect(screen.queryByText("2 files")).toBeNull();
  });

  it("takes files without a text back from the box too, with the owner's fields", async () => {
    const onChange = vi.fn();
    render(<Chat onChange={onChange} onEdit={() => ({ text: "", attachments: 1, model: "x" })} />);
    await userEvent.click(button("Edit: Add a test"));
    expect(onChange.mock.lastCall?.[0][0]).toEqual({
      id: "a",
      text: "",
      attachments: 1,
      model: "x",
    });
    expect(button("Edit: 1 file")).toBeInTheDocument();
  });

  it("hands over a prompt to send now, takes it out and goes on to the next", async () => {
    const onSendNow = vi.fn();
    render(<Chat onSendNow={onSendNow} />);
    await userEvent.click(button("Send now: Fix the types"));
    expect(onSendNow).toHaveBeenCalledExactlyOnceWith(three[1]);
    expect(lines()).toEqual(["Add a test", "Write the notes"]);
    expect(button("Send now: Write the notes")).toHaveFocus();
  });

  it("undoes a removal in its place", async () => {
    render(<Chat />);
    await userEvent.click(button("Remove: Fix the types"));
    expect(button("2 up next")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem");
    expect(rows[1]).toHaveTextContent("Removed");
    const undo = button("Undo: Fix the types");
    expect(undo).toHaveFocus();
    await userEvent.click(undo);
    expect(lines()).toEqual(["Add a test", "Fix the types", "Write the notes"]);
    expect(button("Remove: Fix the types")).toHaveFocus();
  });

  it("brings back several in any order, also when the first has been sent meanwhile", async () => {
    render(<Chat start={[...three, { id: "d", text: "Say thanks" }]} />);
    await userEvent.click(button("Remove: Write the notes"));
    await userEvent.click(button("Remove: Fix the types"));
    await userEvent.click(button("Answer ends"));
    await userEvent.click(button("Undo: Write the notes"));
    expect(lines()).toEqual(["Write the notes", "Say thanks"]);
    await userEvent.click(button("Undo: Fix the types"));
    expect(lines()).toEqual(["Fix the types", "Write the notes", "Say thanks"]);
  });

  it("forgets a removal after five seconds, but not under the pointer", () => {
    vi.useFakeTimers();
    render(<Chat start={three.slice(0, 1)} />);
    fireEvent.click(button("Remove: Add a test"));
    const row = screen.getByRole("listitem");
    fireEvent.pointerEnter(row, { pointerType: "mouse" });
    act(() => void vi.advanceTimersByTime(20_000));
    expect(row).toBeInTheDocument();
    fireEvent.pointerLeave(row);
    act(() => screen.getByRole("button", { name: /Undo/ }).blur());
    act(() => void vi.advanceTimersByTime(4900));
    expect(row).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(200));
    expect(document.querySelector("[data-slot=prompt-queue]")).toBeNull();
  });

  it("offers no Undo for a prompt that the owner kept, and sent later", () => {
    vi.useFakeTimers();
    const { rerender } = render(<PromptQueue items={three} onItemsChange={() => {}} />);
    fireEvent.click(button("Remove: Add a test"));
    expect(lines()).toHaveLength(3);
    act(() => void vi.advanceTimersByTime(5100));
    rerender(<PromptQueue items={three.slice(1)} onItemsChange={() => {}} />);
    expect(screen.queryByText("Removed")).toBeNull();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("moves by button, keeps the focus on the moved prompt and says where it went", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onChange = vi.fn();
    render(<Chat onChange={onChange} />);
    const up = button("Move up: Write the notes");
    up.focus();
    fireEvent.click(up);
    expect(lines()).toEqual(["Add a test", "Write the notes", "Fix the types"]);
    expect(onChange.mock.lastCall?.[1]).toEqual({ reason: "move" });
    expect(button("Move up: Write the notes")).toHaveFocus();
    fireEvent.click(button("Move up: Write the notes"));
    // At the top it can't go on, and still has the focus.
    expect(button("Move up: Write the notes")).toHaveFocus();
    expect(button("Move up: Write the notes")).toHaveAttribute("aria-disabled", "true");
    act(() => void vi.advanceTimersByTime(700));
    expect(screen.getByText("Write the notes, moved to position 1 of 3")).toBeInTheDocument();
  });

  it("keeps the focus in the queue when the owner sends the prompt that has it", () => {
    render(<Chat start={three.slice(0, 2)} />);
    const end = button("Answer ends");
    act(() => button("Remove: Add a test").focus());
    fireEvent.click(end);
    expect(button("Remove: Fix the types")).toHaveFocus();
    fireEvent.click(end);
    expect(box()).toHaveFocus();
  });

  it("leaves a focus alone that is somewhere else", async () => {
    render(<Chat />);
    act(() => button("Remove: Add a test").focus());
    await userEvent.click(button("Answer ends"));
    expect(button("Answer ends")).toHaveFocus();
  });

  it("says that it is paused, and offers Resume", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onResume = vi.fn();
    const one = three.slice(0, 1);
    const { rerender } = render(<PromptQueue items={one} onResume={onResume} />);
    expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
    rerender(<PromptQueue items={one} onResume={onResume} paused />);
    expect(screen.getByText("Paused")).toBeInTheDocument();
    act(() => void vi.advanceTimersByTime(700));
    expect(screen.getByText("The queue is paused")).toBeInTheDocument();
    fireEvent.click(button("Resume"));
    expect(onResume).toHaveBeenCalledOnce();
  });

  it("only shows what the owner can do", () => {
    render(<PromptQueue items={three} />);
    expect(screen.getAllByRole("button")).toEqual([button("3 up next")]);
  });

  it("names the buttons by the first words of a long prompt", () => {
    const long = "Go through  the\nwhole release list and check each entry against the changelog";
    render(<PromptQueue items={[{ id: "a", text: long }]} onSendNow={() => {}} />);
    expect(button("Send now: Go through the whole release list and…")).toBeInTheDocument();
  });

  it("speaks another language", async () => {
    render(
      <Chat
        label="Als Nächstes"
        labels={{
          count: (count) => `${count} warten`,
          remove: "Entfernen",
          undo: "Zurückholen",
          action: (action, prompt) => `${prompt} – ${action}`,
        }}
      />,
    );
    expect(screen.getByRole("list", { name: "Als Nächstes" })).toBeInTheDocument();
    expect(button("3 warten")).toBeInTheDocument();
    await userEvent.click(button("Add a test – Entfernen"));
    expect(button("Add a test – Zurückholen")).toBeInTheDocument();
  });

  it("renders on a server and in strict mode, with a ref and props of its own", () => {
    expect(renderToString(<PromptQueue items={three} />)).toContain("Fix the types");
    const ref = { current: null as HTMLElement | null };
    render(
      <StrictMode>
        <PromptQueue ref={ref} items={three} className="mx-0" id="queue" />
      </StrictMode>,
    );
    expect(ref.current).toHaveAttribute("id", "queue");
    expect(ref.current).toHaveClass("mx-0");
    expect(ref.current).not.toHaveClass("mx-2");
  });
});

describe("PromptQueueItem", () => {
  it("has a button for each thing it can do, and the same in a menu", async () => {
    const onEdit = vi.fn();
    const onRemove = vi.fn();
    render(
      <ol>
        <PromptQueueItem text="Add a test" onEdit={onEdit} onRemove={onRemove} />
      </ol>,
    );
    await userEvent.click(button("Edit: Add a test"));
    expect(onEdit).toHaveBeenCalledOnce();
    await userEvent.click(button("More: Add a test"));
    const names = (await screen.findAllByRole("menuitem")).map((item) => item.textContent);
    expect(names).toEqual(["Edit", "Remove"]);
    await userEvent.click(screen.getByRole("menuitem", { name: "Remove" }));
    expect(onRemove).toHaveBeenCalledOnce();
  });
});
