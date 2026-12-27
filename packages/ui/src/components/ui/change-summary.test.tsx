import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { ChangeSummary, ChangeSummaryDialog, type SummaryChange } from "./change-summary.js";

const three: SummaryChange[] = [
  { name: "price", label: "Price", before: "9 €", after: "11 €", tone: "warning" },
  { name: "name", label: "Name", before: "", after: "Basic" },
  { name: "tax", label: "Tax", before: "7 %", after: "19 %" },
];

function Held({ start = three, onSave }: { start?: SummaryChange[]; onSave?: () => unknown }) {
  const [changes, setChanges] = useState(start);
  const back = (name: string) => setChanges((all) => all.filter((c) => c.name !== name));
  return onSave ? (
    <ChangeSummaryDialog
      defaultOpen
      changes={changes}
      onTakeBack={back}
      onSave={() => {
        setChanges([]);
        return onSave();
      }}
    />
  ) : (
    <ChangeSummary changes={changes} onTakeBack={back} />
  );
}

const button = (label: string) =>
  screen.getByRole("button", { name: `Take back the change of ${label}` });

describe("ChangeSummary", () => {
  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<ChangeSummary ref={ref} className="opacity-50" changes={[]} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(<ChangeSummary changes={three} />)).toContain("Price");
  });

  it("has no axe violations", async () => {
    render(<Held />);
    await expectNoA11yViolations(document.body);
  });

  it("reads one change with old and new in words", () => {
    render(<ChangeSummary changes={[three[1] as SummaryChange]} />);
    expect(screen.getByRole("term")).toHaveTextContent("Name");
    expect(screen.getByRole("definition")).toHaveTextContent("Before: emptyNow: Basic");
    expect(screen.queryByRole("button", { name: /Take back/ })).toBeNull();
  });

  it.each([
    ["Price", "Name"],
    ["Name", "Tax"],
    ["Tax", "Name"],
  ])("after taking back %s the focus is on %s", async (taken, next) => {
    render(<Held />);
    await userEvent.click(button(taken));
    await waitFor(() => expect(button(next)).toHaveFocus());
  });

  it("goes to the empty words after the only one", async () => {
    render(<Held start={three.slice(0, 1)} />);
    await userEvent.click(button("Price"));
    await waitFor(() => expect(screen.getByText("Nothing to save")).toHaveFocus());
  });

  it("goes to Save, which closes, after the only one in the dialog", async () => {
    const onSave = vi.fn();
    render(<Held start={three.slice(0, 1)} onSave={onSave} />);
    await userEvent.click(await screen.findByRole("button", { name: /Take back/ }));
    await waitFor(() => expect(document.activeElement).toHaveTextContent("Close"));
    await userEvent.click(document.activeElement as Element);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSave).not.toHaveBeenCalled();
  });

  it("keeps the list while saving, although the page empties changes", async () => {
    let finish = () => {};
    render(<Held onSave={() => new Promise<void>((done) => (finish = done))} />);
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog")).toHaveTextContent("Price");
    finish();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("shows a refusal and stays", async () => {
    render(
      <ChangeSummaryDialog
        defaultOpen
        changes={three}
        onSave={() => Promise.reject(new Error("Too late."))}
      />,
    );
    await userEvent.click(await screen.findByRole("button", { name: "Save" }));
    expect(await screen.findByText("Too late.")).toBeInTheDocument();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("lets a late save close nothing that was opened again", async () => {
    let end = () => {};
    const onOpenChange = vi.fn();
    const at = (open: boolean) => (
      <ChangeSummaryDialog
        open={open}
        onOpenChange={onOpenChange}
        changes={[{ name: "a", label: "A", before: "1", after: "2" }]}
        onSave={() =>
          new Promise<void>((done) => {
            end = done;
          })
        }
      />
    );
    const { rerender } = render(at(true));
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    rerender(at(false));
    rerender(at(true));
    await act(async () => end());
    expect(onOpenChange).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalled();
  });
});
