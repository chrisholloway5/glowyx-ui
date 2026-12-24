import { afterEach, describe, expect, it, vi } from "vitest";
import { isFocusable, tabbableIn } from "./tabbable.js";

afterEach(() => document.body.replaceChildren());

function page(html: string): HTMLElement {
  document.body.innerHTML = `<main>${html}</main>`;
  return document.body.firstElementChild as HTMLElement;
}

const ids = (elements: Element[]) => elements.map((element) => element.id);
const stops = (html: string) => ids(tabbableIn(page(html)));
const byId = (id: string) => document.getElementById(id) as HTMLElement;

describe("tabbableIn", () => {
  it("gives an empty list for an empty root", () => {
    expect(stops("")).toEqual([]);
    expect(stops("<p>Only words</p>")).toEqual([]);
  });

  it("finds every kind of control, and leaves out what only looks like one", () => {
    expect(
      stops(`
        <a id="link" href="/">x</a><a id="no-address">x</a>
        <button id="button">x</button>
        <input id="input"><input id="hidden-input" type="hidden" tabindex="0">
        <select id="select"></select><textarea id="textarea"></textarea>
        <audio id="audio" controls></audio><audio id="silent"></audio>
        <video id="video" controls></video>
        <iframe id="frame" title="x"></iframe>
        <div id="editor" contenteditable>
          <a id="link-in-editor" href="/">x</a><p id="inner" contenteditable="true">x</p>
          <span contenteditable="false"><a id="link-in-island" href="/">x</a></span>
        </div>
        <div id="read-only" contenteditable="false"></div>
        <div id="box" tabindex="0"></div><div id="script-only" tabindex="-1"></div>
        <div id="nonsense" tabindex="yes"></div>
        <summary id="stray">x</summary>`),
    ).toEqual(
      "link button input select textarea audio video frame editor link-in-island box".split(" "),
    );
  });

  it("leaves out disabled, inert and hidden elements", () => {
    expect(
      stops(`
        <button id="disabled" disabled>x</button>
        <div inert><button id="inert">x</button></div>
        <div hidden><button id="hidden">x</button></div>
        <div style="display: none"><button id="gone">x</button></div>
        <div style="visibility: hidden">
          <button id="invisible">x</button>
          <button id="shown" style="visibility: visible">x</button>
        </div>`),
    ).toEqual(["shown"]);
  });

  it("is empty when the root itself lies in something inert", () => {
    page('<div inert><section id="root"><button>x</button></section></div>');
    expect(tabbableIn(byId("root"))).toEqual([]);
  });

  it("keeps the controls in the first legend of a disabled fieldset", () => {
    expect(
      stops(`
        <fieldset disabled>
          <legend><input id="first" type="checkbox"></legend>
          <legend><input id="second" type="checkbox"></legend>
          <input id="field"><a id="link" href="/">x</a>
        </fieldset>`),
    ).toEqual(["first", "link"]);
  });

  it("sees only the first summary of closed details", () => {
    const details = (open: string) => `
      <details ${open}>
        <summary id="opener">x</summary><summary id="another">x</summary>
        <button id="inside">x</button>
      </details>`;
    expect(stops(details(""))).toEqual(["opener"]);
    expect(stops(details("open"))).toEqual(["opener", "inside"]);
  });

  it("counts a radio group once: the chosen one, or the first that can be used", () => {
    expect(
      stops(`
        <input type="radio" name="size" id="s"><input type="radio" name="size" id="m" checked>
        <input type="radio" name="colour" id="red" disabled>
        <input type="radio" name="colour" id="green"><input type="radio" name="colour" id="blue">
        <form><input type="radio" name="size" id="other-form"></form>
        <input type="radio" id="nameless-1"><input type="radio" id="nameless-2">`),
    ).toEqual(["m", "green", "other-form", "nameless-1", "nameless-2"]);
  });

  it("takes the first of a group whose chosen button is disabled or hidden", () => {
    expect(
      stops(`
        <input type="radio" name="size" checked disabled>
        <input type="radio" name="size" id="m"><input type="radio" name="size" id="l">
        <input type="radio" name="colour" id="red"><input type="radio" name="colour" id="green">
        <input type="radio" name="colour" checked hidden>`),
    ).toEqual(["m", "red"]);
  });

  it("takes an editor only for one that says so", () => {
    expect(
      stops(`
        <div id="inherits" contenteditable="inherit"><a id="link" href="/">x</a></div>
        <div id="nonsense" contenteditable="maybe">x</div>
        <div id="plain" contenteditable="PLAINTEXT-ONLY">x</div>
        <div id="editor" contenteditable="true">
          <p id="part" contenteditable="inherit"><a id="link-in-editor" href="/">x</a></p>
        </div>`),
    ).toEqual(["link", "plain", "editor"]);
  });

  it("passes a group by when its chosen button is somewhere else", () => {
    page(`
      <input type="radio" name="size" checked>
      <section id="root"><input type="radio" name="size"><button id="button">x</button></section>`);
    expect(ids(tabbableIn(byId("root")))).toEqual(["button"]);
  });

  it("puts a positive tabindex first, and equal ones in the page's order", () => {
    expect(
      stops(`
        <button id="a">x</button><button id="b" tabindex="2">x</button>
        <button id="c" tabindex="1">x</button><button id="d" tabindex="2">x</button>
        <button id="e" tabindex="0">x</button>`),
    ).toEqual(["c", "b", "d", "a", "e"]);
  });

  it("goes through open shadow roots, with what is slotted at its slot", () => {
    const root = page(`
      <button id="before">x</button>
      <div id="host"><button id="slotted">x</button><button id="unslotted" slot="none">x</button></div>
      <button id="after">x</button>`);
    byId("host").attachShadow({ mode: "open" }).innerHTML = `
      <button id="in-shadow" tabindex="3">x</button><slot></slot>
      <slot name="empty"><button id="fallback">x</button></slot>`;
    const order = ["before", "in-shadow", "slotted", "fallback", "after"];
    expect(ids(tabbableIn(root))).toEqual(order);
    expect(ids(tabbableIn(byId("host")))).toEqual(order.slice(1, -1));
    byId("host").tabIndex = -1;
    expect(ids(tabbableIn(root))).toEqual(["before", "after"]);
  });

  it("asks the browser what can be seen where it can say so", () => {
    const root = page('<button id="a">x</button><button id="b">x</button>');
    const checkVisibility = vi.fn(function (this: Element) {
      return this.id === "b";
    });
    Element.prototype.checkVisibility = checkVisibility;
    try {
      expect(ids(tabbableIn(root))).toEqual(["b"]);
      expect(checkVisibility).toHaveBeenCalledWith(
        expect.objectContaining({ visibilityProperty: true }),
      );
    } finally {
      Reflect.deleteProperty(Element.prototype, "checkVisibility");
    }
  });
});

describe("isFocusable", () => {
  it("says whether focus() would work, also where Tab doesn't go", () => {
    page(`
      <div id="script-only" tabindex="-1"></div><p id="text">x</p>
      <input type="radio" name="a" checked><input type="radio" name="a" id="radio">
      <button id="disabled" disabled>x</button>`);
    expect(isFocusable(byId("script-only"))).toBe(true);
    expect(isFocusable(byId("radio"))).toBe(true);
    expect(isFocusable(byId("text"))).toBe(false);
    expect(isFocusable(byId("disabled"))).toBe(false);
    expect(isFocusable(document.createElement("button"))).toBe(false);
  });

  it("asks what is inside a host that hands its focus on", () => {
    const root = page('<div id="host"></div>');
    const shadow = byId("host").attachShadow({ mode: "open", delegatesFocus: true });
    // jsdom takes the option and forgets it.
    Object.defineProperty(shadow, "delegatesFocus", { value: true });
    expect(isFocusable(byId("host"))).toBe(false);
    shadow.innerHTML = '<input id="inner">';
    expect(isFocusable(byId("host"))).toBe(true);
    expect(ids(tabbableIn(root))).toEqual(["inner"]);
  });
});
