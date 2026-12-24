// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setMotionPaused, useMotionPaused, useStill } from "./motion";
import { MotionNote } from "./motion-note";

const root = document.documentElement;
let less = false;
const said = (text: string) => screen.getByTestId("state").textContent === text;
function State() {
  return <p data-testid="state">{`${useMotionPaused()} ${useStill()}`}</p>;
}
/** Observers call back a moment later. */
const change = (paused: boolean) =>
  act(async () => {
    setMotionPaused(paused);
  });

beforeEach(() => {
  less = false;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduce") && less,
    addEventListener() {},
    removeEventListener() {},
  }));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  root.removeAttribute("data-motion");
});

describe("paused motion", () => {
  it("is kept, and told to whoever asks", async () => {
    render(<State />);
    expect(said("false false")).toBe(true);
    await change(true);
    expect(said("true true")).toBe(true);
    expect([root.dataset.motion, localStorage.getItem("glowyx-motion")]).toEqual(["paused", "off"]);
    await change(false);
    expect(said("false false")).toBe(true);
    expect([root.dataset.motion, localStorage.getItem("glowyx-motion")]).toEqual([undefined, "on"]);
  });

  it("is there on a page that opens with it, and everything stands still with less motion too", () => {
    root.dataset.motion = "off";
    render(<State />);
    expect(said("true true")).toBe(true);
    cleanup();
    root.removeAttribute("data-motion");
    less = true;
    render(<State />);
    expect(said("false true")).toBe(true);
  });

  it("works for this visit when storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    render(<State />);
    await change(true);
    expect(said("true true")).toBe(true);
  });

  it("agrees with the server's HTML while React takes over", async () => {
    const errors = vi.spyOn(console, "error");
    const box = document.createElement("div");
    box.innerHTML = renderToString(<State />);
    document.body.append(box);
    root.dataset.motion = "off";
    const app = await act(async () => hydrateRoot(box, <State />));
    expect(box.textContent).toBe("true true");
    expect(errors).not.toHaveBeenCalled();
    act(() => app.unmount());
    box.remove();
  });
});

it("MotionNote plays everything again and hands the focus on", () => {
  setMotionPaused(true);
  render(
    <>
      <MotionNote focusId="stage-pause" />
      <button type="button" id="stage-pause">
        Pause
      </button>
    </>,
  );
  screen.getByRole("button", { name: "Play motion" }).click();
  expect(root.dataset.motion).toBeUndefined();
  expect(document.activeElement?.id).toBe("stage-pause");
});
