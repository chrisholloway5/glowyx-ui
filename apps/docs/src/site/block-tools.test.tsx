// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { TemplateMotion } from "./block-motion";
import { ThemeChoice } from "./block-theme";
import { CopyInstall } from "./block-tools";
import { setMotionPaused } from "./motion";
import { clearVisit } from "./theme/apply";

const rows = [
  ["theme", "Glowyx theme", "", "", ""],
  ["theme-volcano", "Volcano", "", "", ""],
  ["preset-density", "Density", "", "", ""],
];

beforeEach(() => {
  vi.stubGlobal("matchMedia", (media: string) => ({
    matches: false,
    media,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "fetch",
    vi.fn(async (address: string) =>
      address.endsWith(".json")
        ? new Response(JSON.stringify(rows))
        : new Response(":root{--primary:red}"),
    ),
  );
});
afterEach(() => {
  cleanup();
  act(() => clearVisit());
  setMotionPaused(false);
  localStorage.clear();
  vi.unstubAllGlobals();
});

it("copies the command that brings the template, and says so", async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { clipboard: { writeText } }));
  render(<CopyInstall command="npx shadcn@latest add x" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy command" }));
  await screen.findByRole("button", { name: "Copied" });
  expect(writeText).toHaveBeenCalledWith("npx shadcn@latest add x");
  expect(screen.getByRole("status").textContent).toContain("Run it in the folder of your app");
});

it("offers the colour themes alone, and dresses the page in the one that is chosen", async () => {
  render(<ThemeChoice />);
  const field = screen.getByRole("combobox", { name: "Theme" });
  expect(fetch).not.toHaveBeenCalled();
  field.focus();
  await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
  const user = userEvent.setup();
  await user.click(field);
  const volcano = await screen.findByRole("option", { name: "Volcano" });
  expect(screen.getAllByRole("option").map(({ textContent }) => textContent)).toEqual([
    "Glowyx",
    "Volcano",
  ]);
  await user.click(volcano);
  await waitFor(() =>
    expect(document.getElementById("glowyx-custom-theme")?.textContent).toContain("--primary"),
  );
  expect(field.textContent).toContain("Volcano");
});

it("holds what moves without end while motion is paused, and lets it go on", async () => {
  const animation = (iterations: number) => {
    const made = {
      playState: "running",
      effect: { getComputedTiming: () => ({ iterations }) },
      pause: () => (made.playState = "paused"),
      play: () => (made.playState = "running"),
    };
    return made;
  };
  const [forever, once] = [animation(Number.POSITIVE_INFINITY), animation(1)];
  Object.assign(document, { getAnimations: () => [forever, once] });
  render(<TemplateMotion>A template</TemplateMotion>);
  expect(forever.playState).toBe("running");
  await act(async () => setMotionPaused(true));
  expect([forever.playState, once.playState]).toEqual(["paused", "running"]);
  await act(async () => setMotionPaused(false));
  expect(forever.playState).toBe("running");
  Reflect.deleteProperty(document, "getAnimations");
});
