import { afterEach, describe, expect, it } from "vitest";
import { hasFocusGoneOn } from "./focus-after-menu.js";

/** Puts HTML into the page, or into a shadow root in it. */
function put(html: string, into: Element | ShadowRoot = document.body): Element {
  into.innerHTML = html;
  return into.firstElementChild as Element;
}
const focus = (root: ParentNode, selector: string) =>
  (root.querySelector(selector) as HTMLElement).focus();

describe("hasFocusGoneOn", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("says so for a field beside the popup, and not for the popup or for nothing", () => {
    put(`<div role="menu"><button>Edit</button></div><input>`);
    expect(hasFocusGoneOn()).toBe(false);
    focus(document, "button");
    expect(hasFocusGoneOn()).toBe(false);
    expect(hasFocusGoneOn("[data-slot=drawer]")).toBe(true);
    focus(document, "input");
    expect(hasFocusGoneOn()).toBe(true);
  });

  it("finds the popup around an element with a shadow root of its own, such as a player", () => {
    const player = put(`<div role="menu"><x-player></x-player></div>`).firstElementChild as Element;
    const inside = player.attachShadow({ mode: "open" });
    put("<button>Play</button>", inside);
    focus(inside, "button");
    expect(hasFocusGoneOn()).toBe(false);
  });

  it("looks into the shadow root that a whole app is in", () => {
    const app = put("<x-app></x-app>").attachShadow({ mode: "open" });
    put(`<main><div role="menu"><button>Edit</button></div><input></main>`, app);
    focus(app, "button");
    expect(hasFocusGoneOn()).toBe(false);
    focus(app, "input");
    expect(hasFocusGoneOn()).toBe(true);
  });
});
