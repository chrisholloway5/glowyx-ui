import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ChartShareTable, type ChartShareTableProps } from "./chart-share-table.js";

const table = (props: Partial<ChartShareTableProps> = {}) => (
  <ChartShareTable
    slot="pie"
    label="Votes"
    rows={[
      { id: 0, label: "Yes", value: "12", share: "100%", color: "green", canPick: true },
      { id: 1, label: "No", value: null, share: undefined, color: undefined, canPick: true },
      { id: -1, label: "Other", value: "0", share: "0%", color: "grey", canPick: false },
    ]}
    head={["Answer", "Votes", "Share"]}
    noValueLabel="Not counted"
    totalLabel="Total"
    total="12"
    patterns={{ id: "p", patterns: false, pixel: 1 }}
    size="md"
    padded={false}
    picked={undefined}
    onHover={() => {}}
    {...props}
  />
);

describe("ChartShareTable", () => {
  it("lists each part, and reads its headers and its total", () => {
    render(table());
    expect(screen.getAllByRole("row").map((row) => row.textContent)).toEqual([
      "AnswerVotesShare",
      "Yes12100%",
      "NoNot counted",
      "Other00%",
      "Total12",
    ]);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("makes buttons of the names that can be picked", () => {
    const onPick = vi.fn();
    render(table({ onPick, picked: 0 }));
    const [yes, no, ...more] = screen.getAllByRole("button");
    expect(more).toEqual([]);
    expect(yes).toHaveAttribute("aria-pressed", "true");
    expect(no).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(no as HTMLElement);
    expect(onPick).toHaveBeenCalledWith(1);
  });

  it("tells only of rows that are drawn that a pointer is on them", () => {
    const onHover = vi.fn();
    render(table({ onHover }));
    fireEvent.pointerEnter(screen.getByText("No"));
    expect(onHover).not.toHaveBeenCalled();
    fireEvent.pointerEnter(screen.getByText("Yes"));
    expect(onHover).toHaveBeenLastCalledWith(0);
  });
});
