import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { type UseTextFormatOptions, useTextFormat } from "./use-text-format.js";

const inFours = (raw: string) => raw.replace(/(.{4})(?=.)/g, "$1 ");

function Card(props: Partial<UseTextFormatOptions>) {
  const input = useTextFormat({
    format: inFours,
    parse: (text) => text.replace(/\D/g, "").slice(0, 16),
    ...props,
  });
  return <input aria-label="Card" {...input} />;
}

/** Its owner writes everything in capitals. */
function Upper() {
  const [value, setValue] = useState("");
  return (
    <Card
      value={value}
      onValueChange={(next) => setValue(next.toUpperCase())}
      parse={(text) => text.replace(/\s/g, "")}
    />
  );
}

const field = () => screen.getByRole<HTMLInputElement>("textbox");

/** The field with a bar where the caret is. */
const seen = () => {
  const { value, selectionStart, selectionEnd } = field();
  expect(selectionEnd).toBe(selectionStart);
  return `${value.slice(0, selectionStart as number)}|${value.slice(selectionStart as number)}`;
};

/** Puts the caret at the bar of `text`, which has to be what is shown. */
async function put(user: ReturnType<typeof userEvent.setup>, text: string) {
  const at = text.indexOf("|");
  expect(field()).toHaveValue(text.replaceAll("|", ""));
  await user.pointer({ target: field(), offset: at, keys: "[MouseLeft]" });
  act(() => field().setSelectionRange(at, at));
}

describe("useTextFormat", () => {
  it("formats while people type, and hands on the value without the format", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Card onValueChange={onValueChange} />);
    await user.type(field(), "12345");
    expect(field()).toHaveValue("1234 5");
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      "1",
      "12",
      "123",
      "1234",
      "12345",
    ]);
  });

  it.each([
    // before, keys, after
    ["12|34 5678", "9", "129|3 4567 8"],
    ["1234| 5678", "9", "1234 9|567 8"],
    ["1234 |5678", "9", "1234 9|567 8"],
    ["12|34 5678", "{Backspace}", "1|345 678"],
    ["12|34 5678", "{Delete}", "12|45 678"],
    // Only a separator went, so its neighbour goes with it.
    ["1234 |5678", "{Backspace}", "123|5 678"],
    ["1234| 5678", "{Delete}", "1234| 678"],
    ["|1234 5678", "{Backspace}", "|1234 5678"],
    ["1234 5678|", "{Backspace}", "1234 567|"],
    // Refused, so nothing moves.
    ["1234 |5678", "x", "1234 |5678"],
    ["12|34 5678", "x", "12|34 5678"],
  ])("keeps the caret: %s, %s", async (before, keys, after) => {
    const user = userEvent.setup();
    render(<Card defaultValue="12345678" />);
    await put(user, before);
    await user.keyboard(keys);
    expect(seen()).toBe(after);
  });

  it("puts the caret after what was pasted", async () => {
    const user = userEvent.setup();
    render(<Card defaultValue="12345678" />);
    await put(user, "12|34 5678");
    await user.paste("99-88-7");
    expect(seen()).toBe("1299 887|3 4567 8");
  });

  it("does not count the format's own characters", async () => {
    const user = userEvent.setup();
    render(<Card defaultValue="12" format={(raw) => `€ ${raw} net`} isRaw={(c) => /\d/.test(c)} />);
    await put(user, "€ |12 net");
    await user.keyboard("{Backspace}");
    expect(seen()).toBe("€ |12 net");
    await user.keyboard("7");
    expect(seen()).toBe("€ 7|12 net");
  });

  it("leaves an input method alone until its word is done", () => {
    const onValueChange = vi.fn();
    render(<Card onValueChange={onValueChange} defaultValue="1234" />);
    field().focus();
    fireEvent.compositionStart(field());
    fireEvent.change(field(), { target: { value: "1234ｋ" } });
    fireEvent.change(field(), { target: { value: "123456" } });
    expect(field()).toHaveValue("123456");
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.compositionEnd(field());
    expect(field()).toHaveValue("1234 56");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("123456");
  });

  it("finishes the word when the focus leaves in the middle of it", () => {
    const onValueChange = vi.fn();
    render(<Card onValueChange={onValueChange} />);
    field().focus();
    fireEvent.compositionStart(field());
    fireEvent.change(field(), { target: { value: "12345" } });
    fireEvent.blur(field());
    expect(field()).toHaveValue("1234 5");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("12345");
  });

  it("parses what a browser fills in, without taking the focus", () => {
    const onValueChange = vi.fn();
    render(<Card onValueChange={onValueChange} />);
    const select = vi.spyOn(field(), "setSelectionRange");
    fireEvent.change(field(), { target: { value: "4000-1234-5678-9010" } });
    expect(field()).toHaveValue("4000 1234 5678 9010");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("4000123456789010");
    expect(select).not.toHaveBeenCalled();
    expect(field()).not.toHaveFocus();
  });

  it("goes back, caret and all, when its owner refuses a change", async () => {
    const user = userEvent.setup();
    render(<Card value="12345678" onValueChange={() => {}} />);
    await put(user, "12|34 5678");
    await user.keyboard("9");
    expect(seen()).toBe("12|34 5678");
    await user.keyboard("{Backspace}");
    expect(seen()).toBe("12|34 5678");
    await user.keyboard("{Delete}");
    expect(seen()).toBe("12|34 5678");
  });

  it("follows an owner who changes the value on its way", async () => {
    const user = userEvent.setup();
    render(<Upper />);
    await user.type(field(), "abcde");
    expect(seen()).toBe("ABCD E|");
  });

  it("waits with the format until the focus leaves", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Card when="blur" onValueChange={onValueChange} />);
    await user.type(field(), "12345");
    expect(field()).toHaveValue("12345");
    expect(onValueChange).toHaveBeenLastCalledWith("12345");
    await user.tab();
    expect(field()).toHaveValue("1234 5");
  });

  it("lets a separator go by itself while the format waits", async () => {
    const onValueChange = vi.fn();
    const user = userEvent.setup();
    render(<Card when="blur" defaultValue="12345678" onValueChange={onValueChange} />);
    await put(user, "1234 |5678");
    await user.keyboard("{Backspace}");
    expect(seen()).toBe("1234|5678");
    expect(onValueChange).not.toHaveBeenCalled();
    await user.tab();
    expect(field()).toHaveValue("1234 5678");
  });

  it("does not leave the caret behind a unit when the format drops a zero", async () => {
    const user = userEvent.setup();
    render(
      <Card
        format={(raw) => raw && `${Number(raw)} km`}
        isRaw={(c) => /\d/.test(c)}
        parse={(text) => text.replace(/\D/g, "")}
      />,
    );
    await user.type(field(), "0");
    expect(seen()).toBe("0| km");
    await user.keyboard("5");
    expect(seen()).toBe("5| km");
  });

  it("shows a value that comes from elsewhere at once, also while people type", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Card when="blur" value="1234" />);
    await user.type(field(), "5");
    expect(field()).toHaveValue("1234");
    rerender(<Card when="blur" value="99999" />);
    expect(field()).toHaveValue("9999 9");
  });

  it("goes back to its default when the form resets", async () => {
    const user = userEvent.setup();
    render(
      <form>
        <Card defaultValue="12345" />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.type(field(), "678");
    expect(field()).toHaveValue("1234 5678");
    await user.click(screen.getByRole("button"));
    await vi.waitFor(() => expect(field()).toHaveValue("1234 5"));
  });

  it("writes the formatted text on a server", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(renderToString(<Card defaultValue="12345" />)).toContain('value="1234 5"');
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
