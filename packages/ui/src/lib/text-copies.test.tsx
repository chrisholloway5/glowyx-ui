import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { textCopies } from "./text-copies.js";

const loose = (text: string) =>
  Array.from(text, (letter, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the text never changes here
    <span key={i} className="inline-block">
      {letter}
    </span>
  ));

describe("textCopies", () => {
  it("names a heading, a link and a button with the whole text, once", () => {
    const copies = textCopies({
      text: "Night train",
      piece: "wave",
      children: loose("Night train"),
    });
    render(
      <>
        <h2>{copies}</h2>
        <a href="#train">{copies}</a>
        <button type="button">{copies}</button>
      </>,
    );
    for (const role of ["heading", "link", "button"]) {
      expect(screen.getByRole(role, { name: "Night train" })).toBeInTheDocument();
    }
  });

  it("marks the moving copy for the effect's CSS and hides it from assistive tech", () => {
    const { container } = render(
      <p>{textCopies({ text: "Go", piece: "wave-text", children: loose("Go") })}</p>,
    );
    const copy = container.querySelector("[data-wave-text-copy]");
    expect(copy).toHaveAttribute("aria-hidden", "true");
    expect(copy).not.toHaveAttribute("dir");
    expect(copy?.children).toHaveLength(2);
    expect(copy?.previousElementSibling).toHaveClass("sr-only", "select-none");
  });

  it("keeps the order of loose pieces on a right-to-left page", () => {
    const html = renderToStaticMarkup(
      textCopies({ text: "Go", piece: "wave", children: "Go", ltr: true }),
    );
    expect(html).toContain('dir="ltr"');
  });

  it("renders nothing without a text", () => {
    expect(textCopies({ text: "", piece: "wave", children: null })).toBeNull();
    expect(textCopies({ text: " ", piece: "wave", children: " " })).toBeNull();
  });
});
