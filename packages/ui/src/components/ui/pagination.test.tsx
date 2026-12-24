import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { paginationRange } from "../../lib/pagination-range.js";
import {
  Pagination,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationList,
  PaginationNext,
  PaginationPrevious,
  type PaginationProps,
} from "./pagination.js";

function Example(props: Partial<PaginationProps>) {
  return (
    <Pagination {...props}>
      <PaginationList>
        <PaginationItem>
          <PaginationPrevious href="?page=4" />
        </PaginationItem>
        {paginationRange({ page: 5, pageCount: 10 }).map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the range is static here
          <PaginationItem key={index}>
            {item === "ellipsis" ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink href={`?page=${item}`} current={item === 5}>
                {item}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext href="?page=6" />
        </PaginationItem>
      </PaginationList>
    </Pagination>
  );
}

/** Stands for a router's link: a component of its own that needs an href. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentProps<"a"> & { href: string }>(
  function RouterLink(props, ref) {
    return <a ref={ref} data-router="" {...props} />;
  },
);

/** A link of an app's own: it works out the href, and what else it is given comes after. */
const AppLink = ({ to, ...props }: ComponentProps<"a"> & { to: string }) => (
  <a href={`/app${to}`} {...props} />
);

describe("Pagination", () => {
  it("is a navigation landmark named Pagination, with the current page marked", () => {
    const { rerender } = render(<Example />);
    expect(screen.getByRole("navigation", { name: "Pagination" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "5" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "4" })).not.toHaveAttribute("aria-current");
    rerender(<Example label="Pages" />);
    expect(screen.getByRole("navigation", { name: "Pages" })).toBeInTheDocument();
  });

  it("names Previous and Next on every screen size", () => {
    const { container, rerender } = render(<Example />);
    for (const [name, icon] of [
      ["Previous", "lucide-chevron-left"],
      ["Next", "lucide-chevron-right"],
    ] as const) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveClass("[:where(&:has(.sr-only))]:relative");
      const text = screen.getByText(name);
      expect(text.tagName).toBe("SPAN");
      expect(text).toHaveClass("sr-only", "sm:not-sr-only");
      const svg = link.querySelector("svg");
      expect(svg).toHaveClass(icon, "rtl:rotate-180");
      expect(svg).toHaveAttribute("aria-hidden", "true");
    }
    expect(container.querySelector("[data-slot=pagination-previous]")?.firstElementChild).toBe(
      container.querySelector(".lucide-chevron-left"),
    );
    expect(container.querySelector("[data-slot=pagination-next]")?.lastElementChild).toBe(
      container.querySelector(".lucide-chevron-right"),
    );
    rerender(
      <Pagination>
        <PaginationList>
          <PaginationItem>
            <PaginationPrevious href="?page=4" label="Précédent" />
          </PaginationItem>
        </PaginationList>
      </Pagination>,
    );
    expect(screen.getByRole("link", { name: "Précédent" })).toBeInTheDocument();
  });

  it("takes a disabled link out of use", () => {
    render(<PaginationPrevious disabled href="?page=4" />);
    const link = screen.getByRole("link", { name: "Previous" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("data-disabled");
    expect(link).not.toHaveAttribute("href");
  });

  it("takes a disabled Next out of use", () => {
    render(<PaginationNext disabled href="?page=6" />);
    const link = screen.getByRole("link", { name: "Next" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("data-disabled");
    expect(link).not.toHaveAttribute("href");
  });

  it("takes a disabled page link out of use", () => {
    render(
      <PaginationLink disabled href="?page=2">
        2
      </PaginationLink>,
    );
    const link = screen.getByRole("link", { name: "2" });
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("data-disabled");
    expect(link).not.toHaveAttribute("href");
  });

  it.each([
    ["PaginationLink", PaginationLink],
    ["PaginationPrevious", PaginationPrevious],
    ["PaginationNext", PaginationNext],
  ])("draws a disabled %s plain, whatever it is rendered as", async (name, Part) => {
    const onClick = vi.fn();
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <Part
        ref={ref}
        disabled
        tabIndex={0}
        aria-label={name}
        className="mt-1"
        onClick={onClick}
        render={<RouterLink href="#page-13" onClick={onClick} />}
      />,
    );
    const link = screen.getByRole("link", { name });
    expect(link.outerHTML).toMatch(/^<a /);
    expect(ref.current).toBe(link);
    expect(link).not.toHaveAttribute("href");
    expect(link).not.toHaveAttribute("data-router");
    expect(link).toHaveAttribute("aria-disabled", "true");
    expect(link).toHaveAttribute("data-disabled");
    expect(link).toHaveClass("mt-1");
    await userEvent.click(link);
    link.focus();
    await userEvent.keyboard("{Enter}");
    expect(onClick).not.toHaveBeenCalled();

    // A render function gets no say either.
    rerender(
      <Part disabled aria-label={name} render={(props) => <a href="#page-13" {...props} />} />,
    );
    expect(screen.getByRole("link", { name })).not.toHaveAttribute("href");

    // In use again, it is the caller's link, and both handlers run.
    rerender(
      <Part
        ref={ref}
        aria-label={name}
        onClick={onClick}
        render={<RouterLink href="#page-13" onClick={onClick} />}
      />,
    );
    const inUse = screen.getByRole("link", { name });
    expect(ref.current).toBe(inUse);
    expect(inUse).toHaveAttribute("href", "#page-13");
    expect(inUse).toHaveAttribute("data-router");
    expect(inUse).not.toHaveAttribute("aria-disabled");
    await userEvent.click(inUse);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["PaginationLink", PaginationLink],
    ["PaginationPrevious", PaginationPrevious],
    ["PaginationNext", PaginationNext],
  ])("keeps the address that the link in a %s works out itself", (name, Part) => {
    render(<Part aria-label={name} render={<AppLink to="/2" />} />);
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", "/app/2");
  });

  it("takes no children where label is the way in", () => {
    render(
      <>
        {/* @ts-expect-error label names it */}
        <PaginationPrevious href="#4">Zurück</PaginationPrevious>
        {/* @ts-expect-error label names it */}
        <PaginationNext href="#6">Weiter</PaginationNext>
        {/* @ts-expect-error label names it */}
        <PaginationEllipsis>Mehr</PaginationEllipsis>
      </>,
    );
    expect(screen.getByRole("link", { name: "Previous" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Next" })).toBeInTheDocument();
    expect(screen.queryByText("Mehr")).toBeNull();
  });

  it("says what the ellipsis stands for", () => {
    const { container, rerender } = render(<PaginationEllipsis />);
    expect(screen.getByText("More pages")).toHaveClass("sr-only");
    expect(container.querySelector("[data-slot=pagination-ellipsis]")).toHaveClass("relative");
    const icon = container.querySelector("svg");
    expect(icon).toHaveClass("lucide-ellipsis");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    rerender(<PaginationEllipsis label="Plus de pages" />);
    expect(screen.getByText("Plus de pages")).toHaveClass("sr-only");
  });

  it("renders a page as a button with render", async () => {
    const spy = vi.fn();
    render(
      <PaginationLink current render={<button type="button" onClick={spy} />}>
        3
      </PaginationLink>,
    );
    const button = screen.getByRole("button", { name: "3" });
    expect(button).toHaveAttribute("aria-current", "page");
    await userEvent.click(button);
    expect(spy).toHaveBeenCalledOnce();
  });

  it("draws the current page in the outline style and the others ghost", () => {
    render(<Example />);
    expect(defaultClasses(screen.getByRole("link", { name: "5" }))).toEqual(
      expect.arrayContaining(["border", "border-input"]),
    );
    expect(screen.getByRole("link", { name: "4" })).not.toHaveClass("border-input");
  });

  it("merges className last and forwards ref", () => {
    const navRef = createRef<HTMLElement>();
    const linkRef = createRef<HTMLElement>();
    render(
      <Pagination ref={navRef} className="w-1/2">
        <PaginationList>
          <PaginationItem>
            <PaginationLink ref={linkRef} href="?page=1" className="h-12">
              1
            </PaginationLink>
          </PaginationItem>
        </PaginationList>
      </Pagination>,
    );
    expect(navRef.current?.tagName).toBe("NAV");
    expect(navRef.current).toHaveClass("w-1/2");
    expect(navRef.current).not.toHaveClass("w-full");
    expect(linkRef.current?.tagName).toBe("A");
    expect(linkRef.current).toHaveClass("h-12");
    expect(linkRef.current).not.toHaveClass("h-9");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example />);
    expect(
      [...container.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual([
      "pagination",
      "pagination-list",
      "pagination-item",
      "pagination-previous",
      "pagination-previous-icon",
      "pagination-previous-label",
      "pagination-item",
      "pagination-link",
      "pagination-item",
      "pagination-ellipsis",
      "pagination-ellipsis-label",
      "pagination-item",
      "pagination-link",
      "pagination-item",
      "pagination-link",
      "pagination-item",
      "pagination-link",
      "pagination-item",
      "pagination-ellipsis",
      "pagination-ellipsis-label",
      "pagination-item",
      "pagination-link",
      "pagination-item",
      "pagination-next",
      "pagination-next-label",
      "pagination-next-icon",
    ]);
  });

  it("server-renders without touching window", () => {
    expect(renderToString(<Example />)).toContain("Next");
  });

  it("has no axe violations", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
  });
});
