import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseResendOptions, useResend } from "./use-resend.js";

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
});

const pass = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000));

let count = 0;
/** An id that no other test has: what is known of one stays for as long as the page. */
const newId = () => `mail-${count++}`;

function use(options: Partial<UseResendOptions> = {}) {
  const send = vi.fn<UseResendOptions["send"]>(async () => {});
  const hook = renderHook((props: Partial<UseResendOptions>) => useResend({ send, ...props }), {
    initialProps: options,
    wrapper: StrictMode,
  });
  const press = () => act(async () => hook.result.current.resend());
  return { send, press, ...hook };
}

/** What another page of this tab has left. */
const store = (id: string, seconds: number, mails = 1) =>
  sessionStorage.setItem(
    `glowyx-resend-${id}`,
    JSON.stringify({ value: { until: Date.now() + seconds * 1000, mails }, at: Date.now() }),
  );

function Page({ id }: { id: string }) {
  return <p>{useResend({ send: async () => {}, id }).seconds}</p>;
}

describe("useResend", () => {
  it("waits for the first mail, sends once, and waits again", async () => {
    const { result, send, press } = use();
    expect(result.current).toMatchObject({ waiting: true, seconds: 30, sent: 0, message: null });
    await press();
    expect(send).not.toHaveBeenCalled();

    await pass(29);
    expect(result.current).toMatchObject({ waiting: true, seconds: 1 });
    await pass(1);
    expect(result.current).toMatchObject({ waiting: false, seconds: 0 });

    await press();
    await press();
    expect(send).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ waiting: true, seconds: 30, sent: 1, pending: false });
  });

  it("counts down too when the first mail goes out later", async () => {
    const { result, rerender } = use({ startWaiting: false });
    rerender({ startWaiting: true });
    expect(result.current).toMatchObject({ waiting: true, seconds: 30 });
    await pass(30);
    expect(result.current).toMatchObject({ waiting: false, seconds: 0 });
  });

  it("sends once when it is pressed twice before the reply", async () => {
    let reply = () => {};
    const send = vi.fn(() => new Promise<void>((resolve) => (reply = resolve)));
    const { result } = use({ send, startWaiting: false });
    expect(result.current).toMatchObject({ waiting: false, seconds: 0 });
    act(() => {
      result.current.resend();
      result.current.resend();
    });
    expect(result.current.pending).toBe(true);
    await act(async () => reply());
    expect(send).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ pending: false, waiting: true, sent: 1 });
  });

  it("grows the wait with each mail and stays at the last", async () => {
    const { result, press } = use({ waits: [30, 60, 300] });
    for (const next of [60, 300, 300]) {
      await pass(result.current.seconds);
      await press();
      expect(result.current.seconds).toBe(next);
    }
  });

  it("keeps the moment and the number of mails for a reload, and not a word of the address", async () => {
    const id = newId();
    const { press, unmount } = use({ id, waits: [10, 60] });
    await pass(10);
    await press();
    await pass(1);
    unmount();
    expect(JSON.parse(sessionStorage.getItem(`glowyx-resend-${id}`) ?? "").value).toEqual({
      until: Date.now() + 59_000,
      from: Date.now() - 1000,
      mails: 2,
    });
  });

  it("goes on with what a reload has left, also when the wait is over", async () => {
    const [going, over] = [newId(), newId()];
    store(going, 12, 2);
    store(over, -5);
    const { result, press } = use({ id: going, waits: [30, 60, 300] });
    expect(result.current).toMatchObject({ waiting: true, seconds: 12, sent: 0 });
    await pass(12);
    await press();
    expect(result.current.seconds).toBe(300);
    expect(use({ id: over }).result.current).toMatchObject({ waiting: false, seconds: 0 });
  });

  it("never waits longer than it set out to, though the clock was put back before a reload", async () => {
    const id = newId();
    const page = use({ id, waits: [60] });
    await pass(20);
    page.unmount();
    // Yesterday at the same time: the stored moment is a day away.
    vi.setSystemTime(Date.now() - 86_400_000);
    // Another page of this tab, which hasn't read it yet.
    const copy = newId();
    sessionStorage.setItem(
      `glowyx-resend-${copy}`,
      sessionStorage.getItem(`glowyx-resend-${id}`) as string,
    );
    const { result, press, send } = use({ id: copy, waits: [60] });
    expect(result.current).toMatchObject({ waiting: true, seconds: 60 });
    await pass(60);
    await press();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("takes the server's word for the wait, after a success and a refusal", async () => {
    const send = vi
      .fn<UseResendOptions["send"]>()
      .mockResolvedValueOnce({ ok: true, retryAfter: 90 })
      .mockResolvedValueOnce({ ok: false, message: "Six mails are enough.", retryAfter: 600 });
    const { result, press } = use({ send, startWaiting: false });
    await press();
    expect(result.current).toMatchObject({ seconds: 90, sent: 1 });
    await pass(90);
    await press();
    expect(result.current).toMatchObject({
      waiting: true,
      seconds: 600,
      sent: 1,
      message: "Six mails are enough.",
    });
  });

  it("starts no wait when sending failed, and says why", async () => {
    const onError = vi.fn();
    const send = vi
      .fn<UseResendOptions["send"]>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ ok: false, errors: { email: "This address doesn't exist." } });
    const { result, press } = use({ send, onError, startWaiting: false });
    await press();
    expect(result.current).toMatchObject({
      waiting: false,
      sent: 0,
      message: "That didn't work. Check your connection and try again.",
    });
    expect(onError).toHaveBeenCalledWith(new Error("offline"));
    await press();
    expect(result.current).toMatchObject({
      waiting: false,
      message: "This address doesn't exist.",
    });
  });

  it("starts anew for another id, and drops the request about the last one", async () => {
    let signal: AbortSignal | undefined;
    const send = vi.fn((given: AbortSignal) => {
      signal = given;
      return new Promise<void>(() => {});
    });
    const { result, press, rerender } = use({ send, id: newId(), wait: 5 });
    await pass(5);
    await press();
    expect(result.current.pending).toBe(true);
    rerender({ send, id: newId(), wait: 5 });
    expect(signal?.aborted).toBe(true);
    expect(result.current).toMatchObject({ pending: false, waiting: true, seconds: 5, sent: 0 });
  });

  it("works from memory where storage is forbidden", async () => {
    const forbidden = () => {
      throw new DOMException("No", "SecurityError");
    };
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(forbidden);
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(forbidden);
    const { result, press } = use({ id: newId(), wait: 5 });
    await pass(5);
    await press();
    expect(result.current).toMatchObject({ seconds: 5, sent: 1 });
    get.mockRestore();
    set.mockRestore();
  });

  it("writes the same on the server and in the browser, then takes the stored wait", async () => {
    const id = newId();
    store(id, 7);
    const root = document.createElement("div");
    root.innerHTML = renderToString(<Page id={id} />);
    expect(root.textContent).toBe("30");
    const onRecoverableError = vi.fn();
    const app = await act(async () => hydrateRoot(root, <Page id={id} />, { onRecoverableError }));
    expect(root.textContent).toBe("7");
    expect(onRecoverableError).not.toHaveBeenCalled();
    act(() => app.unmount());
  });
});
