import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ProductCard,
  ProductCardAction,
  ProductCardBadges,
  ProductCardBody,
  ProductCardFooter,
  ProductCardImage,
  ProductCardMedia,
  ProductCardMeta,
  type ProductCardProps,
  ProductCardSkeleton,
  ProductCardTitle,
} from "./product-card.js";

const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot=${name}]`);
const pictures = () => [...document.querySelectorAll("img")].map((img) => img.getAttribute("src"));

function Shirt({ onAdd, ...props }: Omit<ProductCardProps, "ref"> & { onAdd?: () => void }) {
  return (
    <ProductCard {...props}>
      <ProductCardBody>
        <ProductCardTitle href="#shirt">Linen shirt</ProductCardTitle>
        <ProductCardMeta>Washed blue</ProductCardMeta>
      </ProductCardBody>
      <ProductCardFooter>
        <span>€49.00</span>
        <button type="button" onClick={onAdd}>
          Add
        </button>
      </ProductCardFooter>
      <ProductCardAction>
        <button type="button">Save</button>
      </ProductCardAction>
      <ProductCardMedia>
        <ProductCardImage src="/shirt.jpg" hoverSrc="/shirt-back.jpg" />
        <ProductCardBadges>New</ProductCardBadges>
      </ProductCardMedia>
    </ProductCard>
  );
}

it("is an article named by its title, with one link", async () => {
  const { container } = render(<Shirt />);
  const card = within(screen.getByRole("article", { name: "Linen shirt" }));
  expect(card.getAllByRole("link")).toHaveLength(1);
  expect(card.getByRole("link", { name: "Linen shirt" })).toHaveAttribute("href", "#shirt");
  expect(card.getByRole("heading", { level: 3, name: "Linen shirt" })).toBeInTheDocument();
  await expectNoA11yViolations(container);
});

it("is an item of a list, which has no name of its own", () => {
  render(
    <ul>
      <Shirt render={<li />} />
    </ul>,
  );
  expect(screen.getByRole("listitem")).not.toHaveAttribute("aria-labelledby");
  expect(screen.queryByRole("article")).toBeNull();
});

it("leaves the picture out of what is heard, unless it adds something", () => {
  const { rerender } = render(
    <ProductCardMedia>
      <ProductCardImage src="/shirt.jpg" />
    </ProductCardMedia>,
  );
  expect(screen.queryByRole("img")).toBeNull();
  rerender(
    <ProductCardMedia>
      <ProductCardImage src="/shirt.jpg" alt="Worn with a belt" />
    </ProductCardMedia>,
  );
  expect(screen.getByRole("img", { name: "Worn with a belt" })).toBeInTheDocument();
});

it("doesn't follow the link for a press on a button", () => {
  const onAdd = vi.fn();
  const onLink = vi.fn((event: Event) => event.preventDefault());
  render(<Shirt onAdd={onAdd} />);
  screen.getByRole("link").addEventListener("click", onLink);
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(onAdd).toHaveBeenCalledOnce();
  expect(onLink).not.toHaveBeenCalled();
});

describe("the second picture", () => {
  it("isn't asked for before a mouse comes", () => {
    render(<Shirt />);
    expect(pictures()).toEqual(["/shirt.jpg"]);
    fireEvent.pointerEnter(screen.getByRole("article"), { pointerType: "touch" });
    expect(pictures()).toEqual(["/shirt.jpg"]);
    fireEvent.pointerEnter(screen.getByRole("article"), { pointerType: "mouse" });
    expect(pictures()).toEqual(["/shirt.jpg", "/shirt-back.jpg"]);
  });

  it("comes with the focus where something can hover, and not on a phone", () => {
    const media = vi.spyOn(window, "matchMedia");
    const answer = (matches: boolean) =>
      media.mockImplementation((query) => ({ matches, media: query }) as MediaQueryList);
    answer(false);
    render(<Shirt />);
    fireEvent.focus(screen.getByRole("link"));
    expect(pictures()).toEqual(["/shirt.jpg"]);
    answer(true);
    fireEvent.focus(screen.getByRole("link"));
    expect(pictures()).toEqual(["/shirt.jpg", "/shirt-back.jpg"]);
    media.mockRestore();
  });

  it("is its own, and not one of the first one's other sizes or modes", () => {
    render(
      <ProductCard>
        <ProductCardMedia>
          <ProductCardImage
            id="first"
            src="/shirt.jpg"
            srcSet="/shirt-800.jpg 800w"
            darkSrc="/shirt-dark.jpg"
            fallbackSrc="/shirt-old.jpg"
            hoverSrc="/shirt-back.jpg"
          />
        </ProductCardMedia>
      </ProductCard>,
    );
    fireEvent.pointerEnter(screen.getByRole("article"), { pointerType: "mouse" });
    const second = slot("product-card-second")?.querySelectorAll("img") ?? [];
    expect([...second].map((img) => img.getAttribute("src"))).toEqual(["/shirt-back.jpg"]);
    expect(second[0]).not.toHaveAttribute("srcset");
    expect(document.querySelectorAll("#first")).toHaveLength(1);
    fireEvent.error(second[0] as HTMLImageElement);
    expect(pictures()).not.toContain("/shirt-old.jpg");
  });

  it("shows only once it is there", () => {
    render(<Shirt />);
    fireEvent.pointerEnter(screen.getByRole("article"), { pointerType: "mouse" });
    expect(slot("product-card-second")?.className).not.toContain("group-hover");
    const second = slot("product-card-second")?.querySelector("img") as HTMLImageElement;
    fireEvent.error(second);
    expect(slot("product-card-second")?.className).not.toContain("group-hover");
  });

  it("shows under the mouse when it has loaded", () => {
    render(<Shirt />);
    fireEvent.pointerEnter(screen.getByRole("article"), { pointerType: "mouse" });
    fireEvent.load(slot("product-card-second")?.querySelector("img") as HTMLImageElement);
    expect(slot("product-card-second")?.className).toContain("group-hover");
  });
});

it("draws something quiet in place of a picture that is broken or missing", () => {
  render(
    <ProductCardMedia ratio={1}>
      <ProductCardImage src="/gone.jpg" />
    </ProductCardMedia>,
  );
  fireEvent.error(document.querySelector("img") as HTMLImageElement);
  expect(document.querySelector("img")).toBeNull();
  expect(slot("image-placeholder")).toHaveAttribute("data-kind", "product");
  expect(slot("product-card-media")?.style.getPropertyValue("--glowyx-product-card-ratio")).toBe(
    "1",
  );
});

it("keeps the handlers and attributes of the page", () => {
  const onPointerEnter = vi.fn();
  const onFocus = vi.fn();
  render(<Shirt id="one" className="mine" onPointerEnter={onPointerEnter} onFocus={onFocus} />);
  const card = screen.getByRole("article");
  expect(card).toHaveAttribute("id", "one");
  expect(card).toHaveClass("mine");
  fireEvent.pointerEnter(card);
  fireEvent.focus(screen.getByRole("link"));
  expect(onPointerEnter).toHaveBeenCalledOnce();
  expect(onFocus).toHaveBeenCalledOnce();
});

it("is a plain name without an address", () => {
  render(
    <ProductCard>
      <ProductCardTitle headingLevel={2}>Linen shirt</ProductCardTitle>
    </ProductCard>,
  );
  expect(screen.queryByRole("link")).toBeNull();
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Linen shirt");
});

it("has a skeleton with as many lines, which nobody hears", () => {
  const { rerender } = render(<ProductCardSkeleton lines={3} data-testid="wait" />);
  expect(screen.getByTestId("wait")).toHaveAttribute("aria-hidden", "true");
  expect(document.querySelectorAll("[data-slot=product-card-meta]")).toHaveLength(2);
  rerender(<ProductCardSkeleton lines={0} />);
  expect(slot("product-card-meta")).toBeNull();
});

it("draws the picture on a server", () => {
  const html = renderToString(<Shirt />);
  expect(html).toContain('src="/shirt.jpg"');
  expect(html).not.toContain("shirt-back");
});
