import { act, render, renderHook, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { Field, FieldError, FieldLabel } from "../components/ui/field.js";
import { Form } from "../components/ui/form.js";
import { Input } from "../components/ui/input.js";
import {
  type MessageFormAnswer,
  type MessageFormSend,
  useMessageForm,
} from "./use-message-form.js";

/** Sends without a form. */
function Bare({ onSend }: { onSend: MessageFormSend }) {
  const { submit } = useMessageForm(onSend);
  const values = { message: "Hello", tags: ["a", "b"], agreed: true, no: false, nothing: null };
  return (
    <button type="button" onClick={() => submit(values)}>
      Go
    </button>
  );
}

/** Sends the one field of a form. */
function Question({ onSend }: { onSend: MessageFormSend }) {
  const { errors, submit } = useMessageForm(onSend);
  return (
    <Form errors={errors} onFormSubmit={submit}>
      <Field name="name">
        <FieldLabel>Name</FieldLabel>
        <Input />
        <FieldError />
      </Field>
      <button type="submit">Send</button>
    </Form>
  );
}

it("makes the form's data of the values where there is no form", async () => {
  const seen: [string, FormDataEntryValue][] = [];
  render(
    <Bare
      onSend={(_, { formData }) => {
        seen.push(...formData.entries());
      }}
    />,
  );
  await userEvent.click(screen.getByRole("button"));
  expect(seen).toEqual([
    ["message", "Hello"],
    ["tags", "a"],
    ["tags", "b"],
    ["agreed", "on"],
  ]);
});

it("sends one message at a time, and tells what came of it", async () => {
  let answer: (said: MessageFormAnswer) => void = () => {};
  const onSend = vi.fn<MessageFormSend>(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      }),
  );
  const onSent = vi.fn();
  const { result } = renderHook(() => useMessageForm(onSend, { onSent }));
  expect(result.current).toMatchObject({ status: "idle", errors: {}, message: null });

  act(() => result.current.submit({ email: " ines@example.com " }));
  act(() => result.current.submit({ email: "somebody@example.com" }));
  expect(onSend).toHaveBeenCalledOnce();
  expect(onSend.mock.calls[0]?.[0]).toEqual({ email: "ines@example.com" });
  expect(result.current.status).toBe("pending");
  await act(async () => answer({ errors: { email: "Unknown.", other: "Closed." } }));
  // What is wrong with a field that wasn't sent is said about the whole.
  expect(result.current).toMatchObject({
    status: "error",
    errors: { email: "Unknown." },
    message: "Closed.",
  });
  expect(onSent).not.toHaveBeenCalled();

  act(() => result.current.submit({ email: "ines@example.com" }));
  await act(async () => answer());
  expect(result.current).toMatchObject({ status: "done", errors: {}, message: null });
  expect(onSent.mock.calls).toEqual([[{ email: "ines@example.com" }]]);
  act(() => result.current.reset());
  expect(result.current.status).toBe("idle");
});

it("starts with what a server said to a form without a script, until something is sent", async () => {
  const defaultState = {
    status: "error",
    values: { name: "Ines" },
    errors: { email: "Enter your email address." },
  } as const;
  const { result } = renderHook(() => useMessageForm(async () => {}, { defaultState }));
  expect(result.current).toMatchObject(defaultState);
  await act(async () => result.current.submit({ name: "Ines", email: "ines@example.com" }));
  expect(result.current).toMatchObject({ status: "done", errors: {} });
});

it("keeps to words of its own when no answer comes", async () => {
  const onError = vi.fn();
  const fail = async () => {
    throw new TypeError("Failed to fetch");
  };
  const { result, rerender } = renderHook(
    ({ failedMessage }: { failedMessage?: string }) =>
      useMessageForm(fail, { onError, failedMessage }),
    { initialProps: {} },
  );
  await act(async () => result.current.submit({}));
  expect(result.current.message).toMatch(/^Your message wasn't sent\./);
  rerender({ failedMessage: "Not sent." });
  await act(async () => result.current.submit({}));
  expect(result.current).toMatchObject({ status: "error", message: "Not sent." });
  expect(onError).toHaveBeenCalledTimes(2);
});

it("sends again after a late answer about a field that was mended meanwhile", async () => {
  let answer: (said: MessageFormAnswer) => void = () => {};
  const onSend = vi.fn<MessageFormSend>(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      }),
  );
  render(<Question onSend={onSend} />);
  const name = screen.getByRole("textbox", { name: "Name" });
  // The second press comes too early, and sends nothing.
  await userEvent.type(name, "a{Enter}");
  await userEvent.type(name, "bc{Enter}");
  expect(onSend).toHaveBeenCalledTimes(1);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    answer({ errors: { name: "Too short." } });
  });
  expect(name).toBeInvalid();
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(onSend).toHaveBeenCalledTimes(2);
  expect(onSend.mock.lastCall?.[0]).toEqual({ name: "abc" });
});
