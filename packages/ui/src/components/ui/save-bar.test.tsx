import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { flushSync } from "react-dom";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldError, FieldLabel } from "./field.js";
import { Form } from "./form.js";
import { Input } from "./input.js";
import { SaveBar, SaveBarActions, SaveBarMessage, type SaveBarProps } from "./save-bar.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select.js";
import { Switch } from "./switch.js";

function Settings(props: Partial<SaveBarProps>) {
  return (
    <form aria-label="Settings">
      <input aria-label="Name" name="name" defaultValue="Mara" />
      <input aria-label="City" name="city" defaultValue="Bern" />
      <Switch aria-label="News" name="news" defaultChecked />
      <a href="/elsewhere">Elsewhere</a>
      <SaveBar {...props} />
    </form>
  );
}

/** Has a handler of its own, and gives the test the way to end the request. */
function SavesItself({ reply }: { reply: { end: (reason?: string) => void } }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  reply.end = (reason) => {
    setError(reason);
    setSaving(false);
  };
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setSaving(true);
      }}
    >
      <input aria-label="Name" name="name" />
      <SaveBar saving={saving} error={error} />
    </form>
  );
}

/** Its answer is there at once, as one that is kept in the browser. */
function Quick() {
  const [saving, setSaving] = useState(false);
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        flushSync(() => setSaving(true));
        await null;
        flushSync(() => setSaving(false));
      }}
    >
      <input aria-label="Name" name="name" />
      <SaveBar saving={saving} />
    </form>
  );
}

/** Out of use while it saves, and a little longer than that. */
function Locks({ answer }: { answer: Promise<void> }) {
  const [isLocked, setIsLocked] = useState(false);
  return (
    <form>
      <fieldset disabled={isLocked}>
        <input aria-label="Name" name="name" />
        <input aria-label="City" name="city" />
        <input aria-label="Street" name="street" />
      </fieldset>
      <SaveBar
        onSave={async () => {
          setIsLocked(true);
          await answer.finally(() => setTimeout(() => act(() => setIsLocked(false)), 80));
        }}
      />
    </form>
  );
}

function later() {
  let resolve = () => {};
  let reject = (_: unknown) => {};
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const field = (name: string) => screen.getByRole<HTMLInputElement>("textbox", { name });
const button = (name: string) => screen.getByRole("button", { name });
const bar = () => screen.findByRole("region", { name: "Unsaved changes" });
const gone = () =>
  waitFor(() => expect(screen.queryByRole("region")).toBeNull(), { timeout: 4000 });
const type = (name: string, text: string) => userEvent.type(field(name), text);
/** Longer than the bar needs to look at the form. */
const wait = () => act(() => new Promise((done) => setTimeout(done, 60)));

describe("SaveBar", () => {
  it("comes with the first change, counts, and goes when a value is typed back", async () => {
    render(<Settings onSave={() => {}} />);
    await wait();
    expect(screen.queryByRole("region")).toBeNull();
    await type("Name", "x");
    expect(await bar()).toHaveTextContent("1 unsaved change");
    expect(field("Name")).toHaveFocus();
    await userEvent.click(screen.getByRole("switch"));
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("2 unsaved changes"));
    await userEvent.click(screen.getByRole("switch"));
    await type("Name", "{Backspace}");
    await gone();
  });

  it("saves what the form sends, once, and says so", async () => {
    const { promise, resolve } = later();
    const onSave = vi.fn((data: FormData) => {
      expect([...data]).toEqual([
        ["name", "Maria"],
        ["city", "Bern"],
        ["news", "on"],
      ]);
      return promise;
    });
    render(<Settings onSave={onSave} />);
    await userEvent.clear(field("Name"));
    await type("Name", "Maria");
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() => expect(button("Save")).toHaveAttribute("aria-busy", "true"));
    await userEvent.click(button("Save"));
    await userEvent.keyboard("{Control>}s{/Control}");
    await act(async () => resolve());
    expect(screen.getByRole("region")).toHaveTextContent("Saved");
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Saved"));
    expect(screen.getByRole("form")).toContainElement(document.activeElement as HTMLElement);
    expect(screen.getByRole("region")).not.toContainElement(document.activeElement as HTMLElement);
    await gone();
    expect(onSave).toHaveBeenCalledTimes(1);
    await type("Name", "{Backspace}");
    expect(await bar()).toHaveTextContent("1 unsaved change");
  });

  it("stays when something changes while it saves", async () => {
    const { promise, resolve } = later();
    render(<Settings onSave={() => promise} />);
    await type("Name", "x");
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() => expect(button("Save")).toHaveAttribute("aria-busy", "true"));
    await type("City", "e");
    await act(async () => resolve());
    await wait();
    expect(screen.getByRole("region")).toHaveTextContent("1 unsaved change");
    await userEvent.click(button("Discard"));
    await gone();
    expect(field("Name")).toHaveValue("Marax");
    expect(field("City")).toHaveValue("Bern");
  });

  it("saves with Ctrl+S and with Enter, and the browser keeps its page", async () => {
    const onSave = vi.fn();
    render(<Settings onSave={onSave} />);
    await wait();
    const press = () => fireEvent.keyDown(document.body, { key: "s", code: "KeyS", ctrlKey: true });
    // `false`: somebody has prevented what the browser does.
    expect(press()).toBe(false);
    // The S of a Russian keyboard.
    const russian = { key: "ы", code: "KeyS" };
    expect(fireEvent.keyDown(document.body, { ...russian, ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(document.body, russian)).toBe(true);
    await wait();
    expect(onSave).not.toHaveBeenCalled();
    await type("Name", "x");
    await bar();
    expect(press()).toBe(false);
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    await type("Name", "y");
    await waitFor(() => expect(button("Save")).toBeVisible());
    await type("Name", "{Enter}");
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(2));
  });

  it("says why it failed, and can be tried again", async () => {
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(new Error("The server is away."))
      .mockResolvedValue(1);
    render(<Settings onSave={onSave} />);
    await type("Name", "x");
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(screen.getByRole("region")).toHaveTextContent("The server is away."),
    );
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("The server is away."),
    );
    expect(button("Save")).toHaveFocus();
    await userEvent.click(button("Save"));
    await gone();
  });

  it("takes everything back, custom controls too, and tells", async () => {
    const onDiscard = vi.fn();
    render(
      <form>
        <Select name="plan" defaultValue="s" items={{ s: "Small", l: "Large" }}>
          <SelectTrigger aria-label="Plan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="s">Small</SelectItem>
            <SelectItem value="l">Large</SelectItem>
          </SelectContent>
        </Select>
        <Switch aria-label="News" name="news" />
        <SaveBar onDiscard={onDiscard} />
      </form>,
    );
    await userEvent.click(screen.getByRole("switch"));
    await userEvent.click(screen.getByRole("combobox"));
    await userEvent.click(await screen.findByRole("option", { name: "Large" }));
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("2 unsaved changes"));
    await userEvent.click(button("Discard"));
    await gone();
    expect(screen.getByRole("switch")).not.toBeChecked();
    expect(screen.getByRole("combobox")).toHaveTextContent("Small");
    expect(onDiscard).toHaveBeenCalledTimes(1);
  });

  it("goes back to what was saved, and not to where the page began", async () => {
    render(<Settings onSave={() => {}} />);
    await userEvent.click(screen.getByRole("switch"));
    await type("Name", "x");
    await bar();
    await userEvent.click(button("Save"));
    await gone();
    await userEvent.click(screen.getByRole("switch"));
    await type("Name", "y");
    await bar();
    await userEvent.click(button("Discard"));
    await gone();
    expect(field("Name")).toHaveValue("Marax");
    expect(screen.getByRole("switch")).not.toBeChecked();
  });

  it("asks before it discards many changes", async () => {
    render(<Settings confirmDiscard={2} />);
    await type("Name", "x");
    await type("City", "x");
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("2 unsaved changes"));
    await userEvent.click(button("Discard"));
    const dialog = await screen.findByRole("alertdialog", { name: "Discard your changes?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(field("Name")).toHaveValue("Marax");
    await userEvent.click(button("Discard"));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Discard" }),
    );
    await waitFor(() => expect(field("Name")).toHaveValue("Mara"));
  });

  it("doesn't save while a field is wrong, and shows the way to it", async () => {
    const onSave = vi.fn();
    render(
      <Form>
        <Field name="mail">
          <FieldLabel>Email</FieldLabel>
          <Input type="email" required defaultValue="mara@example.com" />
          <FieldError />
        </Field>
        <input aria-label="Other" name="other" />
        <SaveBar onSave={onSave} />
      </Form>,
    );
    await userEvent.clear(field("Email"));
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(screen.getByRole("region")).toHaveTextContent("1 field needs a look"),
    );
    await userEvent.click(field("Other"));
    await userEvent.click(button("Show"));
    expect(field("Email")).toHaveFocus();
    await type("Email", "tom@example.com");
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("1 unsaved change"));
    await userEvent.click(button("Save"));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  });

  it("holds a link while there are changes, and goes on after saving", async () => {
    const onSave = vi.fn();
    const push = vi.fn();
    const followed = vi.fn((event: Event) => event.preventDefault());
    render(<Settings onSave={onSave} router={{ push }} />);
    const link = screen.getByRole("link");
    link.addEventListener("click", followed);
    await type("Name", "x");
    await bar();
    await userEvent.click(link);
    const dialog = await screen.findByRole("alertdialog", { name: "Save before you leave?" });
    expect(followed).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep editing" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await userEvent.click(link);
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Save" }),
    );
    await waitFor(() => expect(followed).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("lets the browser ask before the tab closes, only while there are changes", async () => {
    render(<Settings />);
    const leave = () => fireEvent(window, new Event("beforeunload", { cancelable: true }));
    await wait();
    expect(leave()).toBe(true);
    await type("Name", "x");
    await bar();
    expect(leave()).toBe(false);
    await type("Name", "{Backspace}");
    expect(leave()).toBe(true);
  });

  it("waits for a form that saves by itself", async () => {
    const reply: { end: (reason?: string) => void } = { end: () => {} };
    render(<SavesItself reply={reply} />);
    await type("Name", "x");
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() => expect(button("Save")).toHaveAttribute("aria-busy", "true"));
    await act(async () => reply.end("No room."));
    expect(screen.getByRole("region")).toHaveTextContent("No room.");
    await userEvent.click(button("Save"));
    await waitFor(() => expect(button("Save")).toHaveAttribute("aria-busy", "true"));
    await act(async () => reply.end());
    expect(screen.getByRole("region")).toHaveTextContent("Saved");
    await gone();
  });

  it("goes by `dirty` when that is given", async () => {
    const onSave = vi.fn();
    const onDiscard = vi.fn();
    const { rerender } = render(<SaveBar dirty={3} onSave={onSave} onDiscard={onDiscard} />);
    expect(await bar()).toHaveTextContent("3 unsaved changes");
    await userEvent.click(button("Save"));
    expect(onSave).toHaveBeenCalledTimes(1);
    await userEvent.click(button("Discard"));
    expect(onDiscard).toHaveBeenCalledTimes(1);
    rerender(<SaveBar dirty onSave={onSave} />);
    expect(screen.getByRole("region")).toHaveTextContent("Unsaved changes");
    expect(screen.queryByRole("button", { name: "Discard" })).toBeNull();
    rerender(<SaveBar dirty />);
    await userEvent.click(button("Save"));
    await wait();
    expect(screen.getByRole("region")).toHaveTextContent("Unsaved changes");
    rerender(<SaveBar dirty={false} onSave={onSave} />);
    await gone();
  });

  it("holds back a wrong field also when `dirty` is given", async () => {
    const onSave = vi.fn();
    render(
      <form>
        <input aria-label="Name" name="name" required />
        <SaveBar dirty={1} onSave={onSave} />
      </form>,
    );
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() =>
      expect(screen.getByRole("region")).toHaveTextContent("1 field needs a look"),
    );
    expect(onSave).not.toHaveBeenCalled();
    await type("Name", "x");
    await userEvent.click(button("Save"));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0]?.[0].get("name")).toBe("x");
  });

  it("knows of a form that has saved before anybody could look", async () => {
    render(<Quick />);
    await type("Name", "x");
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("Saved"));
    await gone();
  });

  it("keeps its count while the form is out of use, and after it failed", async () => {
    const { promise, reject } = later();
    render(<Locks answer={promise} />);
    await type("Name", "x");
    await bar();
    await userEvent.click(button("Save"));
    await waitFor(() => expect(field("City")).toBeDisabled());
    await wait();
    expect(screen.getByRole("region")).toHaveTextContent("1 unsaved change");
    await act(async () => reject(new Error("No room.")));
    await wait();
    expect(screen.getByRole("region")).toHaveTextContent("No room.");
    await waitFor(() => expect(field("City")).toBeEnabled());
    await wait();
    expect(screen.getByRole("region")).toHaveTextContent("No room.");
    await userEvent.click(button("Discard"));
    await gone();
  });

  it("saves several forms that it stands outside of, and only those that changed", async () => {
    const onSave = vi.fn((data: FormData) => [...data]);
    render(
      <>
        <form id="one">
          <input aria-label="A" name="a" />
        </form>
        <form id="two">
          <input aria-label="B" name="b" />
        </form>
        <form id="three">
          <input aria-label="C" name="c" />
        </form>
        <SaveBar forms={["one", "two", "three"]} onSave={onSave} />
      </>,
    );
    await type("A", "1");
    await type("C", "3");
    await waitFor(() => expect(screen.getByRole("region")).toHaveTextContent("2 unsaved changes"));
    await userEvent.click(button("Save"));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.results[0]?.value).toEqual([
      ["a", "1"],
      ["c", "3"],
    ]);
    await gone();
  });

  it("takes a field that comes by itself for one that was there", async () => {
    const { rerender } = render(
      <form>
        <SaveBar />
      </form>,
    );
    await wait();
    rerender(
      <form>
        <SaveBar />
        <input aria-label="Late" name="late" defaultValue="1" />
      </form>,
    );
    await wait();
    expect(screen.queryByRole("region")).toBeNull();
    await type("Late", "2");
    await bar();
  });

  it("takes other parts, words, classes and a ref, also in strict mode", async () => {
    const ref = vi.fn();
    render(
      <StrictMode>
        <SaveBar ref={ref} dirty={2} className="mt-9" labels={{ save: "Sichern" }}>
          <SaveBarMessage>{(count) => `${count} Änderungen`}</SaveBarMessage>
          <SaveBarActions>
            <button type="button">Vorschau</button>
          </SaveBarActions>
        </SaveBar>
      </StrictMode>,
    );
    const region = await bar();
    expect(region).toHaveClass("mt-9");
    expect(region).toHaveTextContent("2 Änderungen");
    expect(screen.getAllByRole("button").map((each) => each.textContent)).toEqual([
      "Vorschau",
      "Sichern",
    ]);
    expect(ref).toHaveBeenCalledWith(region);
    await expectNoA11yViolations(document.body);
  });
});
