import { act, render, screen } from "@testing-library/react";
import { SearchIcon } from "lucide-react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Button } from "./button.js";
import {
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateMedia,
  EmptyStateTitle,
} from "./empty-state.js";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table.js";

const slot = (name: string) => document.querySelector(`[data-slot=empty-state${name}]`);

const Search = ({ term }: { term: string }) => (
  <StrictMode>
    <EmptyState live>
      <EmptyStateTitle>Nothing found for “{term}”</EmptyStateTitle>
      <EmptyStateDescription>Try another word</EmptyStateDescription>
      <EmptyStateActions>
        <Button>Clear</Button>
      </EmptyStateActions>
    </EmptyState>
  </StrictMode>
);

describe("EmptyState", () => {
  it("draws its parts in order, and says which size, variant and layout it has", () => {
    render(
      <EmptyState size="lg" variant="dashed" layout="inline" className="mt-9" id="none">
        <EmptyStateMedia>
          <SearchIcon />
        </EmptyStateMedia>
        <EmptyStateTitle>No projects yet</EmptyStateTitle>
        <EmptyStateDescription>They will be listed here.</EmptyStateDescription>
        <EmptyStateActions>
          <Button>New project</Button>
        </EmptyStateActions>
      </EmptyState>,
    );
    const root = slot("");
    expect(root).toHaveAttribute("data-size", "lg");
    expect(root).toHaveAttribute("data-variant", "dashed");
    expect(root).toHaveAttribute("data-layout", "inline");
    expect(root).toHaveAttribute("id", "none");
    expect(root).toHaveClass("mt-9");
    expect([...(root?.children ?? [])].map((part) => part.getAttribute("data-slot"))).toEqual([
      "empty-state-media",
      "empty-state-title",
      "empty-state-description",
      "empty-state-actions",
    ]);
  });

  it("has a heading whose level is the caller's", () => {
    const { rerender } = render(<EmptyStateTitle>No projects yet</EmptyStateTitle>);
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("No projects yet");
    rerender(<EmptyStateTitle render={<h2 />}>No projects yet</EmptyStateTitle>);
    expect(screen.getByRole("heading", { level: 2 })).toHaveClass("font-medium");
  });

  it("passes refs, and lets the caller's class win over a size", () => {
    const root = createRef<HTMLElement>();
    const title = createRef<HTMLElement>();
    render(
      <EmptyState ref={root} className="p-0">
        <EmptyStateTitle ref={title} className="text-2xl">
          Nothing
        </EmptyStateTitle>
      </EmptyState>,
    );
    expect(root.current).not.toHaveClass("p-6");
    expect(title.current).toHaveClass("text-2xl");
    expect(title.current?.className).not.toContain("--glowyx-empty-state-title");
  });

  it("stands in a table without breaking its markup", async () => {
    const { container } = render(
      <Table aria-label="Invoices">
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            <TableHead>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={2}>
              <EmptyState live>
                <EmptyStateTitle>No invoices</EmptyStateTitle>
              </EmptyState>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    expect(slot("")?.parentElement?.tagName).toBe("TD");
    await expectNoA11yViolations(container);
  });

  it.each([
    ["an icon", <SearchIcon key="1" />, true],
    ["a decorative picture", <img key="2" src="data:," alt="" />, true],
    ["a picture with a text", <img key="3" src="data:," alt="An open box" />, false],
    [
      "one deeper inside",
      <span key="4">
        <img src="data:," alt="An open box" />
      </span>,
      false,
    ],
  ])("hides %s from screen readers only without a text", (_, media, hidden) => {
    render(<EmptyStateMedia variant="bare">{media}</EmptyStateMedia>);
    if (hidden) expect(slot("-media")).toHaveAttribute("aria-hidden", "true");
    else expect(slot("-media")).not.toHaveAttribute("aria-hidden");
  });

  it("works on a server, without a script unless it is live", () => {
    const html = renderToString(
      <EmptyState>
        <EmptyStateMedia variant="glow">
          <SearchIcon />
        </EmptyStateMedia>
        <EmptyStateTitle>Nothing</EmptyStateTitle>
      </EmptyState>,
    );
    expect(html).toContain("--glowyx-empty-state-glow");
    expect(html).not.toContain("role=");
  });
});

describe("live", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  it("has no live region without it", () => {
    render(
      <EmptyState>
        <EmptyStateTitle>Nothing</EmptyStateTitle>
      </EmptyState>,
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("says the title and the description, once per change", () => {
    const { rerender } = render(<Search term="oak" />);
    const region = screen.getByRole("status");
    expect(region).toBeEmptyDOMElement();
    wait(600);
    expect(region).toHaveTextContent(/^Nothing found for “oak”\. Try another word\.$/);

    // Read and gone. Another render with the same words doesn't bring it back.
    wait(6000);
    expect(region).toBeEmptyDOMElement();
    rerender(<Search term="oak" />);
    wait(600);
    expect(region).toBeEmptyDOMElement();

    // Of what somebody types only the last is said.
    for (const term of ["oakl", "oakle", "oakley"]) {
      rerender(<Search term={term} />);
      wait(100);
      expect(region).toBeEmptyDOMElement();
    }
    wait(600);
    expect(region).toHaveTextContent("Nothing found for “oakley”. Try another word.");
  });
});
