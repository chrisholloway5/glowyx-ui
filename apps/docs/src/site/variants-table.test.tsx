// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Combination } from "../content/variants.ts";
import { VariantsTable } from "./variants-table";

// Finding roles in jsdom takes seconds on a busy machine.
vi.setConfig({ testTimeout: 30_000 });

const variants = {
  axes: { look: ["plain", "bold"], size: ["sm", "lg"], area: [false, true] },
} as const;
function Drawing({ look, size, area }: Combination) {
  return <i>{`${look} ${size} ${area}`}</i>;
}
const show = () => fireEvent.click(screen.getByRole("button"));
const drawn = () => document.querySelectorAll("i");

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("VariantsTable", () => {
  it("loads the drawings when it is opened, not before", async () => {
    const load = vi.fn(async () => ({ default: Drawing }));
    render(<VariantsTable load={load} variants={variants} />);
    expect(load).not.toHaveBeenCalled();
    const button = screen.getByRole("button", { name: "Show all 8 variants" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    show();
    await waitFor(() => expect(drawn()).toHaveLength(8));
    expect(load).toHaveBeenCalledTimes(1);
    // The same button, so the focus stays, and it closes the table again.
    expect(screen.getByRole("button", { name: "Hide the variants" })).toBe(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    show();
    expect(drawn()).toHaveLength(0);
    show();
    await waitFor(() => expect(drawn()).toHaveLength(8));
  });

  it("puts the variants of each value of the first axis in a list, each with its name", async () => {
    render(<VariantsTable load={async () => ({ default: Drawing })} variants={variants} />);
    show();
    const bold = within(await screen.findByRole("list", { name: "bold" }));
    const items = bold.getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "bold sm falsesm, no area",
      "bold sm truesm, area",
      "bold lg falselg, no area",
      "bold lg truelg, area",
    ]);
  });

  it("makes one list of a single axis", async () => {
    const one = { axes: { look: ["plain", "bold"] } } as const;
    render(<VariantsTable load={async () => ({ default: Drawing })} variants={one} />);
    show();
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    expect(screen.getAllByRole("list")).toHaveLength(1);
    expect(screen.queryAllByRole("heading")).toEqual([]);
  });

  it("says so when they can't be loaded, and tries again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const load = vi
      .fn(async () => ({ default: Drawing }))
      .mockRejectedValueOnce(new Error("offline"));
    render(<VariantsTable load={load} variants={variants} />);
    show();
    expect((await screen.findByRole("alert")).textContent).toContain("couldn't be loaded");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(drawn()).toHaveLength(8));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
