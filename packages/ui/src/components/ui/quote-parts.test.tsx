import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SampleNotice,
  type Testimonial,
  TestimonialFigure,
  TestimonialPerson,
  TestimonialSource,
  TestimonialText,
} from "./quote-parts.js";
import { SamplePortrait } from "./sample-portraits.js";

const quote: Testimonial = {
  id: "kelpworth",
  text: "Say what was hard before. Then say what changed, with a number if there is one.",
  person: {
    name: "Customer name",
    role: "Head chef",
    company: "Kelpworth",
    picture: <SamplePortrait seed={3} crop="head" />,
  },
  source: { label: "Read the original", href: "https://reviews.example/kelpworth" },
  date: "2026-03",
};

const slot = (container: Element, name: string) =>
  container.querySelector<HTMLElement>(`[data-slot=${name}]`);

afterEach(() => vi.restoreAllMocks());

describe("TestimonialFigure", () => {
  it("is a figure whose caption says who spoke, with the words alone in the blockquote", async () => {
    const { container } = render(<TestimonialFigure quote={quote} />);
    const figure = screen.getByRole("figure");
    const words = container.querySelector("blockquote");
    expect(words?.textContent).toBe(quote.text);
    expect(words?.getAttribute("cite")).toBe("https://reviews.example/kelpworth");
    // A caption that is neither first nor last names nothing.
    expect(figure.lastElementChild?.tagName).toBe("FIGCAPTION");
    expect(slot(container, "testimonial-name")?.textContent).toBe("Customer name");
    expect(slot(container, "testimonial-role")?.textContent).toBe("Head chef, Kelpworth");
    expect(screen.getByText("Kelpworth").getAttribute("translate")).toBe("no");
    const link = screen.getByRole("link", { name: "Read the original" });
    expect(link.getAttribute("href")).toBe("https://reviews.example/kelpworth");
    expect(slot(container, "testimonial-source")?.textContent).toBe("Read the original, Mar 2026");
    expect(container.querySelector("time")?.dateTime).toBe("2026-03");
    // The name stands beside the portrait.
    expect(screen.queryByRole("img")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("leaves no comma and no gap for what is missing", () => {
    const { container, rerender } = render(
      <TestimonialFigure quote={{ id: "a", text: "Words.", person: { name: "Ines" } }} />,
    );
    const caption = () => slot(container, "testimonial-person");
    expect(caption()?.textContent).toBe("Ines");
    expect(slot(container, "testimonial-role")).toBeNull();
    expect(slot(container, "testimonial-source")).toBeNull();
    expect(slot(container, "person-media")).toBeNull();
    rerender(
      <TestimonialFigure
        quote={{ id: "a", text: "Words.", person: { name: "Ines", company: "Kelpworth" } }}
      />,
    );
    expect(caption()?.textContent).toBe("InesKelpworth");
    rerender(
      <TestimonialFigure
        quote={{
          id: "a",
          text: "Words.",
          person: { name: "Ines", role: "Cook" },
          date: "2026-03-14",
        }}
        locale="en-GB"
      />,
    );
    expect(caption()?.textContent).toBe("InesCook14 Mar 2026");
  });

  it("says that a sample is one, whatever is drawn in it", () => {
    const { container, rerender } = render(<TestimonialFigure quote={quote} />);
    expect(slot(container, "sample-notice")).toBeNull();
    rerender(<TestimonialFigure quote={{ ...quote, sample: true }} />);
    expect(slot(container, "sample-notice")?.textContent).toBe("Sample");
    rerender(
      <TestimonialFigure quote={{ ...quote, sample: true }} labels={{ sample: "Beispiel" }}>
        <TestimonialText />
      </TestimonialFigure>,
    );
    expect(slot(container, "sample-notice")?.textContent).toBe("Beispiel");
  });

  it("says beside the name what the two have to do with each other", () => {
    const { container } = render(
      <TestimonialFigure quote={{ ...quote, disclosure: "Was given a year for free" }} />,
    );
    expect(slot(container, "testimonial-person")?.textContent).toContain(
      "Was given a year for free",
    );
  });

  it("takes parts in an order of its own, and passes on what a figure takes", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <TestimonialFigure ref={ref} quote={quote} className="p-9" id="q">
        <TestimonialPerson picture="none" />
        <TestimonialText>Other words.</TestimonialText>
      </TestimonialFigure>,
    );
    expect(ref.current).toBe(screen.getByRole("figure"));
    expect(ref.current?.id).toBe("q");
    expect(ref.current?.className).toContain("p-9");
    expect(ref.current?.firstElementChild?.tagName).toBe("FIGCAPTION");
    expect(slot(container, "person-media")).toBeNull();
    expect(container.querySelector("blockquote")?.textContent).toBe("Other words.");
  });
});

describe("TestimonialText", () => {
  it("marks a passage of the text", () => {
    const { container } = render(
      <TestimonialText quote={{ ...quote, highlight: "what changed, with a number" }} />,
    );
    expect(container.querySelector("mark")?.textContent).toBe("what changed, with a number");
    expect(container.textContent).toBe(quote.text);
  });

  it("marks nothing that the customer hasn't said, and warns of it once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const wrong = { ...quote, highlight: "the best kitchen in town" };
    const { container, rerender } = render(<TestimonialText quote={wrong} />);
    rerender(<TestimonialText quote={{ ...wrong }} />);
    expect(container.querySelector("mark")).toBeNull();
    expect(container.textContent).toBe(quote.text);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("the best kitchen in town");
  });

  it("keeps paragraphs, and marks a passage in one of them", () => {
    const { container } = render(
      <TestimonialText
        quote={{
          ...quote,
          text: "First.\n\nSecond, with more.\n \nThird.",
          highlight: "with more",
        }}
      />,
    );
    const paragraphs = Array.from(container.querySelectorAll("p"), (p) => p.textContent);
    expect(paragraphs).toEqual(["First.", "Second, with more.", "Third."]);
    expect(container.querySelectorAll("mark")).toHaveLength(1);
  });

  it("speaks another language with its own marks", () => {
    const { container } = render(
      <TestimonialText quote={{ ...quote, lang: "de", text: "Endlich." }} marks="language" />,
    );
    const words = container.querySelector("blockquote");
    expect(words?.lang).toBe("de");
    expect(words?.dir).toBe("auto");
    expect(slot(container, "blockquote-words")?.className).toContain("open-quote");
  });

  it("has a button that says whose words it opens, outside of the quotation", () => {
    const { container } = render(<TestimonialText quote={quote} maxLines={6} />);
    const button = screen.getByRole("button", { hidden: true });
    expect(button.textContent).toBe("Read more of the quote by Customer name");
    expect(button.closest("blockquote")).toBeNull();
    expect(
      slot(container, "testimonial-text")?.closest("[data-slot=testimonial-cut]"),
    ).toBeTruthy();
  });
});

describe("TestimonialSource", () => {
  it("never links to what would run in the page", () => {
    const { container } = render(
      <TestimonialSource
        quote={{
          ...quote,
          source: { label: "Original", href: "javascript:alert(1)" },
          date: "soon",
        }}
      />,
    );
    expect(screen.queryByRole("link")).toBeNull();
    expect(container.textContent).toBe("Original");
  });

  it("draws nothing without a source and a date", () => {
    const { container } = render(
      <TestimonialSource quote={{ ...quote, source: undefined, date: "2026-13" }} />,
    );
    expect(container.innerHTML).toBe("");
  });
});

it("has a notice for anything else that is a sample", () => {
  render(<SampleNotice>Sample data</SampleNotice>);
  expect(screen.getByText("Sample data").dataset.slot).toBe("sample-notice");
});

it("is the same from a server as in the browser", () => {
  const page = (
    <>
      <TestimonialFigure quote={{ ...quote, sample: true, highlight: "Say what" }} surface="card" />
      <TestimonialFigure quote={quote} size="lg" align="center" marks="language" maxLines={3} />
    </>
  );
  const errors: unknown[] = [];
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  expect(container.querySelectorAll("figure")).toHaveLength(2);
  expect(container.querySelectorAll("[data-slot=person-media] svg").length).toBeGreaterThan(0);
  render(page, {
    container,
    hydrate: true,
    onRecoverableError: (error: unknown) => errors.push(error),
  });
  expect(errors).toEqual([]);
});
