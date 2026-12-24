import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "./avatar.js";
import { Presence, PresenceDot, type PresenceStatus } from "./presence.js";

const NOW = Date.parse("2026-12-24T12:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
});
afterEach(() => {
  vi.useRealTimers();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const dot = () => document.querySelector<SVGElement>("[data-slot=presence-dot]");
const root = () => document.querySelector<HTMLElement>("[data-slot=presence]");

const ana = (
  <Avatar role="img" aria-label="Ana Reyes">
    <AvatarFallback>AR</AvatarFallback>
  </Avatar>
);

describe("Presence", () => {
  it("draws each state in a shape of its own", () => {
    const shapes = (["online", "away", "busy", "offline"] as const).map((status) => {
      const { unmount } = render(<PresenceDot status={status} />);
      const shape = dot()?.querySelector("path")?.getAttribute("d");
      unmount();
      return shape;
    });
    expect(shapes).not.toContain(undefined);
    expect(new Set(shapes).size).toBe(4);
  });

  it("says the state after the person's name", () => {
    render(<Presence status="online">{ana}</Presence>);
    expect(root()).toHaveTextContent(/^AR, Online$/);
    expect(dot()?.closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("shows its word when it stands alone, and hides it with showLabel false", () => {
    const { rerender } = render(<Presence status="busy" />);
    expect(screen.getByText("Busy")).not.toHaveClass("sr-only");
    rerender(<Presence status="busy" showLabel={false} />);
    expect(screen.getByText("Busy")).toHaveClass("sr-only");
  });

  it("shows the word beside an avatar with showLabel, once", () => {
    render(
      <Presence status="away" showLabel>
        {ana}
      </Presence>,
    );
    expect(screen.getAllByText(/Away/)).toHaveLength(1);
    expect(screen.getByText("Away")).not.toHaveClass("sr-only");
  });

  it("draws nothing for unknown, and leaves the avatar whole", () => {
    const { container, rerender } = render(<Presence />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Presence>{ana}</Presence>);
    expect(dot()).toBeNull();
    expect(root()).toHaveTextContent(/^AR$/);
    expect(document.querySelector("[data-slot=avatar-mark-badge]")).toBeNull();
    expect(render(<PresenceDot />).container).toBeEmptyDOMElement();
  });

  it("doesn't draw a flip shorter than a second", () => {
    const { rerender } = render(<Presence status="online" />);
    rerender(<Presence status="offline" />);
    wait(900);
    expect(root()).toHaveTextContent("Online");
    rerender(<Presence status="online" />);
    wait(5000);
    expect(root()).toHaveTextContent("Online");
    rerender(<Presence status="offline" />);
    wait(1000);
    expect(root()).toHaveTextContent("Offline");
  });

  it("draws the first answer at once, and every one with delay 0", () => {
    const { rerender } = render(<Presence status="unknown" />);
    rerender(<Presence status="away" />);
    expect(root()).toHaveTextContent("Away");
    rerender(<Presence status="busy" delay={0} />);
    expect(root()).toHaveTextContent("Busy");
  });

  it("keeps the avatar when the state changes, or its picture would load again", () => {
    const { rerender } = render(<Presence delay={0}>{ana}</Presence>);
    const avatar = screen.getByRole("img", { name: "Ana Reyes" });
    for (const status of ["online", "offline", "unknown"] as const) {
      rerender(
        <Presence delay={0} status={status}>
          {ana}
        </Presence>,
      );
      expect(screen.getByRole("img", { name: "Ana Reyes" })).toBe(avatar);
    }
  });

  it("says when somebody who is offline was there", () => {
    const seen = { status: "offline", locale: "en-US", timeZone: "UTC" } as const;
    const { rerender } = render(<Presence {...seen} lastSeen="2026-12-24T11:55:00Z" />);
    expect(root()).toHaveTextContent("Last seen 5 min. ago");
    expect(document.querySelector("time")).toHaveAttribute("datetime", "2026-12-24T11:55:00.000Z");
    // Older than a week it is the date.
    rerender(<Presence {...seen} lastSeen="2026-12-01T11:55:00Z" />);
    expect(root()).toHaveTextContent("Last seen Dec 1, 2026");
    // A clock that is off.
    rerender(<Presence {...seen} lastSeen="2026-12-24T14:00:00Z" />);
    expect(root()).toHaveTextContent("Last seen just now");
    // Where they are it is tomorrow already.
    rerender(<Presence {...seen} lastSeen="2026-12-25" />);
    expect(root()).toHaveTextContent("Last seen today");
    rerender(<Presence {...seen} status="online" delay={0} lastSeen="2026-12-24T11:55:00Z" />);
    expect(root()).toHaveTextContent(/^Online$/);
  });

  it("falls back to the word when the time can't be read", () => {
    render(<Presence status="offline" lastSeen={null} />);
    expect(root()).toHaveTextContent(/^Offline$/);
  });

  it("takes words of the caller's", () => {
    const labels = {
      online: "Verfügbar",
      lastSeen: (time: React.ReactNode) => <>Zuletzt {time}</>,
    };
    const { rerender } = render(<Presence status="online" labels={labels} />);
    expect(root()).toHaveTextContent("Verfügbar");
    rerender(<Presence status="online" labels={labels} label="Am Schalter" />);
    expect(root()).toHaveTextContent("Am Schalter");
    rerender(
      <Presence status="online" label="">
        {ana}
      </Presence>,
    );
    expect(root()).toHaveTextContent(/^AR$/);
  });

  it("sends waves only when somebody comes online", () => {
    const waves = () => document.querySelector("[data-slot=presence-waves]");
    const at = (status: PresenceStatus) => <Presence status={status} pulse delay={0} />;
    const { rerender } = render(at("online"));
    expect(waves()).toBeNull();
    rerender(at("away"));
    rerender(at("online"));
    expect(waves()).toHaveClass("motion-reduce:hidden");
    rerender(at("busy"));
    expect(waves()).toBeNull();
    // The first answer isn't an arrival.
    rerender(at("unknown"));
    rerender(at("online"));
    expect(waves()).toBeNull();
  });

  it("forwards its ref and merges className, alone and round an avatar", () => {
    const ref = createRef<HTMLSpanElement>();
    const { rerender } = render(<Presence ref={ref} status="online" className="gap-4" id="a" />);
    expect(ref.current).toBe(root());
    expect(ref.current).toHaveClass("gap-4");
    rerender(
      <Presence ref={ref} status="online" className="m-4" id="b">
        {ana}
      </Presence>,
    );
    expect(ref.current).toBe(root());
    expect(ref.current).toHaveClass("m-4");
    expect(ref.current).toHaveAttribute("id", "b");
    expect(ref.current).toHaveAttribute("data-status", "online");
  });

  it("is drawn whole on a server", () => {
    const html = renderToString(<Presence status="offline" lastSeen="2026-12-24T11:55:00Z" />);
    expect(html).toContain("Last seen");
  });

  it("has no axe violations", async () => {
    vi.useRealTimers();
    const { container } = render(
      <AvatarGroup>
        <Presence status="online">
          <Avatar>
            <AvatarImage src="a.png" alt="Ana Reyes" />
            <AvatarFallback>AR</AvatarFallback>
          </Avatar>
        </Presence>
        <Presence status="offline" lastSeen="2026-12-24T11:55:00Z" />
      </AvatarGroup>,
    );
    await expectNoA11yViolations(container);
  });
});
