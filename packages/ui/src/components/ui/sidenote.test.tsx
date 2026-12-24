import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Sidenote, SidenoteArea, type SidenoteProps } from "./sidenote.js";

const words = "The tide table hangs by the door.";

function Text(props: SidenoteProps) {
  return (
    <SidenoteArea>
      <p>
        The gate closes at high water
        <Sidenote {...props}>{props.children ?? words}</Sidenote>, and opens an hour later.
      </p>
    </SidenoteArea>
  );
}
const button = () => screen.getByRole("button", { name: "Side note" });
const note = () => screen.getByRole("note", { name: "Side note" });

describe("a note that its mark opens", () => {
  it("says whether it is open, and which note it opens", async () => {
    const user = userEvent.setup();
    render(<Text />);
    expect(button()).toHaveAttribute("aria-expanded", "false");
    expect(button()).toHaveAttribute("aria-controls", note().id);
    expect(note()).not.toHaveAttribute("data-open");
    await user.click(button());
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(note()).toHaveAttribute("data-open");
    await user.keyboard("{Enter}");
    expect(button()).toHaveAttribute("aria-expanded", "false");
  });

  it("can be open from the start", () => {
    render(<Text defaultOpen />);
    expect(button()).toHaveAttribute("aria-expanded", "true");
    expect(note()).toHaveAttribute("data-open");
  });

  it("leaves the state to its owner", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(<Text open={false} onOpenChange={onOpenChange} />);
    await user.click(button());
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
    expect(note()).not.toHaveAttribute("data-open");
    rerender(<Text open onOpenChange={onOpenChange} />);
    expect(note()).toHaveAttribute("data-open");
  });
});

it("has nothing to press when it is always open", () => {
  const { rerender } = render(<Text narrow="inline" />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(document.querySelector("[data-slot=sidenote-mark]")).toBeInTheDocument();
  rerender(<Text narrow="inline" mark="none" />);
  expect(document.querySelector("[data-slot=sidenote-mark]")).toBeNull();
  expect(note()).toHaveTextContent(words);
});

it("stands right after its mark, in elements that a paragraph may hold", () => {
  render(<Text />);
  const paragraph = document.querySelector("p");
  expect(note().previousElementSibling).toHaveAttribute("data-slot", "sidenote-mark");
  expect(note().parentElement).toBe(paragraph);
  const tags = new Set([...(paragraph?.querySelectorAll("*") ?? [])].map((el) => el.localName));
  expect([...tags].sort()).toEqual(["button", "span"]);
});

it("takes another name, for the note and for its button", () => {
  render(<Text label="Randnotiz" />);
  expect(screen.getByRole("button", { name: "Randnotiz" })).toBeInTheDocument();
  expect(screen.getByRole("note", { name: "Randnotiz" })).toBeInTheDocument();
});

it("is all there on a server, the closed notes too", () => {
  const html = renderToString(<Text />);
  expect(html).toContain(words);
  expect(html).toContain('aria-expanded="false"');
});

it("hands refs, attributes, classes and another element to the text and to the note", () => {
  const area = createRef<HTMLElement>();
  const own = createRef<HTMLElement>();
  render(
    <SidenoteArea ref={area} side="start" className="leading-7" render={<article />}>
      <Sidenote ref={own} id="tides" className="my-4" render={<div />}>
        <p>{words}</p>
      </Sidenote>
    </SidenoteArea>,
  );
  expect(area.current).toBe(screen.getByRole("article"));
  expect(area.current).toHaveClass("leading-7");
  expect(area.current).toHaveAttribute("data-side", "start");
  expect(own.current).toBe(note());
  expect(note().localName).toBe("div");
  expect(note()).toHaveClass("my-4");
  expect(note()).not.toHaveClass("my-2");
  expect(button()).toHaveAttribute("aria-controls", "tides");
});
