import type { Locator } from "@playwright/test";

/**
 * A paste of this text, as somebody's own program has put it into the clipboard. Firefox leaves out what a script gives
 * a paste to carry, so it is laid into the event here.
 */
export const pasteText = (field: Locator, text: string) =>
  field.evaluate((node, text) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    const paste = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: clipboardData });
    node.dispatchEvent(paste);
  }, text);
