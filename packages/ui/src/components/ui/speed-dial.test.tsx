import { act, render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { DirectionProvider } from "../../lib/direction-provider.js";
import {
  FloatingButton,
  SpeedDial,
  SpeedDialContent,
  type SpeedDialContentProps,
  SpeedDialItem,
  SpeedDialLinkItem,
  type SpeedDialProps,
  SpeedDialTrigger,
  type SpeedDialTriggerProps,
} from "./speed-dial.js";

interface DialProps extends SpeedDialProps {
  trigger?: SpeedDialTriggerProps;
  content?: SpeedDialContentProps;
  onFolder?: () => void;
  more?: ReactNode;
}

function Dial({ trigger, content, onFolder, more, ...props }: DialProps) {
  return (
    <SpeedDial {...props}>
      <SpeedDialTrigger aria-label="Create" {...trigger} />
      <SpeedDialContent {...content}>
        <SpeedDialLinkItem href="#new" icon={<svg aria-hidden="true" />}>
          Document
        </SpeedDialLinkItem>
        <SpeedDialItem icon={<svg aria-hidden="true" />} onClick={onFolder}>
          Folder
        </SpeedDialItem>
        <SpeedDialItem icon={<svg aria-hidden="true" />} disabled>
          Upload: storage is full
        </SpeedDialItem>
        {more}
      </SpeedDialContent>
    </SpeedDial>
  );
}

const trigger = () => screen.getByRole("button", { name: "Create" });
const item = (name: string) => screen.getByRole("menuitem", { name });

afterEach(() => vi.restoreAllMocks());

describe("FloatingButton", () => {
  it("stands in its corner, clear of bars at a window's edge", () => {
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <FloatingButton ref={ref} aria-label="Call" className="mine" style={{ color: "red" }} />,
    );
    const button = screen.getByRole("button", { name: "Call" });
    expect(ref.current).toBe(button);
    expect(button).toHaveClass("fixed", "size-(--glowyx-speed-dial-size,--spacing(12))", "mine");
    expect(button).toHaveAttribute("data-slot", "floating-button");
    expect(button.getAttribute("style")).toContain("--glowyx-inset-bottom");
    expect(button.style.marginBottom).toContain("6");
    expect(button.style.marginInlineEnd).toBe(button.style.marginBottom);
    expect(button.style.color).toBe("red");
    rerender(
      <FloatingButton aria-label="Call" position="top-start" strategy="absolute" offset={2} />,
    );
    expect(button).toHaveClass("absolute");
    expect(button.style.top).toBe("0px");
    expect(button.style.bottom).toBe("");
    expect(button.style.marginInlineStart).toContain("2");
  });

  it("is a link with an address", async () => {
    const { container } = render(
      <FloatingButton
        shape="pill"
        style={({ disabled }) => ({ color: disabled ? "grey" : "red" })}
        render={<a href="#chat" />}
      >
        Chat
      </FloatingButton>,
    );
    const link = screen.getByRole("link", { name: "Chat" });
    expect(link).toHaveAttribute("href", "#chat");
    expect(link).toHaveClass("fixed", "min-h-12");
    expect(link.style.color).toBe("red");
    expect(link).not.toHaveAttribute("type");
    await expectNoA11yViolations(container);
  });

  it("goes while scrolling down and comes back upwards", async () => {
    const page = document.documentElement;
    Object.defineProperty(page, "clientHeight", { configurable: true, value: 500 });
    Object.defineProperty(page, "scrollHeight", { configurable: true, value: 5000 });
    const scroll = (top: number) =>
      act(async () => {
        page.scrollTop = top;
        document.dispatchEvent(new Event("scroll"));
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      });
    render(
      <>
        <FloatingButton aria-label="Hides" hideOnScroll />
        <FloatingButton aria-label="Stays" />
      </>,
    );
    const hides = screen.getByRole("button", { name: "Hides" });
    expect(hides).not.toHaveAttribute("data-away");
    await scroll(600);
    expect(hides).toHaveAttribute("data-away");
    expect(screen.getByRole("button", { name: "Stays" })).not.toHaveAttribute("data-away");
    await scroll(500);
    expect(hides).not.toHaveAttribute("data-away");
    page.scrollTop = 0;
    Reflect.deleteProperty(page, "clientHeight");
    Reflect.deleteProperty(page, "scrollHeight");
  });
});

describe("SpeedDial", () => {
  it("opens on a press, never under a pointer or with the focus", async () => {
    render(<Dial />);
    await userEvent.hover(trigger());
    act(() => trigger().focus());
    expect(screen.queryByRole("menu")).toBeNull();
    await userEvent.click(trigger());
    expect(await screen.findByRole("menu", { name: "Create" })).toBeVisible();
    expect(item("Document")).toHaveAttribute("href", "#new");
    await expectNoA11yViolations(document.body);
  });

  it("closes after a choice and gives the focus back", async () => {
    const onFolder = vi.fn();
    const onOpenChange = vi.fn();
    render(<Dial onFolder={onFolder} onOpenChange={onOpenChange} />);
    act(() => trigger().focus());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(item("Document")).toHaveFocus());
    await userEvent.keyboard("{ArrowDown}");
    expect(item("Folder")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onFolder).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger()).toHaveFocus();
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false]);
  });

  it("leaves a disabled action in the list", async () => {
    render(<Dial defaultOpen />);
    const full = await screen.findByRole("menuitem", { name: "Upload: storage is full" });
    expect(full).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(full, { pointerEventsCheck: 0 });
    expect(screen.getByRole("menu")).toBeInTheDocument();
  });

  it.each([
    ["ltr", "start", "{ArrowRight}"],
    ["rtl", "end", "{ArrowLeft}"],
  ] as const)("arrows follow the direction, %s", async (dir, direction, next) => {
    render(
      <DirectionProvider direction={dir}>
        <Dial content={{ direction }} />
      </DirectionProvider>,
    );
    act(() => trigger().focus());
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(item("Document")).toHaveFocus());
    await userEvent.keyboard(next);
    expect(item("Folder")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    expect(item("Folder")).toHaveFocus();
  });

  it("names every action in the page, also when only a tooltip shows it", async () => {
    render(<Dial defaultOpen content={{ labels: "tooltip" }} />);
    await screen.findByRole("menu");
    for (const name of ["Document", "Folder"]) {
      expect(item(name)).toHaveTextContent(name);
      expect(item(name).querySelector("[data-slot=speed-dial-item-label]")).toHaveClass("sr-only");
    }
  });

  it("opens away from its edge, unless told otherwise", async () => {
    const { rerender } = render(<Dial defaultOpen />);
    const menu = await screen.findByRole("menu");
    expect(menu).toHaveAttribute("data-direction", "up");
    rerender(<Dial trigger={{ position: "top-start" }} />);
    expect(menu).toHaveAttribute("data-direction", "down");
    rerender(<Dial content={{ direction: "start" }} />);
    expect(menu).toHaveAttribute("data-direction", "start");
  });

  it("says in development that there are too many", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const more = Array.from({ length: 4 }, (_, i) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: they never change places
      <SpeedDialItem key={i} icon={null}>
        {`More ${i}`}
      </SpeedDialItem>
    ));
    render(<Dial more={more} />);
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("open a Menu"));
  });

  it("shows an icon of yours, which gives way to a cross", () => {
    render(<Dial trigger={{ icon: <svg data-testid="own" />, shape: "pill", children: "New" }} />);
    expect(screen.getByTestId("own")).toBeInTheDocument();
    expect(trigger().querySelector("[data-slot=plus-toggle-icon]")).toHaveAttribute("data-on");
    expect(trigger()).toHaveTextContent("New");
    expect(trigger()).toHaveAttribute("data-slot", "speed-dial-trigger");
  });

  it("throws for a part outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<SpeedDialTrigger />)).toThrow("must be inside a SpeedDial");
  });
});
