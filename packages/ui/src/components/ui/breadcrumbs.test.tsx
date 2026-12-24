import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import {
  Breadcrumbs,
  BreadcrumbsEllipsis,
  BreadcrumbsItem,
  BreadcrumbsLink,
  BreadcrumbsList,
  BreadcrumbsPage,
  type BreadcrumbsProps,
  BreadcrumbsSeparator,
} from "./breadcrumbs.js";

function Example(props: Partial<BreadcrumbsProps>) {
  return (
    <Breadcrumbs {...props}>
      <BreadcrumbsList>
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/">Home</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator />
        <BreadcrumbsItem>
          <BreadcrumbsLink href="/components/">Components</BreadcrumbsLink>
        </BreadcrumbsItem>
        <BreadcrumbsSeparator />
        <BreadcrumbsItem>
          <BreadcrumbsPage>Breadcrumbs</BreadcrumbsPage>
        </BreadcrumbsItem>
      </BreadcrumbsList>
    </Breadcrumbs>
  );
}

describe("Breadcrumbs", () => {
  it("is a navigation landmark named Breadcrumbs, with the current page marked", () => {
    const { rerender } = render(<Example />);
    expect(screen.getByRole("navigation", { name: "Breadcrumbs" })).toBeInTheDocument();
    rerender(<Example label="Fil d'Ariane" />);
    expect(screen.getByRole("navigation", { name: "Fil d'Ariane" })).toBeInTheDocument();
    expect(screen.getByRole("list").tagName).toBe("OL");
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "Components" })).toHaveAttribute(
      "href",
      "/components/",
    );
    const page = screen.getByText("Breadcrumbs");
    expect(page).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("link", { name: "Breadcrumbs" })).toBeNull();
  });

  it("hides its separators from screen readers", () => {
    const { container, rerender } = render(<Example />);
    const separators = container.querySelectorAll("[data-slot=breadcrumbs-separator]");
    expect(separators).toHaveLength(2);
    for (const separator of separators) {
      expect(separator).toHaveAttribute("aria-hidden", "true");
      expect(separator).toHaveAttribute("role", "presentation");
      expect(separator.querySelector("svg")).toHaveClass("lucide-chevron-right");
      // In right-to-left text it points on to the next item too.
      expect(separator).toHaveClass("rtl:[&>svg]:rotate-180");
    }
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    rerender(
      <Breadcrumbs>
        <BreadcrumbsList>
          <BreadcrumbsSeparator>/</BreadcrumbsSeparator>
        </BreadcrumbsList>
      </Breadcrumbs>,
    );
    const slash = container.querySelector("[data-slot=breadcrumbs-separator]");
    expect(slash).toHaveTextContent("/");
    expect(slash?.querySelector("svg")).toBeNull();
  });

  it("names the ellipsis for screen readers", () => {
    const { container, rerender } = render(<BreadcrumbsEllipsis />);
    const name = screen.getByText("More pages");
    expect(name).toHaveClass("sr-only");
    expect(name).toHaveAttribute("data-slot", "breadcrumbs-ellipsis-label");
    expect(container.querySelector("[data-slot=breadcrumbs-ellipsis]")).toHaveClass("relative");
    const icon = container.querySelector("svg");
    expect(icon).toHaveClass("lucide-ellipsis");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    rerender(<BreadcrumbsEllipsis label="Plus de pages" />);
    expect(screen.getByText("Plus de pages")).toHaveClass("sr-only");
  });

  it("takes no children in the ellipsis, where label is the way in", () => {
    // @ts-expect-error label names it
    render(<BreadcrumbsEllipsis>Mehr</BreadcrumbsEllipsis>);
    expect(screen.getByText("More pages")).toBeInTheDocument();
    expect(screen.queryByText("Mehr")).toBeNull();
  });

  it("lets a long word shrink inside its item", () => {
    render(<Example />);
    expect(screen.getByRole("link", { name: "Home" })).toHaveClass("min-w-0");
    expect(screen.getByText("Breadcrumbs")).toHaveClass("min-w-0");
    expect(screen.getByRole("list")).toHaveClass("flex-wrap");
  });

  it("shows the pointer on a link, and on one rendered as a button", () => {
    render(
      <Breadcrumbs>
        <BreadcrumbsList>
          <BreadcrumbsItem>
            <BreadcrumbsLink href="/">Home</BreadcrumbsLink>
          </BreadcrumbsItem>
          <BreadcrumbsItem>
            <BreadcrumbsLink render={<button type="button" />}>More</BreadcrumbsLink>
          </BreadcrumbsItem>
        </BreadcrumbsList>
      </Breadcrumbs>,
    );
    expect(defaultClasses(screen.getByRole("link", { name: "Home" }))).toEqual(
      expect.arrayContaining(["cursor-pointer"]),
    );
    expect(defaultClasses(screen.getByRole("button", { name: "More" }))).toEqual(
      expect.arrayContaining(["cursor-pointer"]),
    );
  });

  it("merges className last and forwards ref", () => {
    const navRef = createRef<HTMLElement>();
    const linkRef = createRef<HTMLElement>();
    render(
      <Breadcrumbs ref={navRef} className="w-full">
        <BreadcrumbsList>
          <BreadcrumbsItem>
            <BreadcrumbsLink ref={linkRef} href="/" className="focus-visible:outline-solid">
              Home
            </BreadcrumbsLink>
          </BreadcrumbsItem>
        </BreadcrumbsList>
      </Breadcrumbs>,
    );
    expect(navRef.current).toBeInstanceOf(HTMLElement);
    expect(navRef.current?.tagName).toBe("NAV");
    expect(navRef.current).toHaveClass("w-full");
    expect(linkRef.current?.tagName).toBe("A");
    expect(linkRef.current).toHaveClass("focus-visible:outline-solid");
    expect(linkRef.current).not.toHaveClass("focus-visible:outline-hidden");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example />);
    expect(
      [...container.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual([
      "breadcrumbs",
      "breadcrumbs-list",
      "breadcrumbs-item",
      "breadcrumbs-link",
      "breadcrumbs-separator",
      "breadcrumbs-item",
      "breadcrumbs-link",
      "breadcrumbs-separator",
      "breadcrumbs-item",
      "breadcrumbs-page",
    ]);
  });

  it("server-renders without touching window", () => {
    expect(renderToString(<Example />)).toContain("Components");
  });

  it("has no axe violations", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
  });
});
