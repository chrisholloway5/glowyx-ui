import { render, screen } from "@testing-library/react";
import { type ComponentProps, createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { cardClasses } from "../../lib/card-classes.js";
import { holdHiddenInputs } from "../../lib/hold-hidden-inputs.js";
import {
  Card,
  CardAction,
  type CardActionProps,
  CardContent,
  type CardContentProps,
  CardDescription,
  type CardDescriptionProps,
  CardFooter,
  type CardFooterProps,
  CardHeader,
  type CardHeaderProps,
  type CardProps,
  CardTitle,
  type CardTitleProps,
} from "./card.js";

function FullCard() {
  return (
    <Card data-testid="card">
      <CardHeader>
        <CardTitle render={<h2 />}>Team plan</CardTitle>
        <CardDescription>Shared themes and review links.</CardDescription>
        <CardAction>
          <button type="button">Edit</button>
        </CardAction>
      </CardHeader>
      <CardContent>Five seats included.</CardContent>
      <CardFooter>
        <button type="button">Upgrade</button>
      </CardFooter>
    </Card>
  );
}

describe("Card", () => {
  it("renders its parts with data-slot markers", () => {
    const { container } = render(<FullCard />);
    const slots = [...container.querySelectorAll("[data-slot]")].map((el) =>
      el.getAttribute("data-slot"),
    );
    expect(slots).toEqual([
      "card",
      "card-header",
      "card-title",
      "card-description",
      "card-action",
      "card-content",
      "card-footer",
    ]);
  });

  it("draws its root with the classes other cards share", () => {
    render(<Card data-testid="card" />);
    expect(screen.getByTestId("card").className).toBe(cardClasses);
  });

  it("lets CardTitle render as a heading of any level", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle render={<h3 />}>Plan</CardTitle>
        </CardHeader>
      </Card>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Plan" })).toBeInTheDocument();
  });

  it("has a props type for every part, for a wrapper to take", () => {
    type Own<Part extends React.ElementType> = Omit<ComponentProps<Part>, "ref">;
    expectTypeOf<CardProps>().toEqualTypeOf<Own<typeof Card>>();
    expectTypeOf<CardHeaderProps>().toEqualTypeOf<Own<typeof CardHeader>>();
    expectTypeOf<CardTitleProps>().toEqualTypeOf<Own<typeof CardTitle>>();
    expectTypeOf<CardDescriptionProps>().toEqualTypeOf<Own<typeof CardDescription>>();
    expectTypeOf<CardActionProps>().toEqualTypeOf<Own<typeof CardAction>>();
    expectTypeOf<CardContentProps>().toEqualTypeOf<Own<typeof CardContent>>();
    expectTypeOf<CardFooterProps>().toEqualTypeOf<Own<typeof CardFooter>>();
  });

  it("merges className last", () => {
    render(
      <Card data-testid="card" className="p-0 bg-muted">
        x
      </Card>,
    );
    expect(screen.getByTestId("card")).toHaveClass(holdHiddenInputs);
    const cls = screen.getByTestId("card").className;
    expect(cls).toContain("bg-muted");
    expect(cls).not.toMatch(/(^|\s)bg-card(\s|$)/);
    expect(cls).not.toMatch(/(^|\s)py-6(\s|$)/);
  });

  it("forwards refs to the rendered elements", () => {
    const card = createRef<HTMLDivElement>();
    const title = createRef<HTMLDivElement>();
    render(
      <Card ref={card}>
        <CardTitle ref={title}>Plan</CardTitle>
      </Card>,
    );
    expect(card.current?.getAttribute("data-slot")).toBe("card");
    expect(title.current?.getAttribute("data-slot")).toBe("card-title");
  });

  it("server-renders without touching window", () => {
    expect(() =>
      renderToString(
        <Card>
          <CardContent>x</CardContent>
        </Card>,
      ),
    ).not.toThrow();
  });

  it("has no axe violations", async () => {
    const { container } = render(<FullCard />);
    await expectNoA11yViolations(container);
  });
});
