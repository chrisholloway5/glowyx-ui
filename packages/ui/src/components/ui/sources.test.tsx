import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  SourceItem,
  type SourceItemProps,
  Sources,
  SourcesList,
  type SourcesProps,
  SourcesTrigger,
} from "./sources.js";

const guide = { title: "Tides of the west coast", href: "https://www.example.com/tides/" };

function Answer({ children, ...props }: SourcesProps) {
  return (
    <Sources defaultOpen {...props}>
      <SourcesTrigger />
      <SourcesList>{children as ReactNode}</SourcesList>
    </Sources>
  );
}

/** A component of the app's, which says from outside nothing about its source. */
const Mine = () => <SourceItem {...guide} />;

const one = (props: SourceItemProps, sources?: SourcesProps) =>
  render(
    <Answer {...sources}>
      <SourceItem {...props} />
    </Answer>,
  );
const items = () => screen.getAllByRole("listitem");
const numbers = () =>
  items().map((item) => item.querySelector("[data-slot=source-number]")?.textContent);

describe("Sources", () => {
  it("opens and closes with a button that counts them", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <Answer defaultOpen={false} onOpenChange={onOpenChange}>
        <SourceItem {...guide} />
        <SourceItem title="Harbour rules" href="/rules" />
      </Answer>,
    );
    const trigger = screen.getByRole("button", { name: "2 sources" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("list")).toBeNull();
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(items()).toHaveLength(2);
    expect(onOpenChange).toHaveBeenCalledOnce();
  });

  it("says one source, and shows no button while there is none", () => {
    const { rerender } = render(<Answer />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(
      <Answer>
        <SourceItem {...guide} />
      </Answer>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("1 source");
  });

  it("links to a source by its title and site, in a new tab, and says so", () => {
    one(guide);
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName("Tides of the west coast example.com (opens in a new tab)");
    expect(link).toHaveAttribute("href", "https://www.example.com/tides/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("opens a page of the app itself in the same tab", () => {
    one({ title: "Harbour rules", href: "/rules" });
    const link = screen.getByRole("link", { name: "Harbour rules" });
    expect(link).not.toHaveAttribute("target");
  });

  it.each([
    "javascript:alert(1)",
    " java\nscript:alert(1)",
    "data:text/html,hello",
    "https://bank.example@evil.example/",
  ])("shows a source as text whose address isn't safe: %s", (href) => {
    one({ title: "Free money", href });
    expect(screen.queryByRole("link")).toBeNull();
    expect(items()[0]).toHaveTextContent("Free money");
  });

  it("doesn't hand a refused address to a link of the app's own either", () => {
    const own = vi.fn(() => <span />);
    one({ title: "Free money", href: "javascript:alert(1)", render: own });
    expect(own).not.toHaveBeenCalled();
  });

  it("shows the name of a look-alike site in the form that gives it away", () => {
    // The first letter is a Cyrillic one.
    one({ title: "Sign in", href: "https://аpple.com/login" });
    expect(screen.getByText("xn--pple-43d.com")).toBeVisible();
  });

  it("goes by its address without a title, and says so without either", () => {
    render(
      <Answer>
        <SourceItem href="https://www.example.com/tides/2026/" />
        <SourceItem title=" " />
      </Answer>,
    );
    expect(items()[0]).toHaveTextContent("example.com/tides/2026");
    expect(items()[1]).toHaveTextContent("Untitled");
  });

  it("asks nobody for icons, and draws those that it is given", () => {
    const { rerender } = one(guide);
    expect(document.querySelector("img, link, source, iframe")).toBeNull();
    expect(document.body.innerHTML).not.toMatch(/favicon|url\(/);
    rerender(
      <Answer>
        <SourceItem {...guide} icon={<img src="/tides.png" alt="" />} />
      </Answer>,
    );
    // On the button and at the source.
    expect(document.querySelectorAll('img[src="/tides.png"]')).toHaveLength(2);
  });

  it("draws the letter of the site itself, and a page for a document", () => {
    render(
      <Answer>
        <SourceItem {...guide} host="Harbour office" />
        <SourceItem title="Handbook" host="Page 12" href="#page-12" />
      </Answer>,
    );
    const icons = [...screen.getByRole("list").querySelectorAll("[data-slot=source-icon]")];
    expect(icons.map((icon) => icon.textContent)).toEqual(["e", ""]);
    expect(icons[1]?.querySelector("svg")).not.toBeNull();
  });

  it("shows three icons at most, and one site once", () => {
    render(
      <Answer>
        {["a.example/1", "a.example/2", "b.example", "c.example", "d.example"].map((page) => (
          <SourceItem key={page} title={page} href={`https://${page}`} />
        ))}
      </Answer>,
    );
    const icons = screen.getByRole("button").querySelectorAll("[data-slot=source-icon]");
    expect([...icons].map((icon) => icon.textContent)).toEqual(["a", "b", "c"]);
  });

  it("numbers them by their place, and keeps the numbers when more come", () => {
    const { rerender } = render(
      <Answer>
        <SourceItem {...guide} />
        <SourceItem title="Harbour rules" />
      </Answer>,
    );
    expect(numbers()).toEqual(["1", "2"]);
    rerender(
      <Answer>
        <SourceItem {...guide} />
        <SourceItem title="Harbour rules" />
        {[<SourceItem key="ferries" title="Ferries" />]}
        <SourceItem title="From the search before" index={12} />
      </Answer>,
    );
    expect(numbers()).toEqual(["1", "2", "3", "12"]);
    expect(screen.getByRole("button")).toHaveAccessibleName("4 sources");
  });

  it("says how well a passage fits in words, whatever the number is", () => {
    render(
      <Answer variant="list">
        <SourceItem title="a" score={0.918} />
        <SourceItem title="b" score={7} />
        <SourceItem title="c" score={Number.NaN} />
        <SourceItem title="d" score={0} />
      </Answer>,
    );
    expect(items().map((item) => item.textContent?.match(/\d+% match/)?.[0])).toEqual([
      "92% match",
      "100% match",
      undefined,
      "0% match",
    ]);
  });

  it("shows the passage, when it was written, and what was not quoted", () => {
    one(
      { ...guide, quote: "Low water is at six.", date: "2026-12-24", used: false },
      { variant: "list" },
    );
    expect(screen.getByRole("blockquote")).toHaveTextContent("Low water is at six.");
    expect(items()[0]?.querySelector("time")).toHaveAttribute("dateTime", "2026-12-24");
    expect(items()[0]).toHaveTextContent("Not quoted");
  });

  it("takes a date in words as it is", () => {
    one({ ...guide, date: "last week" });
    expect(screen.getByText("last week")).toBeVisible();
    expect(document.querySelector("time")).toBeNull();
  });

  it("opens a document with a button of the app's", async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    one({
      title: "Handbook.pdf",
      host: "Page 12",
      render: <button type="button" onClick={open} />,
    });
    await user.click(screen.getByRole("button", { name: "Handbook.pdf Page 12" }));
    expect(open).toHaveBeenCalledOnce();
  });

  it("puts more than eight tiles in one row that scrolls, with a name", () => {
    const tiles = (count: number) => (
      <Answer variant="cards">
        {Array.from({ length: count }, (_, i) => `Page ${i}`).map((title) => (
          <SourceItem key={title} title={title} />
        ))}
      </Answer>
    );
    const { rerender } = render(tiles(8));
    expect(document.querySelector("[data-slot=sources-row]")).toBeNull();
    rerender(tiles(9));
    const row = document.querySelector<HTMLElement>("[data-slot=sources-row]");
    expect(within(row as HTMLElement).getAllByRole("listitem")).toHaveLength(9);
  });

  it("counts what a component of the app's holds, if it is told", () => {
    render(
      <Sources defaultOpen labels={{ count: (n) => `${n} Quellen`, newTab: "neuer Tab" }}>
        <SourcesTrigger count={1} />
        <SourcesList>
          <Mine />
        </SourcesList>
      </Sources>,
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("1 Quellen");
    expect(screen.getByRole("link").textContent).toContain("neuer Tab");
  });

  it("draws the open list on the server", () => {
    const html = renderToString(
      <Answer>
        <SourceItem {...guide} />
      </Answer>,
    );
    expect(html).toContain("1 source");
    expect(html).toContain('href="https://www.example.com/tides/"');
  });
});
