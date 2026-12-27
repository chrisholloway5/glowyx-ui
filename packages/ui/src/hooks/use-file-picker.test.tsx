import { act, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type UseFilePickerOptions, useFilePicker } from "./use-file-picker.js";

const file = (name: string) => new File(["a"], name, { type: "text/plain" });

/** The inputs the hook has left in the page. */
const inputs = () => Array.from(document.querySelectorAll<HTMLInputElement>('input[type="file"]'));

/** The input of the pick under way. */
function openInput() {
  const found = inputs().at(-1);
  if (!found) throw new Error("No input is in the page.");
  return found;
}

/** Chooses files, as the dialog does. */
function choose(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, "files", { value: files, configurable: true });
  act(() => {
    input.dispatchEvent(new Event("change"));
  });
}

/** Closes the dialog, as a browser that says "cancel" does. */
function close(input: HTMLInputElement) {
  act(() => {
    input.dispatchEvent(new Event("cancel"));
  });
}

const start = (options?: UseFilePickerOptions) =>
  renderHook((props: UseFilePickerOptions | undefined) => useFilePicker(props), {
    initialProps: options,
    wrapper: StrictMode,
  });

function Probe() {
  const { open } = useFilePicker();
  return <p>{typeof open}</p>;
}

describe("useFilePicker", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    document.body.replaceChildren();
  });

  it("gives the files that were chosen and says so", async () => {
    const onFiles = vi.fn();
    const onCancel = vi.fn();
    const { result } = start({ onFiles, onCancel });
    let answer: Promise<File[]> | undefined;
    act(() => {
      answer = result.current.open();
    });
    const chosen = [file("a.txt"), file("b.txt")];
    choose(openInput(), chosen);
    await act(async () => expect(await answer).toEqual(chosen));
    expect(onFiles).toHaveBeenCalledWith(chosen);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("lets the same file be chosen twice, with an input of its own each time", async () => {
    const { result } = start();
    const same = file("same.txt");

    let first: Promise<File[]> | undefined;
    act(() => {
      first = result.current.open();
    });
    const firstInput = openInput();
    choose(firstInput, [same]);
    await act(async () => expect(await first).toEqual([same]));

    let second: Promise<File[]> | undefined;
    act(() => {
      second = result.current.open();
    });
    const secondInput = openInput();
    expect(secondInput).not.toBe(firstInput);
    choose(secondInput, [same]);
    await act(async () => expect(await second).toEqual([same]));
  });

  it("gives an empty list when the dialog is closed, and says cancel", async () => {
    const onFiles = vi.fn();
    const onCancel = vi.fn();
    const { result } = start({ onFiles, onCancel });
    let answer: Promise<File[]> | undefined;
    act(() => {
      answer = result.current.open();
    });
    close(openInput());
    await act(async () => expect(await answer).toEqual([]));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onFiles).not.toHaveBeenCalled();
  });

  it("doesn't take the focus coming back for an answer", async () => {
    const onCancel = vi.fn();
    const { result } = start({ onCancel });
    let answer: Promise<File[]> | undefined;
    act(() => {
      answer = result.current.open();
    });
    act(() => {
      window.dispatchEvent(new Event("focus"));
      vi.advanceTimersByTime(60_000);
    });
    expect(onCancel).not.toHaveBeenCalled();
    // A folder with many files comes long after the focus.
    const chosen = [file("a.txt")];
    choose(openInput(), chosen);
    await act(async () => expect(await answer).toEqual(chosen));
  });

  it("calls the handler of the newest render", () => {
    const [old, now] = [vi.fn(), vi.fn()];
    const { result, rerender } = start({ onFiles: old });
    act(() => {
      void result.current.open();
    });
    rerender({ onFiles: now });
    choose(openInput(), [file("a.txt")]);
    expect(old).not.toHaveBeenCalled();
    expect(now).toHaveBeenCalledOnce();
  });

  it("leaves no input in the page, be it chosen or closed", async () => {
    const { result } = start();
    const chosen = [file("a.txt")];
    let first: Promise<File[]> | undefined;
    act(() => {
      first = result.current.open();
    });
    choose(openInput(), chosen);
    await act(async () => expect(await first).toEqual(chosen));
    expect(inputs()).toHaveLength(0);

    let second: Promise<File[]> | undefined;
    act(() => {
      second = result.current.open();
    });
    close(openInput());
    await act(async () => expect(await second).toEqual([]));
    expect(inputs()).toHaveLength(0);
  });

  it("drops the answer when the component is gone", async () => {
    const onFiles = vi.fn();
    const onCancel = vi.fn();
    const { result, unmount } = start({ onFiles, onCancel });
    let answer: Promise<File[]> | undefined;
    act(() => {
      answer = result.current.open();
    });
    const input = openInput();
    unmount();
    expect(inputs()).toHaveLength(0);
    choose(input, [file("a.txt")]);
    await act(async () => expect(await answer).toEqual([]));
    expect(onFiles).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("lets directory, capture, multiple and accept reach the input", () => {
    const { result } = start();
    act(() => {
      void result.current.open({
        accept: "image/*,.pdf",
        multiple: true,
        directory: true,
        capture: "environment",
      });
    });
    const input = openInput();
    expect(input.accept).toBe("image/*,.pdf");
    expect(input.multiple).toBe(true);
    expect(input.getAttribute("webkitdirectory")).toBe("");
    expect(input.capture).toBe("environment");
  });

  it("keeps the rules of a pick that is under way when the options change", () => {
    const { result, rerender } = start({ accept: "image/*" });
    act(() => {
      void result.current.open();
    });
    expect(openInput().accept).toBe("image/*");
    rerender({ accept: "application/pdf" });
    expect(openInput().accept).toBe("image/*");
  });

  it("drops the first when a second press comes", async () => {
    const onCancel = vi.fn();
    const { result } = start({ onCancel });
    let first: Promise<File[]> | undefined;
    act(() => {
      first = result.current.open();
    });
    const firstInput = openInput();
    let second: Promise<File[]> | undefined;
    act(() => {
      second = result.current.open();
    });
    expect(inputs()).toHaveLength(1);
    const chosen = [file("b.txt")];
    choose(openInput(), chosen);
    await act(async () => {
      expect(await first).toEqual([]);
      expect(await second).toEqual(chosen);
    });
    expect(onCancel).not.toHaveBeenCalled();
    expect(firstInput.isConnected).toBe(false);
  });

  it("leaves the focus where it is", async () => {
    const [button, field] = [document.createElement("button"), document.createElement("input")];
    document.body.append(button, field);
    button.focus();
    const { result } = start();
    let answer: Promise<File[]> | undefined;
    act(() => {
      answer = result.current.open();
    });
    field.focus();
    close(openInput());
    await act(async () => expect(await answer).toEqual([]));
    expect(document.activeElement).toBe(field);
  });

  it("still gives the files when onFiles throws", async () => {
    const thrown = vi.fn((event: ErrorEvent) => event.preventDefault());
    window.addEventListener("error", thrown);
    const { result } = start({
      onFiles: () => {
        throw new Error("Full");
      },
    });
    const answer = result.current.open();
    const chosen = [file("a.txt")];
    choose(openInput(), chosen);
    await expect(answer).resolves.toEqual(chosen);
    expect(thrown).toHaveBeenCalledOnce();
    window.removeEventListener("error", thrown);
  });

  it("takes an answer without a file, as for an empty folder, for no choice", async () => {
    const [onFiles, onCancel] = [vi.fn(), vi.fn()];
    const { result } = start({ onFiles, onCancel });
    const answer = result.current.open();
    choose(openInput(), []);
    await expect(answer).resolves.toEqual([]);
    expect(onFiles).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("opens nothing once the component is gone", async () => {
    const { result, unmount } = start();
    unmount();
    await expect(result.current.open()).resolves.toEqual([]);
    expect(inputs()).toHaveLength(0);
  });

  it("keeps open the same in every render", () => {
    const { result, rerender } = start({ multiple: false });
    const { open } = result.current;
    rerender({ multiple: true });
    expect(result.current.open).toBe(open);
  });

  it("warns in development when there was no press", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    Object.defineProperty(navigator, "userActivation", {
      value: { isActive: false },
      configurable: true,
    });
    const { result } = start();
    act(() => {
      void result.current.open();
    });
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
    Object.defineProperty(navigator, "userActivation", {
      value: undefined,
      configurable: true,
    });
  });

  it("is quiet on a server", () => {
    expect(renderToString(<Probe />)).toBe("<p>function</p>");
  });
});
