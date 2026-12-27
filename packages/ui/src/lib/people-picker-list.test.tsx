import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PickerList, pickerListLabels } from "./people-picker-list.js";

const shared = {
  getId: (item: string) => item,
  getText: (item: string) => item.toUpperCase(),
  renderRow: ({ item }: { item: string }) => item,
  rowName: ({ item }: { item: string }) => item,
  labels: pickerListLabels,
  multiple: false,
  value: [],
  delay: 0,
  "aria-label": "Letter",
};

describe("PickerList", () => {
  it("lists an id once, and says why a row can't be chosen", async () => {
    const onChange = vi.fn();
    render(
      <PickerList<string>
        {...shared}
        load={async () => ({ items: ["a", "b"] })}
        arrange={(items) => [
          { label: "First", rows: [{ id: "a", item: "a" }] },
          { rows: items.map((item) => ({ id: item, item })) },
        ]}
        reasonOf={(item) => (item === "b" ? "closed" : undefined)}
        onChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole("combobox"));
    await waitFor(() => expect(screen.getAllByRole("option")).toHaveLength(2));
    const refused = screen.getByRole("option", { name: "b, closed" });
    expect(refused).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(refused);
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("option", { name: "a" }));
    expect(onChange).toHaveBeenCalledWith(["a"], ["a"], "choose", expect.any(Function));
  });

  const letters = {
    ...shared,
    load: async () => ({ items: ["a", "b", "c"] }),
    arrange: (items: readonly string[]) => [{ rows: items.map((item) => ({ id: item, item })) }],
    onChange: () => {},
  };
  const box = () => screen.getByRole<HTMLInputElement>("combobox");
  const options = () => screen.queryAllByRole("option");

  it("is open from the start, or as the app says", async () => {
    const onOpenChange = vi.fn();
    const first = render(<PickerList<string> {...letters} defaultOpen />);
    await waitFor(() => expect(options()).toHaveLength(3));
    first.unmount();
    const { rerender } = render(
      <PickerList<string> {...letters} open={false} onOpenChange={onOpenChange} />,
    );
    await userEvent.click(box());
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(options()).toHaveLength(0);
    rerender(<PickerList<string> {...letters} open onOpenChange={onOpenChange} />);
    await waitFor(() => expect(options()).toHaveLength(3));
  });

  it("tells what was chosen, taken away and emptied, with the items", async () => {
    const onChange = vi.fn();
    const tree = (value: string[]) => (
      <PickerList<string>
        {...letters}
        multiple
        knownItems={["a", "b"]}
        value={value}
        onChange={onChange}
      />
    );
    const { rerender } = render(tree(["a"]));
    await userEvent.click(box());
    await waitFor(() => expect(options()).toHaveLength(3));
    await userEvent.click(screen.getByRole("option", { name: "b" }));
    expect(onChange).toHaveBeenLastCalledWith(
      ["a", "b"],
      ["a", "b"],
      "choose",
      expect.any(Function),
    );
    rerender(tree(["a", "b"]));
    await userEvent.click(screen.getByRole("option", { name: "a" }));
    expect(onChange).toHaveBeenLastCalledWith(["b"], ["b"], "remove", expect.any(Function));
    rerender(tree(["b"]));
    await userEvent.click(screen.getByRole("option", { name: "b" }));
    expect(onChange).toHaveBeenLastCalledWith([], [], "clear", expect.any(Function));
  });

  it("leaves a key to the app, to the browser and to a word that is being written", async () => {
    const onRowKey = vi.fn(() => true);
    const onKeyDown = vi.fn();
    render(<PickerList<string> {...letters} onRowKey={onRowKey} onKeyDown={onKeyDown} />);
    fireEvent.keyDown(box(), { key: "ArrowRight" });
    expect(onRowKey).not.toHaveBeenCalled();
    await userEvent.click(box());
    await waitFor(() => expect(options()).toHaveLength(3));
    fireEvent.keyDown(box(), { key: "ArrowRight" });
    expect(onRowKey).not.toHaveBeenCalled();
    await userEvent.keyboard("{ArrowDown}");
    for (const held of ["ctrlKey", "metaKey", "altKey", "shiftKey", "isComposing"]) {
      expect(fireEvent.keyDown(box(), { key: "ArrowRight", [held]: true })).toBe(true);
    }
    onKeyDown.mockImplementationOnce((event: { preventDefault: () => void }) =>
      event.preventDefault(),
    );
    fireEvent.keyDown(box(), { key: "ArrowRight" });
    fireEvent.keyDown(box(), { key: "x" });
    expect(onRowKey).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(box(), { key: "ArrowRight" })).toBe(false);
    expect(onRowKey).toHaveBeenLastCalledWith("open", { id: "a", item: "a" });
    fireEvent.keyDown(box(), { key: "ArrowLeft" });
    expect(onRowKey).toHaveBeenLastCalledWith("close", { id: "a", item: "a" });
    onRowKey.mockReturnValue(false);
    expect(fireEvent.keyDown(box(), { key: "ArrowRight" })).toBe(true);
  });

  it("chooses nothing with Enter while the rows are those of the text before", async () => {
    const onChange = vi.fn();
    const answers: ((page: { items: string[] }) => void)[] = [];
    const load = vi.fn(() => new Promise<{ items: string[] }>((resolve) => answers.push(resolve)));
    render(<PickerList<string> {...letters} load={load} onChange={onChange} />);
    await userEvent.click(box());
    await waitFor(() => expect(answers).toHaveLength(1));
    await act(async () => answers[0]?.({ items: ["a", "b"] }));
    await userEvent.keyboard("b");
    await waitFor(() => expect(answers).toHaveLength(2));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).not.toHaveBeenCalled();
    await act(async () => answers[1]?.({ items: ["b"] }));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith(["b"], ["b"], "choose", expect.any(Function));
  });

  it("runs the last row, once while it is busy, and heads only groups with a name", async () => {
    const run = vi.fn();
    const tree = (busy: boolean) => (
      <PickerList<string>
        {...letters}
        arrange={(items) => [
          { label: "Empty", rows: [] },
          { label: "Letters", rows: items.map((item) => ({ id: item, item })) },
        ]}
        add={(query, rows) => ({ label: `Make ${query} after ${rows.length}`, busy, run })}
      />
    );
    const { rerender } = render(tree(false));
    await userEvent.click(box());
    await userEvent.keyboard("q");
    const last = await screen.findByRole("option", { name: "Make q after 3" });
    expect(screen.queryByText("Empty")).toBeNull();
    expect(screen.getByText("Letters")).toBeInTheDocument();
    await userEvent.click(last);
    expect(run).toHaveBeenCalledTimes(1);
    rerender(tree(true));
    await userEvent.click(screen.getByRole("option", { name: "Make q after 3" }));
    expect(run).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("option", { name: "Make q after 3" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
  });
});
