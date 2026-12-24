import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ImagePlaceholder, type ImagePlaceholderProps } from "./image-placeholder.js";

const box = (container: HTMLElement) => container.firstElementChild as HTMLElement;

describe("ImagePlaceholder", () => {
  it("is decoration without a label", () => {
    const { container } = render(<ImagePlaceholder />);
    expect(box(container)).not.toHaveAttribute("role");
    expect(box(container)).not.toHaveAttribute("aria-label");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container).toHaveTextContent(/^$/);
  });

  it("is a picture with the label's name", () => {
    render(<ImagePlaceholder kind="product" label="No picture of this lamp yet" />);
    expect(screen.getByRole("img", { name: "No picture of this lamp yet" })).toBeInTheDocument();
  });

  it("takes an empty or a missing label for none", () => {
    const maybe: string | undefined = undefined;
    const { container } = render(<ImagePlaceholder label={maybe ?? ""} />);
    expect(box(container)).not.toHaveAttribute("role");
  });

  it("has a drawing of its own for each kind", () => {
    const kinds = ["image", "person", "product", "video", "audio", "file", "map"] as const;
    const drawn = kinds.map((kind) => {
      const { container } = render(<ImagePlaceholder kind={kind} />);
      expect(box(container)).toHaveAttribute("data-kind", kind);
      return container.querySelector("svg")?.innerHTML;
    });
    expect(new Set(drawn).size).toBe(kinds.length);
  });

  it("keeps its ratio, named or as a number", () => {
    const { container, rerender } = render(<ImagePlaceholder ratio="video" />);
    expect(box(container)).toHaveClass("aspect-video", "w-full");
    rerender(<ImagePlaceholder ratio={4 / 3} style={{ opacity: 0.5 }} />);
    expect(box(container).style.aspectRatio).toMatch(/^1\.33/);
    expect(box(container).style.opacity).toBe("0.5");
    rerender(<ImagePlaceholder />);
    expect(box(container)).toHaveClass("size-full");
    expect(box(container).style.aspectRatio).toBe("");
  });

  it("lets a class set the height, the width and the corners", () => {
    const { container } = render(
      <ImagePlaceholder ratio="square" className="h-24 w-24 rounded-none" />,
    );
    expect(box(container)).toHaveClass("h-24", "w-24", "rounded-none");
    expect(box(container)).not.toHaveClass("w-full");
    expect(box(container)).not.toHaveClass("rounded-xl");
  });

  it("holds a caption or a control as it is", () => {
    render(
      <ImagePlaceholder>
        <button type="button">Add a picture</button>
      </ImagePlaceholder>,
    );
    expect(screen.getByRole("button", { name: "Add a picture" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it.each([[false], [""], [true], [[]], [[null, ""]]])("draws no caption for %j", (nothing) => {
    const { container } = render(<ImagePlaceholder>{nothing}</ImagePlaceholder>);
    expect(container.querySelector("[data-slot=image-placeholder-caption]")).toBeNull();
  });

  it("passes on its ref and attributes, and renders as another element", () => {
    const ref = createRef<HTMLDivElement>();
    render(<ImagePlaceholder ref={ref} id="cover" render={<figure />} />);
    expect(ref.current?.tagName).toBe("FIGURE");
    expect(ref.current).toHaveAttribute("id", "cover");
    expect(ref.current).toHaveAttribute("data-slot", "image-placeholder");
  });

  it("renders in a server component", () => {
    const source = readFileSync(join(import.meta.dirname, "image-placeholder.tsx"), "utf8");
    expect(source).not.toMatch(/^["']use client/);
    expect(renderToStaticMarkup(<ImagePlaceholder kind="map" />)).toContain("<svg");
  });

  it("allows a label or children, not both", () => {
    // @ts-expect-error: a screen reader wouldn't reach the button.
    const both: ImagePlaceholderProps = { label: "No picture", children: <button type="button" /> };
    expect(both).toBeTruthy();
  });
});
