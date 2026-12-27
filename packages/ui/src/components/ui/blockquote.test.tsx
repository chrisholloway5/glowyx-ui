import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it } from "vitest";
import { Avatar, AvatarFallback } from "./avatar.js";
import { Blockquote, BlockquoteSource, BlockquoteText, InlineQuote } from "./blockquote.js";

const root = () => document.querySelector("[data-slot=blockquote]") as HTMLElement;

describe("what it is made of", () => {
  it("with a source it is a figure, and the source stands outside the quotation", () => {
    render(
      <Blockquote>
        <BlockquoteText cite="https://example.org/letters">Keep the kettle on.</BlockquoteText>
        <BlockquoteSource>
          Ada, <cite>Letters</cite>
        </BlockquoteSource>
      </Blockquote>,
    );
    expect(root().localName).toBe("figure");
    const quote = screen.getByRole("blockquote");
    expect(quote).toHaveTextContent(/^Keep the kettle on\.$/);
    expect(quote).toHaveAttribute("cite", "https://example.org/letters");
    expect(screen.getByText(/Ada/).localName).toBe("figcaption");
  });

  it("with words alone it is the blockquote", () => {
    render(<Blockquote>Keep the kettle on.</Blockquote>);
    expect(screen.queryByRole("figure")).toBeNull();
    expect(screen.getByRole("blockquote")).toBe(root());
  });

  it("without a source there is no figure round its text", () => {
    render(
      <Blockquote>
        <BlockquoteText>Keep the kettle on.</BlockquoteText>
        {null}
      </Blockquote>,
    );
    expect(screen.queryByRole("figure")).toBeNull();
    expect(screen.getAllByRole("blockquote")).toHaveLength(1);
  });

  it("puts loose words beside a source into the quotation", () => {
    render(
      <Blockquote>
        Keep the <em>kettle</em> on.
        <BlockquoteSource>Ada</BlockquoteSource>
      </Blockquote>,
    );
    expect(root().localName).toBe("figure");
    expect(screen.getByRole("blockquote")).toHaveTextContent(/^Keep the kettle on\.$/);
  });

  it("finds the parts in a fragment, and takes a component of the page's for the source", () => {
    const parts = (
      <>
        <BlockquoteText>Keep the kettle on.</BlockquoteText>
        <BlockquoteSource>Ada</BlockquoteSource>
      </>
    );
    const { rerender } = render(<Blockquote>{parts}</Blockquote>);
    expect(root().localName).toBe("figure");
    rerender(
      <Blockquote>
        <BlockquoteText>Keep the kettle on.</BlockquoteText>
        <Author />
      </Blockquote>,
    );
    expect(root().localName).toBe("figure");
  });
});

function Author() {
  return <BlockquoteSource>Ada</BlockquoteSource>;
}

it("draws the large mark for the eye only", () => {
  render(<Blockquote variant="marks">Keep the kettle on.</Blockquote>);
  expect(root().querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  expect(root()).toHaveTextContent(/^Keep the kettle on\.$/);
});

it("shows a picture instead of the dash", () => {
  render(
    <Blockquote>
      <BlockquoteText>Keep the kettle on.</BlockquoteText>
      <BlockquoteSource
        picture={
          <Avatar>
            <AvatarFallback>AL</AvatarFallback>
          </Avatar>
        }
      >
        Ada
      </BlockquoteSource>
    </Blockquote>,
  );
  const source = document.querySelector("figcaption") as HTMLElement;
  expect(source.firstElementChild).toHaveTextContent("AL");
  expect(source.className).not.toContain("before:");
});

it("is a q inside a sentence", () => {
  render(
    <p>
      She calls it <InlineQuote cite="https://example.org">the good kettle</InlineQuote>.
    </p>,
  );
  expect(screen.getByText("the good kettle").localName).toBe("q");
  expect(screen.getByText("the good kettle")).toHaveAttribute("cite", "https://example.org");
});

it("says the language of the words inside a q, whose marks stay those of the sentence", () => {
  render(<InlineQuote lang="fr">sans souci</InlineQuote>);
  const words = screen.getByText("sans souci");
  expect(words).toHaveAttribute("lang", "fr");
  expect(words.parentElement?.localName).toBe("q");
  expect(words.parentElement).not.toHaveAttribute("lang");
});

it("hands on the ref, attributes and classes", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Blockquote ref={ref} id="kettle" variant="card" size="lg" align="center" className="p-2">
      Keep the kettle on.
    </Blockquote>,
  );
  expect(ref.current).toBe(root());
  expect(root()).toHaveAttribute("id", "kettle");
  expect(root()).toHaveClass("p-2");
  expect(root()).not.toHaveClass("p-6");
  expect(root().dataset).toMatchObject({ variant: "card", size: "lg", align: "center" });
});
