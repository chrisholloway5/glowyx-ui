import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { passTime } from "../../../test/pass-time.js";
import { type Alarm, AlarmStrip, type AlarmStripOwnProps, orderAlarms } from "./alarm-strip.js";

const alarm = (id: string, part: Partial<Alarm> = {}): Alarm => ({
  id,
  title: `Pump ${id}`,
  severity: "high",
  since: "2026-05-04T10:00:00Z",
  ...part,
});
const view = (alarms: Alarm[], props: Partial<AlarmStripOwnProps> = {}) => (
  <AlarmStrip alarms={alarms} locale="en-US" now="2026-05-04T10:05:00Z" {...props} />
);

describe("AlarmStrip", () => {
  afterEach(() => void vi.useRealTimers());

  it("merges className last and forwards ref", () => {
    const ref = createRef<never>();
    const { container } = render(<AlarmStrip ref={ref} className="opacity-50" alarms={[]} />);
    expect(ref.current).toBe(container.firstElementChild);
    expect(container.firstElementChild).toHaveClass("opacity-50");
  });

  it("renders on a server", () => {
    expect(renderToString(view([alarm("1")]))).toContain("Pump 1");
  });

  it("has no axe violations", async () => {
    render(view([alarm("1"), alarm("2")], { onSeen: () => {}, onOpen: () => {} }));
    await expectNoA11yViolations(document.body);
  });

  it.each([
    [
      "unseen before seen",
      [alarm("a", { seenBy: "Ana", severity: "critical" }), alarm("b", { severity: "low" })],
      ["b", "a"],
    ],
    [
      "graver first",
      [alarm("a", { severity: "low" }), alarm("b", { severity: "critical" })],
      ["b", "a"],
    ],
    ["older first", [alarm("a", { since: "2026-05-04T10:01:00Z" }), alarm("b")], ["b", "a"]],
  ])("orders %s", (_, alarms, ids) => {
    expect(orderAlarms(alarms).map(({ id }) => id)).toEqual(ids);
  });

  it("says a new one once over 50 draws", async () => {
    vi.useFakeTimers();
    const onAlarm = vi.fn();
    const { rerender } = render(view([alarm("1")], { onAlarm }));
    for (let i = 0; i < 50; i += 1) rerender(view([alarm("1")], { onAlarm }));
    await passTime(200);
    expect(screen.getByRole("alert")).toHaveTextContent("High: Pump 1");
    expect(onAlarm).toHaveBeenCalledTimes(1);
    await passTime(6000);
    rerender(view([alarm("1")], { onAlarm }));
    await passTime(200);
    expect(screen.getByRole("alert")).toHaveTextContent("");
  });

  it("says many at once in one sentence", async () => {
    vi.useFakeTimers();
    render(view(Array.from({ length: 12 }, (_, i) => alarm(String(i)))));
    await passTime(200);
    expect(screen.getByRole("alert")).toHaveTextContent("12 new alarms");
    expect(screen.getByRole("button", { name: "and 11 more" })).toBeInTheDocument();
  });

  it("marks what was on the graver one as seen while a new one comes", async () => {
    const onSeen = vi.fn();
    const { rerender } = render(view([alarm("1")], { onSeen }));
    await userEvent.click(screen.getByRole("button", { name: "Seen" }));
    expect(onSeen).toHaveBeenCalledWith(["1"]);
    rerender(
      view([alarm("1", { seenBy: "Ana" }), alarm("2", { severity: "critical" })], { onSeen }),
    );
    expect(document.querySelector("[data-slot=alarm-strip-top]")).toHaveTextContent("Pump 2");
  });

  it("gives the focus to the strip when nothing is left to see", async () => {
    const { rerender } = render(view([alarm("1")], { onSeen: () => {} }));
    screen.getByRole("button", { name: "Seen" }).focus();
    rerender(view([alarm("1", { seenBy: "Ana" })], { onSeen: () => {} }));
    expect(screen.getByRole("region", { name: "Alarms" })).toHaveFocus();
  });

  it("holds the order under the pointer", () => {
    const { rerender } = render(view([alarm("1")]));
    fireEvent.pointerEnter(screen.getByRole("region"));
    rerender(view([alarm("1"), alarm("2", { severity: "critical" })]));
    expect(document.querySelector("[data-slot=alarm-strip-top]")).toHaveTextContent("Pump 1");
    fireEvent.pointerLeave(screen.getByRole("region"));
    expect(document.querySelector("[data-slot=alarm-strip-top]")).toHaveTextContent("Pump 2");
  });

  it("shows an ended one for a while and then nothing", async () => {
    vi.useFakeTimers({ now: new Date("2026-05-04T10:05:00Z") });
    const ended = [alarm("1", { endedAt: "2026-05-04T10:05:00Z" })];
    render(<AlarmStrip alarms={ended} locale="en-US" />);
    await act(async () => {});
    expect(screen.getByText("Pump 1 is fine again")).toBeInTheDocument();
    await passTime(11_000, 1000);
    expect(screen.queryByText("Pump 1 is fine again")).toBeNull();
  });
});
