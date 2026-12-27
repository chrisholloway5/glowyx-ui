// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../../../../packages/ui/test/pass-time";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { MergeDuplicates, type MergeDuplicatesProps } from "./merge-duplicates";
import * as data from "./merge-duplicates-data";

testSectionContract(MergeDuplicates, {
  level: 2,
  data,
  // What stands on the pairs that aren't open, and on buttons that open.
  later: [
    ...Object.values(data.editLabels).filter((word) => typeof word === "string"),
    ...data.pairs
      .slice(1)
      .flatMap((pair) => [
        ...pair.alike,
        ...pair.records.flatMap((record) => [
          ...Object.values(record.values).flat().map(String),
          ...record.linked.map((link) => link.label),
        ]),
      ]),
  ],
});

const record = (
  id: string,
  createdAt: string,
  values: Record<string, unknown>,
  linked: data.DoubleRecord["linked"] = [],
): data.DoubleRecord => ({ id, label: id, createdAt, values, linked });
const pair = (id: string, records: data.DoubleRecord[]): data.DoublePair => ({
  id,
  alike: ["Same e-mail"],
  records,
});
const fields: data.DoubleField[] = [
  { id: "name", label: "Name", edit: true },
  { id: "city", label: "City" },
  { id: "phones", label: "Phones", many: true },
];
const first = pair("p1", [
  record("B", "2026-01-01", { name: "Acme Ltd", city: "Lund", phones: ["1", "2"] }, [
    { label: "orders", count: 3 },
  ]),
  record("A", "2024-01-01", { name: "Acme", city: "", phones: ["2", "3"] }),
]);
const second = pair("p2", [
  record("C", "2024-01-01", { name: "Cee", city: "Ystad" }),
  record("D", "2025-01-01", { name: "Dee", city: "Ystad" }),
]);
const third = pair("p3", [
  record("E", "2024-01-01", { name: "Eel" }),
  record("F", "2025-01-01", { name: "Eel" }),
  record("G", "2023-01-01", { name: "Eel" }),
]);
const some = [first, second, third];

const actions = () => ({
  merge: vi.fn<data.MergeActions["merge"]>(async () => ({ ok: true })),
  notSame: vi.fn<data.MergeActions["notSame"]>(async () => ({ ok: true })),
  undo: vi.fn<data.MergeActions["undo"]>(async () => ({ ok: true })),
});
function later() {
  let resolve: (value: data.MergeAnswer) => void = () => {};
  const promise = new Promise<data.MergeAnswer>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

const heading = () => screen.getByRole("heading", { level: 3 });
const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string, detail = 1) => {
  await passTime(500);
  act(() => button(name).focus());
  fireEvent.click(button(name), { detail });
  await passTime(0);
};
const group = (name: string) => screen.getByRole("group", { name });
const checked = (name: string) =>
  within(group(name))
    .getAllByRole<HTMLInputElement>(name === "Phones" ? "checkbox" : "radio")
    .map((one) => one.checked);
const said = () => document.querySelector("section > [data-slot=announcer]")?.textContent;

describe("MergeDuplicates", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const draw = (props: MergeDuplicatesProps = {}) => {
    const server = actions();
    const view = render(
      <MergeDuplicates pairs={some} fields={fields} actions={server} {...props} />,
    );
    return {
      ...view,
      server,
      again: (more: MergeDuplicatesProps) =>
        view.rerender(
          <MergeDuplicates pairs={some} fields={fields} actions={server} {...props} {...more} />,
        ),
    };
  };

  it.each([
    ["only one has it", { city: "" }, { city: "Lund" }, [false, true], "Only one record has it."],
    ["all say the same", { city: "Lund" }, { city: "Lund" }, [true, false], "Both say the same."],
    ["one holds the other", { city: "Lu" }, { city: "Lund" }, [false, true], "The fuller one."],
    ["they differ", { city: "Ystad" }, { city: "Lund" }, [false, true], "The newer one."],
    ["neither has it", { city: "" }, {}, [true, false], "Nothing"],
  ])("chooses first where %s", (_, one, two, ticks, reason) => {
    draw({
      pairs: [pair("p", [record("A", "2024-01-01", one), record("B", "2025-01-01", two)])],
      fields: [{ id: "city", label: "City" }],
    });
    expect(checked("City")).toEqual(ticks);
    expect(group("City").textContent).toContain(reason);
  });

  it("keeps the older number, and says what stays, what goes and what is dropped", () => {
    draw();
    expect(screen.getByText("A stays.")).toBeTruthy();
    expect(screen.getByText("B goes, and leads to A.")).toBeTruthy();
    expect(screen.getByText("3 orders move over.")).toBeTruthy();
    expect(screen.getByText("Values that are dropped").parentElement?.textContent).toContain(
      "Name: Acme",
    );
  });

  it("marks what differs inside a value, and says so", () => {
    draw();
    const marks = [...document.querySelectorAll("mark")].map((mark) => mark.textContent);
    expect(marks).toContain(" Ltd (differs)");
  });

  it("merges with every chosen value, all phones once, and the mended name", async () => {
    const { server } = draw();
    fireEvent.click(within(group("Phones")).getByRole("checkbox", { name: /^3/ }));
    fireEvent.click(within(group("Name")).getByRole("radio", { name: /Acme$/ }));
    await press("Merge");
    expect(server.merge).toHaveBeenCalledWith({
      pair: "p1",
      keep: "A",
      values: { name: "Acme", city: "Lund", phones: ["1", "2"] },
    });
  });

  it("takes a mended value, and says it was chosen", async () => {
    const { server } = draw();
    fireEvent.click(button("Edit Mended Name"));
    const box = screen.getByRole("textbox");
    fireEvent.change(box, { target: { value: "Acme AB" } });
    fireEvent.keyDown(box, { key: "Enter" });
    await passTime(100);
    expect(checked("Name")).toEqual([false, false]);
    expect(group("Name").textContent).toContain("Chosen by you.");
    await press("Merge");
    expect(server.merge.mock.calls[0]?.[0].values.name).toBe("Acme AB");
  });

  it("goes on to the next pair, with the focus on its heading, and says how many are left", async () => {
    draw();
    await press("Merge");
    expect(heading().textContent).toBe("C and D");
    expect(document.activeElement).toBe(heading());
    await passTime(600);
    expect(said()).toBe("Merged. 2 pairs left");
    expect(screen.getByText("Merged into A")).toBeTruthy();
    await press("Not the same");
    expect(said()).toBeTruthy();
    expect(screen.getByText("Marked as not the same")).toBeTruthy();
    await press("Merge");
    expect(screen.getByRole("heading", { name: "No doubles left" })).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("No doubles left");
  });

  it("takes three at once, keeping the oldest", async () => {
    const { server } = draw({ pairs: [third] });
    expect(heading().textContent).toBe("E, F, and G");
    expect(screen.getByText("E goes, and leads to G.")).toBeTruthy();
    expect(screen.getByText("F goes, and leads to G.")).toBeTruthy();
    await press("Merge");
    expect(server.merge.mock.calls[0]?.[0].keep).toBe("G");
  });

  it("takes it back, once it has arrived", async () => {
    const { server } = draw();
    const slow = later();
    server.merge.mockReturnValueOnce(slow.promise);
    await press("Merge");
    expect(screen.getByText("Merging…")).toBeTruthy();
    await press("Undo");
    fireEvent.click(button("Undo"));
    expect(server.undo).not.toHaveBeenCalled();
    await act(async () => slow.resolve({ ok: true }));
    await passTime(0);
    expect(server.undo.mock.calls).toEqual([["p1"]]);
    expect(heading().textContent).toBe("B and A");
    expect(document.activeElement).toBe(heading());
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("says when it couldn't be undone, and lets one try again", async () => {
    const { server } = draw();
    server.undo.mockResolvedValueOnce({ ok: false });
    await press("Merge");
    await press("Undo");
    expect(screen.getByText("This couldn’t be undone.")).toBeTruthy();
    expect(heading().textContent).toBe("C and D");
    await press("Undo");
    expect(heading().textContent).toBe("B and A");
  });

  it("brings a refused one back with why, and undoes nothing for it", async () => {
    const { server } = draw();
    server.merge.mockResolvedValueOnce({ ok: false, message: "Open invoice." });
    await press("Merge");
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(screen.getByText("3 pairs left")).toBeTruthy();
    // The reader stays on the next one.
    expect(heading().textContent).toBe("C and D");
    server.notSame.mockRejectedValueOnce(new Error("x"));
    await press("Not the same");
    expect(screen.getByText("3 pairs left")).toBeTruthy();
  });

  it("shows why where the refused one is open", async () => {
    const { server } = draw({ pairs: [first] });
    server.merge.mockRejectedValueOnce(undefined);
    await press("Merge");
    expect(screen.getByRole("alert").textContent).toBe(
      "B and A came back: That didn’t work. Try again.",
    );
  });

  it("lets a late refusal of an older try take nothing back", async () => {
    const { server } = draw({ pairs: [first, second] });
    const slow = later();
    server.merge.mockReturnValueOnce(slow.promise);
    await press("Merge");
    await press("Merge");
    await act(async () => slow.resolve({ ok: false, message: "No." }));
    expect(screen.getByText("1 pair left")).toBeTruthy();
    expect(screen.getByText("Merged into C")).toBeTruthy();
  });

  it("doesn't react to a second press on what has taken its place", async () => {
    const { server } = draw();
    await press("Merge");
    await passTime(100);
    fireEvent.click(button("Merge"));
    fireEvent.click(button("Not the same"), { detail: 2 });
    expect(server.merge).toHaveBeenCalledTimes(1);
    expect(server.notSame).not.toHaveBeenCalled();
  });

  it("says when the open pair was changed meanwhile, and begins the choice anew", () => {
    const { again } = draw();
    fireEvent.click(within(group("City")).getAllByRole("radio")[1] as HTMLElement);
    const changed = pair("p1", [
      first.records[0] as data.DoubleRecord,
      record("A", "2024-01-01", { name: "Acme", city: "Kiruna" }),
    ]);
    again({ pairs: [changed, second] });
    expect(
      screen.getByText("These records were changed meanwhile. Check them again."),
    ).toBeTruthy();
    expect(checked("City")).toEqual([true, false]);
  });

  it("goes on when somebody else settled the open pair, and keeps the focus on the page", () => {
    const { again, server } = draw();
    act(() => button("Merge").focus());
    again({ pairs: [second, third] });
    expect(screen.getByText("Somebody else has settled that pair.")).toBeTruthy();
    expect(document.activeElement).toBe(heading());
    fireEvent.click(button("Merge"));
    expect(server.merge).not.toHaveBeenCalled();
    fireEvent.click(button("Dismiss"));
    expect(screen.queryByText("Somebody else has settled that pair.")).toBeNull();
  });

  it("says that the sample changed nothing", async () => {
    render(<MergeDuplicates />);
    await press("Merge");
    await passTime(600);
    expect(screen.getByText("This is a sample: nothing was changed. Pass actions.")).toBeTruthy();
  });

  it("keeps the app's own handlers, name and ref", () => {
    const ref = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    draw({
      ...({ ref, onFocus, onBlur } as MergeDuplicatesProps),
      "aria-label": "Mine",
      "aria-labelledby": undefined,
    });
    const root = screen.getByRole("region", { name: "Mine" });
    act(() => button("Merge").focus());
    act(() => button("Merge").blur());
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
    expect(ref).toHaveBeenCalledWith(root);
  });
});
