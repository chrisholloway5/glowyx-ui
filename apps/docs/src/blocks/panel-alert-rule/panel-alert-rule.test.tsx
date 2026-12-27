// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../../../../packages/ui/test/pass-time";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { PanelAlertRule, type PanelAlertRuleProps } from "./panel-alert-rule";
import * as data from "./panel-alert-rule-data";
import { handyStep, wouldRing } from "./panel-alert-rule-math";

testSectionContract(PanelAlertRule, {
  level: 2,
  data,
});

const MINUTE = 60_000;
/** A point every ten minutes. `null` is a value that nobody knows, `"-"` a missing point. */
const series = (values: (number | null | "-")[]) =>
  values.flatMap((value, at) => (value === "-" ? [] : [{ at: at * 10 * MINUTE, value }]));
const rule = (more: Partial<data.AlertRule> = {}): data.AlertRule => ({
  direction: "below",
  limit: 40,
  minutes: 20,
  people: ["ana"],
  way: "email",
  on: true,
  ...more,
});
const spans = (values: (number | null | "-")[], more: Partial<data.AlertRule> = {}) =>
  wouldRing(series(values), rule(more)).map(({ from, to }) => [from / MINUTE, to / MINUTE]);

describe("wouldRing", () => {
  it.each([
    ["nothing below", [50, 60, 40], {}, []],
    ["too short", [50, 30, 50, 50], {}, []],
    ["just long enough", [50, 30, 30, 50], {}, [[30, 30]]],
    ["longer", [50, 30, 30, 30, 30, 50], {}, [[30, 50]]],
    ["to the end", [50, 30, 30, 30], {}, [[30, 30]]],
    [
      "rings once while it swings under the way back",
      [30, 30, 30, 45, 30, 45, 60],
      { back: 50 },
      [[20, 60]],
    ],
    [
      "rings again without a way back",
      [30, 30, 30, 45, 30, 30, 30, 45],
      {},
      [
        [20, 30],
        [60, 70],
      ],
    ],
    [
      "rings on when it began between two points, and the next is short of the way back",
      [30, 30, 45, 30, 30, 45, 60],
      { minutes: 15, back: 50 },
      [[15, 60]],
    ],
    ["a way back on the wrong side is the limit", [30, 30, 30, 40], { back: 10 }, [[20, 30]]],
    ["above", [50, 70, 70, 70, 50], { direction: "above" as const, limit: 60 }, [[30, 40]]],
    [
      "above, with a way back",
      [70, 70, 70, 55, 70, 40],
      { direction: "above" as const, limit: 60, back: 50 },
      [[20, 50]],
    ],
    ["a gap ends it", [30, "-", "-", "-", 30, 30] as const, { minutes: 10 }, [[50, 50]]],
    ["a value nobody knows ends nothing by itself", [30, null, 30, 30], {}, [[20, 30]]],
    [
      "a gap rings with no news",
      [50, 50, 50, "-", "-", "-", 50] as const,
      { noNews: true },
      [[40, 60]],
    ],
    ["a short gap doesn't", [50, 50, "-", "-", 50] as const, { noNews: true, minutes: 60 }, []],
    ["at once", [50, 30, 50], { minutes: 0 }, [[10, 20]]],
    [
      "no news up to the end rings",
      [50, 50, 50, null, null, null, null],
      { noNews: true },
      [[40, 60]],
    ],
    [
      "no news from the start on rings",
      [null, null, null, null, 50, 50],
      { noNews: true },
      [[20, 40]],
    ],
    ["and neither does without it", [null, null, null, null, 50, null, null, null, null], {}, []],
  ])("%s", (_, values, more, expected) => {
    expect(spans([...values], more)).toEqual(expected);
  });

  it("takes points in any order, and leaves out times that can't be read", () => {
    const points = [...series([30, 30, 30]).reverse(), { at: "soon", value: 0 }];
    expect(wouldRing(points, rule())).toEqual([{ from: 20 * MINUTE, to: 20 * MINUTE }]);
    expect(wouldRing([], rule())).toEqual([]);
  });

  it("takes times as they are written", () => {
    const points = series([30, 30, 30]).map(({ at, value }) => ({
      at: new Date(at).toISOString(),
      value,
    }));
    expect(wouldRing(points, rule())).toEqual([{ from: 20 * MINUTE, to: 20 * MINUTE }]);
  });
});

it.each([
  [120, 1],
  [250, 2],
  [600, 5],
  [900, 10],
  [0.25, 0.002],
])("goes through a range of %d in steps of %d", (range, step) => {
  expect(handyStep(range)).toBeCloseTo(step, 9);
});

const HOUR = 60 * MINUTE;
const figure = (values: (number | null)[]): data.Figure => ({
  label: "Orders",
  points: values.map((value, at) => ({ at: Date.UTC(2026, 3, 1) + at * HOUR, value })),
});
const flat = figure([50, 50, 30, 30, 30, 50, 60, 40]);

const actions = () => ({
  save: vi.fn<data.RuleActions["save"]>(async () => ({ ok: true })),
  remove: vi.fn<data.RuleActions["remove"]>(async () => ({ ok: true })),
});
const slider = () => screen.getByRole("slider", { name: "Limit" });
const limit = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Limit" });
const press = (name: string, detail = 1) =>
  fireEvent.click(screen.getByRole("button", { name }), { detail });
const said = () => document.querySelector("section > [data-slot=announcer]")?.textContent;

describe("PanelAlertRule", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const draw = (props: PanelAlertRuleProps = {}) => {
    const server = actions();
    const view = render(<PanelAlertRule figure={flat} actions={server} {...props} />);
    return {
      ...view,
      server,
      again: (more: PanelAlertRuleProps) =>
        view.rerender(<PanelAlertRule figure={flat} actions={server} {...props} {...more} />),
    };
  };

  it("takes a figure that is no number for one that nobody knows", () => {
    // What dividing by nothing gives.
    draw({ figure: figure([50, Number.NaN, 30, 30, Number.POSITIVE_INFINITY, 50]) });
    expect(document.querySelector("figure")?.outerHTML).not.toMatch(/NaN|Infinity|∞/);
    expect(document.querySelectorAll("[data-slot=panel-alert-rule-line]")).toHaveLength(3);
  });

  it("reads as one sentence, and says how often it would have rung once it rests", async () => {
    draw({ defaultValue: rule({ minutes: 60, people: ["ana", "bo"] }) });
    expect(
      screen.getByRole("group", {
        name: "When Orders falls below 40 for 60 minutes, tell Ana Ruiz and Bo Ek by e-mail.",
      }),
    ).toBeTruthy();
    expect(screen.getByText("It would have rung once in 7 hours")).toBeTruthy();
    expect(said()).toBeFalsy();
    fireEvent.keyDown(slider(), { key: "Home" });
    await passTime(700);
    expect(said()).toBe("It would never have rung in 7 hours.");
  });

  it("moves the line by keys, and the field with it", () => {
    const onValueChange = vi.fn();
    draw({ onValueChange });
    const now = () => Number(slider().getAttribute("aria-valuenow"));
    const low = Number(slider().getAttribute("aria-valuemin"));
    const high = Number(slider().getAttribute("aria-valuemax"));
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(now()).toBe(41);
    expect(limit().value).toBe("41");
    fireEvent.keyDown(slider(), { key: "ArrowLeft" });
    fireEvent.keyDown(slider(), { key: "ArrowRight" });
    fireEvent.keyDown(slider(), { key: "ArrowDown" });
    expect(now()).toBe(40);
    fireEvent.keyDown(slider(), { key: "PageUp" });
    expect(now()).toBe(50);
    fireEvent.keyDown(slider(), { key: "PageDown" });
    fireEvent.keyDown(slider(), { key: "Home" });
    fireEvent.keyDown(slider(), { key: "Home" });
    expect(now()).toBe(low);
    fireEvent.keyDown(slider(), { key: "End" });
    expect(now()).toBe(high);
    expect(onValueChange).toHaveBeenLastCalledWith(expect.objectContaining({ limit: high }));
    fireEvent.keyDown(slider(), { key: "a" });
    expect(now()).toBe(high);
  });

  it("says never, too often and no figures", () => {
    draw({ defaultValue: rule({ limit: 1 }) });
    expect(screen.getByText("It would never have rung in 7 hours.")).toBeTruthy();
    cleanup();
    const swinging = figure(Array.from({ length: 40 }, (_, at) => (at % 2 ? 60 : 30)));
    draw({ figure: swinging, defaultValue: rule({ minutes: 0 }) });
    expect(screen.getByText("20 times: too many?")).toBeTruthy();
    cleanup();
    draw({ figure: figure([null]) });
    expect(screen.getByText(/No figures yet/)).toBeTruthy();
    expect(screen.queryByRole("slider")).toBeNull();
  });

  it("thins 10,000 points, and breaks the line where nobody knows", () => {
    const many = figure(Array.from({ length: 10_000 }, (_, at) => (at === 5_000 ? null : at % 90)));
    const holes = figure([1, 2, null, 3, 4]);
    draw({ figure: many });
    const drawn = [...document.querySelectorAll("[data-slot=panel-alert-rule-line]")];
    const points = drawn.flatMap((line) => (line.getAttribute("points") ?? "").split(" "));
    expect(points.length).toBeLessThanOrEqual(600);
    cleanup();
    draw({ figure: holes });
    expect(document.querySelectorAll("[data-slot=panel-alert-rule-line]")).toHaveLength(2);
  });

  it("draws the usual line, the rings and who made it", () => {
    const view = draw({ usual: () => 45, madeBy: { name: "Bo Ek", at: "2026-03-02T10:00:00Z" } });
    expect(document.querySelector("[data-slot=panel-alert-rule-usual]")).toBeTruthy();
    expect(screen.getByText("Dashed: the usual")).toBeTruthy();
    expect(screen.getByText("Made by Bo Ek on March 2.")).toBeTruthy();
    expect(document.querySelector("[data-slot=panel-alert-rule-rings]")?.getAttribute("d")).toMatch(
      /^M[^M]+z$/,
    );
    view.again({ madeBy: { name: "Cy Gone", at: "2026-03-02T10:00:00Z" } });
    expect(screen.getByText(/who is no longer in the list/)).toBeTruthy();
  });

  // ---- A figure of any size, and a line that stays under the hand.

  const now = () => Number(slider().getAttribute("aria-valuenow"));
  const chart = () => screen.getByRole("figure").firstElementChild as HTMLElement;
  /** A chart of 200 px in height. */
  const lay = () => {
    vi.spyOn(chart(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 400, 200));
  };
  const point = (type: string, target: Element | Window, y: number, pointerType = "mouse") => {
    const event = new MouseEvent(type, {
      ...{ bubbles: true, cancelable: true, clientX: 200, clientY: y, buttons: 1, button: 0 },
    });
    Object.defineProperties(event, {
      pointerId: { value: 1 },
      isPrimary: { value: true },
      pointerType: { value: pointerType },
    });
    act(() => void target.dispatchEvent(event));
  };

  it("sets a limit on a share between 0 and 1, and writes all its digits", () => {
    const share = figure([0.02, 0.05, 0.03, 0.08, 0.04]);
    draw({ figure: share, defaultValue: rule({ limit: 0.05 }) });
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(now()).toBeCloseTo(0.0505, 6);
    expect(limit().value).toBe("0.0505");
    fireEvent.keyDown(slider(), { key: "Home" });
    expect(now()).toBeGreaterThanOrEqual(0);
    expect(now()).toBeLessThan(0.02);
    cleanup();
    draw({
      figure: figure([0.0002, 0.0009, 0.0004]),
      defaultValue: rule({ limit: 0.0005 }),
    });
    expect(slider().getAttribute("aria-valuetext")).toBe("0.0005");
    expect(limit().value).toBe("0.0005");
  });

  it("keeps the scale while a limit from far outside is dragged, also under new figures", () => {
    const { again } = draw({ defaultValue: rule({ limit: 1_000 }) });
    lay();
    point("pointerdown", chart(), 100);
    const half = now();
    expect(half).toBeGreaterThan(400);
    point("pointermove", window, 100);
    expect(now()).toBe(half);
    again({ figure: figure([50, 5_000, 20]) });
    point("pointermove", window, 100);
    expect(now()).toBe(half);
    point("pointerup", window, 100);
    expect(now()).toBe(half);
  });

  it("puts the limit back with Escape, and nothing waits to be saved", () => {
    draw();
    lay();
    point("pointerdown", chart(), 20);
    expect(now()).not.toBe(40);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(now()).toBe(40);
    expect(screen.queryByText("Not saved yet")).toBeNull();
  });

  it("takes the line where it is held, without a jump", () => {
    draw();
    lay();
    const line = (Number.parseFloat(slider().style.top) / 100) * 200;
    point("pointerdown", slider(), line + 8);
    expect(now()).toBe(40);
    point("pointerup", window, line + 8);
    expect(now()).toBe(40);
  });

  it("lets a finger scroll the page over the chart, and takes it at the handle", () => {
    draw();
    lay();
    point("pointerdown", chart(), 20, "touch");
    point("pointerup", window, 20, "touch");
    expect(now()).toBe(40);
    const handle = document.querySelector("[data-slot=panel-alert-rule-handle]") as HTMLElement;
    point("pointerdown", handle, 100, "touch");
    point("pointermove", window, 40, "touch");
    expect(now()).toBeGreaterThan(40);
    point("pointerup", window, 40, "touch");
  });

  it("leaves Alt and an arrow key to the browser", () => {
    draw();
    expect(fireEvent.keyDown(slider(), { key: "ArrowLeft", altKey: true })).toBe(true);
    expect(now()).toBe(40);
  });

  it("breaks the line where points are missing, draws one that is alone, and says how long", () => {
    const at = (hour: number, value: number) => ({ at: Date.UTC(2026, 3, 1) + hour * HOUR, value });
    const points = [at(0, 50), at(1, 60), at(2, 50), at(9, 55), at(16, 50), at(17, 52), at(18, 50)];
    draw({ figure: { label: "Orders", points } });
    const drawn = [...document.querySelectorAll("[data-slot=panel-alert-rule-line]")].map(
      (line) => (line.getAttribute("points") ?? "").split(" ").length,
    );
    expect(drawn).toEqual([3, 2, 3]);
    expect(screen.getByText("Nobody knows the figure for 14 hours of it.")).toBeTruthy();
  });

  it("shows and saves the way back that counts", async () => {
    const { server } = draw({ defaultValue: rule({ limit: 40, back: 10 }) });
    const back = screen.getByRole<HTMLInputElement>("textbox", { name: "Quiet again from" });
    expect(back.value).toBe("40");
    press("Save");
    await passTime(0);
    expect(server.save.mock.calls[0]?.[0].back).toBe(40);
  });

  it("says the unit with the limit", () => {
    draw({ figure: { ...flat, unit: "an hour" }, defaultValue: rule({ minutes: 1 }) });
    expect(slider().getAttribute("aria-valuetext")).toBe("40 an hour");
    expect(
      screen.getByText(/^When Orders falls below 40 an hour for 1 minute, tell Ana Ruiz/),
    ).toBeTruthy();
  });

  it("draws nothing outside the chart for a usual figure that isn't one", () => {
    draw({ usual: (at) => (at % 2 ? 45 : Number.NaN) });
    expect(document.querySelector("section")?.innerHTML).not.toContain("NaN");
  });

  it("takes a plain day for that day everywhere, and writes the ends of the scale", () => {
    draw({ madeBy: { name: "Bo Ek", at: "2026-03-02" }, timeZone: "America/New_York" });
    expect(screen.getByText("Made by Bo Ek on March 2.")).toBeTruthy();
    expect(screen.getByText("63")).toBeTruthy();
    expect(screen.getByText("27")).toBeTruthy();
  });

  it("asks for a way that is there", async () => {
    const { server } = draw({ defaultValue: rule({ way: "pager" }) });
    expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "How" }).value).toBe("");
    press("Save");
    expect(screen.getByRole("alert").textContent).toBe("Choose how to tell.");
    expect(server.save).not.toHaveBeenCalled();
  });

  it("says when no answer comes, and lets people try again", async () => {
    const { server } = draw();
    server.save.mockReturnValueOnce(new Promise(() => {}));
    press("Save");
    await passTime(31_000);
    expect(screen.getByRole("alert").textContent).toBe(
      "No answer yet: nobody knows whether it arrived. Try again.",
    );
    press("Save");
    await passTime(0);
    expect(server.save).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Saved")).toBeTruthy();
  });

  it("takes no focus from somebody who has pressed beside it", async () => {
    const { again } = draw();
    act(() => screen.getByRole("checkbox", { name: "Bo Ek" }).focus());
    await act(async () => screen.getByRole("checkbox", { name: "Bo Ek" }).blur());
    again({ people: data.people.slice(0, 2) });
    expect(document.activeElement).toBe(document.body);
  });

  it("saves once, says so only for what was sent, and stands two presses", async () => {
    let done: (value: { ok: boolean }) => void = () => {};
    const { server } = draw();
    server.save.mockReturnValueOnce(
      new Promise((resolve) => {
        done = resolve;
      }),
    );
    press("Save");
    press("Save");
    expect(server.save).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Saving…")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: "Bo Ek" }));
    await act(async () => done({ ok: true }));
    expect(screen.getByText("Not saved yet")).toBeTruthy();
    press("Save");
    await passTime(0);
    expect(screen.getByText("Saved")).toBeTruthy();
    expect(server.save.mock.calls[1]?.[0].people).toEqual(["ana", "shop", "bo"]);
  });

  it("says why it couldn't be saved, for a refusal and for an error", async () => {
    const { server } = draw();
    server.save.mockResolvedValueOnce({ ok: false, message: "Too many rules." });
    press("Save");
    await passTime(0);
    expect(screen.getByRole("alert").textContent).toBe("Too many rules.");
    server.save.mockRejectedValueOnce(undefined);
    press("Save");
    await passTime(0);
    expect(screen.getByRole("alert").textContent).toBe("That didn’t work. Try again.");
    press("Save");
    await passTime(0);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("asks for somebody to tell and for a limit before saving", async () => {
    const { server } = draw({ defaultValue: rule({ people: [] }) });
    press("Save");
    expect(screen.getByRole("alert").textContent).toBe("Choose somebody to tell.");
    expect(screen.queryByText("Not saved yet")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "On" }));
    expect(screen.getByText("Switched off: it tells nobody.")).toBeTruthy();
    press("Save");
    await passTime(0);
    expect(server.save).toHaveBeenCalledTimes(1);
    fireEvent.change(limit(), { target: { value: "" } });
    fireEvent.blur(limit());
    press("Save");
    expect(screen.getByRole("alert").textContent).toBe("Give a limit and a time before saving.");
    expect(server.save).toHaveBeenCalledTimes(1);
  });

  it("asks before removing, and leaves the focus somewhere sensible", async () => {
    const { server } = draw();
    press("Remove rule");
    expect(document.activeElement?.textContent).toBe("Keep it");
    press("Keep it");
    expect(document.activeElement?.textContent).toBe("Remove rule");
    press("Remove rule");
    press("Remove it for good", 2);
    expect(server.remove).not.toHaveBeenCalled();
    press("Remove it for good");
    await passTime(0);
    expect(server.remove).toHaveBeenCalledTimes(1);
    expect(document.activeElement?.textContent).toBe("The rule is removed.");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("keeps a controlled rule until the app changes it", () => {
    const onValueChange = vi.fn();
    const { again } = draw({ value: rule(), onValueChange });
    fireEvent.click(screen.getByRole("checkbox", { name: "Bo Ek" }));
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Bo Ek" }).checked).toBe(false);
    expect(onValueChange).toHaveBeenCalled();
    again({ value: rule({ limit: 55 }) });
    expect(limit().value).toBe("55");
    // Somebody else's rule doesn't wait to be saved here.
    expect(screen.queryByText("Not saved yet")).toBeNull();
  });

  it("keeps the focus when the person, or the chart, that had it goes", () => {
    const { again } = draw();
    screen.getByRole("checkbox", { name: "Bo Ek" }).focus();
    again({ people: data.people.slice(0, 2) });
    expect(document.activeElement).toBe(screen.getByRole("group", { name: /^When Orders/ }));
    slider().focus();
    again({ figure: figure([]) });
    expect(document.activeElement).toBe(screen.getByRole("group", { name: /^When Orders/ }));
    screen.getByRole<HTMLElement>("button", { name: "Save" }).focus();
    again({ people: data.people.slice(0, 1) });
    expect(document.activeElement?.textContent).toBe("Save");
  });

  it("doesn't save somebody who is gone from the list", async () => {
    const { server, again } = draw({ defaultValue: rule({ people: ["ana", "bo"] }) });
    again({ people: data.people.slice(0, 2) });
    press("Save");
    await passTime(0);
    expect(server.save.mock.calls[0]?.[0].people).toEqual(["ana"]);
    again({ people: data.people.slice(1, 2) });
    press("Save");
    expect(screen.getByRole("alert").textContent).toBe("Choose somebody to tell.");
  });

  it("can't be kept once the removal is on its way", () => {
    const { server } = draw();
    server.remove.mockReturnValueOnce(new Promise(() => {}));
    press("Remove rule");
    press("Remove it for good");
    press("Keep it");
    expect(screen.getByRole("button", { name: /Remove it for good/ })).toBeTruthy();
  });

  it("says that the sample sent nothing", async () => {
    render(<PanelAlertRule />);
    press("Save");
    await passTime(600);
    expect(screen.getByText("This is a sample: nothing was sent. Pass actions.")).toBeTruthy();
  });

  it("keeps the app's own handlers, name and ref", () => {
    const ref = vi.fn();
    const onKeyDown = vi.fn();
    const onFocus = vi.fn();
    draw({
      ...({ ref, onKeyDown, onFocus } as PanelAlertRuleProps),
      "aria-label": "Mine",
      "aria-labelledby": undefined,
    });
    const root = screen.getByRole("region", { name: "Mine" });
    fireEvent.keyDown(slider(), { key: "ArrowUp" });
    expect(onKeyDown).toHaveBeenCalled();
    expect(ref).toHaveBeenCalledWith(root);
    slider().focus();
    expect(onFocus).toHaveBeenCalled();
  });
});
