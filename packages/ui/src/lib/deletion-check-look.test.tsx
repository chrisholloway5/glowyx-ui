import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { missingControl, useDeletionLook } from "./deletion-check-look.js";

const say = { looking: "Looking", lookFailed: "Failed" };

describe("useDeletionLook", () => {
  it("gives the report, and looks again when asked", async () => {
    let asked = 0;
    const check = () => {
      asked += 1;
      return { blockers: [], links: [] };
    };
    const { result } = renderHook(() => useDeletionLook(check, true, say, () => "Clear"));
    await waitFor(() => expect(result.current.report).toBeDefined());
    result.current.again();
    await waitFor(() => expect(asked).toBe(2));
  });

  it("takes no answer for a failed look", async () => {
    const check = async () => undefined as never;
    const { result } = renderHook(() => useDeletionLook(check, true, say, () => ""));
    await waitFor(() => expect(result.current.failed).toBe(true));
  });

  it("says that it failed", async () => {
    const check = () => Promise.reject(new Error("x"));
    const { result } = renderHook(() => useDeletionLook(check, true, say, () => ""));
    await waitFor(() => expect(result.current.failed).toBe(true));
  });
});

describe("missingControl", () => {
  const form = document.createElement("form");
  form.innerHTML = `
    <div data-at="0"><button>Show examples</button><span id="way" role="radio" tabindex="0"></span></div>
    <div data-at="1"><span role="radio" tabindex="0"></span>
      <div data-target><input type="text" hidden><button id="picker">Choose</button></div></div>
    <div data-at="2"><span id="alone" role="radio" tabindex="0"></span><div data-target></div></div>
    <div data-at="-1"><input id="name" data-slot="input"></div>`;
  document.body.append(form);

  it.each([
    [0, "way"],
    [1, "picker"],
    [2, "alone"],
    [-1, "name"],
  ])("at %i it is #%s", (at, id) => expect(missingControl(form, at)?.id).toBe(id));

  it("is nothing where there is nothing", () => {
    expect(missingControl(form, 9)).toBeNull();
    expect(missingControl(null, 0)).toBeNull();
  });
});
