// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { FoodOrderTracking, type FoodOrderTrackingProps } from "./food-order-tracking";
import * as data from "./food-order-tracking-data";
import { placeOn } from "./food-order-tracking-map";
import { type FoodStatus, newer, steadyTime } from "./food-order-tracking-status";

const { status, order, plan } = data;

testSectionContract(FoodOrderTracking, {
  looks: [{ status: { ...status, stage: "here" } }],
  level: 1,
  optional: { plan: null, helps: [], phone: null },
  data,
  addresses: data.helps.map(({ id }) => id),
  // The name of a clock, and the drawing of the map.
  later: [data.timeZone, plan?.streets ?? "", plan?.green ?? "", plan?.water ?? ""],
});

const clock = (time: string) => `2026-10-09T${time}+01:00`;
const on = (stage: FoodStatus["stage"], more: Partial<FoodStatus> = {}): FoodStatus => ({
  ...status,
  stage,
  ...more,
});
const track = (props: FoodOrderTrackingProps = {}) => {
  const view = render(<FoodOrderTracking {...props} />);
  return {
    ...view,
    show: (more: FoodOrderTrackingProps) =>
      view.rerender(<FoodOrderTracking {...props} {...more} />),
  };
};
const headline = () => screen.getAllByRole("heading", { level: 2 })[0] as HTMLElement;
/** What a screen reader has been told since the last look. */
const said = () =>
  Array.from(document.querySelectorAll("[role=status]"), (one) => one.textContent)
    .filter(Boolean)
    .join("|");
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const isMoving = () => document.querySelector("[data-slot=delivery-tracker]")?.className;

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("FoodOrderTracking", () => {
  it("says in the largest line when it comes, and what the kitchen does", () => {
    track();
    expect(headline()).toHaveTextContent("Here at about 19:25");
    expect(screen.getByText("The kitchen is cooking for you.")).toBeVisible();
    const steps = within(screen.getByRole("list", { name: "Where your order is" }));
    expect(steps.getAllByRole("listitem").map((step) => step.textContent)).toEqual([
      "Taken, done",
      "Cooking, now",
      "On the way, not yet",
      "Here, not yet",
    ]);
    expect(steps.getAllByRole("listitem")[1]).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("link", { name: "Ring Ravi" })).toHaveAttribute(
      "href",
      "tel:+351210555019",
    );
    expect(screen.getByRole("link", { name: "Write to Ravi" })).toBeVisible();
  });

  it.each<[FoodStatus, string, string]>([
    [on("waiting", { at: undefined } as object), "The kitchen has your order", "It says yes or no"],
    [on("ready"), "Here at about 19:25", "It is packed"],
    [on("riding"), "Here at about 19:25", "Ravi is on the way to you."],
    [on("riding", { stops: 1 }), "Here at about 19:25", "with one stop before yours."],
    [on("riding", { stops: 2 }), "Here at about 19:25", "with 2 stops before yours."],
    [on("lost"), "Ravi can’t find your door", "Travessa do Moinho 4, 2nd floor"],
    [on("door"), "Ravi is at your door", "Please open."],
    [on("here"), "Enjoy your meal", "It came at 19:23."],
    [
      on("refused", { refusal: { reason: "The oven is out.", refund: "€38.20 goes back." } }),
      "The kitchen can’t cook this today",
      "€38.20 goes back.",
    ],
  ])("has words of its own for each state: %#", (now, title, sentence) => {
    track({ status: now });
    expect(headline()).toHaveTextContent(title);
    expect(document.body).toHaveTextContent(sentence);
  });

  it("speaks of a rider whom nobody has named yet", () => {
    const { rider: _, ...nobody } = on("riding");
    track({ status: nobody });
    expect(screen.getByText("Your rider is on the way to you.")).toBeVisible();
    expect(screen.queryByRole("link", { name: /^Ring / })).toBeNull();
  });

  it("gives a number for what is collected, and no rider", () => {
    const { rider: _, ...nobody } = on("ready");
    const way = { ...order, way: "collection", place: "Rua do Salgueiro 14", placeHref: "#way" };
    track({ order: way as typeof order, status: nobody });
    expect(headline()).toHaveTextContent("It is ready");
    expect(screen.getByText("Say 72 at the counter.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Show the way" })).toHaveAttribute("href", "#way");
    expect(screen.queryByRole("img")).toBeNull();
    const steps = screen.getByRole("list", { name: "Where your order is" });
    expect(steps).toHaveTextContent("Taken, doneCooking, doneReady, nowCollected, not yet");
  });
});

describe("the time", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: Date.parse(clock("19:03:00")) });
  });

  it("goes in steps of five, and moves once a minute at the most", async () => {
    const { show } = track({ at: null });
    expect(headline()).toHaveTextContent("19:25");
    show({ status: on("cooking", { heardAt: clock("19:03:10"), at: clock("19:26:30") }) });
    await pass(100);
    // Off by less than two minutes, so what was said still stands.
    expect(headline()).toHaveTextContent("19:25");
    show({ status: on("cooking", { heardAt: clock("19:03:20"), at: clock("19:28:00") }) });
    await pass(100);
    expect(headline()).toHaveTextContent("19:30");
    show({ status: on("cooking", { heardAt: clock("19:03:40"), at: clock("19:38:00") }) });
    await pass(50_000);
    expect(headline()).toHaveTextContent("19:30");
    await pass(11_000);
    expect(headline()).toHaveTextContent("19:40");
  });

  it("isn't read out when it moves, but a new part is, once and in a sentence", async () => {
    const { show } = track({ at: null });
    show({ status: on("cooking", { heardAt: clock("19:03:10"), at: clock("19:38:00") }) });
    await pass(1_000);
    expect(headline()).toHaveTextContent("19:40");
    // It is drawn at the end of what passed, and a message would wait half a second after that.
    await pass(1_000);
    expect(said()).toBe("");
    show({ status: on("riding", { heardAt: clock("19:03:30"), at: clock("19:38:00") }) });
    await pass(1_000);
    expect(said()).toBe("Here at about 19:40. Ravi is on the way to you.");
  });

  it("says first that it gets later, with the reason, and reads it out", async () => {
    const { show } = track({ at: null });
    const late = { was: clock("19:23:00"), reason: "The oven had to cool down." };
    show({ status: on("cooking", { heardAt: clock("19:03:30"), at: clock("19:44:00"), late }) });
    // At once, though the last time isn't a minute old.
    expect(headline()).toHaveTextContent("Here at about 19:45");
    const notice = screen.getByText("It gets later than we said");
    expect(notice.compareDocumentPosition(headline())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.getByText("The oven had to cool down. We had said 19:25.")).toBeVisible();
    await pass(1_000);
    expect(said()).toContain("It gets later than we said. Here at about 19:45.");
  });

  it("reads out each delay, also the second one after the same promise", async () => {
    const { show } = track({ at: null });
    const late = { was: clock("19:23:00") };
    show({ status: on("cooking", { heardAt: clock("19:03:30"), at: clock("19:44:00"), late }) });
    await pass(2_000);
    expect(said()).toContain("Here at about 19:45.");
    /** All that is told while the time passes: a message is taken away again after a while. */
    const told = async (seconds: number) => {
      const all: string[] = [];
      for (let second = 0; second < seconds; second++) {
        await pass(1_000);
        all.push(said());
      }
      return all.join("|");
    };
    // Five minutes more are nobody's news.
    show({ status: on("cooking", { heardAt: clock("19:06:00"), at: clock("19:50:00"), late }) });
    expect(await told(70)).not.toContain("19:50");
    expect(headline()).toHaveTextContent("19:50");
    show({ status: on("cooking", { heardAt: clock("19:09:00"), at: clock("20:14:00"), late }) });
    expect(await told(70)).toContain("It gets later than we said. Here at about 20:15.");
    expect(headline()).toHaveTextContent("20:15");
  });

  it("promises nothing that has gone by", () => {
    const { show } = track({
      status: on("riding", { heardAt: clock("19:26:00") }),
      at: clock("19:27:00"),
    });
    expect(headline()).toHaveTextContent("Any minute now");
    show({ status: on("cooking", { heardAt: clock("19:26:00") }) });
    expect(headline()).toHaveTextContent("Later than 19:25");
  });

  it("says after three minutes without news when it last heard, and the bar stands still", async () => {
    const { show } = track({ at: null });
    expect(isMoving()).toMatch(/motion-safe:\S*animate-pulse/);
    expect(screen.queryByText(/Last heard/)).toBeNull();
    await pass(3 * 60_000);
    expect(screen.getByText(/Last heard at 19:02\./)).toBeVisible();
    expect(isMoving()).not.toContain("animate-pulse");
    show({ status: on("cooking", { heardAt: clock("19:06:00") }) });
    expect(screen.queryByText(/Last heard/)).toBeNull();
    expect(isMoving()).toContain("animate-pulse");
  });
});

describe("the news", () => {
  let seen: DocumentVisibilityState = "visible";
  const turn = (to: DocumentVisibilityState) => {
    seen = to;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
  };
  beforeEach(() => {
    seen = "visible";
    vi.useFakeTimers({ now: Date.parse(clock("19:03:00")) });
    vi.spyOn(document, "visibilityState", "get").mockImplementation(() => seen);
  });

  it("is asked for every half a minute, until the food has come", async () => {
    const answers = [on("riding", { heardAt: clock("19:03:30") })];
    const onRefresh = vi.fn(
      async () => answers.shift() ?? on("here", { heardAt: clock("19:04:00") }),
    );
    track({ at: null, onRefresh });
    expect(onRefresh).not.toHaveBeenCalled();
    await pass(30_000);
    expect(screen.getByText("Ravi is on the way to you.")).toBeVisible();
    await pass(30_000);
    expect(headline()).toHaveTextContent("Enjoy your meal");
    await pass(300_000);
    expect(onRefresh).toHaveBeenCalledTimes(2);
  });

  it("isn't asked for while the tab is hidden, and once on the way back", async () => {
    const onRefresh = vi.fn(async () => status);
    track({ at: null, onRefresh });
    turn("hidden");
    await pass(600_000);
    expect(onRefresh).not.toHaveBeenCalled();
    turn("visible");
    await pass(10);
    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it("goes on after an answer that never comes, and ends that request", async () => {
    const signals: AbortSignal[] = [];
    const onRefresh = vi.fn(({ signal }: { signal: AbortSignal }) => {
      signals.push(signal);
      if (signals.length === 1) return new Promise<FoodStatus>(() => {});
      if (signals.length === 2) return Promise.reject(new Error("offline"));
      return Promise.resolve(on("door", { heardAt: clock("19:05:00") }));
    });
    const view = track({ at: null, onRefresh });
    await pass(46_000);
    expect(signals[0]?.aborted).toBe(true);
    await pass(90_000);
    expect(headline()).toHaveTextContent("Ravi is at your door");
    const before = signals.length;
    view.unmount();
    await pass(90_000);
    expect(signals).toHaveLength(before);
  });

  it("takes the later of two answers that name the same moment", async () => {
    const answers = [on("ready"), on("riding")];
    const onRefresh = vi.fn(async () => answers.shift() ?? on("door"));
    track({ at: null, onRefresh });
    await pass(31_000);
    expect(screen.getByText(/It is packed/)).toBeVisible();
    await pass(30_000);
    expect(screen.getByText("Ravi is on the way to you.")).toBeVisible();
    await pass(30_000);
    expect(headline()).toHaveTextContent("Ravi is at your door");
  });

  it("doesn't turn the order back when an old answer comes late", async () => {
    const onRefresh = vi.fn(async () => on("cooking", { heardAt: clock("19:01:00") }));
    track({ at: null, onRefresh, status: on("riding") });
    await pass(31_000);
    expect(onRefresh).toHaveBeenCalled();
    expect(screen.getByText("Ravi is on the way to you.")).toBeVisible();
  });
});

describe("once it has come", () => {
  const user = userEvent.setup({ delay: null });
  const here = on("here");
  const star = (group: string, name: string) =>
    within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name });

  it("takes stars for the food and for the way", async () => {
    const onRate = vi.fn(async () => ({ ok: true }) as const);
    track({ status: here, onRate });
    // The place is there before the words, or a screen reader wouldn't read them.
    const news = screen.getByRole("alert");
    expect(news).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(news).toHaveTextContent("Choose a star first.");
    expect(onRate).not.toHaveBeenCalled();
    await user.click(star("The food", "5 stars"));
    await user.click(star("The way here", "1 star"));
    expect(news).toBeEmptyDOMElement();
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(onRate).toHaveBeenCalledWith({ food: 5, way: 1 }, expect.anything());
    expect(await screen.findByText("Thank you. The kitchen reads it.")).toHaveFocus();
  });

  it("takes what is missing, and keeps it when no answer comes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const onMissing = vi
      .fn<NonNullable<FoodOrderTrackingProps["onMissing"]>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ ok: true });
    track({ status: here, onMissing });
    await user.click(screen.getByRole("button", { name: "Something is missing" }));
    expect(screen.getByRole("group", { name: "What didn’t come?" })).toHaveFocus();
    const send = screen.getByRole("button", { name: "Tell the kitchen" });
    await user.click(send);
    expect(screen.getByText("Choose at least one dish.")).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: "Lemonade" }));
    await user.click(send);
    expect(await screen.findByText(/That didn’t reach us/)).toBeVisible();
    expect(screen.getByRole("checkbox", { name: "Lemonade" })).toBeChecked();
    await user.click(send);
    expect(await screen.findByText(/rings you back/)).toHaveFocus();
    expect(onMissing).toHaveBeenLastCalledWith(["lemonade"], expect.anything());
  });

  it("says that nothing was sent while nobody takes it", async () => {
    track({ status: here });
    await user.click(star("The food", "4 stars"));
    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText(/This is a sample/)).toBeVisible();
  });
});

describe("what it works with", () => {
  it("keeps the time that was said while it is nearly right", () => {
    const time = (text: string) => Date.parse(clock(text));
    expect(steadyTime(null, time("19:21:00"))).toBe(time("19:25:00"));
    expect(steadyTime(null, time("19:25:00"))).toBe(time("19:25:00"));
    for (const near of ["19:18:30", "19:20:00", "19:27:00"]) {
      expect(steadyTime(time("19:25:00"), time(near))).toBe(time("19:25:00"));
    }
    expect(steadyTime(time("19:25:00"), time("19:27:30"))).toBe(time("19:30:00"));
    expect(steadyTime(time("19:25:00"), time("19:17:00"))).toBe(time("19:20:00"));
  });

  it("finds the place on the way, also for a share that can't be", () => {
    const way = [
      [0, 0],
      [100, 0],
      [100, 100],
    ] as const;
    expect(placeOn(way, 0.25)).toEqual({
      at: [50, 0],
      done: [
        [0, 0],
        [50, 0],
      ],
    });
    expect(placeOn(way, 0.75).at).toEqual([100, 50]);
    expect(placeOn(way, 1).at).toEqual([100, 100]);
    expect(placeOn(way, 7).at).toEqual([100, 100]);
    expect(placeOn(way, -1).at).toEqual([0, 0]);
  });

  it("takes the newer of two", () => {
    const old = on("cooking", { heardAt: clock("19:00:00") });
    expect(newer(old, status)).toBe(status);
    expect(newer(status, old)).toBe(status);
    expect(newer(old, null)).toBe(old);
    // Of the same moment the one that came second.
    const same = { ...old };
    expect(newer(old, same)).toBe(same);
  });
});
