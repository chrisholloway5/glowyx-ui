// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TwoStepChallenge } from "./two-step-challenge";
import * as data from "./two-step-challenge-data";
import type {
  TwoStepAnswer,
  TwoStepCheck,
  TwoStepSend,
  TwoStepTap,
  TwoStepWay,
} from "./two-step-challenge-form";

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", "/");
});

const { labels, ways } = data;
const only = (kind: TwoStepWay["kind"]) => ways.filter((one) => one.kind === kind);
/** The list with this way at first. */
const first = (kind: TwoStepWay["kind"], more: Partial<TwoStepWay> = {}) => [
  ...only(kind).map((one) => ({ ...one, ...more })),
  ...ways.filter((one) => one.kind !== kind),
];

testSectionContract(TwoStepChallenge, {
  level: 1,
  looks: [
    { ways: first("passkey"), errand: "Ines asks you into Harbour Studio" },
    { ways: first("tap") },
    { ways: first("text") },
    { ways: first("text", { sent: true }), rememberDays: 0 },
    { ways: only("recovery") },
    { ways: [] },
  ],
  optional: { signInHref: null, rememberDays: 0 },
  data,
  later: ["Ada’s phone", ...data.support],
});

const button = (name: string) => screen.getByRole("button", { name });
const heading = () => screen.getByRole("heading", { level: 1 });
const boxes = () => screen.getAllByRole<HTMLInputElement>("textbox");
const typed = () =>
  boxes()
    .map(({ value }) => value)
    .join("");
const tick = () => screen.getByRole("checkbox", { name: labels.remember(30) });
const said = () => screen.getByRole("alert").textContent;
const checking = (...answers: TwoStepAnswer[]) =>
  vi.fn<TwoStepCheck>(async () => (answers.length > 1 ? answers.shift() : answers[0]) as never);
/** Goes to another way by its name in the list. */
async function take(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(button(labels.others));
  await user.click(button(name));
}
async function enter(user: ReturnType<typeof userEvent.setup>, code: string) {
  await user.click(boxes()[0] as HTMLElement);
  await user.keyboard(code);
}

describe("the other ways", () => {
  it("are one press away, and so is the way back", async () => {
    const onCheck = checking({ ok: true });
    render(<TwoStepChallenge onCheck={onCheck} />);
    const user = userEvent.setup();
    await enter(user, "12");
    await user.click(button(labels.others));
    expect(heading()).toHaveTextContent(labels.othersTitle);
    expect(heading()).toHaveFocus();
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(ways.length - 1);
    expect(screen.getByText("7 of 10 left")).toBeInTheDocument();
    expect(screen.getByText("To the number that ends in 12")).toBeInTheDocument();
    await user.click(button(labels.back));
    expect(heading()).toHaveTextContent(labels.app.title);
    expect(heading()).toHaveFocus();
    expect(typed()).toBe("12");
    expect(onCheck).not.toHaveBeenCalled();
  });

  it("begin at once, and one that was left changes nothing any more", async () => {
    const onDone = vi.fn();
    let yes: (answer: TwoStepAnswer) => void = () => {};
    let taken = false;
    const onTap = vi.fn<TwoStepTap>((_, { signal, show }) => {
      show("83");
      signal.addEventListener("abort", () => {
        taken = true;
      });
      return new Promise((done) => {
        yes = done;
      });
    });
    const onSend = vi.fn<TwoStepSend>(async () => ({ ok: true }));
    render(<TwoStepChallenge onTap={onTap} onSend={onSend} onDone={onDone} />);
    const user = userEvent.setup();
    await take(user, labels.tap.name);
    expect(onTap.mock.calls.map(([values]) => values)).toEqual([{ way: "phone", remember: false }]);
    expect(screen.getByText("83").closest("[role=status]")).toHaveTextContent(
      "83 Pick this number on Ada’s phone.",
    );
    await take(user, labels.text.name);
    expect(taken).toBe(true);
    expect(onSend.mock.calls.map(([values]) => values)).toEqual([{ way: "text" }]);
    await act(async () => yes({ ok: true }));
    expect(onDone).not.toHaveBeenCalled();
    expect(heading()).toHaveTextContent(labels.text.title);
    // Back and forth sends no second message.
    await waitFor(() => expect(boxes()).toHaveLength(6));
    await take(user, labels.app.name);
    await take(user, labels.text.name);
    expect(boxes()).toHaveLength(6);
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it("send and ask nothing by themselves as the page opens", async () => {
    for (const kind of ["text", "tap"] as const) {
      const onSend = vi.fn<TwoStepSend>(async () => ({ ok: true }));
      const onTap = vi.fn<TwoStepTap>(() => new Promise(() => {}));
      render(<TwoStepChallenge ways={first(kind)} onSend={onSend} onTap={onTap} />);
      expect(onSend).not.toHaveBeenCalled();
      expect(onTap).not.toHaveBeenCalled();
      const press = button(kind === "text" ? labels.text.submit : "Ask Ada’s phone");
      await userEvent.setup().dblClick(press);
      expect(kind === "text" ? onSend : onTap).toHaveBeenCalledTimes(1);
      cleanup();
    }
  });

  it("say why one has come to its end, also to whom goes away and comes back", async () => {
    render(<TwoStepChallenge onCheck={checking({ ok: false, triesLeft: 0 })} />);
    const user = userEvent.setup();
    await enter(user, "123456{Enter}");
    expect(await screen.findByText(labels.app.spent)).toBeInTheDocument();
    await user.click(button(labels.others));
    await user.click(button(labels.back));
    expect(button(labels.submit)).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(labels.app.spent)).toBeInTheDocument();
    expect(heading()).toHaveFocus();
  });

  it("read well when the server says less of them", async () => {
    const little: TwoStepWay[] = [
      { id: "a", kind: "app" },
      { id: "b", kind: "tap" },
      { id: "c", kind: "text" },
      { id: "d", kind: "recovery", left: 7 },
    ];
    render(<TwoStepChallenge ways={little} onSend={async () => ({ ok: true })} />);
    const user = userEvent.setup();
    await user.click(button(labels.others));
    const rows = screen.getAllByRole("listitem").map((one) => one.textContent);
    expect(rows.join(" ")).not.toMatch(/undefined|ends in$|ends in [A-Z]|On $/);
    expect(rows[2]).toContain("7 left");
    await user.click(button(labels.text.name));
    expect(document.body).not.toHaveTextContent(/ends in \./);
  });

  it("end with what support asks for, also for whom none is left", async () => {
    render(<TwoStepChallenge ways={only("app")} />);
    const user = userEvent.setup();
    await user.click(button(labels.cant));
    expect(heading()).toHaveTextContent(labels.helpTitle);
    expect(screen.getAllByRole("listitem").map((one) => one.textContent)).toEqual([
      ...data.support,
    ]);
    expect(screen.getByRole("link", { name: labels.helpSubmit })).toHaveAttribute(
      "href",
      data.supportHref,
    );
    await user.click(button(labels.back));
    expect(heading()).toHaveTextContent(labels.app.title);
    cleanup();
    render(<TwoStepChallenge ways={[]} />);
    expect(heading()).toHaveTextContent(labels.helpTitle);
    expect(screen.queryByRole("button", { name: labels.back })).toBeNull();
  });
});

describe("a code", () => {
  it("waits for the button where there is a tick, which is off at first", async () => {
    const onCheck = checking({ ok: true });
    const onDone = vi.fn();
    render(<TwoStepChallenge onCheck={onCheck} onDone={onDone} />);
    const user = userEvent.setup();
    expect(tick()).not.toBeChecked();
    await enter(user, "123456");
    expect(onCheck).not.toHaveBeenCalled();
    await user.click(tick());
    await user.dblClick(button(labels.submit));
    expect(onCheck.mock.calls.map(([values]) => values)).toEqual([
      { way: "app", code: "123456", remember: true },
    ]);
    expect(onDone.mock.calls).toEqual([["/"]]);
  });

  it("is sent by its last digit where there is none", async () => {
    const onCheck = checking({ ok: false, triesLeft: 2 }, { ok: false, triesLeft: 0 });
    render(<TwoStepChallenge rememberDays={0} onCheck={onCheck} />);
    expect(screen.getByText(labels.autoHint)).toBeInTheDocument();
    const user = userEvent.setup();
    await enter(user, "123456");
    const group = screen.getByRole("group", { name: labels.code });
    await waitFor(() => expect(group).toHaveAccessibleDescription(/now\. 2 tries are left\.$/));
    expect(typed()).toBe("123456");
    await user.keyboard("654321");
    await waitFor(() =>
      expect(group).toHaveAccessibleDescription(new RegExp(`${labels.app.spent}$`)),
    );
    expect(button(labels.submit)).toHaveAttribute("aria-disabled", "true");
    // Only this way has come to its end.
    await take(user, labels.recovery.name);
    expect(button(labels.submit)).not.toHaveAttribute("aria-disabled", "true");
  });

  it("by text message has a new one after a while, which takes the place of the old one", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onSend = vi.fn<TwoStepSend>(async () => ({ ok: true }));
    const onCheck = checking({ ok: false, expired: true });
    render(
      <TwoStepChallenge
        ways={first("text", { sent: true })}
        onSend={onSend}
        onCheck={onCheck}
        waits={[5]}
      />,
    );
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await enter(user, "123456{Enter}");
    expect(await screen.findByText(labels.text.expired)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(6000));
    await user.click(button(labels.resend.again));
    expect(await screen.findByText(labels.resend.sent)).toBeInTheDocument();
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(typed()).toBe("");
    expect(button(labels.submit)).not.toHaveAttribute("aria-disabled", "true");
  });

  it("that wasn't sent is said so, and one that came before still has its field", async () => {
    const onSend = vi
      .fn<TwoStepSend>()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValue({ ok: false, retryAfter: 60 });
    render(<TwoStepChallenge ways={first("text")} onSend={onSend} />);
    const user = userEvent.setup();
    await user.click(button(labels.text.submit));
    await waitFor(() => expect(said()).toContain(labels.offline));
    expect(screen.queryByRole("textbox")).toBeNull();
    await user.click(button(labels.text.submit));
    expect(await screen.findByText(labels.resend.tooMany)).toBeInTheDocument();
    expect(boxes()).toHaveLength(6);
  });

  it("that has to wait for an hour is told so at once, and in words", async () => {
    const onSend = vi.fn<TwoStepSend>().mockResolvedValue({ ok: false, retryAfter: 3600 });
    render(<TwoStepChallenge ways={first("text")} onSend={onSend} waits={[30]} />);
    const user = userEvent.setup();
    await user.click(button(labels.text.submit));
    expect(await screen.findByText(labels.resend.tooMany)).toBeInTheDocument();
    expect(button(labels.resend.again)).toHaveAccessibleDescription(
      "You can have a new one in 1 hour.",
    );
    expect(button(labels.resend.again)).toHaveAttribute("aria-disabled", "true");
  });

  it("for recovery is taken as it was printed or read aloud, and tells how many are left", async () => {
    const onCheck = checking({ ok: true, data: { left: 6 } });
    const onDone = vi.fn();
    window.history.replaceState(null, "", "/two-step?next=%2Forders");
    render(<TwoStepChallenge ways={first("recovery")} onCheck={onCheck} onDone={onDone} />);
    const user = userEvent.setup();
    const field = screen.getByRole("textbox", { name: labels.recovery.name });
    expect(screen.queryByRole("checkbox")).toBeNull();
    await user.click(button(labels.submit));
    expect(field).toHaveAccessibleDescription(new RegExp(`${labels.noCode}$`));
    await user.type(field, " k7m9-qx 2p");
    await user.click(button(labels.submit));
    expect(onCheck.mock.calls.map(([values]) => values)).toEqual([
      { way: "codes", code: "K7M9QX2P", remember: false },
    ]);
    await waitFor(() => expect(heading()).toHaveTextContent(labels.usedTitle));
    expect(heading()).toHaveFocus();
    expect(screen.getByText(labels.used(6))).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: labels.newCodes })).toHaveAttribute(
      "href",
      "/settings/two-step?next=%2Forders",
    );
    await user.click(button(labels.submit));
    expect(onDone.mock.calls).toEqual([["/orders"]]);
  });

  // As `Number(reply.headers.get("retry-after"))` gives it, without that header or with a date in it.
  it.each([0, Number.NaN])(
    "doesn't call a code wrong that nobody has looked at (%s)",
    async (retryAfter) => {
      render(<TwoStepChallenge onCheck={checking({ ok: false, retryAfter })} />);
      await enter(userEvent.setup(), "123456{Enter}");
      await waitFor(() => expect(said()).toMatch(/one try too many\. It goes on at/));
      expect(boxes()[0]).not.toHaveAttribute("aria-invalid", "true");
    },
  );

  it("says when it goes on after too many tries, and when no answer came", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T14:30:10"), shouldAdvanceTime: true });
    const onCheck = vi
      .fn<TwoStepCheck>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue({ ok: false, retryAfter: 90 });
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<TwoStepChallenge onCheck={onCheck} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await enter(user, "123456{Enter}");
    await waitFor(() => expect(said()).toContain(labels.offline));
    expect(typed()).toBe("123456");
    await user.click(button(labels.submit));
    await waitFor(() => expect(said()).toMatch(/one try too many\. It goes on at 2:32.PM\./));
    expect(button(labels.submit)).toHaveAttribute("aria-disabled", "true");
    log.mockRestore();
  });
});

describe("a tap on another device", () => {
  it("that is a no stops the wait and offers another way", async () => {
    const onTap = vi
      .fn<TwoStepTap>()
      .mockImplementationOnce(async (_, { show }) => {
        show("47");
        return { ok: false, denied: true };
      })
      .mockResolvedValue({ ok: false, expired: true });
    render(<TwoStepChallenge ways={first("tap")} onTap={onTap} />);
    const user = userEvent.setup();
    const ask = button("Ask Ada’s phone");
    await user.click(ask);
    await waitFor(() => expect(said()).toContain(labels.tap.denied));
    expect(screen.queryByText("47")).toBeNull();
    expect(ask).not.toHaveAttribute("aria-busy", "true");
    expect(button(labels.others)).toBeEnabled();
    await user.click(ask);
    await waitFor(() => expect(said()).toContain(labels.tap.expired));
  });
});

describe("where it leads", () => {
  it("is the page somebody wanted, or where the server says, and never another site", async () => {
    const done = async (address: string, answer: TwoStepAnswer) => {
      window.history.replaceState(null, "", address);
      const onDone = vi.fn();
      render(<TwoStepChallenge home="/plans" onCheck={checking(answer)} onDone={onDone} />);
      await enter(userEvent.setup(), "123456{Enter}");
      await waitFor(() => expect(onDone).toHaveBeenCalled());
      cleanup();
      return onDone.mock.calls[0]?.[0];
    };
    expect(await done("/two-step?next=%2Forders", { ok: true })).toBe("/orders");
    expect(await done("/two-step?next=%2F%2Fevil.example", { ok: true })).toBe("/plans");
    expect(
      await done("/two-step?next=%2Forders", { ok: true, data: { href: "/new-password" } }),
    ).toBe("/new-password?next=%2Forders");
  });
});

it("says why a passkey led to nothing, in the words of the data file", async () => {
  const passkey = { getSignInOptions: vi.fn(), onCredential: vi.fn() };
  render(<TwoStepChallenge passkey={passkey} />);
  // Nothing in jsdom knows of passkeys.
  await take(userEvent.setup(), labels.passkey.name);
  await waitFor(() => expect(said()).toContain(labels.passkeyFailures.unsupported));
  expect(passkey.getSignInOptions).not.toHaveBeenCalled();
});

it("hands the tick over with a passkey, and says when one try was too many", async () => {
  vi.stubGlobal("navigator", {
    ...navigator,
    credentials: { get: async () => ({ id: "key", toJSON: () => ({ id: "key" }) }) },
  });
  vi.stubGlobal("PublicKeyCredential", {});
  const onDone = vi.fn();
  const onCredential = vi
    .fn()
    .mockResolvedValueOnce({ ok: false, retryAfter: 0 })
    .mockResolvedValue({ ok: true });
  const passkey = { getSignInOptions: async () => ({ challenge: "AQI" }), onCredential };
  const one = { ways: first("passkey"), passkey, onDone };
  const { unmount } = render(<TwoStepChallenge {...one} />);
  const user = userEvent.setup();
  await user.click(button(labels.passkey.submit));
  await waitFor(() => expect(said()).toMatch(/one try too many\. It goes on at/));
  expect(said()).not.toContain(labels.passkeyFailures.refused);
  expect(button(labels.passkey.submit)).toHaveAttribute("aria-disabled", "true");
  unmount();
  render(<TwoStepChallenge {...one} />);
  await user.click(tick());
  await user.click(button(labels.passkey.submit));
  await waitFor(() => expect(onDone.mock.calls).toEqual([["/"]]));
  expect(onCredential.mock.calls.map(([, , values]) => values)).toEqual([
    { way: "key", remember: false },
    { way: "key", remember: true },
  ]);
});

it("says that it is a sample", async () => {
  render(<TwoStepChallenge rememberDays={0} />);
  await enter(userEvent.setup(), "123456");
  expect(await screen.findByText(/This is a sample/)).toBeInTheDocument();
  expect(button(labels.submit)).not.toHaveAttribute("aria-busy", "true");
});
