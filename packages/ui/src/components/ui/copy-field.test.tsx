import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { type CopySource, copyText } from "../../lib/copy-text.js";
import { CopyField } from "./copy-field.js";
import { Field, FieldDescription, FieldLabel } from "./field.js";
import { InputGroupButton } from "./input-group.js";

vi.mock("../../lib/copy-text.js", () => ({ copyText: vi.fn() }));

const key = "sk_live_9d1c77ab4f2a";
let clipboard: string | undefined;
let refuses = false;

const text = () => screen.getByRole<HTMLInputElement>("textbox");
const button = (name: string) => screen.getByRole("button", { name });
const press = (name: string) => act(async () => void fireEvent.click(button(name)));
const pass = (ms: number) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
const said = () => screen.getByRole("status").textContent;
const isMarked = () => text().selectionStart === 0 && text().selectionEnd === text().value.length;

beforeEach(() => {
  clipboard = undefined;
  refuses = false;
  vi.mocked(copyText).mockImplementation(async (source: CopySource) => {
    try {
      const found = typeof source === "function" ? await source() : source;
      if (refuses) return false;
      clipboard = String(found);
      return true;
    } catch {
      return false;
    }
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("CopyField", () => {
  it("copies its text, says so each time, and takes the tick back", async () => {
    vi.useFakeTimers();
    const onCopied = vi.fn();
    const { container } = render(
      <CopyField label="invitation link" value="https://example.com/i/7" onCopied={onCopied} />,
    );
    const root = container.querySelector("[data-slot=copy-field]");
    await press("Copy invitation link");
    expect(clipboard).toBe("https://example.com/i/7");
    expect(onCopied).toHaveBeenCalledWith("https://example.com/i/7");
    expect(root).toHaveAttribute("data-copied");
    await pass(150);
    expect(said()).toBe("Copied");
    // The name stays: one that changes under the finger isn't read reliably.
    await press("Copy invitation link");
    await pass(110);
    expect(said()).toBe("");
    await pass(100);
    expect(said()).toBe("Copied");
    await pass(2000);
    expect(root).not.toHaveAttribute("data-copied");
  });

  it("marks all of the text at one press, and leaves a part that was dragged", async () => {
    render(<CopyField label="Link" value="https://example.com" />);
    await userEvent.click(text());
    expect(isMarked()).toBe(true);
    text().setSelectionRange(0, 5);
    fireEvent.click(text());
    expect(text().selectionEnd).toBe(5);
  });

  it("shows the ends of a secret, copies all of it, and shows it on demand", async () => {
    const onRevealedChange = vi.fn();
    const { container } = render(
      <CopyField label="API key" value={key} secret onRevealedChange={onRevealedChange} />,
    );
    expect(text()).toHaveValue("sk_…4f2a");
    expect(container.innerHTML).not.toContain(key);
    expect(text()).toHaveAccessibleDescription("Hidden, ends in 4f2a");
    await press("Copy API key");
    expect(clipboard).toBe(key);
    expect(text()).toHaveValue("sk_…4f2a");

    await press("Show API key");
    expect(text()).toHaveValue(key);
    expect(text()).not.toHaveAccessibleDescription();
    await press("Hide API key");
    expect(text()).toHaveValue("sk_…4f2a");
    expect(onRevealedChange.mock.calls.map(([is, { reason }]) => [is, reason])).toEqual([
      [true, "press"],
      [false, "press"],
    ]);
  });

  it("gives nothing of a short secret away", () => {
    const { rerender } = render(<CopyField label="PIN" value="40817" secret />);
    expect(text()).toHaveValue("••••••••");
    expect(text()).toHaveAccessibleDescription("Hidden");
    rerender(<CopyField label="PIN" value={key} secret ends={{ start: 0, end: 0 }} />);
    expect(text()).toHaveValue("…");
  });

  it("puts the whole secret on the clipboard when its short form is copied by hand", () => {
    render(<CopyField label="API key" value={key} secret />);
    const setData = vi.fn();
    fireEvent.copy(text(), { clipboardData: { setData } });
    expect(setData).toHaveBeenCalledWith("text/plain", key);
  });

  it("hides the secret after its time, and when the tab is left", async () => {
    vi.useFakeTimers();
    render(<CopyField label="API key" value={key} secret hideAfter={5000} />);
    await press("Show API key");
    await pass(4900);
    expect(text()).toHaveValue(key);
    await pass(200);
    expect(text()).toHaveValue("sk_…4f2a");

    await press("Show API key");
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    fireEvent(document, new Event("visibilitychange"));
    visibility.mockRestore();
    expect(text()).toHaveValue("sk_…4f2a");
  });

  it("marks the text and names the keys when the browser refuses", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    refuses = true;
    const { container } = render(<CopyField label="API key" value={key} secret />);
    await press("Copy API key");
    expect(text()).toHaveValue(key);
    expect(text()).toHaveFocus();
    expect(isMarked()).toBe(true);
    const problem = container.querySelector("[data-slot=copy-field-problem]");
    expect(problem).toHaveTextContent("Press Ctrl+C to copy");
    await pass(3000);
    expect(said()).toBe("Press Ctrl+C to copy");
    expect(problem).toBeInTheDocument();
    fireEvent.copy(text());
    expect(problem).not.toBeInTheDocument();
  });

  it("fetches a secret only when it is needed", async () => {
    const loadSecret = vi.fn(async () => key);
    render(
      <StrictMode>
        <CopyField label="API key" value="sk_…4f2a" loadSecret={loadSecret} />
      </StrictMode>,
    );
    expect(text()).toHaveAccessibleDescription("Hidden, ends in 4f2a");
    expect(loadSecret).not.toHaveBeenCalled();
    await press("Copy API key");
    expect(clipboard).toBe(key);
    expect(text()).toHaveValue("sk_…4f2a");
    await press("Show API key");
    expect(text()).toHaveValue(key);
    const calls = loadSecret.mock.calls.length;
    await press("Copy API key");
    expect(loadSecret).toHaveBeenCalledTimes(calls);
    await press("Hide API key");
    expect(text()).toHaveValue("sk_…4f2a");
  });

  it("says when a secret could not be fetched, and can try again", async () => {
    // It says it once more to a screen reader a moment later, which a slow machine would find here.
    vi.useFakeTimers();
    const onLoadError = vi.fn();
    const loadSecret = vi.fn<() => Promise<string>>().mockRejectedValue(new Error("offline"));
    render(
      <CopyField
        label="API key"
        value="sk_…4f2a"
        loadSecret={loadSecret}
        onLoadError={onLoadError}
      />,
    );
    await press("Show API key");
    expect(screen.getByText("Could not be loaded. Try again.")).toBeVisible();
    expect(text()).toHaveValue("sk_…4f2a");
    expect(onLoadError).toHaveBeenCalledWith(new Error("offline"));
    await press("Copy API key");
    expect(onLoadError).toHaveBeenCalledTimes(2);
    loadSecret.mockResolvedValue(key);
    await press("Show API key");
    expect(text()).toHaveValue(key);
    expect(screen.queryByText("Could not be loaded. Try again.")).toBeNull();
  });

  it("takes the tick and the secret of the last text away with it", async () => {
    const loadSecret = vi.fn(async () => key);
    const { container, rerender } = render(
      <CopyField label="Key" value="sk_…4f2a" loadSecret={loadSecret} />,
    );
    await press("Show Key");
    await press("Copy Key");
    loadSecret.mockResolvedValue("sk_new");
    await act(async () =>
      rerender(<CopyField label="Key" value="sk_…new1" loadSecret={loadSecret} />),
    );
    expect(container.querySelector("[data-copied]")).toBeNull();
    expect(text()).toHaveValue("sk_new");
  });

  it("never shows the secret of the last text under the next one", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    refuses = true;
    let give = (_: string) => {};
    const loadSecret = () =>
      new Promise<string>((done) => {
        give = done;
      });
    const { rerender } = render(<CopyField label="Key" value="sk_…4f2a" loadSecret={loadSecret} />);
    await press("Copy Key");
    rerender(<CopyField label="Key" value="sk_…new1" loadSecret={loadSecret} />);
    await act(async () => give(key));
    expect(text()).toHaveValue("sk_…new1");
    expect(screen.queryByText("Press Ctrl+C to copy")).toBeNull();
  });

  it("is a tab stop for the text and one for each button, your own too", async () => {
    const renew = vi.fn();
    const { container } = render(
      <CopyField
        label="API key"
        value={key}
        secret
        actions={
          <InputGroupButton onClick={renew} iconOnly aria-label="Make a new key">
            N
          </InputGroupButton>
        }
      />,
    );
    const stops: (string | null)[] = [];
    for (let i = 0; i < 4; i++) {
      await userEvent.tab();
      stops.push(document.activeElement?.getAttribute("aria-label") ?? null);
    }
    expect(stops).toEqual(["API key", "Show API key", "Copy API key", "Make a new key"]);
    await press("Make a new key");
    expect(renew).toHaveBeenCalledOnce();
    await expectNoA11yViolations(container);
  });

  it("takes its name from a Field, and submits nothing", async () => {
    const { container } = render(
      <form>
        <Field>
          <FieldLabel>Webhook address</FieldLabel>
          <CopyField value="https://example.com/hook" />
          <FieldDescription>Paste it into your shop.</FieldDescription>
        </Field>
      </form>,
    );
    expect(screen.getByRole("textbox", { name: "Webhook address" })).toHaveAccessibleDescription(
      "Paste it into your shop.",
    );
    expect([...new FormData(container.querySelector("form") as HTMLFormElement)]).toEqual([]);
    await expectNoA11yViolations(container);
  });

  it("breaks a long text over lines, but never a secret", () => {
    const ref = createRef<HTMLTextAreaElement>();
    const { rerender } = render(<CopyField ref={ref} label="Command" value={key} wrap />);
    expect(ref.current?.tagName).toBe("TEXTAREA");
    rerender(<CopyField label="Command" value={key} wrap secret />);
    expect(text().tagName).toBe("INPUT");
  });

  it("does nothing while disabled", async () => {
    const { container } = render(<CopyField label="API key" value={key} secret disabled />);
    expect(text()).toBeDisabled();
    await press("Copy API key");
    await press("Show API key");
    expect(clipboard).toBeUndefined();
    expect(text()).toHaveValue("sk_…4f2a");
    expect(container.querySelector("[data-disabled]")).not.toBeNull();
  });

  it("keeps a secret out of what a server sends, and follows its owner", () => {
    expect(renderToString(<CopyField label="Key" value={key} secret />)).not.toContain(key);
    render(<CopyField label="Key" value={key} secret revealed />);
    expect(text()).toHaveValue(key);
  });
});
