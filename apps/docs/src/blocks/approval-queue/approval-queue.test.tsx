// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { type ComponentProps, StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passTime } from "../../../../../packages/ui/test/pass-time";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ApprovalQueue, type ApprovalQueueProps } from "./approval-queue";
import * as data from "./approval-queue-data";

testSectionContract(ApprovalQueue, {
  level: 2,
  data,
  // What stands on the items that aren't open, in other states, and in a panel that isn't open.
  later: [...Object.values(data.decisionLabels), ...Object.values(data.fileLabels)]
    .filter((word) => typeof word === "string")
    .concat(
      data.items
        .slice(1)
        .flatMap((item) => [
          ...(item.facts ?? []).flatMap(({ term, value }) => [term, value]),
          ...(item.rules ?? []).flatMap(({ label, detail }) => [label, detail ?? ""]),
          ...(item.files ?? []).map((file) => file.name),
        ]),
    ),
});

const item = (number: number, more: Partial<data.ApprovalItem> = {}): data.ApprovalItem => ({
  id: `E-${number}`,
  title: `Thing ${number}`,
  by: "Ada Berg",
  at: "2026-05-01T09:00:00+02:00",
  amount: number,
  rules: [{ label: "Within limit", isMet: true }],
  ...more,
});
const three = [item(1), item(2), item(3)];

const actions = () => ({
  decide: vi.fn<data.ApprovalActions["decide"]>(async () => undefined),
});
function later<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}

let page = 0;
const draw = (props: ApprovalQueueProps = {}) => {
  const server = actions();
  const view = render(<ApprovalQueue items={three} actions={server} {...props} />);
  return {
    ...view,
    server,
    again: (more: ApprovalQueueProps) =>
      view.rerender(<ApprovalQueue items={three} actions={server} {...props} {...more} />),
  };
};
const heading = () => screen.getByRole("heading", { level: 3 });
const approve = () => screen.getByRole("button", { name: /^Approve Thing/ });
const press = (name: string | RegExp, detail = 1) =>
  fireEvent.click(screen.getByRole("button", { name }), { detail });
/** A press with the focus on the button, as a real one has it, after the hold has passed. */
const decideByPress = async () => {
  await passTime(500);
  approve().focus();
  fireEvent.click(approve());
};
const said = () => document.querySelector("section > [data-slot=announcer]")?.textContent;
const list = () => within(screen.getByRole("navigation", { name: "Waiting" }));

/** The link of an app's own router. */
const Own = (props: ComponentProps<"a">) => <a {...props} data-own="" />;

describe("ApprovalQueue", () => {
  // Each test has an address of its own, or what one writes late would come into the next.
  beforeEach(() => {
    window.history.replaceState(null, "", `/approval-queue-${page++}`);
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("opens the first, and the one that is pressed in the list, and says so in the address", async () => {
    const onValueChange = vi.fn();
    draw({ onValueChange });
    expect(heading().textContent).toBe("Thing 1");
    press(/^Thing 2 /);
    await passTime(400);
    expect(heading().textContent).toBe("Thing 2");
    expect(new URLSearchParams(window.location.search).get("open")).toBe("E-2");
    expect(onValueChange).toHaveBeenCalledWith("E-2");
    expect(
      list()
        .getByRole("button", { name: /^Thing 2 / })
        .getAttribute("aria-current"),
    ).toBe("true");
  });

  it("opens the one that the address names", () => {
    window.history.replaceState(null, "", "?open=E-3");
    draw();
    expect(heading().textContent).toBe("Thing 3");
  });

  it("sends a decision once, after the time for Undo, and not before", async () => {
    const { server } = draw();
    await decideByPress();
    await passTime(4_900);
    expect(server.decide).not.toHaveBeenCalled();
    await passTime(200);
    expect(server.decide.mock.calls).toEqual([
      [{ ids: ["E-1"], decision: "yes", note: "", seen: [three[0]] }],
    ]);
    await passTime(10_000);
    expect(server.decide).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(list().queryByText("Thing 1")).toBeNull();
  });

  it("holds the decision while Undo has the focus", async () => {
    const { server } = draw();
    await decideByPress();
    act(() => screen.getByRole("button", { name: "Undo" }).focus());
    await passTime(20_000);
    expect(server.decide).not.toHaveBeenCalled();
    act(() => heading().focus());
    await passTime(5_100);
    expect(server.decide).toHaveBeenCalledTimes(1);
  });

  it("takes it back with Undo, and then sends nothing", async () => {
    const { server } = draw();
    await decideByPress();
    expect(heading().textContent).toBe("Thing 2");
    const undo = screen.getByRole("button", { name: "Undo" });
    act(() => undo.focus());
    fireEvent.click(undo);
    await passTime(10_000);
    expect(server.decide).not.toHaveBeenCalled();
    expect(heading().textContent).toBe("Thing 1");
    expect(document.activeElement).toBe(heading());
  });

  it("sends at once at the next decision, when the page is hidden or left, once each", async () => {
    const { server, unmount } = draw();
    await decideByPress();
    await decideByPress();
    expect(server.decide.mock.calls.map(([one]) => one.ids)).toEqual([["E-1"]]);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    act(() => void window.dispatchEvent(new Event("pagehide")));
    await passTime(10_000);
    expect(server.decide.mock.calls.map(([one]) => one.ids)).toEqual([["E-1"], ["E-2"]]);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    await decideByPress();
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(server.decide).toHaveBeenCalledTimes(2);
    unmount();
    expect(server.decide.mock.calls.map(([one]) => one.ids)).toEqual([["E-1"], ["E-2"], ["E-3"]]);
  });

  it("moves the focus to the next heading and says how many are left", async () => {
    draw();
    await decideByPress();
    expect(document.activeElement).toBe(heading());
    expect(heading().textContent).toBe("Thing 2");
    await passTime(600);
    expect(said()).toBe("Approved. 2 left.");
    await decideByPress();
    await decideByPress();
    expect(screen.getByText("Nothing waits for you")).toBeTruthy();
    expect(document.activeElement?.textContent).toContain("Nothing waits for you");
  });

  it("sends a refusal with its reason", async () => {
    const { server } = draw();
    await passTime(500);
    press("Refuse Thing 1");
    fireEvent.change(screen.getByRole("textbox", { name: "Reason" }), {
      target: { value: "Too dear" },
    });
    press("Refuse Thing 1: Send");
    await passTime(6_000);
    expect(server.decide).toHaveBeenCalledWith(
      expect.objectContaining({ ids: ["E-1"], decision: "no", note: "Too dear" }),
    );
  });

  it("doesn't react for 400 ms after the next one has taken its place", async () => {
    const { server } = draw();
    await decideByPress();
    await passTime(300);
    fireEvent.click(approve());
    expect(heading().textContent).toBe("Thing 2");
    expect(server.decide).not.toHaveBeenCalled();
    await passTime(200);
    fireEvent.click(approve());
    expect(heading().textContent).toBe("Thing 3");
  });

  it("says who decided meanwhile, goes on, and keeps the focus on the page", async () => {
    const { again, server } = draw();
    press(/^Thing 2 /);
    await passTime(600);
    act(() => screen.getByRole("button", { name: "Approve Thing 2" }).focus());
    again({ items: [item(1), item(2, { decided: { by: "Ida Holm", decision: "no" } }), item(3)] });
    await passTime(600);
    expect(heading().textContent).toBe("Thing 3");
    expect(document.activeElement).toBe(heading());
    expect(screen.getAllByText("Ida Holm refused Thing 2 meanwhile.")).toHaveLength(2);
    expect(new URLSearchParams(window.location.search).get("open")).toBe("E-3");
    // The press that was on its way finds nothing to hit.
    again({ items: [item(1)] });
    fireEvent.click(approve());
    expect(server.decide).not.toHaveBeenCalled();
    expect(screen.getAllByText("Thing 3 is no longer waiting.")).not.toHaveLength(0);
    press("Dismiss");
    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });

  it("sends nothing for a decision whose thing a colleague decided meanwhile", async () => {
    const { again, server } = draw();
    await decideByPress();
    again({ items: [item(1, { decided: { by: "Ida Holm", decision: "yes" } }), item(2), item(3)] });
    await passTime(10_000);
    expect(server.decide).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(
      screen.getAllByText("Thing 1 is no longer waiting. Your decision wasn’t sent."),
    ).not.toHaveLength(0);
  });

  it("sends nothing for a thing that was asked anew meanwhile", async () => {
    const { again, server } = draw();
    await decideByPress();
    again({ items: [item(1, { at: "2026-05-04T09:00:00+02:00" }), item(2), item(3)] });
    await passTime(10_000);
    expect(server.decide).not.toHaveBeenCalled();
    expect(list().getByText("Thing 1")).toBeTruthy();
  });

  it("brings back what the server refused, with why, and only those", async () => {
    const server = actions();
    server.decide.mockResolvedValueOnce({ ok: false, errors: { "E-1": "The limit is passed." } });
    render(<ApprovalQueue items={three} actions={server} />);
    await decideByPress();
    await passTime(5_100);
    await passTime(600);
    expect(list().getByRole("button", { name: /^Thing 1 / }).textContent).toContain("Came back");
    // It is not opened under the reader's hands.
    expect(heading().textContent).toBe("Thing 2");
    expect(said()).toBe("Thing 1 came back: The limit is passed.");
    press(/^Thing 1 /);
    await passTime(500);
    expect(screen.getAllByText("Thing 1 came back: The limit is passed.").length).toBe(2);
  });

  it("says what a thrown error and an unnamed refusal mean", async () => {
    const server = actions();
    server.decide.mockRejectedValueOnce(undefined);
    render(<ApprovalQueue items={three} actions={server} />);
    await decideByPress();
    await passTime(5_100);
    press(/^Thing 1 /);
    expect(screen.getByRole("article").textContent).toContain("That didn’t work. Try again.");
  });

  it("brings back the ids that an accepted answer names", async () => {
    const server = actions();
    server.decide.mockResolvedValueOnce({ ok: true, data: { "E-2": "Closed month.", "X-9": "?" } });
    render(<ApprovalQueue items={three} actions={server} />);
    await passTime(500);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Approve 2" }));
    await passTime(5_100);
    expect(list().queryByText("Thing 1")).toBeNull();
    expect(list().getByRole("button", { name: /^Thing 2 / }).textContent).toContain("Came back");
  });

  it("lets a late answer touch nothing but what it was about", async () => {
    const server = actions();
    const slow = later<Awaited<ReturnType<data.ApprovalActions["decide"]>>>();
    server.decide.mockReturnValueOnce(slow.promise);
    render(<ApprovalQueue items={three} actions={server} />);
    await decideByPress();
    await passTime(5_100);
    await decideByPress();
    slow.resolve({ ok: false, message: "No." });
    await passTime(100);
    expect(list().getByRole("button", { name: /^Thing 1 / }).textContent).toContain("Came back");
    expect(list().queryByText("Thing 2")).toBeNull();
    expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy();
  });

  it("approves several at once, only those that break no rule, with count and sum", async () => {
    const broken = item(4, { rules: [{ label: "Within limit", isMet: false }] });
    const server = actions();
    render(<ApprovalQueue items={[item(1), item(2), broken]} actions={server} />);
    expect(screen.queryByRole("checkbox", { name: "Select Thing 4" })).toBeNull();
    expect(list().getByRole("button", { name: /^Thing 4 / }).textContent).toContain(
      "Breaks 1 rule",
    );
    await passTime(500);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 2" }));
    expect(screen.getByText(/2 selected/).textContent).toBe("2 selected · €3.00");
    fireEvent.click(screen.getByRole("button", { name: "Approve 2" }), { detail: 2 });
    expect(list().queryByText("Thing 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Approve 2" }), { detail: 1 });
    expect(screen.getByText("Approved 2 requests")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Approve 2$/ })).toBeNull();
    await passTime(5_100);
    expect(server.decide).toHaveBeenCalledWith(
      expect.objectContaining({ ids: ["E-1", "E-2"], decision: "yes", note: "" }),
    );
  });

  it("drops one from the choice that a colleague has decided", async () => {
    const { again } = draw();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 2" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 3" }));
    again({ items: [item(1), item(3)] });
    expect(screen.getByText(/selected/).textContent).toBe("1 selected · €3.00");
  });

  it("puts skipped ones at the end", async () => {
    draw();
    await passTime(500);
    press("Skip Thing 1");
    expect(heading().textContent).toBe("Thing 2");
    expect(
      list()
        .getAllByRole("button")
        .map((one) => one.textContent?.slice(0, 7)),
    ).toEqual(["Thing 2", "Thing 3", "Thing 1"]);
    expect(list().getByRole("button", { name: /^Thing 1 / }).textContent).toContain("Skipped");
    fireEvent.click(screen.getByRole("button", { name: "Skip Thing 2" }), { detail: 2 });
    expect(heading().textContent).toBe("Thing 2");
  });

  it("loads the open one and the next, and lets nobody decide before it is there", async () => {
    const first = later<data.ApprovalDetails>();
    const load = vi.fn((id: string) =>
      id === "E-1" ? first.promise : Promise.resolve({ facts: [{ term: "Of", value: id }] }),
    );
    const bare = [1, 2, 3].map((number) => item(number, { rules: undefined }));
    const server = actions();
    render(<ApprovalQueue items={bare} load={load} actions={server} />);
    expect(load.mock.calls.map(([id]) => id)).toEqual(["E-1", "E-2"]);
    expect(screen.getByText("Loading…")).toBeTruthy();
    fireEvent.click(approve());
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Select Thing 1" })).toBeNull();
    await act(async () => first.resolve({ facts: [{ term: "Of", value: "E-1" }] }));
    expect(screen.getByText("E-1")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Select Thing 1" })).toBeTruthy();
    await decideByPress();
    // The next was there already.
    expect(screen.getByText("E-2")).toBeTruthy();
    expect(load.mock.calls.map(([id]) => id)).toEqual(["E-1", "E-2", "E-3"]);
  });

  it("says that the details couldn't be loaded, and tries again", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("x")).mockResolvedValue({});
    render(<ApprovalQueue items={[item(1)]} load={load} />);
    await passTime(100);
    expect(screen.getByText("The details couldn’t be loaded.")).toBeTruthy();
    press("Try again");
    await passTime(100);
    expect(screen.queryByText("The details couldn’t be loaded.")).toBeNull();
    expect(load).toHaveBeenCalledTimes(2);
  });

  // ---- What the time between a decision and its sending brings.

  it("sends the next one in time, though the last went out while Undo had the focus", async () => {
    const { server } = draw();
    await decideByPress();
    act(() => screen.getByRole("button", { name: "Undo" }).focus());
    const seen = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    seen.mockReturnValue("visible");
    expect(server.decide).toHaveBeenCalledTimes(1);
    await decideByPress();
    await passTime(5_100);
    expect(server.decide).toHaveBeenCalledTimes(2);
  });

  it("holds the decision while the pointer is on Undo", async () => {
    const { server } = draw();
    await decideByPress();
    const undo = screen.getByRole("button", { name: "Undo" });
    fireEvent.pointerEnter(undo);
    await passTime(20_000);
    expect(server.decide).not.toHaveBeenCalled();
    fireEvent.pointerLeave(undo);
    await passTime(5_100);
    expect(server.decide).toHaveBeenCalledTimes(1);
  });

  it("gives the server what was read, with the decision", async () => {
    const { server } = draw();
    await decideByPress();
    await passTime(5_100);
    expect(server.decide.mock.calls[0]?.[0].seen).toEqual([three[0]]);
  });

  it("sends nothing for a thing whose amount has changed since it was approved", async () => {
    const { again, server } = draw();
    await decideByPress();
    again({ items: [item(1, { amount: 9_000 }), item(2), item(3)] });
    await passTime(10_000);
    expect(server.decide).not.toHaveBeenCalled();
    expect(list().getByText("Thing 1")).toBeTruthy();
    expect(
      screen.getAllByText("Thing 1 was changed meanwhile. Your decision wasn’t sent."),
    ).not.toHaveLength(0);
  });

  it("takes a file whose address alone is another for the same thing", async () => {
    const file = (href: string) => item(1, { files: [{ name: "Receipt.pdf", href }] });
    const { again, server } = draw({ items: [file("/a?key=1"), item(2)] });
    await decideByPress();
    again({ items: [file("/a?key=2"), item(2)] });
    await passTime(5_100);
    expect(server.decide).toHaveBeenCalledTimes(1);
  });

  it("begins anew when the open one is changed, with no reason of the older one", async () => {
    const { again } = draw();
    await passTime(500);
    press("Refuse Thing 1");
    fireEvent.change(screen.getByRole("textbox", { name: "Reason" }), {
      target: { value: "Too dear" },
    });
    act(() => screen.getByRole("textbox", { name: "Reason" }).focus());
    again({ items: [item(1, { at: "2026-05-04T09:00:00+02:00" }), item(2), item(3)] });
    expect(screen.queryByDisplayValue("Too dear")).toBeNull();
    expect(screen.getAllByText("Thing 1 was changed meanwhile. Read it again.")).not.toHaveLength(
      0,
    );
    expect(document.activeElement).toBe(heading());
    // A press that was meant for the older one hits nothing.
    fireEvent.click(approve());
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });

  it("chooses nothing that was changed after it was chosen", async () => {
    const { again } = draw();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 2" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 3" }));
    again({ items: [item(1), item(2, { amount: 9_000 }), item(3)] });
    expect(screen.getByText(/selected/).textContent).toBe("1 selected · €3.00");
  });

  it("says no old refusal of a thing that is asked anew", async () => {
    const server = actions();
    server.decide.mockResolvedValueOnce({ ok: false, message: "No." });
    const { again } = draw({ actions: server });
    await decideByPress();
    await passTime(5_600);
    again({ items: [item(1, { amount: 5 }), item(2), item(3)] });
    expect(list().getByRole("button", { name: /^Thing 1 / }).textContent).not.toContain("Came");
  });

  it("takes the second half of a slow double press for none", async () => {
    draw();
    await decideByPress();
    await passTime(450);
    fireEvent.click(approve(), { detail: 2 });
    expect(heading().textContent).toBe("Thing 2");
  });

  it("names all that Undo brings back", async () => {
    draw();
    await passTime(500);
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 1" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Select Thing 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Approve 2" }));
    press("Undo");
    await passTime(600);
    expect(said()).toBe("Took back the decision on 2 requests");
  });

  it("keeps the words that went with a refused decision, and says once why it came back", async () => {
    const server = actions();
    server.decide.mockResolvedValueOnce({ ok: false, message: "No." });
    draw({ items: [item(1)], actions: server });
    await passTime(500);
    press("Refuse Thing 1");
    fireEvent.change(screen.getByRole("textbox", { name: "Reason" }), {
      target: { value: "Too dear" },
    });
    press("Refuse Thing 1: Send");
    await passTime(6_000);
    expect(screen.getByText("Your words were: Too dear")).toBeTruthy();
    // The announcer has said it already.
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("says when no answer comes, until one does", async () => {
    const server = actions();
    const slow = later<undefined>();
    server.decide.mockReturnValueOnce(slow.promise);
    draw({ actions: server });
    await decideByPress();
    await passTime(5_100);
    expect(screen.queryByText(/No answer yet/)).toBeNull();
    await passTime(31_000);
    const words = "No answer yet about Thing 1: nobody knows whether your decision arrived.";
    expect(screen.getAllByText(words)).not.toHaveLength(0);
    await act(async () => slow.resolve(undefined));
    expect(document.querySelector("[data-slot=approval-queue-status]")?.textContent).toBe("");
  });

  // ---- Loading, and days.

  it("loads in React's strict mode, where the first load is broken off", async () => {
    const load = (id: string, signal: AbortSignal) =>
      new Promise<data.ApprovalDetails>((resolve, reject) => {
        const timer = setTimeout(resolve, 50, { facts: [{ term: "Of", value: id }] });
        signal.addEventListener("abort", () => {
          clearTimeout(timer);
          reject(new DOMException("Aborted", "AbortError"));
        });
      });
    render(
      <StrictMode>
        <ApprovalQueue items={three} load={load} actions={actions()} />
      </StrictMode>,
    );
    await passTime(200);
    expect(screen.getByText("E-1")).toBeTruthy();
  });

  it("stands a load that throws at once, and says why nobody can decide", async () => {
    draw({
      load: () => {
        throw new Error("no address");
      },
    });
    await passTime(100);
    expect(screen.getByText("The details couldn’t be loaded.")).toBeTruthy();
    expect(screen.queryByText("Wait for the details before you decide.")).toBeNull();
    expect(screen.getByText("Load the details before you decide.")).toBeTruthy();
  });

  it("leads to the page of the open one, by the app's own link, and tells the app's router", async () => {
    const navigate = vi.fn();
    draw({
      items: [item(1, { href: "/one" }), item(2, { href: "java\nscript:alert(1)" })],
      navigate,
      renderLink: ({ href }) => <Own href={href} />,
    });
    expect(screen.getByRole("link", { name: "Open its page" }).hasAttribute("data-own")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /^Thing 2/ }));
    await passTime(1_000);
    expect(navigate).toHaveBeenCalledWith(expect.stringContaining("open="), "replace");
    expect(screen.queryByRole("link", { name: "Open its page" })).toBeNull();
  });

  it.each(["", "soon", "0000-01-01", "20260-05-01"])("says no age of %j", (at) => {
    draw({ items: [item(1, { at })] });
    expect(screen.getByRole("button", { name: /^Thing 1/ }).textContent).not.toMatch(/waiting/);
  });

  it("counts days as the calendar does", () => {
    vi.setSystemTime(new Date("2026-05-04T08:00:00+02:00"));
    const items = [
      item(1, { at: "2026-05-03T18:00:00+02:00" }),
      item(2, { at: "2026-05-04T00:30:00+02:00" }),
      item(3, { at: "soon" }),
    ];
    draw({ items, timeZone: "Europe/Stockholm" });
    const text = (name: RegExp) => list().getByRole("button", { name }).textContent;
    expect(text(/^Thing 1 /)).toContain("waiting 1 day");
    expect(text(/^Thing 2 /)).toContain("asked today");
    expect(text(/^Thing 3 /)).not.toMatch(/waiting|today/);
  });

  it("takes A, R and S only when switched on, and never from a field or a held key", async () => {
    const off = draw();
    await passTime(500);
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA" });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    off.unmount();
    draw({ keys: true });
    await passTime(500);
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA", repeat: true });
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA", ctrlKey: true });
    fireEvent.keyDown(heading(), { key: "r", code: "KeyR" });
    const reason = screen.getByRole("textbox", { name: "Reason" });
    fireEvent.keyDown(reason, { key: "a", code: "KeyA" });
    fireEvent.keyDown(reason, { key: "s", code: "KeyS" });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    fireEvent.keyDown(heading(), { key: "s", code: "KeyS" });
    expect(heading().textContent).toBe("Thing 2");
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA" });
    expect(heading().textContent).toBe("Thing 2");
    await passTime(500);
    fireEvent.keyDown(heading(), { key: "ф", code: "KeyA" });
    expect(heading().textContent).toBe("Thing 3");
  });

  it("takes no letters for shortcuts that were typed into a thing that went", async () => {
    const { again, server } = draw({ keys: true });
    await passTime(500);
    press("Refuse Thing 1");
    act(() => screen.getByRole("textbox", { name: "Reason" }).focus());
    again({ items: [item(2), item(3)] });
    await passTime(500);
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA" });
    await passTime(800);
    // Still typing: each letter puts it off.
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA" });
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
    await passTime(1_100);
    fireEvent.keyDown(heading(), { key: "a", code: "KeyA" });
    expect(screen.getByRole("button", { name: "Undo" })).toBeTruthy();
    expect(server.decide).not.toHaveBeenCalled();
  });

  it("keeps the app's own handlers and name", () => {
    const onKeyDown = vi.fn();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    const ref = vi.fn();
    const given = { onKeyDown, onFocus, onBlur, ref, "aria-label": "Mine" };
    draw({ ...(given as ApprovalQueueProps), "aria-labelledby": undefined });
    const root = screen.getByRole("region", { name: "Mine" });
    act(() => heading().focus());
    act(() => heading().blur());
    fireEvent.keyDown(heading(), { key: "a" });
    expect(onFocus).toHaveBeenCalled();
    expect(onBlur).toHaveBeenCalled();
    expect(onKeyDown).toHaveBeenCalled();
    expect(ref).toHaveBeenCalledWith(root);
  });

  it("says that the sample sent nothing", async () => {
    render(<ApprovalQueue />);
    await passTime(500);
    fireEvent.click(screen.getByRole("button", { name: /^Approve Hotel/ }));
    await passTime(5_600);
    expect(screen.getByText("This is a sample: nothing was sent. Pass actions.")).toBeTruthy();
  });
});
