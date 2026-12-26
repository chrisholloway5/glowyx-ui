import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { defaultClasses } from "../../../test/default-classes.js";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar.js";

// jsdom never loads an image, and Base UI preloads with `new window.Image()`. This stand-in
// reports a load in a microtask, or an error when the src says "broken".
class FakeImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  complete = false;
  naturalWidth = 0;
  private current = "";
  set src(value: string) {
    this.current = value;
    queueMicrotask(() => (value.includes("broken") ? this.onerror?.() : this.onload?.()));
  }
  get src() {
    return this.current;
  }
}

function Example({ src }: { src?: string }) {
  return (
    <Avatar>
      <AvatarImage src={src} alt="Ada Lovelace" />
      <AvatarFallback>AL</AvatarFallback>
    </Avatar>
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Avatar", () => {
  it("shows the picture once it loads, and drops the initials", async () => {
    vi.stubGlobal("Image", FakeImage);
    render(<Example src="/ada.png" />);
    expect(await screen.findByRole("img", { name: "Ada Lovelace" })).toBeInTheDocument();
    expect(screen.queryByText("AL")).toBeNull();
  });

  it("shows the initials when the picture fails, with no broken image", async () => {
    vi.stubGlobal("Image", FakeImage);
    render(<Example src="/broken.png" />);
    expect(await screen.findByText("AL")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the initials at once when there is no src", () => {
    render(<Example />);
    expect(screen.getByText("AL")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it.each([
    ["sm", "size-8"],
    ["md", "size-10"],
    ["lg", "size-12"],
  ] as const)("takes the %s size", (size, box) => {
    render(
      <Avatar size={size} data-testid="avatar">
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>,
    );
    const avatar = screen.getByTestId("avatar");
    expect(avatar).toHaveAttribute("data-size", size);
    expect(defaultClasses(avatar)).toEqual(expect.arrayContaining([box]));
  });

  it.each([
    ["xs", "size-6"],
    ["xl", "size-16"],
    ["2xl", "size-24"],
  ] as const)("takes the %s size too", (size, box) => {
    render(<Avatar size={size} data-testid="avatar" />);
    expect(screen.getByTestId("avatar")).toHaveClass(box);
  });

  it("is a circle, or a square with corners of a quarter of its size", () => {
    const { rerender } = render(<Avatar data-testid="avatar" />);
    expect(screen.getByTestId("avatar")).toHaveAttribute("data-shape", "circle");
    rerender(<Avatar shape="square" data-testid="avatar" />);
    expect(screen.getByTestId("avatar")).toHaveAttribute("data-shape", "square");
    expect(screen.getByTestId("avatar")).toHaveClass("rounded-[25%]");
    expect(screen.getByTestId("avatar")).not.toHaveClass("rounded-full");
  });

  it("draws a person for initials that are empty, and leaves a fallback without any alone", () => {
    const { container, rerender } = render(
      <Avatar>
        <AvatarFallback>{""}</AvatarFallback>
      </Avatar>,
    );
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    rerender(
      <Avatar>
        <AvatarFallback />
      </Avatar>,
    );
    expect(container.querySelector("svg")).toBeNull();
  });

  it("is the md size when none is given", () => {
    render(
      <Avatar data-testid="avatar">
        <AvatarFallback>AL</AvatarFallback>
      </Avatar>,
    );
    const avatar = screen.getByTestId("avatar");
    expect(avatar).toHaveAttribute("data-size", "md");
    expect(defaultClasses(avatar)).toEqual(expect.arrayContaining(["size-10", "text-sm"]));
  });

  it("is a circle that clips its picture", () => {
    render(<Avatar data-testid="avatar" />);
    expect(defaultClasses(screen.getByTestId("avatar"))).toEqual(
      expect.arrayContaining([
        "relative",
        "flex",
        "shrink-0",
        "select-none",
        "overflow-hidden",
        "rounded-full",
      ]),
    );
  });

  it("merges className last and forwards ref on Avatar", () => {
    const ref = createRef<HTMLSpanElement>();
    render(<Avatar ref={ref} className="size-20" data-testid="avatar" />);
    const avatar = screen.getByTestId("avatar");
    expect(ref.current).toBe(avatar);
    expect(avatar.className).toContain("size-20");
    expect(avatar.className).not.toMatch(/(^|\s)size-10(\s|$)/);
  });

  it("merges className last and forwards ref on AvatarGroup", () => {
    const ref = createRef<HTMLElement>();
    render(<AvatarGroup ref={ref} className="gap-4" data-testid="group" />);
    const group = screen.getByTestId("group");
    expect(ref.current).toBe(group);
    expect(group.tagName).toBe("DIV");
    expect(group.className).toContain("gap-4");
  });

  it("merges className last and forwards ref on the fallback", () => {
    const ref = createRef<HTMLSpanElement>();
    render(
      <Avatar>
        <AvatarFallback ref={ref} className="bg-primary">
          AL
        </AvatarFallback>
      </Avatar>,
    );
    const fallback = screen.getByText("AL");
    expect(ref.current).toBe(fallback);
    expect(fallback.className).toContain("bg-primary");
    expect(fallback.className).not.toMatch(/(^|\s)bg-muted(\s|$)/);
  });

  it("merges className last and forwards ref on the picture", async () => {
    vi.stubGlobal("Image", FakeImage);
    const ref = createRef<HTMLImageElement>();
    render(
      <Avatar>
        <AvatarImage ref={ref} src="/ada.png" alt="Ada Lovelace" className="object-contain" />
      </Avatar>,
    );
    const image = await screen.findByRole("img", { name: "Ada Lovelace" });
    expect(ref.current).toBe(image);
    expect(image.className).toContain("object-contain");
    expect(image.className).not.toMatch(/(^|\s)object-cover(\s|$)/);
  });

  it("overlaps its children with a ring in the page's background, whatever their data-slot", () => {
    render(<AvatarGroup data-testid="group" />);
    const group = screen.getByTestId("group");
    for (const name of [
      "flex",
      "items-center",
      "[:where(&)>:not(br)]:ring-2",
      "[:where(&)>:not(br)]:ring-background",
      "[:where(&)>:where(:nth-child(n+2_of_:not([style*=fixed]))):not(br)]:-ms-(--glowyx-avatar-cover)",
    ]) {
      expect(defaultClasses(group), name).toEqual(expect.arrayContaining([name]));
    }
  });

  it("puts data-slot on every part", async () => {
    const { unmount } = render(<Example />);
    expect(
      [...document.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual(["avatar", "avatar-fallback"]);
    unmount();

    vi.stubGlobal("Image", FakeImage);
    render(<Example src="/ada.png" />);
    await screen.findByRole("img");
    expect(
      [...document.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual(["avatar", "avatar-image"]);
  });

  it("puts data-slot on the group and its avatars", () => {
    render(
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>AL</AvatarFallback>
        </Avatar>
      </AvatarGroup>,
    );
    expect(
      [...document.querySelectorAll("[data-slot]")].map((el) => el.getAttribute("data-slot")),
    ).toEqual(["avatar-group", "avatar", "avatar-fallback"]);
  });

  it("server-renders without touching window", () => {
    const html = renderToString(<Example src="/ada.png" />);
    expect(html).toContain("AL");
    expect(html).not.toContain("<img");
  });

  it("has no axe violations with the initials", async () => {
    render(<Example />);
    await expectNoA11yViolations(document.body);
  });

  it("has no axe violations with the loaded picture", async () => {
    vi.stubGlobal("Image", FakeImage);
    render(<Example src="/ada.png" />);
    await screen.findByRole("img", { name: "Ada Lovelace" });
    await expectNoA11yViolations(document.body);
  });
});
