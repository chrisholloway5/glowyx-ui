// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  installAnimationMocks,
  installObserverMocks,
} from "../../../../../packages/ui/test/observers";
import { Lamp } from "./lamp";
import { stripColors } from "./lamp-color";

installObserverMocks();
installAnimationMocks();

const styleText = () => document.getElementById("glowyx-custom-theme")?.textContent ?? "";
const slider = () => screen.getByRole("slider", { name: "Brand hue" });
const label = () => document.querySelector(".home-say")?.textContent;
const say = () => screen.getByRole("status").textContent;

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = () =>
  render(
    <div>
      <div data-light="" data-testid="light" />
      <Lamp strip={stripColors()} />
    </div>,
  );
const press = (key: string) => act(() => void fireEvent.keyDown(slider(), { key }));

it("starts at our own cobalt, in words", () => {
  show();
  expect(slider().getAttribute("aria-valuetext")).toBe("265 degrees, cobalt");
  expect(label()).toBe("Slide to change the colour");
  expect(styleText()).toBe("");
});

it("lights at once, dresses the page after a rest, and says once what became of the colour", async () => {
  show();
  const before = screen.getByTestId("light").style.getPropertyValue("--glow-1");
  fireEvent.change(slider(), { target: { value: "100" } });
  expect(screen.getByTestId("light").style.getPropertyValue("--glow-1")).not.toBe(before);
  expect(document.documentElement.style.getPropertyValue("--t")).toBe((100 / 359).toFixed(4));
  await act(() => vi.advanceTimersByTimeAsync(130));
  expect(styleText()).toContain("--primary:");
  expect(slider().getAttribute("aria-valuetext")).toBe("100 degrees, yellow");
  expect(label()).toBe("Yellow, hue 100. Darker on buttons, for contrast.");
  expect(say()).toBe("Darker on buttons, for contrast.");
  await act(() => vi.advanceTimersByTimeAsync(5000));
  expect(document.querySelector(".home-say")?.hasAttribute("data-on")).toBe(false);
  expect(say()).toBe("");
});

it("moves by a degree and by fifteen", async () => {
  show();
  press("ArrowRight");
  await act(() => vi.advanceTimersByTimeAsync(130));
  expect(slider().getAttribute("aria-valuetext")).toMatch(/^266 /);
  press("PageDown");
  await act(() => vi.advanceTimersByTimeAsync(130));
  expect(slider().getAttribute("aria-valuetext")).toMatch(/^251 /);
});

it("takes the colour off when the page is left", async () => {
  const { unmount } = show();
  press("PageDown");
  await act(() => vi.advanceTimersByTimeAsync(130));
  expect(styleText()).not.toBe("");
  unmount();
  expect(styleText()).toBe("");
});
