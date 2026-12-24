import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { Button } from "../components/ui/button.js";
import { Field, FieldError, FieldLabel } from "../components/ui/field.js";
import { Form } from "../components/ui/form.js";
import { Input } from "../components/ui/input.js";
import {
  type FormResult,
  type SubmitAction,
  type UseFormSubmitOptions,
  useFormSubmit,
} from "./use-form-submit.js";

type Values = { email: string };
const values: Values = { email: "ada@example.com" };

/** An action whose replies the test gives by hand. */
function byHand() {
  const replies: { give: (result?: FormResult) => void; fail: (error: unknown) => void }[] = [];
  const signals: AbortSignal[] = [];
  const action = vi.fn<SubmitAction<Values>>((_, { signal }) => {
    signals.push(signal);
    return new Promise((give, fail) => replies.push({ give, fail }));
  });
  const reply = (at: number, result?: FormResult) => act(async () => replies[at]?.give(result));
  const fail = (at: number, error: unknown) => act(async () => replies[at]?.fail(error));
  return { action, reply, fail, signals };
}

function use(options: UseFormSubmitOptions<Values> = {}) {
  const hand = byHand();
  const hook = renderHook(() => useFormSubmit(hand.action, options), { wrapper: StrictMode });
  const submit = () => act(() => hook.result.current.submit(values));
  return { ...hand, ...hook, submit };
}

function SignIn({ action }: { action: SubmitAction<Values> }) {
  const { submit, errors, pending } = useFormSubmit(action);
  return (
    <Form errors={errors} onFormSubmit={submit}>
      <Field name="email">
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <Button type="submit" loading={pending}>
        Sign in
      </Button>
    </Form>
  );
}

function Page() {
  const { pending, message } = useFormSubmit(async () => {});
  return <p>{String(pending) + message}</p>;
}

const comeBack = (persisted: boolean) =>
  act(() => {
    window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
  });

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("useFormSubmit", () => {
  it("sends two quick presses once", async () => {
    const { result, action, reply } = use();
    act(() => {
      result.current.submit(values);
      result.current.submit(values);
    });
    expect(result.current.pending).toBe(true);
    act(() => result.current.submit(values));
    expect(action).toHaveBeenCalledTimes(1);
    await reply(0, { ok: true });
    expect(result.current).toMatchObject({ pending: false, done: true });
  });

  it("takes nothing in return for a success, and hands on the data and the values", async () => {
    const onDone = vi.fn();
    const { result, submit, reply } = use({ onDone });
    submit();
    await reply(0);
    expect(result.current).toMatchObject({ done: true, message: null, errors: {} });
    expect(onDone).toHaveBeenLastCalledWith(undefined, values);
    submit();
    expect(result.current.done).toBe(false);
    await reply(1, { ok: true, data: 7 });
    expect(onDone).toHaveBeenLastCalledWith(7, values);
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it("turns a rejection into a message, and hands on the error", async () => {
    const onError = vi.fn();
    const { result, submit, fail } = use({ onError });
    submit();
    const error = new TypeError("Failed to fetch");
    await fail(0, error);
    expect(result.current).toMatchObject({ pending: false, done: false });
    expect(result.current.message).toMatch(/connection.*still here/);
    expect(onError).toHaveBeenCalledWith(error);
  });

  it("writes an error nobody takes to the console, so that a mistake is found", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() =>
      useFormSubmit<Values>(
        () => {
          throw new Error("a mistake");
        },
        { offlineMessage: "Keine Verbindung." },
      ),
    );
    await act(async () => result.current.submit(values));
    expect(result.current).toMatchObject({ pending: false, message: "Keine Verbindung." });
    expect(log).toHaveBeenCalledWith(new Error("a mistake"));
  });

  it("keeps the old errors until the reply, and takes the message away at once", async () => {
    const { result, submit, reply } = use();
    submit();
    await reply(0, { ok: false, errors: { email: "Unknown." }, message: "No." });
    const { errors } = result.current;
    expect(errors).toEqual({ email: "Unknown." });
    submit();
    expect(result.current.errors).toBe(errors);
    expect(result.current.message).toBeNull();
    await reply(1, { ok: false, errors: { email: "Unknown." } });
    expect(result.current.errors).toEqual(errors);
    expect(result.current.errors).not.toBe(errors);
    submit();
    await reply(2, { ok: true });
    expect(result.current.errors).toEqual({});
  });

  it("never refuses in silence", async () => {
    const { result, submit, reply } = use();
    submit();
    await reply(0, { ok: false, errors: {} });
    expect(result.current.message).toMatch(/didn't work/);
  });

  it("says when to try again", async () => {
    vi.useFakeTimers({ now: 1000 });
    const { result, submit, reply } = use();
    submit();
    await reply(0, { ok: false, retryAfter: 30 });
    expect(result.current).toMatchObject({ retryAt: 31_000, message: null });
    submit();
    expect(result.current.retryAt).toBeNull();
    await reply(1, { ok: false, message: "No.", retryAfter: Number.NaN });
    expect(result.current).toMatchObject({ retryAt: null, message: "No." });
  });

  it("says nothing when the person called it off", async () => {
    const onDone = vi.fn();
    const { result, submit, reply } = use({ onDone });
    submit();
    await reply(0, { ok: false, canceled: true });
    expect(result.current).toMatchObject({ pending: false, done: false, message: null });
    expect(onDone).not.toHaveBeenCalled();
  });

  it("drops a reply after unmounting, and aborts the request", async () => {
    const onDone = vi.fn();
    const onError = vi.fn();
    const first = use({ onDone, onError });
    first.submit();
    first.unmount();
    expect(first.signals[0]?.aborted).toBe(true);
    await first.reply(0, { ok: true });
    const second = use({ onDone, onError });
    second.submit();
    second.unmount();
    await second.fail(0, new DOMException("Aborted", "AbortError"));
    expect(onDone).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });

  it("starts anew after reset, and drops the reply it waited for", async () => {
    const { result, submit, reply, signals } = use();
    submit();
    act(() => result.current.reset());
    expect(result.current.pending).toBe(false);
    expect(signals[0]?.aborted).toBe(true);
    submit();
    await reply(0, { ok: false, message: "The old one." });
    expect(result.current).toMatchObject({ pending: true, message: null });
    await reply(1, { ok: true });
    expect(result.current.done).toBe(true);
    expect(signals[1]?.aborted).toBe(false);
    act(() => result.current.reset());
    expect(result.current.done).toBe(false);
  });

  it("holds the form after a success that leads away, until somebody comes back", async () => {
    const { result, submit, reply, action } = use({ holdOnSuccess: true });
    submit();
    await reply(0, { ok: false, message: "Wrong password." });
    expect(result.current.pending).toBe(false);
    submit();
    await reply(1, { ok: true });
    expect(result.current).toMatchObject({ pending: true, done: true });
    submit();
    comeBack(false);
    expect(result.current.pending).toBe(true);
    expect(action).toHaveBeenCalledTimes(2);
    comeBack(true);
    expect(result.current.pending).toBe(false);
    submit();
    expect(action).toHaveBeenCalledTimes(3);
  });

  it("can be sent again at once without holdOnSuccess", async () => {
    const { result, submit, reply, action } = use();
    submit();
    await reply(0, { ok: true });
    expect(result.current.pending).toBe(false);
    submit();
    expect(action).toHaveBeenCalledTimes(2);
  });

  it("keeps submit and reset the same, and calls the newest action", async () => {
    const first = vi.fn(async () => {});
    const second = vi.fn(async () => {});
    const { result, rerender } = renderHook((action) => useFormSubmit<Values>(action), {
      initialProps: first,
    });
    const { submit, reset } = result.current;
    rerender(second);
    expect(result.current.submit).toBe(submit);
    expect(result.current.reset).toBe(reset);
    await act(async () => submit(values));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("works in a Form: the same error twice moves the focus twice, and the text stays", async () => {
    const user = userEvent.setup();
    const action = vi.fn(
      async (_: Values): Promise<FormResult> => ({
        ok: false,
        errors: { email: "No account has this address." },
      }),
    );
    render(<SignIn action={action} />);
    const input = screen.getByRole("textbox", { name: "Email" });
    for (const time of [1, 2]) {
      // Form lets a refused value go only after somebody has changed something about it.
      await user.clear(input);
      await user.type(input, "ada@example.com");
      expect(screen.queryByText("No account has this address.")).toBeNull();
      await user.click(screen.getByRole("button", { name: "Sign in" }));
      await waitFor(() => expect(action).toHaveBeenCalledTimes(time));
      await waitFor(() => expect(input).toHaveFocus());
      expect(screen.getByText("No account has this address.")).toBeVisible();
      expect(input).toHaveValue("ada@example.com");
    }
    expect(action.mock.calls[1]?.[0]).toEqual({ email: "ada@example.com" });
  });

  it("renders on a server", () => {
    expect(renderToString(<Page />)).toBe("<p>falsenull</p>");
  });

  it("knows the types of the values and of the data", () => {
    const save = async (_: { name: string }): Promise<FormResult<number>> => ({ ok: true });
    const { result } = renderHook(() =>
      useFormSubmit(save, {
        onDone: (id, sent) => {
          expectTypeOf(id).toEqualTypeOf<number | undefined>();
          expectTypeOf(sent).toEqualTypeOf<{ name: string }>();
        },
      }),
    );
    expectTypeOf(result.current.submit).toEqualTypeOf<(values: { name: string }) => void>();
  });
});
