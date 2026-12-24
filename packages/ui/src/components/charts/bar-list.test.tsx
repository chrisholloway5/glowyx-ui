import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BarList, type BarListProps } from "./bar-list.js";

const pages = [
  { name: "Pricing", value: 1200, before: 1000 },
  { name: "Home", value: 4000, before: 5000 },
  { name: "Docs", value: 1200, before: 1200 },
  { name: "Careers", value: 0, before: 10 },
  { name: "Refunds", value: -30, before: 0 },
  { name: "Labs", value: null },
];
const list = (props: Partial<BarListProps> = {}) => (
  <BarList data={pages} label="Top pages" locale="en-US" animate="none" {...props} />
);
/** Stands for the link of a router. */
const RouterLink = ({ to, ...props }: { to: string } & ComponentProps<"a">) => (
  <a data-router="" {...props} href={to} />
);
const slots = (name: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-slot="bar-list-${name}"]`));
const names = () => slots("label").map((name) => name.textContent);
const widths = () => slots("bar").map((bar) => bar.style.width);

describe("BarList", () => {
  it("ranks the rows, keeps equal ones in order, and those without a value last", () => {
    const { rerender } = render(list());
    expect(names()).toEqual(["Home", "Pricing", "Docs", "Careers", "Refunds", "Labs"]);
    rerender(list({ sort: "none" }));
    expect(names()).toEqual(pages.map(({ name }) => name));
  });

  it("fills the largest bar, or measures against the sum or a number", () => {
    const { rerender } = render(list());
    // None for zero, for less, and for none.
    expect(widths()).toEqual(["100%", "30%", "30%"]);
    rerender(list({ scale: "total" }));
    expect(widths()).toEqual(["62.5%", "18.75%", "18.75%"]);
    rerender(list({ scale: 2000 }));
    expect(widths()).toEqual(["100%", "60%", "60%"]);
  });

  it("is a list that reads name, value, share and change", () => {
    render(list({ share: true, compare: true }));
    expect(screen.getByRole("figure", { name: "Top pages" })).toBeInTheDocument();
    expect(screen.queryByRole("slider")).toBeNull();
    const rows = within(screen.getByRole("list")).getAllByRole("listitem");
    // Without what is there for the eye alone.
    const read = rows.map((row) => {
      const copy = row.cloneNode(true) as HTMLElement;
      for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
      return copy.textContent;
    });
    expect(read).toEqual([
      "Home, 4,000, 62%, down 20%",
      "Pricing, 1,200, 19%, up 20%",
      "Docs, 1,200, 19%, no change",
      "Careers, 0, 0%, down 100%",
      "Refunds, -30, 0%, New",
      "Labs, No data",
    ]);
  });

  it("writes a tiny share as less than one percent, and a small change with its tenth", () => {
    render(
      list({
        data: [
          { name: "Home", value: 9990, before: 9800 },
          { name: "Imprint", value: 1, before: 1 },
        ],
        share: true,
        compare: true,
      }),
    );
    expect(slots("share").map((share) => share.textContent)).toEqual([", 100%", ", <1%"]);
    expect(slots("change-figure")[0]).toHaveTextContent("+1.9%");
  });

  it("makes links of rows that lead somewhere, also with a router's own", () => {
    render(
      list({
        data: [
          { name: "Home", value: 2, href: "/" },
          { name: "Docs", value: 1, render: <RouterLink to="/docs" /> },
        ],
      }),
    );
    expect(screen.getByRole("link", { name: /Home/ })).toHaveAttribute("href", "/");
    const own = screen.getByRole("link", { name: /Docs/ });
    expect(own).toHaveAttribute("data-router");
    expect(own).toHaveAttribute("href", "/docs");
    expect(own).toHaveAttribute("data-slot", "bar-list-row");
  });

  it("picks a row and lets go of it, by itself or as it is told", async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(list({ onValueChange }));
    const home = () => screen.getByRole("button", { name: /Home/ });
    expect(home()).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(home());
    expect(home()).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(home());
    expect(onValueChange.mock.calls).toEqual([["Home"], [null]]);
    rerender(list({ onValueChange, value: "Docs" }));
    await userEvent.click(home());
    expect(home()).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /Docs/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("folds the rest away, keeps the focus on the button, and a picked row in sight", async () => {
    const { rerender } = render(list({ max: 2 }));
    const button = screen.getByRole("button", { name: "Show all 6" });
    expect(names()).toEqual(["Home", "Pricing"]);
    expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    expect(names()).toHaveLength(6);
    expect(button).toHaveFocus();
    expect(button).toHaveTextContent("Show fewer");
    await userEvent.click(button);
    rerender(list({ max: 2, value: "Labs" }));
    expect(names()).toEqual(["Home", "Pricing", "Labs"]);
    rerender(list({ max: 6 }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("glides rows to their new places, but not for people who want no motion", () => {
    const animate = vi.fn();
    const top = vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return Array.from(this.parentElement?.children ?? []).indexOf(this) * 40;
    });
    const before = HTMLElement.prototype.animate;
    HTMLElement.prototype.animate = animate;
    const data = [
      { name: "A", value: 2 },
      { name: "B", value: 1 },
    ];
    const next = [
      { name: "A", value: 2 },
      { name: "B", value: 3 },
    ];
    const { rerender } = render(list({ data, animate: "change" }));
    expect(animate).not.toHaveBeenCalled();
    rerender(list({ data: next, animate: "change" }));
    expect(animate.mock.calls.map(([frames]) => frames[0].translate)).toEqual([
      "0 40px",
      "0 -40px",
    ]);
    rerender(list({ data, animate: "none" }));
    expect(animate).toHaveBeenCalledTimes(2);
    HTMLElement.prototype.animate = before;
    top.mockRestore();
  });

  it("keeps two rows of one name apart", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      list({
        data: [
          { name: "Home", value: 3 },
          { name: "Home 1", value: 2 },
          { name: "Home", value: 1 },
        ],
      }),
    );
    expect(slots("value").map((value) => value.textContent)).toEqual([", 3", ", 2", ", 1"]);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it("is whole in the server's page, and says when there is nothing", () => {
    expect(renderToString(list())).toContain("width:100%");
    const { rerender } = render(list({ data: [] }));
    expect(screen.getByText("No data")).toBeVisible();
    act(() => rerender(list({ data: [], loading: true })));
    expect(screen.getByRole("figure")).toHaveAttribute("aria-busy", "true");
  });
});
