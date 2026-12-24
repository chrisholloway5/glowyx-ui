// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Toaster } from "glowyx-ui";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Scene } from "./scene";

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
  render(
    <>
      <Scene />
      <Toaster />
    </>,
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("shows every group of colours", () => {
  const scene = within(screen.getByRole("region", { name: "Preview" }));
  for (const name of ["Friday throwing", "Places booked", "Class settings"]) {
    scene.getByRole("heading", { name });
  }
  const table = within(scene.getByRole("table", { name: "Friday's newest bookings" }));
  for (const status of ["Paid", "Owes", "New", "Bounced"]) table.getByText(status);
  expect(scene.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("18");
  const days = within(scene.getByRole("group", { name: "Days it runs" }));
  const pressed = days.getAllByRole("button", { pressed: true });
  expect(pressed.map((day) => day.getAttribute("aria-label"))).toEqual(["Wednesday", "Friday"]);
  expect(scene.getByRole("switch", { name: "Waiting list" }).getAttribute("aria-checked")).toBe(
    "true",
  );
});

it("takes a booking and says so", async () => {
  fireEvent.click(screen.getByRole("button", { name: "Take a booking" }));
  const dialog = await screen.findByRole("dialog", { name: "Take a booking" });
  fireEvent.click(within(dialog).getByRole("button", { name: "Book the place" }));
  await screen.findByText("One place is left on Friday.");
});
