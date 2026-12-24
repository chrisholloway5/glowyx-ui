import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import {
  type Seat,
  SeatPicker,
  type SeatPickerActions,
  SeatPickerList,
  SeatPickerMap,
  type SeatPickerProps,
  SeatPickerSeat,
  seatBlock,
} from "./seat-picker.js";

const zones = [
  { id: "stalls", label: "Stalls", price: 45 },
  { id: "circle", label: "Circle", price: 30 },
];
/** Rows A to C with an aisle after the second of five, and two rows of the circle behind. */
const hall: Seat[] = [
  ...seatBlock({ rows: 3, perRow: 5, aisleAfter: 2, zone: "stalls" }),
  ...seatBlock({ rows: ["D", "E"], perRow: 5, zone: "circle", origin: { x: 0, y: 4 } }),
];
const but = (changes: Record<string, Partial<Seat>>) =>
  hall.map((seat) => ({ ...seat, ...changes[seat.id] }));

const Picker = (props: Partial<Omit<SeatPickerProps, "ref">>) => (
  <SeatPicker seats={hall} zones={zones} currency="EUR" locale="en-IE" {...props} />
);
const seat = (name: string) => screen.getByRole("gridcell", { name: new RegExp(`^${name},`) });
const chosen = () =>
  screen
    .queryAllByRole("gridcell", { selected: true })
    .map((each) => (each as unknown as SVGElement).dataset.seat);
const part = (name: string) =>
  document.querySelector(`[data-slot=seat-picker-${name}]`)?.textContent?.replace(/\u00a0/g, " ");
/** Runs the reader's actions with the ref a page would hold. */
function withActions(props: Partial<Omit<SeatPickerProps, "ref">> = {}) {
  const actions = createRef<SeatPickerActions>();
  const view = render(<Picker {...props} actionsRef={actions} />);
  return {
    ...view,
    best: (...args: Parameters<SeatPickerActions["best"]>) => {
      let found: string[] | null = null;
      act(() => {
        found = actions.current?.best(...args) ?? null;
      });
      return found as string[] | null;
    },
  };
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the plan", () => {
  it("is a grid of rows, with a name for each seat", () => {
    render(
      <Picker
        seats={but({
          "stalls-A-1": { note: "limited view" },
          "stalls-A-2": { status: "taken" },
          "stalls-A-3": { status: "held", price: 50 },
        })}
      />,
    );
    const grid = screen.getByRole("grid", { name: "Seats" });
    expect(grid).toHaveAttribute("aria-multiselectable", "true");
    const rows = within(grid).getAllByRole("row");
    expect(rows).toHaveLength(5);
    expect(
      within(rows[0] as HTMLElement)
        .getAllByRole("gridcell")
        .slice(0, 4)
        .map((each) => each.getAttribute("aria-label")),
    ).toEqual([
      "Row A, seat 1, Stalls, €45.00, free, limited view",
      "Row A, seat 2, Stalls, €45.00, taken",
      "Row A, seat 3, Stalls, €50.00, being booked",
      "Row A, seat 4, Stalls, €45.00, free",
    ]);
    expect(seat("Row A, seat 2")).toHaveAttribute("aria-disabled", "true");
  });

  it("is drawn on a server, and has no violations", async () => {
    expect(renderToString(<Picker />)).toContain('role="grid"');
    const { container } = render(<Picker defaultValue={["stalls-A-1"]} max={2} />);
    await expectNoA11yViolations(container);
  });

  it("hands on className, ref and other props", () => {
    const ref = createRef<HTMLDivElement>();
    render(<SeatPicker ref={ref} seats={[]} className="mt-4" id="seats" />);
    expect(ref.current).toHaveClass("mt-4");
    expect(ref.current).toHaveAttribute("id", "seats");
    expect(screen.queryByRole("gridcell")).toBeNull();
  });

  it("takes other seats and parts from the page", () => {
    render(
      <Picker defaultValue={["stalls-A-1"]}>
        <SeatPickerMap
          showZoom={false}
          renderSeat={(each, state) => (
            <SeatPickerSeat seat={each} {...state} className="opacity-90">
              <text data-testid="own">{each.row}</text>
            </SeatPickerSeat>
          )}
        />
      </Picker>,
    );
    // The tick takes its place in the one that is chosen.
    expect(screen.getAllByTestId("own")).toHaveLength(24);
    expect(seat("Row A, seat 1")).toHaveClass("opacity-90");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("choosing", () => {
  it("adds and takes away with a press", () => {
    const onValueChange = vi.fn();
    render(<Picker onValueChange={onValueChange} />);
    fireEvent.click(seat("Row B, seat 2"));
    fireEvent.click(seat("Row B, seat 3"));
    expect(chosen()).toEqual(["stalls-B-2", "stalls-B-3"]);
    fireEvent.click(seat("Row B, seat 2"));
    expect(chosen()).toEqual(["stalls-B-3"]);
    expect(
      onValueChange.mock.calls.map(([value, { reason, ids }]) => [value, reason, ids]),
    ).toEqual([
      [["stalls-B-2"], "choose", ["stalls-B-2"]],
      [["stalls-B-2", "stalls-B-3"], "choose", ["stalls-B-3"]],
      [["stalls-B-3"], "remove", ["stalls-B-2"]],
    ]);
  });

  it("leaves a value that its owner keeps, and does nothing when it is read only or disabled", () => {
    const { rerender } = render(<Picker value={["stalls-A-1"]} />);
    fireEvent.click(seat("Row B, seat 2"));
    expect(chosen()).toEqual(["stalls-A-1"]);
    rerender(<Picker value={["stalls-A-1"]} readOnly />);
    expect(screen.getByRole("grid")).toHaveAttribute("aria-readonly", "true");
    expect(screen.queryByRole("button", { name: /^Remove/ })).toBeNull();
    const onValueChange = vi.fn();
    for (const off of [{ readOnly: true }, { disabled: true }]) {
      rerender(<Picker value={["stalls-A-1"]} {...off} onValueChange={onValueChange} />);
      fireEvent.click(seat("Row A, seat 1"));
    }
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("says why a seat can't be had", () => {
    vi.useFakeTimers();
    render(<Picker seats={but({ "stalls-A-2": { status: "taken" } })} />);
    fireEvent.click(seat("Row A, seat 2"));
    expect(chosen()).toEqual([]);
    expect(part("notice")).toBe("Row A, seat 2 is taken.");
    act(() => vi.advanceTimersByTime(600));
    expect(document.querySelector("[data-slot=announcer]")).toHaveTextContent(
      "Row A, seat 2 is taken.",
    );
    fireEvent.click(seat("Row A, seat 1"));
    expect(part("notice")).toBeUndefined();
  });

  it("explains a press at the limit, and moves the one seat when there is only one", () => {
    const onLimit = vi.fn();
    const { rerender } = render(
      <Picker max={2} defaultValue={["stalls-A-1", "stalls-A-2"]} onLimit={onLimit} />,
    );
    fireEvent.click(seat("Row B, seat 1"));
    expect(chosen()).toEqual(["stalls-A-1", "stalls-A-2"]);
    expect(part("notice")).toBe("That is all 2 seats. Take one out to choose another.");
    expect(onLimit).toHaveBeenCalledExactlyOnceWith(2);
    rerender(<Picker key="one" max={1} defaultValue={["stalls-A-1"]} onLimit={onLimit} />);
    expect(screen.getByRole("grid")).not.toHaveAttribute("aria-multiselectable", "true");
    fireEvent.click(seat("Row B, seat 1"));
    expect(chosen()).toEqual(["stalls-B-1"]);
    expect(onLimit).toHaveBeenCalledTimes(1);
  });

  it("lets go of a seat that somebody else has taken, and names it", () => {
    const onValueChange = vi.fn();
    const value = ["stalls-A-1", "stalls-A-2"];
    const { rerender } = render(<Picker defaultValue={value} onValueChange={onValueChange} />);
    const seats = but({ "stalls-A-2": { status: "taken" } });
    rerender(<Picker seats={seats} defaultValue={value} onValueChange={onValueChange} />);
    expect(chosen()).toEqual(["stalls-A-1"]);
    expect(part("notice")).toBe("Somebody else was quicker: Row A, seat 2. Your other seats stay.");
    expect(onValueChange.mock.calls).toEqual([
      [["stalls-A-1"], { reason: "taken", ids: ["stalls-A-2"], event: undefined }],
    ]);
  });

  it("keeps the choice while the seats are still on their way, and taken ones in a finished booking", () => {
    const { rerender } = render(<Picker seats={[]} defaultValue={["stalls-A-1"]} />);
    rerender(<Picker defaultValue={["stalls-A-1"]} />);
    expect(chosen()).toEqual(["stalls-A-1"]);
    rerender(
      <Picker
        key="booked"
        readOnly
        seats={but({ "stalls-A-1": { status: "taken" } })}
        value={["stalls-A-1"]}
      />,
    );
    expect(chosen()).toEqual(["stalls-A-1"]);
  });

  it("warns of a free seat that would be left alone, with noGaps", () => {
    const { rerender } = render(<Picker />);
    fireEvent.click(seat("Row A, seat 2"));
    expect(part("lonely")).toBeUndefined();
    rerender(<Picker noGaps />);
    expect(part("lonely")).toBe("Row A, seat 1 would be left alone. Can you move along by one?");
    // It is a word and no lock.
    expect(chosen()).toEqual(["stalls-A-2"]);
    fireEvent.click(seat("Row A, seat 1"));
    expect(part("lonely")).toBeUndefined();
  });
});

describe("the keys", () => {
  it("have one stop, and arrows that go over an aisle to the nearest seat", async () => {
    const user = userEvent.setup();
    render(<Picker seats={but({ "stalls-A-1": { status: "taken" } })} />);
    await user.tab();
    expect(seat("Row A, seat 2")).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(seat("Row A, seat 3")).toHaveFocus();
    await user.keyboard("{ArrowDown}{ArrowLeft}");
    expect(seat("Row B, seat 2")).toHaveFocus();
    await user.keyboard("{End}");
    expect(seat("Row B, seat 5")).toHaveFocus();
    await user.keyboard("{Home}{ArrowUp}");
    // A taken one can be reached, and says why it can't be chosen.
    expect(seat("Row A, seat 1")).toHaveFocus();
    await user.keyboard(" ");
    expect(part("notice")).toBe("Row A, seat 1 is taken.");
    await user.keyboard("{ArrowDown} {ArrowRight}{Enter}");
    expect(chosen()).toEqual(["stalls-B-1", "stalls-B-2"]);
    expect(
      screen.getAllByRole("gridcell").filter((each) => each.getAttribute("tabindex") === "0"),
    ).toEqual([seat("Row B, seat 2")]);
  });

  it("begin at the seat that is chosen, and tell about it", async () => {
    render(<Picker defaultValue={["circle-E-4"]} />);
    await userEvent.tab();
    expect(seat("Row E, seat 4")).toHaveFocus();
    expect(part("details")).toBe("Row E, seat 4, Circle, €30.00, chosen");
  });
});

describe("a press on a small plan", () => {
  it("comes closer and chooses nothing", () => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(60);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(60);
    render(<Picker />);
    expect(part("details")).toBe("Press the plan to come closer.");
    fireEvent.click(seat("Row A, seat 1"), { detail: 1 });
    expect(chosen()).toEqual([]);
    // A screen reader's press has no place, and knows which seat it means.
    fireEvent.click(seat("Row A, seat 1"), { detail: 0 });
    expect(chosen()).toEqual(["stalls-A-1"]);
  });
});

describe("the best seats", () => {
  it("are side by side when there are any", () => {
    const { best } = withActions();
    const found = best(3, { zone: "stalls" });
    expect(found).toHaveLength(3);
    expect(new Set(found?.map((id) => id.slice(0, 8))).size).toBe(1);
    expect(chosen().sort()).toEqual([...(found ?? [])].sort());
    expect(part("notice")).toBe("Chosen for you: Row B, seats 3, 4, 5.");
  });

  it("are split only when they must, and say so", () => {
    const { best } = withActions({ max: 4 });
    expect(best(9, { zone: "stalls" })).toHaveLength(4);
    expect(part("notice")).toMatch(/^There are no 4 seats side by side\. The nearest are chosen:/);
  });

  it("are none when none are asked for", () => {
    const { best } = withActions({ defaultValue: ["stalls-A-1"] });
    expect(best(0)).toEqual([]);
    expect(chosen()).toEqual([]);
    expect(part("notice")).toBeUndefined();
  });

  it("leave the choice when there aren't enough", () => {
    const { best } = withActions({
      seats: hall.map((each) => ({ ...each, status: "taken" as const })),
    });
    expect(best(2)).toBeNull();
    expect(part("notice")).toBe("There are no 2 free seats here.");
  });
});

describe("the list", () => {
  it("has a line and a cross for each seat, and the sum", async () => {
    render(<Picker max={4} defaultValue={["stalls-A-1", "circle-E-4"]} />);
    const list = screen.getByRole("group", { name: "Your seats" });
    expect(part("count")).toBe("2 of 4");
    expect(
      within(list)
        .getAllByRole("listitem")
        .map((each) => each.textContent),
    ).toEqual(["Row A, seat 1Stalls€45.00", "Row E, seat 4Circle€30.00"]);
    expect(part("total")).toBe("Total€75.00");
    await userEvent.click(screen.getByRole("button", { name: "Remove Row A, seat 1" }));
    expect(chosen()).toEqual(["circle-E-4"]);
    expect(screen.getByRole("button", { name: "Remove Row E, seat 4" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Remove Row E, seat 4" }));
    expect(list).toHaveFocus();
    expect(part("empty")).toBe("No seats chosen yet.");
    expect(part("total")).toBeUndefined();
  });

  it("goes on to the next cross when its owner lets the seat go later", async () => {
    const value = ["stalls-A-1", "stalls-A-2"];
    const { rerender } = render(<Picker value={value} />);
    const cross = (number: number) =>
      screen.getByRole("button", { name: `Remove Row A, seat ${number}` });
    await userEvent.click(cross(1));
    rerender(<Picker value={value} noGaps />);
    expect(cross(1)).toHaveFocus();
    rerender(<Picker value={["stalls-A-2"]} />);
    expect(cross(2)).toHaveFocus();
    // Not when somebody has gone elsewhere meanwhile.
    await userEvent.click(cross(2));
    act(() => seat("Row C, seat 3").focus());
    rerender(<Picker value={[]} />);
    expect(seat("Row C, seat 3")).toHaveFocus();
  });

  it("has no prices when there are none", () => {
    render(
      <SeatPicker seats={hall} defaultValue={["stalls-A-1"]}>
        <SeatPickerList />
      </SeatPicker>,
    );
    expect(part("list")).toBe("Your seats1Row A, seat 1");
  });
});

it("has a legend of the zones, the signs that occur and the notes", () => {
  render(
    <Picker
      seats={but({ "stalls-A-1": { note: "wheelchair" }, "stalls-A-2": { status: "taken" } })}
    />,
  );
  expect(
    within(screen.getByRole("list", { name: "What the signs mean" }))
      .getAllByRole("listitem")
      .map((each) => each.textContent),
  ).toEqual(["Stalls€45.00", "Circle€30.00", "Your choice", "Taken", "wheelchair"]);
});

describe("in a form", () => {
  it("sends each seat, and goes back on a reset", async () => {
    const { container } = render(
      <form>
        <Picker name="seats" defaultValue={["stalls-A-1"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = container.querySelector("form") as HTMLFormElement;
    fireEvent.click(seat("Row A, seat 2"));
    expect(new FormData(form).getAll("seats")).toEqual(["stalls-A-1", "stalls-A-2"]);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(chosen()).toEqual(["stalls-A-1"]));
  });

  it("lets a seat that is taken by now go again after a reset", async () => {
    const seats = but({ "stalls-A-1": { status: "taken" } });
    render(
      <form>
        <Picker seats={seats} defaultValue={["stalls-A-1"]} />
        <button type="reset">Reset</button>
      </form>,
    );
    expect(chosen()).toEqual([]);
    fireEvent.click(seat("Row B, seat 1"));
    expect(part("notice")).toBeUndefined();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(part("notice")).toMatch(/^Somebody else was quicker/));
    expect(chosen()).toEqual([]);
  });

  it("takes its line away with a reset", async () => {
    render(
      <form>
        <Picker seats={but({ "stalls-A-1": { status: "taken" } })} />
        <button type="reset">Reset</button>
      </form>,
    );
    fireEvent.click(seat("Row A, seat 1"));
    expect(part("notice")).toBe("Row A, seat 1 is taken.");
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    await vi.waitFor(() => expect(part("notice")).toBeUndefined());
  });

  it("can be required, and takes its Field's label", async () => {
    render(
      <Form>
        <Field name="seats">
          <FieldLabel>Where to sit</FieldLabel>
          <Picker required />
          <FieldError match="valueMissing">Choose a seat.</FieldError>
        </Field>
        <button type="submit">Go on</button>
      </Form>,
    );
    expect(screen.getByRole("grid", { name: "Where to sit" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Go on" }));
    expect(await screen.findByText("Choose a seat.")).toBeInTheDocument();
    expect(seat("Row A, seat 1")).toHaveFocus();
  });
});

it("draws only the seat that changes, and the one that Tab went to before", () => {
  const renderSeat = vi.fn((each: Seat, state: { selected: boolean; active: boolean }) => (
    <SeatPickerSeat seat={each} {...state} />
  ));
  render(
    <Picker defaultValue={["stalls-A-1"]}>
      <SeatPickerMap renderSeat={renderSeat} />
    </Picker>,
  );
  renderSeat.mockClear();
  fireEvent.click(seat("Row B, seat 2"));
  expect(new Set(renderSeat.mock.calls.map(([{ id }]) => id))).toEqual(
    new Set(["stalls-A-1", "stalls-B-2"]),
  );
});
