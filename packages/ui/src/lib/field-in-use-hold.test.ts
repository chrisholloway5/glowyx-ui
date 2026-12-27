import { afterEach, describe, expect, it, vi } from "vitest";
import { controlIn, focusControl, holdField } from "./field-in-use-hold.js";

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
    const write = () =>
      one("p").dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true }));
    expect(write()).toBe(false);
    hold.set(null, false);
    expect(write()).toBe(true);
    hold.set("r1-in-use", false);
    hold.end();
    expect(write()).toBe(true);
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
