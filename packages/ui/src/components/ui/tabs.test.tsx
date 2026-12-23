import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  Tabs,
  TabsContent,
  TabsList,
  type TabsListProps,
  type TabsProps,
  TabsTrigger,
} from "./tabs.js";

function Example({
  list,
  keepMounted,
  ...props
}: Partial<TabsProps> & { list?: Partial<TabsListProps>; keepMounted?: boolean }) {
  return (
    <Tabs defaultValue="account" {...props}>
      <TabsList aria-label="Settings" {...list}>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="billing">Billing</TabsTrigger>
      </TabsList>
      <TabsContent value="account" keepMounted={keepMounted}>
        Account panel
      </TabsContent>
      <TabsContent value="password" keepMounted={keepMounted}>
        Password panel
      </TabsContent>
      <TabsContent value="billing" keepMounted={keepMounted}>
        Billing panel
      </TabsContent>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("shows the default tab's panel and leaves the others out", () => {
    render(<Example defaultValue="password" />);
    expect(screen.getByRole("tab", { name: "Password" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Password" })).toHaveTextContent("Password panel");
    expect(screen.queryByRole("tabpanel", { name: "Account" })).not.toBeInTheDocument();
  });

  it("shows each tab's panel as the arrow keys reach it", async () => {
    render(<Example />);
    await userEvent.click(screen.getByRole("tab", { name: "Account" }));
    await userEvent.keyboard("{ArrowRight}");
    const password = screen.getByRole("tab", { name: "Password" });
    expect(password).toHaveFocus();
    expect(password).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "Password" })).toBeVisible();
    await userEvent.keyboard("{End}");
    const billing = screen.getByRole("tab", { name: "Billing" });
    expect(billing).toHaveFocus();
    expect(billing).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Home}");
    const account = screen.getByRole("tab", { name: "Account" });
    expect(account).toHaveFocus();
    expect(account).toHaveAttribute("aria-selected", "true");
  });

  it("waits for Enter or Space with activateOnFocus={false}", async () => {
    render(<Example list={{ activateOnFocus: false }} />);
    await userEvent.click(screen.getByRole("tab", { name: "Account" }));
    await userEvent.keyboard("{ArrowRight}");
    const password = screen.getByRole("tab", { name: "Password" });
    expect(password).toHaveFocus();
    expect(screen.getByRole("tab", { name: "Account" })).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    expect(password).toHaveAttribute("aria-selected", "true");
  });

  it("works controlled", async () => {
    const onValueChange = vi.fn();
    render(<Example defaultValue={undefined} value="account" onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole("tab", { name: "Password" }));
    expect(onValueChange.mock.calls[0]?.[0]).toBe("password");
    expect(screen.getByRole("tab", { name: "Account" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps every panel in the page with keepMounted", () => {
    render(<Example keepMounted />);
    const panels = screen.getAllByRole("tabpanel", { hidden: true });
    expect(panels).toHaveLength(3);
    expect(panels.filter((panel) => panel.hasAttribute("hidden"))).toHaveLength(2);
  });

  it("moves with Arrow Down when vertical", async () => {
    render(<Example orientation="vertical" />);
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical");
    await userEvent.click(screen.getByRole("tab", { name: "Account" }));
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("tab", { name: "Password" })).toHaveAttribute("aria-selected", "true");
  });

  it("keeps a vertical list from stretching, unless the caller asks", () => {
    const { rerender } = render(<Example orientation="vertical" />);
    const list = screen.getByRole("tablist");
    expect(list).toHaveClass("self-start");
    rerender(<Example orientation="vertical" list={{ className: "self-stretch" }} />);
    expect(list).toHaveClass("self-stretch");
    expect(list).not.toHaveClass("self-start");
    // Horizontal, the list goes where the caller's items-center on Tabs puts it.
    rerender(<Example />);
    expect(list).not.toHaveClass("self-start");
  });

  it("keeps a scrolled tab as far from the list's edge as its padding", () => {
    render(
      <Tabs defaultValue="a">
        <TabsList aria-label="Sections">
          <TabsTrigger value="a">A</TabsTrigger>
        </TabsList>
      </Tabs>,
    );
    const list = screen.getByRole("tablist");
    expect(list).toHaveClass("p-1");
    expect(list).toHaveClass("scroll-px-1");
  });

  it("merges className last and forwards ref", () => {
    const rootRef = createRef<HTMLDivElement>();
    const triggerRef = createRef<HTMLButtonElement>();
    render(
      <Tabs ref={rootRef} defaultValue="a" className="gap-8">
        <TabsList aria-label="L">
          <TabsTrigger ref={triggerRef} value="a" className="px-8">
            A
          </TabsTrigger>
        </TabsList>
        <TabsContent value="a" className="p-8">
          Panel
        </TabsContent>
      </Tabs>,
    );
    expect(rootRef.current).toBeInstanceOf(HTMLDivElement);
    expect(rootRef.current).toHaveClass("gap-8");
    expect(rootRef.current).not.toHaveClass("gap-3");
    expect(triggerRef.current).toBeInstanceOf(HTMLButtonElement);
    expect(triggerRef.current).toHaveClass("px-8");
    expect(triggerRef.current).not.toHaveClass("px-3.5");
    expect(screen.getByRole("tabpanel")).toHaveClass(holdHiddenInputs, "p-8");
  });

  it("puts data-slot on every part", () => {
    const { container } = render(<Example defaultValue="account" />);
    expect(
      [...container.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual([
      "tabs",
      "tabs-list",
      "tabs-trigger",
      "tabs-trigger",
      "tabs-trigger",
      "tabs-content",
    ]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Example defaultValue="password" />);
    expect(html).toContain("Password panel");
    expect(html).not.toContain("Account panel");
    const password = /<button[^>]*>Password<\/button>/.exec(html)?.[0] ?? "";
    expect(password).toContain('aria-selected="true"');
  });

  it("has no axe violations", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
  });
});
