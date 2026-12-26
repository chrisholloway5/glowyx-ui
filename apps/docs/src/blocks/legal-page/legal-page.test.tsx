// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { LegalPage } from "./legal-page";
import * as data from "./legal-page-data";

const addresses = data.parts.flatMap(({ id, clauses }) => [
  id,
  ...clauses.flatMap((clause) =>
    typeof clause === "object" && clause !== null && "text" in clause ? (clause.id ?? []) : [],
  ),
]);

testSectionContract(LegalPage, {
  level: 1,
  optional: { description: null, notices: [], facts: [], summary: [], versions: [] },
  data,
  addresses,
});

describe("LegalPage", () => {
  afterEach(cleanup);
  const part = (id: string, more: Partial<data.LegalPart> = {}): data.LegalPart => ({
    id,
    title: `About ${id}`,
    clauses: ["A sentence."],
    ...more,
  });
  const three = [part("a"), part("b", { removed: true, clauses: [] }), part("c")];

  it("keeps the number of a part that was taken out, and leaves it out of the contents", () => {
    render(<LegalPage parts={three} summary={[{ text: "Short.", part: "c" }]} />);
    const contents = within(screen.getByRole("navigation", { name: "Contents" }));
    expect(contents.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "1. About a",
      "3. About c",
    ]);
    expect(screen.getByRole("link", { name: "Part 3" }).getAttribute("href")).toBe("#c");
    expect(document.getElementById("b")?.textContent).toContain("2 Removed");
    expect(document.getElementById("c")?.textContent).toMatch(/3\.1\s*A sentence\./);
  });

  it("says which parts the summary leaves out, and that none is when it has all", () => {
    const { rerender } = render(
      <LegalPage parts={three} summary={[{ text: "Short.", part: "c" }]} />,
    );
    const left = screen.getByText(/says nothing about/);
    expect(
      within(left)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["About a"]);
    rerender(
      <LegalPage
        parts={three}
        summary={[
          { text: "Short.", part: "a" },
          { text: "Shorter.", part: "c" },
        ]}
      />,
    );
    expect(screen.queryByText(/says nothing about/)).toBeNull();
    expect(screen.getByText("Only the full text below counts.")).toBeTruthy();
  });

  it("takes two sentences on one part, and notices that are more than words", () => {
    const complaint = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <LegalPage
        notices={[{ text: <b>An old version.</b> }, { text: <b>A new one comes.</b> }]}
        parts={three}
        summary={[
          { text: "You pay ahead.", part: "a" },
          { text: "You can stop at any time.", part: "a" },
        ]}
      />,
    );
    expect(screen.getAllByRole("link", { name: "Part 1" })).toHaveLength(2);
    expect(complaint).not.toHaveBeenCalled();
    complaint.mockRestore();
  });

  it("writes days in its language, with the day itself for machines", () => {
    render(<LegalPage locale="de" facts={[{ label: "Seit", date: "2026-10-01" }]} versions={[]} />);
    expect(screen.getByText("1. Oktober 2026").getAttribute("datetime")).toBe("2026-10-01");
  });
});
