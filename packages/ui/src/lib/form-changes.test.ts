import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  changedIn,
  changedNames,
  invalidFields,
  restoreFormSnapshot,
  takeFormSnapshot,
} from "./form-changes.js";

let form: HTMLFormElement;
const field = <E extends Element = HTMLInputElement>(selector: string) =>
  form.querySelector(selector) as unknown as E;

beforeEach(() => {
  document.body.innerHTML = `<form>
    <input name="name" value="Mara">
    <input name="tag" value="a"><input name="tag" value="b">
    <input type="checkbox" name="news" checked>
    <input type="checkbox" name="day" value="mo" checked><input type="checkbox" name="day" value="tu">
    <input type="radio" name="plan" value="s" checked><input type="radio" name="plan" value="l">
    <select name="city"><option>Bern</option><option>Basel</option></select>
    <select name="langs" multiple><option selected>de</option><option>fr</option></select>
    <textarea name="note">Hello</textarea>
    <input type="file" name="photo">
    <input value="without a name">
    <button name="send" value="1">Send</button>
  </form>`;
  form = document.querySelector("form") as HTMLFormElement;
});

function changeAll() {
  field("[name=name]").value = "Tom";
  field("[name=tag]:nth-of-type(3)").value = "c";
  field("[name=news]").click();
  field("[value=mo]").click();
  field("[value=tu]").click();
  field("[value=l]").click();
  field<HTMLSelectElement>("[name=city]").value = "Basel";
  field<HTMLOptionElement>("[name=langs] :last-child").selected = true;
  field<HTMLTextAreaElement>("textarea").value = "";
}

describe("changedNames", () => {
  it("names what differs, each once, also a box without its tick", () => {
    const before = takeFormSnapshot(form);
    expect(changedNames(before, takeFormSnapshot(form))).toEqual([]);
    changeAll();
    expect(changedNames(before, takeFormSnapshot(form)).sort()).toEqual(
      ["city", "day", "langs", "name", "news", "note", "plan", "tag"].sort(),
    );
  });

  it("finds nothing in a value that is typed back, nor in an empty input for files", async () => {
    const before = takeFormSnapshot(form);
    field("[name=name]").value = "Mar";
    field("[name=name]").value = "Mara";
    await new Promise((done) => setTimeout(done, 5));
    expect(changedNames(before, takeFormSnapshot(form))).toEqual([]);
  });
});

describe("changedIn", () => {
  it("counts a field that went out of use as it did before", () => {
    const saved = takeFormSnapshot(form);
    field("[name=name]").value = "Tom";
    const last = changedIn(form, saved);
    expect(last).toEqual(["name"]);
    field("[name=name]").disabled = true;
    field("textarea").setAttribute("disabled", "");
    field("[name=news]").click();
    expect(changedIn(form, saved, last)).toEqual(["name", "news"]);
    expect(changedIn(form, saved)).toEqual(["news"]);
    field("[name=name]").disabled = false;
    field("[name=name]").value = "Mara";
    expect(changedIn(form, saved, last)).toEqual(["news"]);
  });
});

describe("restoreFormSnapshot", () => {
  it("puts every kind of field back, and tells of it", () => {
    const before = takeFormSnapshot(form);
    changeAll();
    const heard = vi.fn();
    form.addEventListener("change", ({ target }) => heard((target as HTMLInputElement).name));
    restoreFormSnapshot(form, before);
    expect(changedNames(before, takeFormSnapshot(form))).toEqual([]);
    expect(heard.mock.calls.flat().sort()).toEqual(
      ["city", "day", "day", "langs", "name", "news", "note", "plan", "tag"].sort(),
    );
  });

  it("leaves alone what is as it was, and what is out of use", () => {
    const before = takeFormSnapshot(form);
    field("[name=name]").value = "Tom";
    field("[name=name]").disabled = true;
    const heard = vi.fn();
    form.addEventListener("input", heard);
    restoreFormSnapshot(form, before);
    expect(heard).not.toHaveBeenCalled();
    expect(field("[name=name]").value).toBe("Tom");
  });
});

describe("invalidFields", () => {
  it("finds what the browser won't send, unless the form checks by itself", () => {
    field("[name=name]").required = true;
    field("[name=name]").value = "";
    expect(invalidFields(form)).toEqual([field("[name=name]")]);
    form.noValidate = true;
    expect(invalidFields(form)).toEqual([]);
  });

  it("counts a field once, in the order of the page", () => {
    form.noValidate = true;
    form.insertAdjacentHTML(
      "beforeend",
      `<div data-slot="field"><button type="button" aria-invalid="true"></button><input aria-invalid="true"></div>
       <div id="group" aria-invalid="true"></div>`,
    );
    field("textarea").setAttribute("aria-invalid", "true");
    expect(invalidFields(form)).toEqual([
      field("textarea"),
      field("[data-slot=field] button"),
      field("#group"),
    ]);
  });
});
