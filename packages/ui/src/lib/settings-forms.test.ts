import { afterEach, describe, expect, it, vi } from "vitest";
import {
  askingForm,
  forgetSettingsForm,
  hasSameTexts,
  type SettingsFormState,
  settingsForms,
  tellSettingsForm,
  textsFor,
  textsIn,
  withTexts,
} from "./settings-forms.js";

const state = (id: string, own: Partial<SettingsFormState> = {}): SettingsFormState => ({
  id,
  inBar: false,
  guards: true,
  changes: 0,
  saving: false,
  error: null,
  discard: () => {},
  ...own,
});

describe("the forms of a page", () => {
  afterEach(() => {
    for (const { id } of settingsForms.get()) forgetSettingsForm(id);
  });

  it("keeps each in its place, and tells whoever listens", () => {
    const listener = vi.fn();
    const stop = settingsForms.subscribe(listener);
    tellSettingsForm(state("a"));
    tellSettingsForm(state("b"));
    tellSettingsForm(state("a", { changes: 2 }));
    expect(settingsForms.get().map(({ id, changes }) => [id, changes])).toEqual([
      ["a", 2],
      ["b", 0],
    ]);
    forgetSettingsForm("a");
    expect(listener).toHaveBeenCalledTimes(4);
    stop();
    forgetSettingsForm("b");
    expect(listener).toHaveBeenCalledTimes(4);
    expect(settingsForms.get()).toEqual([]);
  });

  it("knows of none on a server, always the same nothing", () => {
    tellSettingsForm(state("a"));
    expect(settingsForms.getOnServer()).toEqual([]);
    expect(settingsForms.getOnServer()).toBe(settingsForms.getOnServer());
  });

  it("lets the first with changes ask, when it wants to be asked about", () => {
    expect(askingForm()).toBeUndefined();
    tellSettingsForm(state("clean"));
    tellSettingsForm(state("quiet", { guards: false, changes: 1 }));
    tellSettingsForm(state("first", { changes: 1 }));
    tellSettingsForm(state("second", { changes: 3 }));
    expect(askingForm()).toBe("first");
    // One before it doesn't take over, nor does it stop when it is saved itself.
    tellSettingsForm(state("clean", { changes: 1 }));
    tellSettingsForm(state("first"));
    expect(askingForm()).toBe("first");
    forgetSettingsForm("first");
    expect(askingForm()).toBe("clean");
    tellSettingsForm(state("clean"));
    tellSettingsForm(state("second"));
    expect(askingForm()).toBeUndefined();
  });
});

describe("what a form sends", () => {
  const form = document.createElement("form");
  form.innerHTML = `<input name="title"><input type="checkbox" name="news">
    <input type="checkbox" name="days" value="mon"><input type="checkbox" name="days" value="tue">
    <input type="checkbox" name="mail" value="weekly">`;

  it.each<[string, string, unknown, string[]]>([
    ["a text", "title", "North", ["North"]],
    ["an empty text", "title", "", [""]],
    ["a number", "title", 0, ["0"]],
    ["nothing in a text field", "title", null, [""]],
    ["nothing in a box", "news", undefined, []],
    ["a box that is on", "news", true, ["on"]],
    ["a box with a value of its own", "mail", true, ["weekly"]],
    ["a box that is off", "news", false, []],
    ["several", "days", ["mon", "tue"], ["mon", "tue"]],
  ])("writes %s", (_, name, value, texts) => {
    expect(textsFor(form, name, value)).toEqual(texts);
  });

  it("leaves out what it has no field for", () => {
    const texts = textsIn(form, { id: "w1", title: "North", news: false, seats: 9 });
    expect([...texts]).toEqual([
      ["title", ["North"]],
      ["news", []],
    ]);
  });

  it("compares by the texts and their order", () => {
    expect(hasSameTexts(["a", "b"], ["a", "b"])).toBe(true);
    expect(hasSameTexts(["a", "b"], ["b", "a"])).toBe(false);
    expect(hasSameTexts(["a"], ["a", "b"])).toBe(false);
    expect(hasSameTexts(undefined, [])).toBe(true);
  });

  it("puts new texts into a copy, and takes out what sends nothing", () => {
    const before = new Map([
      ["title", ["North"]],
      ["news", ["on"]],
    ]);
    const after = withTexts(
      before,
      new Map([
        ["title", ["South"]],
        ["news", []],
      ]),
    );
    expect([...after]).toEqual([["title", ["South"]]]);
    expect(before.get("title")).toEqual(["North"]);
  });
});
