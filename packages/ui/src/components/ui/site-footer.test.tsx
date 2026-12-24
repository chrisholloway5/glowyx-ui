import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SiteFooter,
  SiteFooterBar,
  SiteFooterBrand,
  SiteFooterGroup,
  SiteFooterLink,
  SiteFooterMain,
  type SiteFooterMainProps,
  type SiteFooterProps,
  SiteFooterSocial,
} from "./site-footer.js";

const footer = (main: SiteFooterMainProps = {}, props: SiteFooterProps = {}) => (
  <SiteFooter {...props}>
    <SiteFooterMain
      brand={
        <SiteFooterBrand>
          Tidepool
          <SiteFooterSocial href="/feed" label="News as a feed">
            <svg />
          </SiteFooterSocial>
        </SiteFooterBrand>
      }
      {...main}
    >
      <SiteFooterGroup heading="Product">
        <SiteFooterLink href="/prices">Prices</SiteFooterLink>
        <SiteFooterLink href="/new">News</SiteFooterLink>
      </SiteFooterGroup>
      <SiteFooterGroup heading="Company">
        <SiteFooterLink href="/jobs" badge="Hiring">
          Jobs
        </SiteFooterLink>
      </SiteFooterGroup>
    </SiteFooterMain>
    <SiteFooterBar>
      <p>© 2026 Tidepool</p>
      <SiteFooterLink href="/privacy">Privacy</SiteFooterLink>
    </SiteFooterBar>
  </SiteFooter>
);

describe("SiteFooter", () => {
  it("is one contentinfo with one nav, and lists named by their headings", async () => {
    const { container } = render(footer());
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    const nav = screen.getByRole("navigation", { name: "Footer" });
    expect(screen.getAllByRole("navigation")).toEqual([nav]);
    const list = within(nav).getByRole("list", { name: "Product" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    await expectNoA11yViolations(container);
  });

  it("keeps the brand and the last row out of the nav", () => {
    render(footer());
    const nav = screen.getByRole("navigation");
    expect(nav).not.toContainElement(screen.getByRole("link", { name: "News as a feed" }));
    const privacy = screen.getByRole("link", { name: "Privacy" });
    expect(nav).not.toContainElement(privacy);
    // Not in a list, so no item of one.
    expect(privacy.closest("li")).toBeNull();
  });

  it("marks the link to the current page, and only to exactly that one", () => {
    const { rerender } = render(footer({}, { path: "/prices/" }));
    expect(screen.getAllByRole("link", { current: "page" })).toEqual([
      screen.getByRole("link", { name: "Prices" }),
    ]);
    rerender(footer({}, { path: "/prices/teams" }));
    expect(screen.queryByRole("link", { current: "page" })).toBeNull();
  });

  it("reads the badge after the link", () => {
    render(footer());
    expect(screen.getByRole("link", { name: "Jobs Hiring" })).toBeInTheDocument();
  });

  it("has every link open in the server's HTML, also with groups that fold", () => {
    const html = renderToString(footer({ phone: "fold" }));
    for (const href of ["/prices", "/new", "/jobs"]) expect(html).toContain(`href="${href}"`);
    expect(html).toContain('aria-expanded="true"');
    expect(html).not.toContain("max-sm:not-print:hidden");
  });

  it("folds after that, and opens one group at a press", async () => {
    render(footer({ phone: "fold", headingLevel: 3 }));
    const button = screen.getByRole("button", { name: "Product" });
    const links = document.getElementById(button.getAttribute("aria-controls") ?? "");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(links).toHaveClass("max-sm:not-print:hidden");
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(links).not.toHaveClass("max-sm:not-print:hidden");
    expect(screen.getByRole("button", { name: "Company" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("has no buttons when the groups stay open", () => {
    render(footer());
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("takes className, ref and the props of Link", () => {
    const ref = createRef<HTMLElement>();
    render(
      <SiteFooter ref={ref} className="mt-8" variant="muted">
        <SiteFooterBar>
          <SiteFooterLink href="https://example.org" external className="font-bold">
            Elsewhere
          </SiteFooterLink>
        </SiteFooterBar>
      </SiteFooter>,
    );
    expect(ref.current).toHaveClass("mt-8", "bg-muted");
    const link = screen.getByRole("link", { name: /Elsewhere/ });
    expect(link).toHaveClass("font-bold");
    expect(link.querySelector("svg")).not.toBeNull();
  });
});
