import { afterEach, describe, expect, it, vi } from "vitest";
import { copyText } from "./copy-text.js";

class Item {
  readonly data: Record<string, Blob | Promise<Blob>>;
  constructor(data: Record<string, Blob | Promise<Blob>>) {
    this.data = data;
  }
}

const refuse = () => Promise.reject(new DOMException("No", "NotAllowedError"));

function stubClipboard({
  write = vi.fn(async (_: Item[]) => {}),
  writeText = vi.fn(async (_: string) => {}),
}: {
  write?: (items: Item[]) => Promise<void>;
  writeText?: (text: string) => Promise<void>;
} = {}) {
  vi.stubGlobal("ClipboardItem", Item);
  Object.defineProperty(navigator, "clipboard", {
    value: { write, writeText },
    configurable: true,
  });
  return { write: vi.mocked(write), writeText: vi.mocked(writeText) };
}

/** The old way, as a browser does it: a copy event, whose data goes to the clipboard. */
function stubExecCommand(works = true) {
  const copied: Record<string, string>[] = [];
  const execCommand = vi.fn(() => {
    if (!works) return false;
    const data: Record<string, string> = {};
    const event = new Event("copy", { bubbles: true, cancelable: true });
    Object.assign(event, {
      clipboardData: { setData: (type: string, text: string) => (data[type] = text) },
    });
    (document.activeElement ?? document.body).dispatchEvent(event);
    copied.push(event.defaultPrevented ? data : { selected: String(document.getSelection()) });
    return true;
  });
  Object.defineProperty(document, "execCommand", { value: execCommand, configurable: true });
  return { copied, execCommand };
}

afterEach(() => {
  Reflect.deleteProperty(navigator, "clipboard");
  Reflect.deleteProperty(document, "execCommand");
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

describe("copyText", () => {
  it("resolves to true once the text is there", async () => {
    const { writeText } = stubClipboard();
    expect(await copyText("hello")).toBe(true);
    expect(await copyText("")).toBe(true);
    expect(await copyText({ text: "plain" })).toBe(true);
    expect(writeText.mock.calls).toEqual([["hello"], [""], ["plain"]]);
  });

  it("writes HTML and text", async () => {
    const { write, writeText } = stubClipboard();
    expect(await copyText({ text: "a\tb", html: "<table></table>" })).toBe(true);
    const data = write.mock.calls[0]?.[0][0]?.data;
    expect(await (await data?.["text/plain"])?.text()).toBe("a\tb");
    expect(await (await data?.["text/html"])?.text()).toBe("<table></table>");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("writes the text alone where HTML can't be written", async () => {
    const { writeText } = stubClipboard({ write: refuse });
    expect(await copyText({ text: "a", html: "<b>a</b>" })).toBe(true);
    expect(writeText).toHaveBeenCalledExactlyOnceWith("a");
  });

  it("hands a promise to ClipboardItem in the same task", async () => {
    const { write } = stubClipboard({
      write: vi.fn(async ([item]: Item[]) => {
        await item?.data["text/plain"];
      }),
    });
    let give = (_: string) => {};
    const result = copyText(
      () =>
        new Promise((resolve) => {
          give = resolve;
        }),
    );
    expect(write).toHaveBeenCalledTimes(1);
    give("fetched");
    expect(await result).toBe(true);
    expect(await (await write.mock.calls[0]?.[0][0]?.data["text/plain"])?.text()).toBe("fetched");
  });

  it("waits for the text where ClipboardItem takes no promise", async () => {
    const { writeText } = stubClipboard();
    vi.stubGlobal(
      "ClipboardItem",
      class {
        constructor() {
          throw new TypeError("Not a Blob");
        }
      },
    );
    const fetchText = vi.fn(async () => "fetched");
    expect(await copyText(fetchText)).toBe(true);
    expect(writeText).toHaveBeenCalledExactlyOnceWith("fetched");
    expect(fetchText).toHaveBeenCalledTimes(1);
  });

  it("gives false and never throws when nothing works", async () => {
    expect(await copyText("no clipboard at all")).toBe(false);
    stubClipboard({ write: refuse, writeText: refuse });
    expect(await copyText("refused")).toBe(false);
    stubExecCommand(false);
    expect(await copyText({ text: "refused", html: "<b>refused</b>" })).toBe(false);
    expect(await copyText(() => Promise.reject(new Error("offline")))).toBe(false);
    expect(
      await copyText(() => {
        throw new Error("at once");
      }),
    ).toBe(false);
  });

  it("copies the old way without a clipboard, and before the page's own listeners", async () => {
    const { copied } = stubExecCommand();
    const own = vi.fn();
    document.addEventListener("copy", own);
    expect(await copyText("hello")).toBe(true);
    expect(await copyText("")).toBe(true);
    expect(await copyText({ text: "a", html: "<b>a</b>" })).toBe(true);
    expect(await copyText(async () => "fetched")).toBe(true);
    expect(copied).toEqual([
      { "text/plain": "hello" },
      { "text/plain": "" },
      { "text/plain": "a", "text/html": "<b>a</b>" },
      { "text/plain": "fetched" },
    ]);
    expect(own).not.toHaveBeenCalled();
    document.removeEventListener("copy", own);
  });

  it("does so beside the button, and leaves focus, caret and page as they were", async () => {
    document.body.innerHTML =
      '<div role="dialog"><input value="hello world"><button>Copy</button></div>';
    const input = document.querySelector("input") as HTMLInputElement;
    const near = document.querySelector("button") as HTMLButtonElement;
    const before = document.body.innerHTML;
    input.focus();
    input.setSelectionRange(2, 5, "backward");
    const moved = vi.fn();
    document.addEventListener("focusin", moved);
    let parent: Element | null | undefined;
    const { execCommand } = stubExecCommand();
    execCommand.mockImplementation(() => {
      parent = near.nextElementSibling?.parentElement;
      return true;
    });

    expect(await copyText("x", { near })).toBe(true);
    expect(parent).toBe(near.parentElement);
    expect(document.body.innerHTML).toBe(before);
    expect(document.activeElement).toBe(input);
    expect(moved).not.toHaveBeenCalled();
    expect([input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual([
      2,
      5,
      "backward",
    ]);
    document.removeEventListener("focusin", moved);
  });

  it("gives a selection in the page back", async () => {
    document.body.innerHTML = "<p>Some words</p>";
    const words = document.querySelector("p")?.firstChild as Text;
    document.getSelection()?.setBaseAndExtent(words, 9, words, 5);
    stubExecCommand();
    await copyText("x");
    const selection = document.getSelection();
    expect([selection?.anchorOffset, selection?.focusOffset]).toEqual([9, 5]);
    expect(String(selection)).toBe("word");
  });
});
