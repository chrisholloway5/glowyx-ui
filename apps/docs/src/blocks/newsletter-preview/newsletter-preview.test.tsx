// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { NewsletterPreview } from "./newsletter-preview";
import * as data from "./newsletter-preview-data";

const { labels, latest, earlier, first, ...words } = data;
const none = { latest: null, earlier: [], first: "2026-10-04" } as const;

testSectionContract(NewsletterPreview, {
  looks: [none],
  optional: { description: null, latest: null, earlier: [], privacyHref: null },
  data: { ...words, labels, latest, earlier },
  later: [labels.empty, labels.invalid, labels.failed, labels.sample, labels.wrong, labels.edit],
});

afterEach(cleanup);

describe("NewsletterPreview", () => {
  it("shows the last letter as text, with one link in all of the sheet", () => {
    render(<NewsletterPreview />);
    const sheet = screen.getByRole("article");
    expect(within(sheet).getByRole("heading", { name: latest?.subject })).toBeTruthy();
    for (const words of latest?.paragraphs ?? []) expect(sheet.textContent).toContain(words);
    const links = within(sheet).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([latest?.href]);
    expect(sheet.querySelectorAll("a, button, input, [tabindex]")).toHaveLength(1);
  });

  it("lists the ones before it with their numbers and days", () => {
    render(<NewsletterPreview />);
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "40Smoke, and rope by the metre3 May 2026",
      "39How to do nothing to a boat for eleven weeks5 Apr 2026",
      "38The chisel, and other promises1 Mar 2026",
    ]);
  });

  it("has no list and no sheet underneath for the only letter", () => {
    const { container } = render(<NewsletterPreview earlier={[]} />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("heading", { name: labels.earlier })).toBeNull();
    expect(container.querySelector("[aria-hidden=true].absolute")).toBeNull();
  });

  it("takes a paragraph that is in the letter twice", () => {
    const noise = vi.spyOn(console, "error").mockImplementation(() => {});
    const letter = { number: 1, subject: "Hello", sent: "2026-09-30", href: "#one" } as const;
    render(
      <NewsletterPreview latest={{ ...letter, paragraphs: ["One.", "* * *", "Two.", "* * *"] }} />,
    );
    expect(screen.getAllByText("* * *")).toHaveLength(2);
    expect(noise).not.toHaveBeenCalled();
    noise.mockRestore();
  });

  it("says when the first one comes, and shows no sheet before that", () => {
    render(<NewsletterPreview {...none} />);
    expect(screen.queryByRole("article")).toBeNull();
    expect(screen.getByText(labels.first("4 October 2026"))).toBeTruthy();
  });

  it("keeps the sheet and the list once somebody has signed up", async () => {
    render(<NewsletterPreview />);
    fireEvent.change(screen.getByRole("textbox", { name: labels.email }), {
      target: { value: "ines@example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: labels.subscribe }));
    await screen.findByText(labels.sample, undefined, { timeout: 4000 });
    expect(screen.getByRole("article")).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(earlier.length);
  });
});
