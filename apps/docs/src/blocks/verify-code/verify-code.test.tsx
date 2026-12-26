// @vitest-environment jsdom
import "../../../../../packages/ui/test/setup";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { VerifyCode } from "./verify-code";
import * as data from "./verify-code-data";
import type { VerifyCodeAction, VerifyCodeAnswer, VerifyCodeSend } from "./verify-code-form";

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  window.history.replaceState(null, "", "/");
});

const { labels } = data;

testSectionContract(VerifyCode, {
  level: 1,
  looks: [
    { errand: "Ines asks you into Harbour Studio", to: "+44 7700 900 1··", length: 8 },
    { onCall: async () => ({ ok: true }), changeHref: null },
  ],
  optional: { changeHref: null, lasts: null },
  data,
});

const boxes = () => screen.getAllByRole<HTMLInputElement>("textbox");
const first = () => boxes()[0] as HTMLInputElement;
/** The boxes together, with the hint or what is wrong. */
const group = () => screen.getByRole("group", { name: labels.code });
const typed = () =>
  boxes()
    .map(({ value }) => value)
    .join("");
const submit = () => screen.getByRole("button", { name: labels.submit });
const again = () => screen.getByRole("button", { name: labels.resend.again });
const answering = (...answers: VerifyCodeAnswer[]) =>
  vi.fn<VerifyCodeAction>(async () => (answers.length > 1 ? answers.shift() : answers[0]) as never);

async function enter(code: string) {
  const user = userEvent.setup();
  await user.click(first());
  await user.keyboard(code);
  return user;
}

describe("the last digit", () => {
  it("sends the code once, and people know it before", async () => {
    const onVerify = vi.fn<VerifyCodeAction>(() => new Promise(() => {}));
    render(<VerifyCode onVerify={onVerify} />);
    expect(first()).toHaveAccessibleName(labels.code);
    expect(group()).toHaveAccessibleDescription(labels.hint);
    expect(first()).toHaveAttribute("autocomplete", "one-time-code");
    const user = await enter("123456");
    await user.keyboard("{Enter}7");
    await user.click(submit());
    expect(onVerify.mock.calls.map(([code]) => code)).toEqual(["123456"]);
    expect(first()).toHaveAttribute("readonly");
    expect(submit()).toHaveAttribute("aria-busy", "true");
  });

  it("isn't there yet: a press says how many there are", async () => {
    const onVerify = answering({ ok: true });
    render(<VerifyCode onVerify={onVerify} />);
    const user = await enter("123");
    await user.click(submit());
    expect(group()).toHaveAccessibleDescription(new RegExp(labels.tooShort(6)));
    expect(typed()).toBe("123");
    expect(onVerify).not.toHaveBeenCalled();
    await user.click(boxes()[3] as HTMLElement);
    await user.keyboard("4");
    expect(group()).toHaveAccessibleDescription(labels.hint);
  });

  it("comes with the whole sentence of a message", async () => {
    const onVerify = answering({ ok: true });
    render(<VerifyCode onVerify={onVerify} onDone={() => {}} />);
    const user = userEvent.setup();
    await user.click(first());
    await user.paste("Your code for Tolmere is 482 913. It works for ten minutes.");
    await waitFor(() => expect(onVerify.mock.calls[0]?.[0]).toBe("482913"));
  });
});

describe("a code that is no good", () => {
  it("stays where it can be read, and the next key begins another", async () => {
    const onVerify = answering({ ok: false, triesLeft: 2 }, { ok: true });
    const onDone = vi.fn();
    render(<VerifyCode onVerify={onVerify} onDone={onDone} />);
    const user = await enter("111111");
    await waitFor(() => expect(first()).toHaveAttribute("aria-invalid", "true"));
    expect(group()).toHaveAccessibleDescription(
      new RegExp(`${labels.wrong} ${labels.left(2)}`.replace(/\./g, "\\.")),
    );
    expect(typed()).toBe("111111");
    await waitFor(() => expect(first()).toHaveFocus());
    await user.keyboard("654321");
    expect(onVerify.mock.calls.at(-1)?.[0]).toBe("654321");
    await waitFor(() => expect(onDone).toHaveBeenCalled());
  });

  it("leads to a new one once it has run out or has no tries left", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onResend = vi.fn<VerifyCodeSend>(async () => ({ ok: true }));
    for (const [answer, words] of [
      [{ ok: false, triesLeft: 0 }, labels.spent],
      [{ ok: false, expired: true }, labels.expired],
    ] as const) {
      render(<VerifyCode onVerify={answering(answer)} onResend={onResend} waits={[30]} />);
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      await user.click(first());
      await user.keyboard("222222");
      await waitFor(() => expect(group()).toHaveAccessibleDescription(new RegExp(words)));
      expect(submit()).toHaveAttribute("aria-disabled", "true");
      await user.keyboard("3");
      expect(typed()).toBe("222222");
      await act(() => vi.advanceTimersByTimeAsync(31_000));
      await user.click(again());
      await act(() => vi.advanceTimersByTimeAsync(10));
      // The old one is gone, with what was said about it.
      expect(typed()).toBe("");
      expect(first()).not.toHaveAttribute("aria-invalid", "true");
      expect(first()).not.toHaveAttribute("readonly");
      expect(screen.getByText(labels.resend.sent)).toBeInTheDocument();
      expect(submit()).not.toHaveAttribute("aria-disabled", "true");
      cleanup();
    }
    expect(onResend).toHaveBeenCalledTimes(2);
  });
});

describe("time", () => {
  it("is told as a time of day, and that it is over, once it is", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T14:30:10"), shouldAdvanceTime: true });
    render(<VerifyCode expiresIn={45} />);
    expect(screen.getByText(/works until 2:31.PM\./)).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(46_000));
    expect(screen.getByText(labels.expired)).toBeInTheDocument();
    expect(screen.queryByText(/works until/)).toBeNull();
    // Your server has the last word, so a code can still be typed.
    expect(first()).not.toHaveAttribute("readonly");
  });

  it("goes on after too many tries, and the code is still there", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-18T14:30:10"), shouldAdvanceTime: true });
    const onVerify = answering({ ok: false, retryAfter: 90 });
    render(<VerifyCode onVerify={onVerify} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(first());
    await user.keyboard("123456");
    expect(await screen.findByText(/one try too many\. It goes on at 2:32.PM\./)).toBeVisible();
    expect(typed()).toBe("123456");
    await user.click(submit());
    expect(onVerify).toHaveBeenCalledTimes(1);
    await act(() => vi.advanceTimersByTimeAsync(91_000));
    await user.click(submit());
    expect(onVerify).toHaveBeenCalledTimes(2);
  });
});

describe("where it leads", () => {
  it("goes on to the page somebody wanted, or where the server says, and never to another site", async () => {
    const done = async (address: string, answer: VerifyCodeAnswer) => {
      window.history.replaceState(null, "", address);
      const onDone = vi.fn();
      render(<VerifyCode home="/plans" onVerify={answering(answer)} onDone={onDone} />);
      await enter("123456");
      await waitFor(() => expect(onDone).toHaveBeenCalled());
      cleanup();
      return onDone.mock.calls[0]?.[0];
    };
    expect(await done("/verify?next=%2Forders", { ok: true })).toBe("/orders");
    expect(await done("/verify?next=%2F%2Fevil.example", { ok: true })).toBe("/plans");
    expect(
      await done("/verify?next=%2Forders", { ok: true, data: { href: "/two-step/set-up" } }),
    ).toBe("/two-step/set-up?next=%2Forders");
  });

  it("takes the page along to whoever wants another address", () => {
    window.history.replaceState(null, "", "/verify?next=%2Forders");
    render(<VerifyCode />);
    const link = screen.getByRole("link", { name: labels.change });
    expect(link).toHaveAttribute("href", "/sign-up?next=%2Forders");
  });
});

it("has the code said by a call only where the app can do that", async () => {
  const onCall = vi.fn<VerifyCodeSend>(async () => ({ ok: true }));
  render(<VerifyCode />);
  expect(screen.queryByRole("button", { name: labels.call.again })).toBeNull();
  cleanup();
  render(<VerifyCode onCall={onCall} />);
  await userEvent.setup().click(screen.getByRole("button", { name: labels.call.again }));
  expect(await screen.findByText(labels.call.sent)).toBeInTheDocument();
  expect(onCall).toHaveBeenCalledTimes(1);
});

it("takes the focus as the page loads only if it is asked to", () => {
  render(<VerifyCode />);
  expect(document.body).toHaveFocus();
  cleanup();
  render(<VerifyCode focusOnLoad />);
  expect(first()).toHaveFocus();
});

it("says that it is a sample", async () => {
  render(<VerifyCode />);
  await enter("123456");
  expect(await screen.findByText(/This is a sample: no code was sent/)).toBeInTheDocument();
});

// As `Number(reply.headers.get("retry-after"))` gives it, without that header or with a date in it.
it.each([0, Number.NaN])(
  "doesn't call a code wrong that nobody has looked at (%s)",
  async (retryAfter) => {
    render(<VerifyCode onVerify={answering({ ok: false, retryAfter })} />);
    await enter("123456");
    expect(await screen.findByText(/one try too many\. It goes on at/)).toBeInTheDocument();
    expect(first()).not.toHaveAttribute("aria-invalid", "true");
  },
);

it("takes the whole code that a phone puts into the first box, and one with a dash", async () => {
  for (const text of ["482913", "482 913", "482-913"]) {
    const onVerify = answering({ ok: true });
    render(<VerifyCode onVerify={onVerify} onDone={() => {}} />);
    // Without a key and without a paste.
    fireEvent.input(first(), { target: { value: text } });
    await waitFor(() => expect(onVerify.mock.calls[0]?.[0]).toBe("482913"));
    expect(onVerify).toHaveBeenCalledTimes(1);
    cleanup();
  }
});
