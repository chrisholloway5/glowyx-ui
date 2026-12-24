import { describe, expect, it } from "vitest";
import type { Control } from "../../../apps/docs/src/site/panel/control.ts";
import { fold } from "./choose.ts";
import { findPanel } from "./scene.ts";

const control = (prop: string, part = "Field"): Control => ({ part, prop, kind: "switch" });
const inView = (controls: readonly Control[]) =>
  controls.filter(({ folded }) => !folded).map(({ prop }) => prop);
const controlsOf = (id: string) => findPanel(id)?.controls ?? [];

describe("what is in view", () => {
  it("is all of it while there are nine at most", () => {
    const nine = Array.from({ length: 9 }, (_, index) => control(`closeLabel${index}`));
    expect(inView(fold(nine))).toHaveLength(9);
  });

  it("is what shows the most, in the order of the parts", () => {
    const names = ["closeLabel", "limit", "required", "step", "min", "max", "rows", "delay"];
    const looks = [control("size", "Input"), control("variant", "Input")];
    expect(inView(fold([...names.map((name) => control(name)), ...looks]))).toEqual([
      ...names.filter((name) => name !== "closeLabel" && name !== "required"),
      "size",
      "variant",
    ]);
  });

  it("has a Combobox's size and variant, which belong to its second part", () => {
    expect(inView(controlsOf("combobox"))).toEqual(expect.arrayContaining(["size", "variant"]));
  });

  it("has the names for a screen reader last", () => {
    const props = controlsOf("number-field").map(({ prop }) => prop);
    expect(props.indexOf("decrementLabel")).toBeGreaterThan(props.indexOf("step"));
  });
});

describe("what a control offers", () => {
  const find = (id: string, prop: string) => controlsOf(id).find((each) => each.prop === prop);

  it("is a few currencies and time zones by name, with the one the scene has", () => {
    expect(find("price", "currency")).toMatchObject({ kind: "select", start: "EUR" });
    const zones = find("order-card", "timeZone");
    expect(zones).toMatchObject({ kind: "select", start: "Europe/Dublin" });
    expect(zones?.options?.slice(0, 2)).toEqual(["Europe/Dublin", "UTC"]);
  });

  it("is no field for a date, a time or a key, of which half is none", () => {
    expect(find("time-picker", "size")).toBeDefined();
    expect(find("time-picker", "defaultValue")).toBeUndefined();
    expect(find("year-calendar", "min")).toBeUndefined();
    expect(find("sidebar", "hotkey")).toBeUndefined();
  });

  it("has the value it starts with, also when that is no look of its own", () => {
    expect(find("meter", "tone")?.options?.[0]).toBe("auto");
    expect(find("button", "variant")?.options?.[0]).toBe("default");
  });
});

describe("what opens over the page", () => {
  it("can be held open when the pointer alone opens it", () => {
    for (const id of ["tooltip", "preview-card", "tooltip-extras"]) {
      const [first] = controlsOf(id);
      expect(first, id).toMatchObject({
        prop: "open",
        kind: "switch",
        start: false,
        remount: true,
      });
    }
  });

  it("is opened on the stage when it would take the focus", () => {
    const ids = ["dialog", "menu", "popover", "select", "drawer", "hover-card", "date-picker"];
    for (const id of [...ids, "tool-picker", "voice-picker", "lightbox", "expanding-card"]) {
      const props = controlsOf(id).map(({ prop }) => prop);
      expect(props, id).not.toContain("open");
      expect(props, id).not.toContain("defaultOpen");
    }
  });

  it("offers no side to a Select's list, which lines up with its trigger", () => {
    expect(controlsOf("select").map(({ prop }) => prop)).not.toContain("side");
  });
});
