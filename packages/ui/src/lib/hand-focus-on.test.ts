import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { handFocusOn } from "./hand-focus-on.js";

const get = (id: string) => document.getElementById(id) as HTMLElement;
const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve));

/** Takes the box away as React does: first it hears of it, and then it is gone. */
async function take(...ids: string[]) {
  const boxes = ids.map(get);
  for (const box of boxes) handFocusOn(box);
  for (const box of boxes) box.remove();
  await settle();
}

beforeEach(() => {
  document.body.innerHTML = `
    <button id="before">Before</button>
    <div id="box"><button id="stop">Stop</button></div>
    <div id="also"><button id="next">Next</button></div>
    <textarea id="field"></textarea>`;
  // jsdom shows the focus after a key, as browsers do.
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab" }));
});
afterEach(() => {
  document.body.innerHTML = "";
});

describe("handFocusOn", () => {
  it("gives the focus to what follows", async () => {
    get("stop").focus();
    await take("box");
    expect(get("next")).toHaveFocus();
  });

  it("passes over what goes in the same moment", async () => {
    get("stop").focus();
    await take("box", "also");
    expect(get("field")).toHaveFocus();
  });

  it("gives it to what is before, where nothing follows", async () => {
    get("field").remove();
    get("also").remove();
    get("stop").focus();
    await take("box");
    expect(get("before")).toHaveFocus();
  });

  it("leaves a focus alone that is elsewhere, or that the page has moved", async () => {
    get("before").focus();
    await take("box");
    expect(get("before")).toHaveFocus();
    get("next").focus();
    handFocusOn(get("also"));
    get("also").remove();
    get("before").focus();
    await settle();
    expect(get("before")).toHaveFocus();
  });

  it("stays within a dialog", async () => {
    get("box").outerHTML =
      '<div role="dialog"><button id="close">Close</button><div id="box"><button id="stop">Stop</button></div></div>';
    get("stop").focus();
    await take("box");
    expect(get("close")).toHaveFocus();
  });
});
