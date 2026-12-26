// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FormDrawer } from "./form-drawer";
import * as data from "./form-drawer-data";

afterEach(() => {
  cleanup();
  history.replaceState(null, "", "/");
});

const formWords = [
  data.labels.formTitle,
  data.labels.whatHint,
  data.labels.more,
  data.labels.another,
];

testSectionContract(FormDrawer, {
  level: 1,
  looks: [{ status: "loading" }, { status: "error", onRetry: () => {} }, { expenses: [] }],
  optional: { description: null },
  data,
  later: [
    // In a closed select.
    ...data.people,
    ...data.expenses.flatMap(({ receipt }) => receipt ?? []),
    ...formWords,
  ],
});

describe("FormDrawer", () => {
  const { labels } = data;
  const dialog = () => screen.getByRole("dialog", { name: labels.formTitle });
  const button = (name: string) => screen.getByRole("button", { name });
  const press = (name: string) => act(async () => void fireEvent.click(button(name)));
  const box = (name: string) => within(dialog()).getByRole("textbox", { name }) as HTMLInputElement;
  const type = (name: string, value: string) =>
    act(async () => {
      fireEvent.change(box(name), { target: { value } });
      fireEvent.blur(box(name));
    });
  const pick = async (box: HTMLElement, option: string) => {
    await userEvent.click(box);
    const item = await screen.findByRole("option", { name: option });
    // Base UI lets a press count only on what the pointer has been on.
    fireEvent.pointerMove(item);
    fireEvent.mouseMove(item);
    await act(async () => void fireEvent.click(item));
  };
  const choose = (name: string, option: string) =>
    pick(within(dialog()).getByRole("combobox", { name }), option);
  const isClosed = () => waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const today = async () => {
    await userEvent.click(within(dialog()).getByRole("button", { name: labels.date.chooseDate }));
    const calendar = await screen.findByRole("dialog", { name: labels.date.chooseDate });
    await userEvent.click(
      calendar.querySelector("[aria-current=date] button, button[aria-current=date]") as Element,
    );
  };
  const fill = async (what: string, amount: string) => {
    await type(labels.what, what);
    await type(labels.amount, amount);
  };
  const rows = () => screen.getAllByRole("row", { hidden: true }).slice(1);

  it("adds what was typed, and shows it where the order puts it", async () => {
    const onAdd = vi.fn(async () => ({
      ...(data.expenses[3] as data.Expense),
      id: "x",
      what: "Tea",
    }));
    render(<FormDrawer onAdd={onAdd} />);
    await press(labels.add);
    await fill("Tea", "4.20");
    await today();
    await choose(labels.project, "Office");
    await choose(labels.paidBy, "Ada Berg");
    await press(labels.submit);
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({ what: "Tea", amount: "4.20", project: "Office", note: "" }),
      null,
    );
    await isClosed();
    // The server has its own idea of the day, and the list goes by that.
    expect(rows().findIndex((row) => row.textContent?.includes("Tea"))).toBeGreaterThan(1);
    expect(screen.getByRole("status").textContent).toContain("Tea");
    expect(screen.getByText(/in 10 expenses/)).toBeTruthy();
  });

  it("says what is missing, and adds nothing", async () => {
    const onAdd = vi.fn(async () => {});
    render(<FormDrawer onAdd={onAdd} />);
    await press(labels.add);
    await press(labels.submit);
    expect(onAdd).not.toHaveBeenCalled();
    for (const words of [
      labels.needsWhat,
      labels.needsAmount,
      labels.needsDay,
      labels.needsProject,
      labels.needsPerson,
    ]) {
      expect(screen.getAllByText(words).length).toBeGreaterThan(0);
    }
  });

  it("stays for the next one with Add another, and keeps the day, the project and who paid", async () => {
    const onAdd = vi.fn(async () => {});
    render(<FormDrawer onAdd={onAdd} />);
    await press(labels.add);
    await fill("Taxi", "18.40");
    await today();
    await choose(labels.project, "Office");
    await choose(labels.paidBy, "Ada Berg");
    await act(
      async () => void fireEvent.click(screen.getByRole("checkbox", { name: labels.another })),
    );
    await press(labels.submit);
    expect(within(dialog()).getByText("Taxi, €18.40 added.").closest("[role=status]")).toBeTruthy();
    expect(box(labels.what).value).toBe("");
    expect(document.activeElement).toBe(box(labels.what));
    await fill("Tolls", "7");
    await press(labels.submit);
    expect(onAdd).toHaveBeenCalledTimes(2);
    expect(onAdd).toHaveBeenLastCalledWith(
      expect.objectContaining({ what: "Tolls", project: "Office", paidBy: "Ada Berg" }),
      null,
    );
  });

  it("opens More details when a receipt is needed", async () => {
    const onAdd = vi.fn(async () => {});
    render(<FormDrawer onAdd={onAdd} />);
    await press(labels.add);
    await fill("Lamps", "160");
    await today();
    await choose(labels.project, "Office");
    await choose(labels.paidBy, "Ada Berg");
    expect(button(labels.more).getAttribute("aria-expanded")).toBe("false");
    await press(labels.submit);
    expect(onAdd).not.toHaveBeenCalled();
    expect(button(labels.more).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(labels.needsReceipt("€100"))).toBeTruthy();
  });

  it("asks before it closes only when something was typed", async () => {
    render(<FormDrawer />);
    await press(labels.add);
    await press(labels.cancel);
    await isClosed();
    await press(labels.add);
    await type(labels.what, "Half");
    await press(labels.cancel);
    expect(screen.getByRole("alertdialog").textContent).toContain(labels.leaveText);
    await press(labels.stay);
    expect(box(labels.what).value).toBe("Half");
    await press(labels.cancel);
    await press(labels.leaveAction);
    await isClosed();
    await press(labels.add);
    expect(box(labels.what).value).toBe("");
  });

  it("keeps the form and its values when it fails, and says what the server has against it", async () => {
    const onAdd = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("The server is resting."))
      .mockRejectedValueOnce({ fields: { note: "Say who was there." } });
    render(<FormDrawer onAdd={onAdd} receiptFrom={null} />);
    await press(labels.add);
    await fill("Dinner", "160");
    await today();
    await choose(labels.project, "Office");
    await choose(labels.paidBy, "Ada Berg");
    await press(labels.submit);
    expect(screen.getByText("The server is resting.")).toBeTruthy();
    expect(box(labels.what).value).toBe("Dinner");
    await press(labels.submit);
    expect(button(labels.more).getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Say who was there.")).toBeTruthy();
  });

  it("says that the chosen project hides the new one, shows it, and takes it out again", async () => {
    const answer: data.Expense = { ...(data.expenses[8] as data.Expense), id: "x", what: "Milk" };
    const onUndo = vi.fn(async () => {});
    render(<FormDrawer onAdd={async () => answer} onUndo={onUndo} />);
    await pick(screen.getByRole("combobox"), "Night Shift");
    expect(rows()).toHaveLength(3);
    await press(labels.add);
    await fill("Milk", "3");
    await today();
    await choose(labels.project, "Office");
    await choose(labels.paidBy, "Ada Berg");
    await press(labels.submit);
    await isClosed();
    expect(screen.getByRole("status").textContent).toContain(labels.hidden);
    await press(labels.show);
    expect(rows()).toHaveLength(10);
    await press(labels.undo);
    expect(onUndo).toHaveBeenCalledWith(answer);
    expect(rows()).toHaveLength(9);
    expect(screen.getByRole("status").textContent).toBe(labels.undone("Milk"));
  });

  it("has an address when it is given one, and opens for it", async () => {
    history.replaceState(null, "", "/#new");
    render(<FormDrawer hash="new" />);
    expect(dialog()).toBeTruthy();
    await press(labels.cancel);
    expect(location.hash).toBe("");
    await isClosed();
    await press(labels.add);
    expect(location.hash).toBe("#new");
  });
});
