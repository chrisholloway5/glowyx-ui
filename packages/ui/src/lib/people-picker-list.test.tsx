import { render, screen, waitFor } from "@testing-library/react";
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
});
