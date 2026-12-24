import { act, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { encodeRemembered } from "../../lib/remembered.js";
import { Banner, BannerActions, BannerClose, BannerContent, type BannerProps } from "./banner.js";
import { Button } from "./button.js";

function Notice({ children, ...props }: BannerProps) {
  return (
    <Banner {...props}>
      <BannerContent>{children ?? "Maintenance tonight from 22:00."}</BannerContent>
      <BannerActions>
        <Button size="sm" variant="outline">
          Details
        </Button>
      </BannerActions>
      <BannerClose />
    </Banner>
  );
}

const banner = () => screen.queryByRole("region", { name: "Announcement" });
const closeButton = () => screen.getByRole("button", { name: "Dismiss" });

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("Banner", () => {
  it("is a named region without a live role, and hands on class, props and ref", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <Banner ref={ref} className="border-b-4" id="tonight">
        <BannerContent>Maintenance tonight from 22:00.</BannerContent>
        <BannerClose />
      </Banner>,
    );
    expect(ref.current).toBe(banner());
    expect(banner()).toHaveClass("border-b-4", "bg-primary");
    expect(banner()).toHaveAttribute("id", "tonight");
    expect(container.querySelector("[role=status],[role=alert]")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("says the meaning of a colour in words", () => {
    const { rerender } = render(<Notice tone="warning" />);
    expect(banner()).toHaveTextContent("Warning: Maintenance tonight");
    expect(banner()?.querySelector("[data-slot=banner-icon] svg")).not.toBeNull();
    rerender(<Notice tone="warning" toneLabel="Achtung:" icon={null} />);
    expect(banner()).toHaveTextContent("Achtung: Maintenance tonight");
    expect(banner()?.querySelector("[data-slot=banner-icon]")).toBeNull();
    rerender(<Notice tone="info" />);
    expect(banner()).not.toHaveTextContent(":M");
    expect(banner()?.querySelector("[data-slot=banner-tone]")).toBeNull();
  });

  it("closes, and tells why", async () => {
    const onOpenChange = vi.fn();
    render(<Notice onOpenChange={onOpenChange} />);
    await userEvent.click(closeButton());
    expect(banner()).toBeNull();
    expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.objectContaining({ reason: "close-press", event: expect.any(Event) }),
    );
  });

  it("stays when the owner cancels, prevents or holds the state", async () => {
    const { rerender } = render(<Notice onOpenChange={(_, details) => details.cancel()} />);
    await userEvent.click(closeButton());
    expect(banner()).not.toBeNull();
    rerender(<Notice open />);
    await userEvent.click(closeButton());
    expect(banner()).not.toBeNull();
    rerender(<Notice open={false} />);
    expect(banner()).toBeNull();
    rerender(
      <Banner>
        <BannerClose onClick={(event) => event.preventDefault()} />
      </Banner>,
    );
    await userEvent.click(closeButton());
    expect(banner()).not.toBeNull();
  });

  it("hands the focus on when it was closed from the keyboard", async () => {
    render(
      <>
        <a href="#before">Before</a>
        <Notice />
        <a href="#after">After</a>
      </>,
    );
    closeButton().focus();
    await userEvent.keyboard("{Enter}");
    expect(banner()).toBeNull();
    expect(screen.getByRole("link", { name: "After" })).toHaveFocus();
  });

  it("throws for a part outside", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => render(<BannerClose />)).toThrow("BannerClose must be inside a Banner");
  });
});

describe("a Banner that remembers", () => {
  const close = (version?: number) =>
    localStorage.setItem("maintenance", encodeRemembered(true, version));

  /** Takes a server's page over, and notes each time the banner was in it. */
  async function takeOver(props: BannerProps) {
    const page = document.body.appendChild(document.createElement("div"));
    page.innerHTML = renderToString(<Notice {...props} />);
    const sent = page.querySelector("section") !== null;
    let drawn = 0;
    const observer = new MutationObserver((changes) => {
      for (const { addedNodes } of changes) {
        for (const node of addedNodes) if (node instanceof HTMLElement) drawn += 1;
      }
    });
    observer.observe(page, { childList: true, subtree: true });
    const error = vi.spyOn(console, "error");
    const root = await act(async () => hydrateRoot(page, <Notice {...props} />));
    await act(async () => {});
    observer.disconnect();
    expect(error).not.toHaveBeenCalled();
    const shown = page.querySelector("section") !== null;
    act(() => root.unmount());
    return { sent, drawn, shown };
  }

  it("draws nothing at all when it was closed yesterday", async () => {
    close();
    expect(await takeOver({ rememberAs: "maintenance" })).toEqual({
      sent: false,
      drawn: 0,
      shown: false,
    });
  });

  it("comes once the browser knows that it wasn't closed", async () => {
    expect(await takeOver({ rememberAs: "maintenance" })).toMatchObject({
      sent: false,
      shown: true,
    });
  });

  it("is in the server's page when that knows the answer", async () => {
    expect(await takeOver({ rememberAs: "maintenance", defaultOpen: true })).toMatchObject({
      sent: true,
      shown: true,
    });
    expect(await takeOver({ rememberAs: "maintenance", defaultOpen: false })).toMatchObject({
      sent: false,
      drawn: 0,
      shown: false,
    });
  });

  it("shows again with a new version, and stays closed after that one is closed", async () => {
    close(1);
    const { rerender, unmount } = render(<Notice rememberAs="maintenance" version={1} />);
    expect(banner()).toBeNull();
    rerender(<Notice rememberAs="maintenance" version={2} />);
    await userEvent.click(closeButton());
    expect(banner()).toBeNull();
    unmount();
    render(<Notice rememberAs="maintenance" version={2} />);
    expect(banner()).toBeNull();
  });
});

describe("a Banner that comes later", () => {
  const spoken = () => screen.getByRole("status").textContent;

  it("is said once, politely", () => {
    vi.useFakeTimers();
    const text = "The connection is slow.";
    const { rerender } = render(
      <Notice open={false} tone="warning">
        {text}
      </Notice>,
    );
    expect(spoken()).toBe("");
    rerender(
      <Notice open tone="warning">
        {text}
      </Notice>,
    );
    act(() => void vi.advanceTimersByTime(600));
    expect(spoken()).toBe(`Warning: ${text}`);
    act(() => void vi.advanceTimersByTime(6000));
    rerender(
      <Notice open tone="warning" size="sm">
        {text}
      </Notice>,
    );
    act(() => void vi.advanceTimersByTime(600));
    expect(spoken()).toBe("");
  });

  it("says nothing when it is there from the start", () => {
    vi.useFakeTimers();
    render(
      <StrictMode>
        <Notice open />
      </StrictMode>,
    );
    act(() => void vi.advanceTimersByTime(600));
    expect(spoken()).toBe("");
  });
});
