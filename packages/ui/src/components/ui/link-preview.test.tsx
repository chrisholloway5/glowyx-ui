import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef, forwardRef, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { LinkPreview, LinkPreviewSkeleton } from "./link-preview.js";

const page = {
  href: "https://www.harbour.example/tides?utm_source=mail",
  title: "Tide tables for March",
  description: "High and low water for every day of the month.",
  site: "Harbour Office",
};
const slot = (name: string) => document.querySelector(`[data-slot=link-preview-${name}]`);
const root = () => document.querySelector<HTMLElement>("[data-slot=link-preview]");

/** Stands in for the link of a router. */
const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<"a">>(
  function RouterLink(props, ref) {
    return <a ref={ref} data-router="" {...props} />;
  },
);

describe("LinkPreview", () => {
  it("is one link, named by its title and the real address of its site", () => {
    render(<LinkPreview {...page} />);
    const link = screen.getByRole("link", { name: "Tide tables for March, harbour.example" });
    expect(screen.getAllByRole("link")).toEqual([link]);
    // What follows the question mark is left in the link, and isn't shown.
    expect(link).toHaveAttribute("href", page.href);
    expect(root()).not.toHaveTextContent("utm_source");
    expect(root()).toHaveTextContent("High and low water");
  });

  it("shows the real address beside whatever the site calls itself", () => {
    const { rerender } = render(
      <LinkPreview {...page} href="https://evil.example/x" site="Your Bank" />,
    );
    expect(slot("domain")).toHaveTextContent("evil.example");
    expect(slot("site-name")).toHaveTextContent("Your Bank");
    rerender(<LinkPreview href={"https://h\u0430rbour.example/"} title="harbour.example" />);
    expect(slot("domain")).toHaveTextContent("xn--hrbour-3nf.example");
    rerender(<LinkPreview layout="inline" href="https://evil.example/x" title="Your Bank" />);
    expect(screen.getByRole("link")).toHaveAccessibleName("Your Bank evil.example");
  });

  it("reads an address from left to right in every form, wherever it stands", () => {
    // In a page from right to left this one would else read "bank.example/\u05d0/com.163".
    const href = "https://163.com/%D7%90/bank.example";
    const { rerender } = render(<LinkPreview href={href} />);
    const directions = (text: string) =>
      screen.getAllByText(text).map((el) => el.closest("[dir]")?.getAttribute("dir"));
    expect(directions("163.com")).toEqual(["ltr"]);
    expect(directions("163.com/\u05d0/bank.example")).toEqual(["ltr"]);
    rerender(<LinkPreview href={href} status="error" />);
    expect(directions("163.com/\u05d0/bank.example")).toEqual(["ltr"]);
    rerender(<LinkPreview href={href} title="News" layout="inline" />);
    expect(directions("163.com")).toEqual(["ltr"]);
    // A title has the direction of its own words.
    expect(directions("News")).toEqual([undefined]);
  });

  it("has the address for a title where there is none", () => {
    const { rerender } = render(<LinkPreview href={page.href} title="  " />);
    expect(screen.getByRole("link", { name: "harbour.example/tides" })).toBeInTheDocument();
    rerender(<LinkPreview href="mailto:tides@harbour.example" title="Write to us" />);
    expect(screen.getByRole("link")).toHaveAccessibleName("Write to us, tides@harbour.example");
  });

  it("names a page of your own site by its title alone, and shows no empty line for the site", () => {
    render(<LinkPreview href="/orders/1042" title="Order 1042" />);
    expect(screen.getByRole("link", { name: "Order 1042" })).toHaveAttribute(
      "href",
      "/orders/1042",
    );
    expect(slot("site")).toBeNull();
  });

  it.each([
    "javascript:alert(1)",
    " java\nscript:alert(1)",
    "data:text/html,<b>x</b>",
    "https://bank.example@evil.example/",
  ])("makes no link of %j in any form", (href) => {
    const { rerender } = render(<LinkPreview {...page} href={href} />);
    const forms: ReactNode[] = [
      <LinkPreview key="card" {...page} href={href} layout="card" />,
      <LinkPreview key="inline" {...page} href={href} layout="inline" />,
      <LinkPreview key="error" {...page} href={href} status="error" />,
      <LinkPreview key="own" {...page} href={href} linkRender={<RouterLink />} />,
    ];
    expect(screen.queryByRole("link")).toBeNull();
    for (const form of forms) {
      rerender(form);
      expect(screen.queryByRole("link")).toBeNull();
      expect(document.querySelector("a")).toBeNull();
    }
    expect(root()).toHaveTextContent("Tide tables for March");
  });

  it("closes up when its picture can't be loaded, and tries a new one", () => {
    const { rerender } = render(<LinkPreview {...page} image="/a.jpg" />);
    const picture = document.querySelector("img") as HTMLImageElement;
    expect(picture).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(picture).toHaveAttribute("alt", "");
    fireEvent.error(picture);
    expect(slot("picture")).toBeNull();
    rerender(<LinkPreview {...page} image="/b.jpg" imageAlt="The quay" />);
    expect(screen.getByRole("img", { name: "The quay" })).toHaveAttribute("src", "/b.jpg");
    rerender(<LinkPreview {...page} image="javascript:alert(1)" />);
    expect(slot("picture")).toBeNull();
    rerender(<LinkPreview {...page} image={<svg data-testid="own" />} />);
    expect(slot("picture")).toContainElement(screen.getByTestId("own"));
  });

  it("shows the first letter of the address when the icon can't be loaded", () => {
    render(<LinkPreview {...page} icon="https://harbour.example/icon.png" />);
    const icon = slot("icon")?.querySelector("img") as HTMLImageElement;
    expect(icon).toHaveAttribute("referrerpolicy", "no-referrer");
    fireEvent.error(icon);
    expect(slot("icon")).toHaveTextContent("h");
    expect(slot("icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the plain address after an error, which is still a link", () => {
    const { rerender } = render(<LinkPreview {...page} status="error" />);
    const link = screen.getByRole("link", { name: "harbour.example/tides" });
    expect(link).toHaveAttribute("href", page.href);
    expect(root()).toHaveTextContent(/^harbour\.example\/tides$/);
    rerender(<LinkPreview {...page} status="error" layout="inline" />);
    expect(screen.getByRole("link", { name: "harbour.example/tides" })).toBeInTheDocument();
  });

  it("has nothing to follow or to read while it loads, but can be removed", async () => {
    const onRemove = vi.fn();
    render(<LinkPreview href={page.href} status="loading" onRemove={onRemove} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(root()).toHaveTextContent("");
    await userEvent.click(
      screen.getByRole("button", { name: "Remove preview of harbour.example/tides" }),
    );
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("has the button to remove it beside the link, and not in it", async () => {
    const onRemove = vi.fn();
    const { rerender } = render(<LinkPreview {...page} onRemove={onRemove} />);
    const button = screen.getByRole("button", { name: "Remove preview of Tide tables for March" });
    expect(button.closest("a")).toBeNull();
    expect(screen.getByRole("link").querySelector("button,a,input")).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole("link")).toHaveFocus();
    await userEvent.tab();
    expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onRemove).toHaveBeenCalledTimes(1);
    rerender(<LinkPreview {...page} layout="inline" onRemove={onRemove} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("opens a new tab when asked, and says so", () => {
    const { rerender } = render(<LinkPreview {...page} newTab />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link).toHaveAccessibleName(
      "Tide tables for March, harbour.example (opens in a new tab)",
    );
    rerender(
      <LinkPreview
        {...page}
        newTab
        labels={{ newTab: "öffnet einen neuen Tab", remove: (title) => `${title} entfernen` }}
        onRemove={() => {}}
      />,
    );
    expect(screen.getByRole("link")).toHaveAccessibleName(/öffnet einen neuen Tab/);
    expect(screen.getByRole("button", { name: `${page.title} entfernen` })).toBeInTheDocument();
  });

  it("goes through your router's link", () => {
    render(<LinkPreview href="/orders/1042" title="Order 1042" linkRender={<RouterLink />} />);
    expect(screen.getByRole("link", { name: "Order 1042" })).toHaveAttribute("data-router");
    expect(screen.getByRole("link")).toHaveAttribute("href", "/orders/1042");
  });

  it("leaves the text out for no lines, and takes no number that isn't one", () => {
    const { rerender } = render(<LinkPreview {...page} lines={0} />);
    expect(slot("description")).toBeNull();
    rerender(<LinkPreview {...page} lines={Number.NaN} />);
    expect(slot("description")).toBeNull();
    rerender(<LinkPreview {...page} lines={-3} />);
    expect(slot("description")).toBeNull();
    rerender(<LinkPreview {...page} lines={8} />);
    expect(slot("description")).not.toBeNull();
    expect(slot("lines")).toHaveStyle({ "--glowyx-text-lines": "9" });
  });

  it("is a span in a sentence, and passes the rest on", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <p>
        See <LinkPreview ref={ref} {...page} layout="inline" id="one" className="mine" />.
      </p>,
    );
    expect(ref.current).toBe(root());
    expect(ref.current?.tagName).toBe("SPAN");
    expect(ref.current).toHaveAttribute("id", "one");
    expect(ref.current).toHaveClass("mine");
    rerender(<LinkPreview {...page} render={<li />} />);
    expect(root()?.tagName).toBe("LI");
  });
});

describe("LinkPreviewSkeleton", () => {
  it("is hidden from screen readers, in each layout", () => {
    const { rerender } = render(<LinkPreviewSkeleton />);
    const skeleton = document.querySelector("[data-slot=link-preview-skeleton]");
    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(slot("picture")).not.toBeNull();
    expect(document.querySelectorAll("[data-slot=link-preview-line]")).toHaveLength(4);
    rerender(<LinkPreviewSkeleton layout="card" image={false} lines={1} />);
    expect(slot("picture")).toBeNull();
    expect(document.querySelectorAll("[data-slot=link-preview-line]")).toHaveLength(3);
    rerender(<LinkPreviewSkeleton layout="inline" />);
    expect(document.querySelector("[data-slot=link-preview-skeleton]")?.tagName).toBe("SPAN");
    expect(document.querySelector("div [data-slot] div")).toBeNull();
  });
});
