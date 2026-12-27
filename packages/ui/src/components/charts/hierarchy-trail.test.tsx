import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { HierarchyTrail } from "./hierarchy-trail.js";

const names = ["World", "Europe", "France", "Brittany", "Rennes"];
const path = names.map((name) => ({ id: name.toLowerCase(), name }));

/** The trail in a chart that goes up a level with Backspace, wherever the focus is in it. */
function Trail({ deep, onOpen }: { deep: number; onOpen?: (id: string) => void }) {
  const [steps, setSteps] = useState(deep);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: it stands for the chart's figure
    <div onKeyDown={({ key }) => key === "Backspace" && setSteps(Math.max(1, steps - 1))}>
      <HierarchyTrail
        slot="test-chart"
        label="Traffic, path"
        path={path.slice(0, steps)}
        topLabel="All"
        moreLabel="Show the whole path"
        onOpen={(id) => {
          onOpen?.(id);
          setSteps(path.findIndex((step) => step.id === id) + 1);
        }}
      />
    </div>
  );
}

const buttons = () => screen.queryAllByRole("button").map((button) => button.textContent);

describe("HierarchyTrail", () => {
  it("has its line at the top too, without a button", () => {
    render(<Trail deep={1} />);
    expect(screen.getByRole("navigation", { name: "Traffic, path" })).toBeInTheDocument();
    expect(screen.getByText("World").parentElement).toHaveAttribute("aria-current", "location");
    expect(buttons()).toEqual([]);
  });

  it("names a top without a name", () => {
    render(
      <HierarchyTrail
        slot="test-chart"
        label="Path"
        path={[{ id: "/", name: "" }]}
        topLabel="All"
        moreLabel="More"
        onOpen={() => {}}
      />,
    );
    expect(screen.getByText("All")).toBeInTheDocument();
  });

  it("opens a branch further up and keeps the focus on the way", async () => {
    const onOpen = vi.fn();
    render(<Trail deep={3} onOpen={onOpen} />);
    expect(buttons()).toEqual(["World", "Europe"]);
    await userEvent.click(screen.getByRole("button", { name: "Europe" }));
    expect(onOpen).toHaveBeenCalledWith("europe");
    expect(buttons()).toEqual(["World"]);
    expect(screen.getByText("Europe").parentElement).toHaveFocus();
  });

  it.each([
    [3, "Europe", "Europe"],
    [3, "World", "World"],
    [5, "Show the whole path", "Brittany"],
  ])("keeps the focus when a key goes up from %i steps, on %s", async (deep, name, next) => {
    render(<Trail deep={deep} />);
    act(() => screen.getByRole("button", { name }).focus());
    await userEvent.keyboard("{Backspace}");
    const button = screen.queryByRole("button", { name });
    if (button) expect(button).toHaveFocus();
    else expect(screen.getByText(next).parentElement).toHaveFocus();
  });

  it("keeps the focus on the last step while a key goes up again and again", async () => {
    render(<Trail deep={4} />);
    await userEvent.click(screen.getByRole("button", { name: "France" }));
    for (const name of ["Europe", "World", "World"]) {
      await userEvent.keyboard("{Backspace}");
      expect(screen.getByText(name).parentElement).toHaveFocus();
    }
  });

  it("leaves the focus alone when a branch is opened from elsewhere", () => {
    const { rerender } = render(<Trail key="a" deep={2} />);
    rerender(<Trail key="a" deep={3} />);
    expect(document.body).toHaveFocus();
  });

  it("folds a long way, and unfolds it on demand", async () => {
    render(<Trail deep={5} />);
    expect(buttons()).toEqual(["World", "", "Brittany"]);
    await userEvent.click(screen.getByRole("button", { name: "Show the whole path" }));
    expect(buttons()).toEqual(["World", "Europe", "France", "Brittany"]);
    expect(screen.getByRole("button", { name: "Europe" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Brittany" }));
    expect(buttons()).toEqual(["World", "Europe", "France"]);
  });
});
