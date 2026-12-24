import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Avatar, AvatarFallback } from "./avatar.js";
import { AvatarMark, type AvatarMarkProps, AvatarName, initialsOf } from "./avatar-extras.js";

const slot = (name: string) => document.querySelector(`[data-slot=${name}]`);

function Marked(props: Partial<AvatarMarkProps>) {
  return (
    <AvatarMark mark={<i className="bg-success" />} label="Online" {...props}>
      <Avatar>
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>
    </AvatarMark>
  );
}

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  expect(console.warn).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

describe("AvatarMark", () => {
  it("says the mark's label after the avatar, and hides the mark", () => {
    const { container } = render(<Marked />);
    expect(container).toHaveTextContent(/^AL, Online$/);
    expect(slot("avatar-mark-badge")).toHaveAttribute("aria-hidden", "true");
  });

  it("is one stop with the avatar in a link, which has both for its name", () => {
    render(
      <a href="/ada">
        <Marked />
      </a>,
    );
    expect(screen.getByRole("link")).toHaveAccessibleName("AL, Online");
  });

  it("keeps the mark out of the avatar, which would cut it off", () => {
    render(<Marked />);
    expect(slot("avatar")).not.toContainElement(slot("avatar-mark-badge") as HTMLElement);
    expect(slot("avatar-mark-content")).not.toContainElement(
      slot("avatar-mark-badge") as HTMLElement,
    );
  });

  it("shows 99+ above 99, and tells the label the true number", () => {
    const label = (count: number) => `${count} unread messages`;
    const { rerender } = render(<Marked mark={99} label={label} />);
    expect(slot("avatar-mark-badge")).toHaveTextContent(/^99$/);
    rerender(<Marked mark={120} label={label} />);
    expect(slot("avatar-mark-badge")).toHaveTextContent(/^99\+$/);
    expect(slot("avatar-mark-label")).toHaveTextContent("120 unread messages");
  });

  it.each([0, -1, Number.NaN, null, undefined, false, true, ""])(
    "draws nothing for %j, says nothing of it, and keeps the avatar in its place",
    (mark) => {
      const { container, rerender } = render(<Marked />);
      const avatar = slot("avatar");
      rerender(<Marked mark={mark} />);
      expect(slot("avatar-mark-badge")).toBeNull();
      expect(container).toHaveTextContent(/^AL$/);
      expect(slot("avatar")).toBe(avatar);
    },
  );

  it("puts the mark at the corner it is told", () => {
    const { rerender } = render(<Marked />);
    expect(slot("avatar-mark-badge")?.className).toMatch(/(^|\s)bottom-\[/);
    rerender(<Marked position="top-end" />);
    expect(slot("avatar-mark-badge")?.className).toMatch(/(^|\s)top-\[/);
  });

  it("takes label='' for a mark that is decoration", () => {
    render(<Marked label="" />);
    expect(slot("avatar-mark-label")).toBeNull();
    expect(slot("avatar-mark-badge")).toBeInTheDocument();
  });

  it("asks once for a label in development, and reads the bare count until then", () => {
    const { rerender } = render(<Marked mark={120} label={undefined} />);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(slot("avatar-mark-label")).toHaveTextContent("120");
    rerender(<Marked label={undefined} />);
    expect(slot("avatar-mark-label")).toBeNull();
    expect(console.warn).toHaveBeenCalledOnce();
    vi.mocked(console.warn).mockClear();
  });

  it("asks no count of a mark that isn't one, and asks for words instead", () => {
    render(<Marked label={(count) => `${count} unread`} />);
    expect(slot("avatar-mark-badge")).toBeInTheDocument();
    expect(slot("avatar-mark-label")).toBeNull();
    // The warning comes once, here only when this test runs alone.
    vi.mocked(console.warn).mockClear();
  });

  it("merges className last, forwards its ref and takes render", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <AvatarMark ref={ref} className="shrink" render={<a href="/ada">Ada</a>} title="Ada">
        <Avatar />
      </AvatarMark>,
    );
    const link = screen.getByRole("link");
    expect(ref.current).toBe(link);
    expect(link).toHaveClass("shrink");
    expect(link).not.toHaveClass("shrink-0");
    expect(link).toHaveAttribute("title", "Ada");
  });
});

describe("AvatarName", () => {
  it("shows the initials beside the name and hides them, since the name is read", async () => {
    const { container } = render(<AvatarName name="Ada Lovelace" detail="Mathematician" />);
    expect(screen.getByText("AL").closest("[aria-hidden=true]")).not.toBeNull();
    expect(screen.getByText("Ada Lovelace")).toHaveAttribute("dir", "auto");
    expect(screen.getByText("Mathematician")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("is one link with href, named by the person and the mark", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <AvatarName
        ref={ref}
        name="Ada Lovelace"
        href="/ada"
        mark={<i className="bg-success" />}
        markLabel="Online"
      />,
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName("Ada Lovelace, Online");
    expect(link).toHaveAttribute("href", "/ada");
    expect(ref.current).toBe(link);
    await expectNoA11yViolations(container);
  });

  it("gives its href to a router's link", () => {
    render(<AvatarName name="Ada" href="/ada" render={<a data-router="" href="/ada" />} />);
    expect(screen.getByRole("link", { name: "Ada" })).toHaveAttribute("data-router");
  });

  it("says a count once, by its true number", () => {
    const { container } = render(
      <AvatarName name="Ada" mark={120} markLabel={(count) => `${count} unread`} />,
    );
    expect(container.querySelectorAll("[data-slot=avatar-mark-label]")).toHaveLength(1);
    expect(slot("avatar-mark-label")).toHaveTextContent("120 unread");
  });

  it("draws a person without a name and a picture, and no empty lines", () => {
    render(<AvatarName name="" detail="" />);
    expect(slot("avatar-person")).toBeInTheDocument();
    expect(slot("avatar-name-lines")).toBeEmptyDOMElement();
  });

  it("gives its avatar the size and the shape", () => {
    render(<AvatarName name="Northwind" size="xl" shape="square" className="w-full" />);
    expect(slot("avatar")).toHaveAttribute("data-size", "xl");
    expect(slot("avatar")).toHaveAttribute("data-shape", "square");
    expect(slot("avatar-name")).toHaveClass("w-full");
    expect(slot("avatar-name")).not.toHaveClass("w-fit");
  });
});

it("renders on a server, and passes on initialsOf", () => {
  expect(renderToString(<AvatarName name="Ada Lovelace" src="/ada.png" />)).toContain("AL");
  expect(initialsOf("Ada Lovelace")).toBe("AL");
});
