import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type AnchorHTMLAttributes, createElement, createRef, forwardRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Link } from "./link.js";

const link = () => screen.getByRole("link");
const mark = () => link().querySelector("[data-slot=link-mark]");

afterEach(() => vi.restoreAllMocks());

/** A router's link: it follows the address by itself, and takes it as `to`. */
const RouterLink = forwardRef<
  HTMLAnchorElement,
  AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; go: (to: string) => void }
>(function RouterLink({ to, go, onClick, ...props }, ref) {
  return (
    <a
      ref={ref}
      href={to}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        go(to);
      }}
      {...props}
    />
  );
});

/** A framework's link, which takes the address as href. */
const FrameworkLink = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(
  function FrameworkLink({ href = "", ...props }, ref) {
    return <a ref={ref} href={href} data-framework="" {...props} />;
  },
);

describe("Link", () => {
  it("is an ordinary link, with the caller's classes last", () => {
    const ref = createRef<HTMLElement>();
    render(
      <Link ref={ref} href="/terms" className="text-red-600" id="terms">
        terms
      </Link>,
    );
    expect(link()).toBe(ref.current);
    expect(link()).toHaveAttribute("href", "/terms");
    expect(link()).toHaveAttribute("id", "terms");
    expect(link()).toHaveAttribute("data-slot", "link");
    expect(link()).toHaveClass("underline", "text-red-600");
    expect(link()).not.toHaveClass("text-primary");
    expect(link()).not.toHaveAttribute("target");
    expect(link()).toHaveTextContent(/^terms$/);
  });

  it("takes the colour around it when it is plain, unless it is given one", () => {
    const { rerender } = render(
      <Link href="/a" variant="plain">
        A
      </Link>,
    );
    expect(link().className).not.toMatch(/(^| )text-/);
    rerender(
      <Link href="/a" variant="plain" tone="muted">
        A
      </Link>,
    );
    expect(link()).toHaveClass("text-muted-foreground");
  });

  it("opens a new tab safely, and says so to screen readers and to the eye", () => {
    render(
      <Link href="https://example.com" newTab rel="nofollow">
        Guide
      </Link>,
    );
    expect(link()).toHaveAttribute("target", "_blank");
    expect(link()).toHaveAttribute("rel", "noopener nofollow");
    expect(link()).toHaveAccessibleName(/^Guide\s*\(opens in a new tab\)$/);
    expect(mark()).toHaveAttribute("aria-hidden", "true");
  });

  it("does the same for a target of _blank, and leaves other targets alone", () => {
    const { rerender } = render(
      <Link href="/a" target="_blank" newTabLabel="neuer Tab">
        A
      </Link>,
    );
    expect(link()).toHaveAttribute("rel", "noopener");
    expect(link()).toHaveAccessibleName(/^A\s*\(neuer Tab\)$/);
    rerender(
      <Link href="/a" target="preview">
        A
      </Link>,
    );
    expect(link()).toHaveAttribute("target", "preview");
    expect(link()).not.toHaveAttribute("rel");
    expect(link()).toHaveAccessibleName("A");
  });

  it("adds the words about the new tab to an aria-label too", () => {
    render(
      <Link href="/a" newTab aria-label="The full guide">
        Guide
      </Link>,
    );
    expect(link()).toHaveAccessibleName("The full guide (opens in a new tab)");
  });

  it("marks a link to another site when it is asked to", () => {
    const { rerender } = render(
      <Link href="https://example.com" external>
        Example
      </Link>,
    );
    expect(mark()?.querySelector("svg")).toBeInTheDocument();
    expect(link()).toHaveAccessibleName("Example");
    expect(link()).not.toHaveAttribute("target");
    rerender(<Link href="https://example.com">Example</Link>);
    expect(mark()).toBeNull();
    rerender(
      <Link href="https://example.com" external icon={null}>
        Example
      </Link>,
    );
    expect(mark()).toBeNull();
    rerender(
      <Link href="/file.pdf" icon={<svg data-testid="own" />}>
        File
      </Link>,
    );
    expect(mark()).toContainElement(screen.getByTestId("own"));
  });

  it("tells by the host whether a link leads outside", () => {
    const { rerender } = render(<Link external="auto">A</Link>);
    const ownHosts = ["Acme.test", "acme.test:8080"];
    for (const [href, outside] of [
      ["https://example.com/a", true],
      ["//example.com", true],
      ["https://acme.test/a", false],
      ["http://ACME.test:8080/a", false],
      ["https://docs.acme.test", true],
      ["https://acme.test.example.com", true],
      ["/a", false],
      ["a?next=https://example.com", false],
      ["mailto:a@example.com", false],
      ["https://", false],
    ] as const) {
      rerender(
        <Link href={href} external="auto" ownHosts={ownHosts}>
          A
        </Link>,
      );
      expect(mark() !== null, href).toBe(outside);
    }
  });

  it("draws the same on a server as in the browser, whatever the page's host is", () => {
    const own = (
      <Link href={`${window.location.origin}/a`} external="auto">
        A
      </Link>
    );
    const { container } = render(own);
    expect(mark()).not.toBeNull();
    const server = document.createElement("div");
    server.innerHTML = renderToStaticMarkup(own);
    expect(server.innerHTML).toBe(container.innerHTML);
  });

  it("is no link to follow without an address: no focus, no press, and marked as disabled", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const onClick = vi.fn();
    // null is what a page's data has where there is no address.
    render(
      <Link href={null as unknown as undefined} external newTab onClick={onClick}>
        Here
      </Link>,
    );
    await userEvent.click(link());
    expect(onClick).not.toHaveBeenCalled();
    expect(link()).toHaveAttribute("aria-disabled", "true");
    expect(link()).not.toHaveAttribute("href");
    expect(link()).not.toHaveAttribute("target");
    expect(link()).toHaveTextContent(/^Here$/);
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  it("drops an address that would run a script", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { rerender } = render(<Link>A</Link>);
    for (const href of [
      "javascript:alert(1)",
      " JavaScript:alert(1)",
      "java\nscript:alert(1)",
      "\u0001javascript:alert(1)",
    ]) {
      rerender(
        <Link href={href} render={<RouterLink to="/x" go={() => {}} />}>
          A
        </Link>,
      );
      expect(link(), JSON.stringify(href)).not.toHaveAttribute("href");
      expect(link()).toHaveAttribute("aria-disabled", "true");
    }
    rerender(<Link href="/javascript:notes">A</Link>);
    expect(link()).toHaveAttribute("href", "/javascript:notes");
  });

  it("drops such an address of a router's link too, and keeps the words", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const script = "javascript:alert(1)";
    const { rerender } = render(<Link>Notes</Link>);
    for (const [name, element] of Object.entries({
      "a plain link's": createElement("a", { href: script }),
      "a plain link's, with the words": <a href={script}>Notes</a>,
      "a framework's": <FrameworkLink href={`\n${script}`} />,
      "a framework's, as a URL": <FrameworkLink href={new URL(script) as unknown as string} />,
      "a router's": <RouterLink to={script} go={() => {}} />,
    })) {
      for (const href of [undefined, "/notes"]) {
        const words = name.endsWith("words") ? undefined : "Notes";
        rerender(
          <Link href={href} render={element}>
            {words}
          </Link>,
        );
        expect(link(), name).not.toHaveAttribute("href");
        expect(link(), name).toHaveAttribute("aria-disabled", "true");
        expect(link(), name).toHaveTextContent(/^Notes$/);
      }
    }
  });

  it("renders a router's link, and keeps its click and its address", async () => {
    const go = vi.fn();
    const onClick = vi.fn();
    render(
      <Link render={<RouterLink to="/settings" go={go} />} onClick={onClick}>
        Settings
      </Link>,
    );
    expect(link()).toHaveAttribute("href", "/settings");
    expect(link()).toHaveClass("underline");
    expect(link()).not.toHaveAttribute("aria-disabled");
    await userEvent.click(link());
    expect(go).toHaveBeenCalledWith("/settings");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("passes its own address on to a router's link, or takes that one's", () => {
    const { rerender } = render(
      <Link href="https://example.com" external="auto" render={<FrameworkLink />}>
        A
      </Link>,
    );
    expect(link()).toHaveAttribute("href", "https://example.com");
    expect(link()).toHaveAttribute("data-framework");
    rerender(
      <Link external="auto" render={<a href="https://example.com" />}>
        A
      </Link>,
    );
    expect(link()).toHaveAttribute("href", "https://example.com");
    expect(mark()).not.toBeNull();
  });

  it("takes the name of a picture inside", async () => {
    const { container } = render(
      <Link href="/" variant="plain">
        <img src="/logo.png" alt="Home" />
      </Link>,
    );
    expect(link()).toHaveAccessibleName("Home");
    await expectNoA11yViolations(container);
  });

  it("has no accessibility violations", async () => {
    const { container } = render(
      <p>
        Read the <Link href="/terms">terms</Link>, the{" "}
        <Link href="https://example.com" newTab>
          guide
        </Link>{" "}
        and <Link>the page to come</Link>.
      </p>,
    );
    await expectNoA11yViolations(container);
  });

  it("says once that # is no address", async () => {
    // A module of its own, as it is said once for each page.
    vi.resetModules();
    const { Link } = await import("./link.js");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Link href="/a#b">A</Link>);
    expect(warn).not.toHaveBeenCalled();
    render(
      <>
        <Link href="#">A</Link>
        <Link onClick={() => {}}>B</Link>
      </>,
    );
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('Button with variant="link"');
  });
});
