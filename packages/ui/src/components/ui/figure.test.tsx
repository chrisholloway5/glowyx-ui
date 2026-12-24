import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { Figure, FigureCaption, FigureCredit } from "./figure.js";

const caption = () => document.querySelector("[data-slot=figure-caption]");

it("has its caption as a direct child, and no name of its own", () => {
  render(
    <Figure>
      <img src="/mill.jpg" alt="A windmill without sails" />
      <FigureCaption>The mill lost its sails in the storm of 1987.</FigureCaption>
    </Figure>,
  );
  const figure = screen.getByRole("figure");
  expect(figure).not.toHaveAttribute("aria-label");
  // Only a direct child names it. jsdom knows nothing of that: the browser test asks for the name.
  expect(caption()?.parentElement).toBe(figure);
  expect(screen.getByAltText("A windmill without sails")).toBeInTheDocument();
});

it("is a figure without a caption too", () => {
  render(
    <Figure>
      <img src="/mill.jpg" alt="A windmill" />
    </Figure>,
  );
  expect(screen.getByRole("figure")).toBeInTheDocument();
});

it("draws nothing for an empty caption", () => {
  const { rerender } = render(<FigureCaption>{""}</FigureCaption>);
  expect(caption()).toBeNull();
  rerender(<FigureCaption>{null}</FigureCaption>);
  expect(caption()).toBeNull();
  rerender(<FigureCaption number={0} />);
  expect(caption()).toHaveTextContent("0");
});

it("writes the number before the words, with a space a screen reader hears", () => {
  render(<FigureCaption number="Figure 3">Rain by month</FigureCaption>);
  expect(caption()?.textContent).toBe("Figure 3 Rain by month");
});

it("links the credit only when it knows where to", () => {
  const { rerender } = render(<FigureCredit>Photo: Ida Holm</FigureCredit>);
  expect(screen.queryByRole("link")).toBeNull();
  rerender(<FigureCredit href="/licence">Photo: Ida Holm, CC BY 4.0</FigureCredit>);
  expect(screen.getByRole("link", { name: "Photo: Ida Holm, CC BY 4.0" })).toHaveAttribute(
    "href",
    "/licence",
  );
  expect(document.querySelector("small")).toContainElement(screen.getByRole("link"));
});

it("counts a letter of Chinese twice, and a curly quote once", () => {
  const { rerender } = render(<FigureCaption>{"“’…".repeat(40)}</FigureCaption>);
  expect(caption()).not.toHaveAttribute("data-long");
  rerender(<FigureCaption>{"港の正午".repeat(20)}</FigureCaption>);
  expect(caption()).toHaveAttribute("data-long");
});

it("says when a caption is too long to lie on the picture", () => {
  const { rerender } = render(<FigureCaption>The harbour at noon.</FigureCaption>);
  expect(caption()).not.toHaveAttribute("data-long");
  rerender(
    <FigureCaption>
      <b>{"The harbour at noon. ".repeat(8)}</b>
      <FigureCredit>{"Photo: Ida Holm ".repeat(5)}</FigureCredit>
    </FigureCaption>,
  );
  expect(caption()).toHaveAttribute("data-long");
  // Half as many letters, each twice as wide.
  rerender(<FigureCaption>{"港".repeat(120)}</FigureCaption>);
  expect(caption()).toHaveAttribute("data-long");
});

it("takes classes, attributes, render and refs, and is drawn by a server", () => {
  const ref = createRef<HTMLElement>();
  render(
    <Figure ref={ref} className="mt-8" id="mill" caption="beside" align="end" width="wide">
      <FigureCaption render={<figcaption lang="nl" />}>De molen</FigureCaption>
    </Figure>,
  );
  expect(ref.current).toBe(screen.getByRole("figure"));
  expect(ref.current).toHaveClass("mt-8");
  expect(ref.current).toHaveAttribute("id", "mill");
  expect(ref.current).toHaveAttribute("data-caption", "beside");
  expect(ref.current).toHaveAttribute("data-align", "end");
  expect(ref.current).toHaveAttribute("data-width", "wide");
  expect(caption()).toHaveAttribute("lang", "nl");
  expect(
    renderToString(
      <Figure>
        <FigureCaption>De molen</FigureCaption>
      </Figure>,
    ),
  ).toContain("<figcaption");
});
