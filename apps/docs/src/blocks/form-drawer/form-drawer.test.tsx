// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FormDrawer } from "./form-drawer";
import * as data from "./form-drawer-data";

// It is fetched with the first press, which on a busy machine takes longer than a test waits.
beforeAll(() => import("./form-drawer-form"));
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
  const press = async (name: string) => {
    await act(async () => void fireEvent.click(button(name)));
    // It is fetched with the first press.
    if (name === labels.add)
      await screen.findByRole("dialog", { name: labels.formTitle }, { timeout: 4000 });
  };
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
    expect(await screen.findByRole("dialog", { name: labels.formTitle })).toBeTruthy();
    await press(labels.cancel);
    expect(location.hash).toBe("");
    await isClosed();
    await press(labels.add);
    expect(location.hash).toBe("#new");
  });

  it("says so when the form can't be fetched, and tries again with the next press", async () => {
    vi.doMock("./form-drawer-form", () => {
      throw new Error("offline");
    });
    render(<FormDrawer hash="new" />);
    await userEvent.click(button(labels.add));
    await waitFor(() => expect(line()).toContain(labels.formLost), { timeout: 4000 });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(location.hash).toBe(""));
    vi.doUnmock("./form-drawer-form");
    await press(labels.add);
    expect(line()).not.toContain(labels.formLost);
    expect(location.hash).toBe("#new");
  });

  /** Opens the form and fills in all that is needed. */
  const fillAll = async (what: string, amount: string) => {
    await press(labels.add);
    await fill(what, amount);
    await today();
    await choose(labels.project, "Office");
    await choose(labels.paidBy, "Ada Berg");
  };
  const milk: data.Expense = { ...(data.expenses[8] as data.Expense), id: "x", what: "Milk" };
  const later = () => {
    const waiting: { yes: (value?: unknown) => void; no: (reason: unknown) => void }[] = [];
    const work = vi.fn(
      () => new Promise<never>((yes, no) => void waiting.push({ yes: yes as () => void, no })),
    );
    return { work, waiting };
  };
  const line = () =>
    screen
      .getAllByRole("status")
      .map((one) => one.textContent)
      .join("");

  it("takes a returned no for a no, and shows no words of the browser", async () => {
    const onAdd = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, message: "The month is closed." })
      .mockResolvedValueOnce({ ok: false, errors: { note: "Say who was there." } })
      .mockResolvedValueOnce({ ok: false, canceled: true })
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<FormDrawer onAdd={onAdd} />);
    await fillAll("Milk", "3");
    await press(labels.submit);
    expect(screen.getByText("The month is closed.")).toBeTruthy();
    await press(labels.submit);
    expect(screen.getByText("Say who was there.")).toBeTruthy();
    expect(screen.queryByText("The month is closed.")).toBeNull();
    // Another amount may have helped as well: what was said of the last try doesn't hold this one back.
    await press(labels.submit);
    expect(onAdd).toHaveBeenCalledTimes(3);
    expect(screen.queryByText(labels.notAdded)).toBeNull();
    await press(labels.submit);
    expect(screen.getByText(labels.notAdded)).toBeTruthy();
    expect(screen.queryByText(/fetch/)).toBeNull();
    expect(box(labels.what).value).toBe("Milk");
    expect(rows()).toHaveLength(9);
  });

  it("says what a server has against a field that the form doesn't have", async () => {
    const onAdd = vi.fn().mockRejectedValue({ fields: { account: "This account is closed." } });
    render(<FormDrawer onAdd={onAdd} />);
    await fillAll("Milk", "3");
    await press(labels.submit);
    expect(screen.getByText("This account is closed.")).toBeTruthy();
  });

  it("asks for no receipt any more once the amount is small enough", async () => {
    const onAdd = vi.fn(async () => {});
    render(<FormDrawer onAdd={onAdd} />);
    await fillAll("Lamps", "160");
    await press(labels.submit);
    expect(screen.getByText(labels.needsReceipt("€100"))).toBeTruthy();
    await type(labels.amount, "16");
    expect(screen.queryByText(labels.needsReceipt("€100"))).toBeNull();
    await press(labels.submit);
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  it("offers Undo only where somebody undoes it, and knows which one", async () => {
    const { rerender } = render(<FormDrawer onAdd={async () => milk} />);
    await fillAll("Milk", "3");
    await press(labels.submit);
    await isClosed();
    expect(line()).toContain("Milk");
    expect(screen.queryByRole("button", { name: labels.undo })).toBeNull();
    // Without an answer the server's id isn't known.
    rerender(<FormDrawer onAdd={async () => {}} onUndo={async () => {}} />);
    await fillAll("Bread", "4");
    await press(labels.submit);
    await isClosed();
    expect(line()).toContain("Bread");
    expect(screen.queryByRole("button", { name: labels.undo })).toBeNull();
    // The id alone is enough.
    const onUndo = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce(undefined);
    rerender(<FormDrawer onAdd={async () => ({ id: "y" })} onUndo={onUndo} />);
    await fillAll("Butter", "5");
    await press(labels.submit);
    await isClosed();
    await press(labels.undo);
    expect(onUndo).toHaveBeenCalledWith(
      expect.objectContaining({ id: "y", what: "Butter", amount: "5.00", project: "Office" }),
    );
    expect(line()).toContain(labels.notUndone("Butter"));
    expect(screen.getByText("Butter")).toBeTruthy();
    await press(labels.undo);
    expect(line()).toBe(labels.undone("Butter"));
    expect(screen.queryByText("Butter")).toBeNull();
  });

  it("counts one that was added without an answer once, when the list is fetched again", async () => {
    const onAdd = async () => {};
    const { rerender } = render(<FormDrawer onAdd={onAdd} />);
    await fillAll("Milk", "3");
    await press(labels.submit);
    await isClosed();
    // The same list once more, as a page hands it in that builds it anew each time.
    rerender(<FormDrawer onAdd={onAdd} expenses={data.expenses.map((one) => ({ ...one }))} />);
    expect(rows()).toHaveLength(10);
    rerender(<FormDrawer onAdd={onAdd} expenses={[{ ...milk, id: "e10" }, ...data.expenses]} />);
    expect(rows()).toHaveLength(10);
    expect(screen.getByText(/in 10 expenses/)).toBeTruthy();
  });

  it("lets go of its own once the server has it, and takes it out when the server does", async () => {
    const onAdd = async () => milk;
    const { rerender } = render(<FormDrawer onAdd={onAdd} />);
    await fillAll("Milk", "3");
    await press(labels.submit);
    await isClosed();
    rerender(<FormDrawer onAdd={onAdd} expenses={[milk, ...data.expenses]} />);
    expect(rows()).toHaveLength(10);
    rerender(<FormDrawer onAdd={onAdd} expenses={data.expenses} />);
    expect(rows()).toHaveLength(9);
  });

  it("keeps Undo for the new one when an older one is taken out meanwhile", async () => {
    const undoing = later();
    const onAdd = vi
      .fn()
      .mockResolvedValueOnce(milk)
      .mockResolvedValueOnce({ ...milk, id: "y", what: "Bread" });
    render(<FormDrawer onAdd={onAdd} onUndo={undoing.work} />);
    await fillAll("Milk", "3");
    await act(
      async () => void fireEvent.click(screen.getByRole("checkbox", { name: labels.another })),
    );
    await press(labels.submit);
    await press(labels.undo);
    await fill("Bread", "4");
    await press(labels.submit);
    expect(line()).toContain("Bread");
    await act(async () => undoing.waiting[0]?.yes());
    expect(line()).toContain(labels.undone("Milk"));
    await press(labels.undo);
    expect(undoing.work).toHaveBeenLastCalledWith(expect.objectContaining({ id: "y" }));
  });

  it("changes nothing that is on its way, and stays open while the list is fetched again", async () => {
    const adding = later();
    const { rerender } = render(<FormDrawer onAdd={adding.work} />);
    await fillAll("Milk", "3");
    rerender(<FormDrawer onAdd={adding.work} status="loading" />);
    expect(box(labels.what).value).toBe("Milk");
    await press(labels.submit);
    await type(labels.what, "Something else");
    expect(box(labels.what).value).toBe("Milk");
    await act(async () => adding.waiting[0]?.no(new Error("No.")));
    expect(box(labels.what).value).toBe("Milk");
    await type(labels.what, "Something else");
    expect(box(labels.what).value).toBe("Something else");
  });

  it("keeps the focus at the line when its button goes, unless somebody has gone on", async () => {
    const undoing = later();
    render(<FormDrawer onAdd={async () => milk} onUndo={undoing.work} />);
    await pick(screen.getByRole("combobox"), "Night Shift");
    await fillAll("Milk", "3");
    await press(labels.submit);
    await isClosed();
    act(() => button(labels.show).focus());
    await press(labels.show);
    expect(document.activeElement?.textContent).toContain("Milk");
    act(() => button(labels.undo).focus());
    await press(labels.undo);
    await act(async () => undoing.waiting[0]?.yes());
    expect(document.activeElement?.textContent).toBe(labels.undone("Milk"));
  });

  it("leaves the focus where somebody has gone meanwhile", async () => {
    const undoing = later();
    render(<FormDrawer onAdd={async () => milk} onUndo={undoing.work} />);
    await fillAll("Milk", "3");
    await press(labels.submit);
    await isClosed();
    act(() => button(labels.undo).focus());
    await press(labels.undo);
    act(() => button(labels.add).focus());
    await act(async () => undoing.waiting[0]?.yes());
    expect(document.activeElement).toBe(button(labels.add));
  });
});
