// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DashboardFilterBar } from "./dashboard-filter-bar";

// What stands for a page whose files have gone with a new release.
const gone = vi.hoisted(() => () => {
  throw new Error("Failed to fetch dynamically imported module");
});
vi.mock("./dashboard-filter-bar-chips", gone);
vi.mock("./dashboard-filter-bar-period", gone);
vi.mock("./dashboard-filter-bar-sheet", gone);
afterEach(cleanup);

it("stays on the page when a part can't be loaded, says so, and asks once more", async () => {
  render(<DashboardFilterBar />);
  expect(await screen.findByRole("button", { name: "Load the filters again" })).toBeTruthy();
  for (const name of ["Period: Last 30 days", "Filters"]) {
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name }));
    });
    await vi.waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe("This could not be loaded. Try again."),
    );
    // It can be pressed once more.
    fireEvent.click(screen.getByRole("button", { name }));
    expect(screen.queryByRole("alert")).toBeNull();
    cleanup();
    render(<DashboardFilterBar />);
  }
});
