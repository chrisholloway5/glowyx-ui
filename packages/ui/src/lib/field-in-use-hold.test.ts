import type { SyntheticEvent } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { controlIn, focusControl, holdField, keepFrom } from "./field-in-use-hold.js";

const draw = (html: string) => {
  document.body.innerHTML = `<div id="root">${html}</div>`;
  return document.getElementById("root") as HTMLElement;
};
const one = (selector: string) => document.querySelector(selector) as HTMLInputElement;
const settled = () => new Promise((done) => setTimeout(done));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("holdField", () => {
  it("tells each control in the way that its kind can be told", () => {
    const root = draw(
      `<input id="text"><input id="day" type="date"><input id="file" type="file"><input id="tick" type="checkbox">
       <input type="hidden" id="hidden"><input aria-hidden="true" id="shadow">
       <div role="radiogroup" id="group"><span role="radio" tabindex="-1"></span><input type="radio" id="radio"></div>`,
    );
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", false);
    for (const id of ["text", "day"]) expect(one(`#${id}`).readOnly).toBe(true);
    for (const id of ["text", "tick", "group"]) {
      expect(one(`#${id}`)).toHaveAttribute("aria-readonly", "true");
    }
    // Neither a file nor a colour knows read-only.
    expect(one("#file")).toHaveAttribute("aria-disabled", "true");
    expect(one("#file")).not.toHaveAttribute("aria-readonly");
    for (const id of ["hidden", "shadow", "radio"]) {
      expect(one(`#${id}`)).not.toHaveAttribute("aria-describedby");
    }
    hold.set(null, false);
    expect(root.querySelectorAll("[aria-readonly],[readonly],[aria-disabled]")).toHaveLength(0);
    expect(root.querySelectorAll("[aria-describedby]")).toHaveLength(0);
  });

  it("leaves a control that is told by itself alone, but for a text", () => {
    const root = draw('<button role="combobox"></button><input id="text">');
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", true);
    expect(one("button")).not.toHaveAttribute("aria-readonly");
    expect(one("button")).toHaveAttribute("aria-describedby", "r1-in-use");
    expect(one("#text").readOnly).toBe(true);
  });

  it("gives back what the app had, and what it has written meanwhile", async () => {
    const root = draw('<input aria-readonly="false" aria-describedby="hint">');
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", false);
    expect(one("input")).toHaveAttribute("aria-describedby", "hint r1-in-use");
    hold.end();
    expect(one("input")).toHaveAttribute("aria-readonly", "false");
    expect(one("input")).toHaveAttribute("aria-describedby", "hint");

    const again = holdField(root, () => {});
    again.set("r1-in-use", false);
    one("input").setAttribute("readonly", "");
    one("input").setAttribute("aria-describedby", "other");
    await settled();
    expect(one("input")).toHaveAttribute("aria-describedby", "other r1-in-use");
    again.set(null, false);
    expect(one("input")).toHaveAttribute("readonly");
    again.end();
  });

  it("holds a control that is drawn later", async () => {
    const root = draw("");
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", false);
    root.innerHTML = "<textarea></textarea>";
    await settled();
    expect(root.querySelector("textarea")).toHaveAttribute("readonly");
    hold.end();
  });

  it("hears of a value that shows in the DOM, once for each", async () => {
    const root = draw('<span role="slider" aria-valuenow="1"></span>');
    const heard = vi.fn();
    const hold = holdField(root, heard);
    hold.set(null, false);
    one("span").setAttribute("aria-valuenow", "1");
    await settled();
    expect(heard).not.toHaveBeenCalled();
    one("span").setAttribute("aria-valuenow", "2");
    await settled();
    expect(heard).toHaveBeenCalledTimes(1);
    one("span").setAttribute("aria-valuenow", "3");
    hold.end();
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it("takes back what came past it, and stops what can still be stopped", () => {
    const root = draw(
      '<input id="text" value="Plan"><input type="range" value="5" max="10"><input type="file"><p role="textbox" contenteditable="true"></p>',
    );
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", false);
    one("#text").value = "Planning";
    expect(hold.undo(one("#text"))).toBe("Planning");
    expect(one("#text").value).toBe("Plan");
    expect(hold.undo(one("#text"))).toBe("");
    one("[type=range]").value = "9";
    expect(hold.undo(one("[type=range]"))).toBe("");
    expect(one("[type=range]").value).toBe("5");
    expect(hold.undo(one("[type=file]"))).toBe("");
    const write = (selector = "p") =>
      one(selector).dispatchEvent(
        new InputEvent("beforeinput", { bubbles: true, cancelable: true }),
      );
    expect(write()).toBe(false);
    // In a text it may be the end of a word, which is kept beside.
    expect(write("#text")).toBe(true);
    hold.set("r1-in-use", true);
    expect(write()).toBe(true);
    hold.set(null, false);
    expect(write()).toBe(true);
    hold.set("r1-in-use", false);
    hold.end();
    expect(write()).toBe(true);
  });

  it("takes back a tick, and leaves a chosen file and what is no control of the field", () => {
    const root = draw(
      '<input type="checkbox" id="tick"><input type="file"><input aria-hidden="true" id="shadow" value="a"><input type="checkbox" aria-hidden="true" id="box">',
    );
    const write = vi.fn();
    // No browser lets a script write there.
    Object.defineProperty(one("[type=file]"), "value", {
      get: () => "C:\\fakepath\\plan.pdf",
      set: write,
    });
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", false);
    for (const id of ["#tick", "#box"]) one(id).checked = true;
    for (const id of ["#tick", "#box", "[type=file]", "#shadow"]) hold.undo(one(id));
    expect(one("#tick").checked).toBe(false);
    expect(one("#box").checked).toBe(true);
    expect(one("#shadow").value).toBe("a");
    expect(write).not.toHaveBeenCalled();
    hold.end();
  });

  it("writes nothing twice, so two that watch the same field don't call each other for ever", () => {
    const root = draw('<input id="text">');
    const hold = holdField(root, () => {});
    hold.set("r1-in-use", false);
    const other = new MutationObserver(() => {});
    other.observe(root, { subtree: true, attributes: true });
    hold.set("r1-in-use", false);
    expect(other.takeRecords()).toEqual([]);
    other.disconnect();
    hold.end();
  });
});

describe("keepFrom", () => {
  const field =
    '<p>Words</p><input id="day"><input id="month"><b role="slider" tabindex="0">5</b><a href="/help">Help</a>';

  /** Who hears of it: the control, the browser, both or nobody. */
  const heardBy = (selector: string, type: string, key: KeyboardEventInit = {}, isTold = false) => {
    const nativeEvent = type.startsWith("key") ? new KeyboardEvent(type, key) : new Event(type);
    const heard = new Set(["control", "browser"]);
    const event = {
      type,
      nativeEvent,
      target: one(selector),
      stopPropagation: () => heard.delete("control"),
      preventDefault: () => heard.delete("browser"),
    };
    keepFrom(one("#root"), event as unknown as SyntheticEvent, isTold);
    return [...heard].join(" and ") || "nobody";
  };

  it("leaves the caret, the marking and the copying of a text to the browser", () => {
    draw(field);
    for (const type of ["pointerdown", "mousedown", "click"]) {
      expect(heardBy("#month", type)).toBe("browser");
    }
    expect(heardBy("#day", "keydown", { key: "ArrowLeft" })).toBe("browser");
    for (const key of ["x", " ", "Backspace"]) {
      expect(heardBy("#day", "keydown", { key })).toBe("nobody");
    }
    for (const type of ["paste", "cut", "drop"]) expect(heardBy("#day", type)).toBe("nobody");
    for (const command of [
      { key: "c", ctrlKey: true },
      { key: "c", metaKey: true },
      { key: "Enter", ctrlKey: true },
    ]) {
      expect(heardBy("#day", "keydown", command)).toBe("control and browser");
    }
  });

  it("keeps a press and a key from what has no text, and leaves the page its scrolling", () => {
    draw(field);
    for (const type of ["pointerdown", "mousedown", "click"]) {
      expect(heardBy("b", type)).toBe("nobody");
    }
    expect(heardBy("b", "keydown", { key: "ArrowRight" })).toBe("nobody");
    // The browser doesn't let these be prevented there, and says so in the console.
    for (const type of ["wheel", "touchstart"]) expect(heardBy("b", type)).toBe("browser");
    expect(heardBy("a", "click")).toBe("control and browser");
  });

  it("lets the words beside a control be marked, whatever role stands around them", () => {
    const root = draw(field);
    expect(heardBy("p", "pointerdown")).toBe("browser");
    root.setAttribute("role", "group");
    expect(heardBy("p", "pointerdown")).toBe("browser");
    root.removeAttribute("role");
    document.body.setAttribute("role", "dialog");
    expect(heardBy("p", "pointerdown")).toBe("browser");
    document.body.removeAttribute("role");
  });

  it("only a click on what has no text goes to the control", () => {
    draw(field);
    document.body.insertAdjacentHTML("beforeend", '<input id="search"><i role="option">Pear</i>');
    for (const [selector, type] of [
      ["b", "pointerdown"],
      ["#month", "click"],
      ["i", "click"],
    ] as const) {
      heardBy(selector, type);
      expect(document.body).toHaveFocus();
    }
    // A popup of the field stands outside it, and nothing in it is a text to look at.
    expect(heardBy("#search", "pointerdown")).toBe("nobody");
    heardBy("b", "click");
    expect(one("#day")).toHaveFocus();
  });

  it("a control that is told by itself hears everything, but its text takes no letter", () => {
    draw(field);
    expect(heardBy("b", "keydown", { key: " " }, true)).toBe("control and browser");
    expect(heardBy("b", "click", {}, true)).toBe("control and browser");
    expect(heardBy("#day", "keydown", { key: "x" }, true)).toBe("control");
    expect(heardBy("#day", "keydown", { key: "ArrowUp" }, true)).toBe("control and browser");
  });
});

describe("focusControl", () => {
  it("is the control, and of a group of radios the one that takes the focus", () => {
    const root = draw('<button>Up</button><input id="text">');
    expect(focusControl(root)).toBe(one("#text"));
    draw(
      '<div role="radiogroup"><span role="radio" tabindex="-1"></span><b tabindex="0"></b></div>',
    );
    expect(controlIn(one("#root"))).toBe(one("[role=radiogroup]"));
    expect(focusControl(one("#root"))).toBe(one("b"));
    expect(focusControl(null)).toBeNull();
  });
});
