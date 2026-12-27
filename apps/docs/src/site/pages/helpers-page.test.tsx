// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { functionsOf, isHelper } from "../../content/helpers.ts";
import { items } from "../../lists/items.ts";
import { hasAll } from "../helpers/helper-filter";
import { HelpersPage } from "./helpers-page";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/helpers/" }));
vi.mock("../code-block", () => ({
  CodeBlock: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

afterEach(cleanup);

const helpers = items.filter(isHelper);
const rows = () => [...document.querySelectorAll<HTMLElement>("[data-piece]")];

describe("the page of helper functions", () => {
  it("has every file that has a function to import, with its sentence, its names and its source", () => {
    render(<HelpersPage />);
    const shown = new Map(rows().map((row) => [row.dataset.piece, row]));
    expect([...shown.keys()].sort()).toEqual(helpers.map(({ id }) => id).sort());
    for (const item of helpers) {
      const row = shown.get(item.id);
      expect(row?.textContent).toContain(item.description);
      expect(row?.querySelector("code")?.textContent).toBe(item.id);
      for (const name of functionsOf(item)) expect(row?.textContent, item.id).toContain(name);
      const source = within(row as HTMLElement).getByRole("link", { name: item.title });
      expect(source.getAttribute("href")).toMatch(
        new RegExp(`/packages/ui/src/.+/${item.id}\\.tsx?$`),
      );
    }
  });

  it("hides what hasn't got all the words, and says how many are left", async () => {
    render(<HelpersPage />);
    const field = screen.getByRole("searchbox", { name: "Filter helpers" });
    await userEvent.type(field, "Barcode bars");
    const left = rows().filter(({ hidden }) => !hidden);
    expect(left.map(({ dataset }) => dataset.piece)).toContain("barcode-encode");
    expect(left.every((row) => hasAll(row.textContent ?? "", "barcode bars"))).toBe(true);
    expect(screen.getByText(`${left.length} of ${helpers.length}`).getAttribute("role")).toBe(
      "status",
    );
    await userEvent.type(field, " zzz");
    expect(screen.getByText(/Nothing here fits/)).toBeTruthy();
    await userEvent.clear(field);
    expect(rows().every(({ hidden }) => !hidden)).toBe(true);
  });
});
