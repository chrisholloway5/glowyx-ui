import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentPropsWithoutRef, createRef, Fragment, forwardRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Citation, CitationGroup, type CitationSource } from "./citation.js";

const guide: CitationSource = {
  title: "Lemon trees in winter",
  href: "https://www.garden.example/lemon",
  quote: "Water only when the soil is dry down to a finger's depth.",
  date: "2026-03-09",
};
const book: CitationSource = { title: "The orangery", host: "Handbook, page 12", quote: "Cool." };
const shop: CitationSource = { title: "Pots", href: "https://pots.example/" };

const card = () => document.querySelector<HTMLElement>("[data-slot=citation-card]");
/** What a mark shows, which the style sheet draws. */
const drawn = (mark: HTMLElement) =>
  mark.querySelector<HTMLElement>("[data-slot=citation-mark]")?.dataset.text?.replace("\u2060", "");
const press = (element: HTMLElement, pointerType: string) => {
  fireEvent.pointerDown(element, { pointerType });
  return fireEvent.click(element, { detail: 1 });
};

const RouterLink = forwardRef<HTMLAnchorElement, ComponentPropsWithoutRef<"a"> & { to: string }>(
  function RouterLink({ to, children, ...props }, ref) {
    return (
      <a ref={ref} {...props} href={`/app${to}`}>
        {children}
      </a>
    );
  },
);

afterEach(() => vi.useRealTimers());

describe("Citation", () => {
  it("is a link to its source, named by the number and the title", async () => {
    const { container } = render(
      <p>
        Water it rarely.
        <Citation index={3} source={guide} />
      </p>,
    );
    const link = screen.getByRole("link", {
      name: "Source 3: Lemon trees in winter (opens in a new tab)",
    });
    expect(link).toHaveAttribute("href", "https://www.garden.example/lemon");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(drawn(link)).toBe("3");
    await expectNoA11yViolations(container);
  });

  it("shows a card about the source with the focus, and Escape closes it", async () => {
    render(<Citation index={1} source={guide} />);
    const user = userEvent.setup();
    await user.tab();
    await vi.waitFor(() => expect(card()).toBeInTheDocument());
    expect(card()).toHaveTextContent("garden.example");
    expect(card()).toHaveTextContent("Lemon trees in winter");
    expect(card()).toHaveTextContent("Water only when the soil is dry");
    expect(card()?.querySelector("time")).toHaveAttribute("datetime", "2026-03-09");
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(card()).toBeNull());
    expect(screen.getByRole("link")).toHaveFocus();
  });

  it("shows a finger the card first, and follows the link with the second press", async () => {
    render(<Citation index={1} source={guide} />);
    const link = screen.getByRole("link");
    expect(press(link, "touch")).toBe(false);
    await vi.waitFor(() => expect(card()).toBeInTheDocument());
    expect(press(link, "touch")).toBe(true);
  });

  it("follows the link at once with a mouse, a key and a screen reader", () => {
    render(<Citation index={1} source={guide} />);
    const link = screen.getByRole("link");
    expect(press(link, "mouse")).toBe(true);
    fireEvent.pointerDown(link, { pointerType: "touch" });
    expect(fireEvent.click(link, { detail: 0 })).toBe(true);
    expect(card()).toBeNull();
  });

  it("hands the source to the app, and leaves Ctrl to the browser", async () => {
    const onOpenSource = vi.fn();
    render(<Citation index={1} source={guide} onOpenSource={onOpenSource} />);
    const link = screen.getByRole("link", { name: "Source 1: Lemon trees in winter" });
    expect(link).not.toHaveAttribute("target");
    expect(fireEvent.click(link, { ctrlKey: true, detail: 1 })).toBe(true);
    expect(onOpenSource).not.toHaveBeenCalled();
    expect(press(link, "mouse")).toBe(false);
    expect(onOpenSource).toHaveBeenCalledExactlyOnceWith(guide, expect.anything());

    // A finger gets there through the title on the card.
    press(link, "touch");
    await vi.waitFor(() => expect(card()).toBeInTheDocument());
    expect(onOpenSource).toHaveBeenCalledTimes(1);
    fireEvent.click(card()?.querySelector("a") as HTMLElement);
    expect(onOpenSource).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect(card()).toBeNull());
  });

  it("is a button for a document that only the app can open", () => {
    const onOpenSource = vi.fn();
    render(<Citation index={2} source={book} onOpenSource={onOpenSource} />);
    const button = screen.getByRole("button", { name: "Source 2: The orangery" });
    fireEvent.click(button);
    fireEvent.keyDown(button, { key: "Enter" });
    fireEvent.keyDown(button, { key: " " });
    expect(onOpenSource).toHaveBeenCalledTimes(3);
  });

  it("opens the card where there is nothing else to open", async () => {
    render(<Citation index={2} source={book} />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Source 2: The orangery" });
    expect(dialog).toHaveTextContent("Handbook, page 12");
    expect(dialog.querySelector("a")).toBeNull();
  });

  it("makes no link of an address that runs a script", async () => {
    render(<Citation source={{ title: "Bad", href: "javascript:alert(1)" }} />);
    expect(screen.queryByRole("link")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Source 1: Bad" }));
    expect((await screen.findByRole("dialog")).querySelector("a")).toBeNull();
  });

  it("is no link until its source arrives, and then has the same words", () => {
    const { rerender } = render(<Citation index={4} source={undefined} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(drawn(screen.getByRole("img", { name: "Source 4, still to come" }))).toBe("4");
    // What a server may send before it knows more.
    rerender(<Citation index={4} source={{ title: null, href: "" }} />);
    expect(screen.queryByRole("link")).toBeNull();
    rerender(<Citation index={4} source={guide} />);
    expect(drawn(screen.getByRole("link"))).toBe("4");
  });

  it("keeps its place among several in order on a page in another direction", async () => {
    render(<Citation sources={[guide, book]} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Sources 1, 2" }));
    // "1 of 2" would else read "of 2 1" there.
    expect(await screen.findByRole("status")).toHaveAttribute("dir", "auto");
  });

  it("goes through several, each step said once, and holds at the ends", async () => {
    render(<Citation index={2} sources={[guide, book, shop]} />);
    const user = userEvent.setup();
    const mark = screen.getByRole("button", { name: "Sources 2–4" });
    expect(drawn(mark)).toBe("2–4");
    await user.click(mark);
    const dialog = await screen.findByRole("dialog");
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("1 of 3: Lemon trees in winter");
    const [back, on] = [
      screen.getByRole("button", { name: "Previous source" }),
      screen.getByRole("button", { name: "Next source" }),
    ];
    expect(back).toHaveAttribute("aria-disabled", "true");
    await user.click(on);
    expect(status).toHaveTextContent("2 of 3: The orangery");
    await user.click(on);
    expect(status).toHaveTextContent("3 of 3: Pots");
    expect(on).toHaveAttribute("aria-disabled", "true");
    expect(on).toHaveFocus();
    // Only the one that is shown can be reached.
    const [first, , last] = dialog.querySelectorAll("[data-slot=citation-source]");
    expect(first).toHaveAttribute("aria-hidden", "true");
    expect(first).toHaveClass("invisible");
    expect(last).not.toHaveAttribute("aria-hidden");
    expect(last?.querySelector("a")).toHaveAttribute("href", "https://pots.example/");
  });

  it.each([
    [[1, 2], "1, 2"],
    [[3, 1, 2, 7], "1–3, 7"],
    [[5, 5], "5"],
    [[1, 3, 5, 7, 9], "1 +4"],
  ])("writes the numbers %j as %s", (numbers, words) => {
    render(<Citation sources={numbers.map((index) => ({ ...book, index }))} />);
    expect(drawn(screen.getByRole("button", { name: `Sources ${words}` }))).toBe(words);
  });

  it("names the site on a chip, and how many more there are", () => {
    const { rerender } = render(<Citation variant="chip" source={guide} />);
    expect(drawn(screen.getByRole("link", { name: /^Source garden\.example: Lemon/ }))).toBe(
      "garden.example",
    );
    rerender(<Citation variant="chip" sources={[guide, book, shop]} />);
    expect(screen.getByRole("button", { name: "Sources garden.example +2" })).toBeInTheDocument();
    rerender(<Citation variant="chip" label="the guide" source={guide} />);
    expect(screen.getByRole("link", { name: /^Source the guide: / })).toBeInTheDocument();
    rerender(<Citation variant="chip" index={3} source={null} />);
    expect(screen.getByRole("img", { name: "Source 3, still to come" })).toBeInTheDocument();
  });

  it("says that a source backs only a part", async () => {
    render(<Citation source={book} support="partial" />);
    const mark = screen.getByRole("button", {
      name: "Source 1: The orangery, Backs only a part of this",
    });
    await userEvent.setup().click(mark);
    expect(await screen.findByRole("dialog")).toHaveTextContent("Backs only a part of this");
  });

  it("says in words that nothing was found, whatever the source is", async () => {
    render(<Citation source={guide} support="none" />);
    expect(screen.queryByRole("link")).toBeNull();
    const mark = screen.getByRole("button", { name: "No source was found for this" });
    await userEvent.setup().click(mark);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("No source was found for this");
    expect(dialog).not.toHaveTextContent("Lemon");
  });

  it("leaves its number out of a copied text, unless it is told to stay", () => {
    const { rerender } = render(<Citation index={2} source={guide} />);
    expect(screen.getByRole("link")).toHaveTextContent("");
    rerender(<Citation index={2} source={guide} copyable />);
    expect(screen.getByRole("link")).toHaveTextContent("[2]");
  });

  it("follows a router's link, on the mark and on the card", async () => {
    render(
      <Citation
        source={{ title: "Prices", href: "/prices" }}
        render={<RouterLink to="/prices" />}
      />,
    );
    const link = screen.getByRole("link", { name: "Source 1: Prices" });
    expect(link).toHaveAttribute("href", "/app/prices");
    act(() => link.focus());
    press(link, "touch");
    await vi.waitFor(() => expect(card()).toBeInTheDocument());
    expect(card()?.querySelector("a")).toHaveAttribute("href", "/app/prices");
  });

  it("speaks another language", () => {
    render(
      <Citation
        source={guide}
        labels={{ source: (mark, title) => `Quelle ${mark}: ${title}`, newTab: "neuer Tab" }}
      />,
    );
    expect(
      screen.getByRole("link", { name: "Quelle 1: Lemon trees in winter (neuer Tab)" }),
    ).toBeInTheDocument();
  });

  it("hands on the ref, the class and the handlers", () => {
    const ref = createRef<HTMLElement>();
    const onClick = vi.fn();
    render(<Citation ref={ref} className="ms-2" id="c1" source={guide} onClick={onClick} />);
    expect(ref.current).toBe(screen.getByRole("link"));
    expect(ref.current).toHaveClass("ms-2");
    expect(ref.current).toHaveAttribute("id", "c1");
    fireEvent.click(ref.current as HTMLElement);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is a link from the server", () => {
    expect(renderToString(<Citation source={guide} />)).toContain(
      'href="https://www.garden.example/lemon"',
    );
  });
});

describe("CitationGroup", () => {
  it("makes one mark of those that stand together", async () => {
    render(
      <CitationGroup>
        <Citation index={1} source={guide} />
        <Fragment key="more">
          <Citation index={2} source={book} />
          {null}
          <Citation index={3} source={shop} />
        </Fragment>
        ,
      </CitationGroup>,
    );
    const mark = screen.getByRole("button", { name: "Sources 1–3" });
    expect(document.querySelectorAll("[data-slot=citation]")).toHaveLength(1);
    await userEvent.setup().click(mark);
    expect(await screen.findByRole("status")).toHaveTextContent("1 of 3");
  });

  it("is an ordinary Citation for one, and nothing for none", () => {
    const { container, rerender } = render(
      <CitationGroup>
        <Citation index={7} source={guide} />
      </CitationGroup>,
    );
    expect(screen.getByRole("link", { name: /^Source 7: / })).toBeInTheDocument();
    rerender(<CitationGroup>{[]}</CitationGroup>);
    expect(container).toBeEmptyDOMElement();
  });

  it("waits while none has arrived, and shows those that have", async () => {
    const { rerender } = render(
      <CitationGroup>
        <Citation index={1} />
        <Citation index={2} />
      </CitationGroup>,
    );
    expect(screen.getByRole("img", { name: "Source 1, 2, still to come" })).toBeInTheDocument();
    rerender(
      <CitationGroup>
        <Citation index={1} />
        <Citation index={2} source={guide} />
      </CitationGroup>,
    );
    expect(screen.getByRole("button", { name: "Sources 1, 2" })).toBeInTheDocument();
  });

  it("is backed as well as by the best of them, or as the app says", () => {
    const { rerender } = render(
      <CitationGroup>
        <Citation support="none" />
        <Citation index={2} source={book} support="partial" />
      </CitationGroup>,
    );
    expect(document.querySelector("[data-slot=citation]")).toHaveAttribute(
      "data-support",
      "partial",
    );
    rerender(
      <CitationGroup support="full">
        <Citation index={2} source={book} support="partial" />
      </CitationGroup>,
    );
    expect(document.querySelector("[data-slot=citation]")).toHaveAttribute("data-support", "full");
  });
});
