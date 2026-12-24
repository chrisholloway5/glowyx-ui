import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  Timeline,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "./timeline.js";

const order = [
  { id: "paid", title: "Paid", time: "Mon 21 Dec", dateTime: "2026-12-21", state: "done" },
  { id: "sent", title: "Sent", time: "Tue", state: "current", description: "From Leeds" },
  { id: "there", title: "Delivered", state: "upcoming" },
] as const;

const rows = () => screen.getAllByRole("listitem");

describe("Timeline", () => {
  it("is an ordered list whose states are read before the titles", async () => {
    const { container } = render(<Timeline label="Your order" items={order} />);
    const list = screen.getByRole("list", { name: "Your order" });
    expect(list.tagName).toBe("OL");
    expect(rows().map((row) => row.textContent)).toEqual([
      "DonePaidMon 21 Dec",
      "CurrentSentTueFrom Leeds",
      "To comeDelivered",
    ]);
    expect(rows().map((row) => row.getAttribute("aria-current"))).toEqual([null, "step", null]);
    await expectNoA11yViolations(container);
  });

  it("speaks another language, and says nothing for an event without a state", () => {
    render(
      <Timeline
        labels={{ done: "Erledigt" }}
        items={[
          { id: "1", title: "Bezahlt", state: "done" },
          { id: "2", title: "Notiz" },
        ]}
      />,
    );
    expect(rows().map((row) => row.textContent)).toEqual(["ErledigtBezahlt", "Notiz"]);
  });

  it("has a time element only for a time that machines can read", () => {
    render(<Timeline items={order} />);
    expect(screen.getByText("Mon 21 Dec")).toHaveAttribute("datetime", "2026-12-21");
    expect(screen.getByText("Mon 21 Dec").tagName).toBe("TIME");
    expect(screen.getByText("Tue").tagName).toBe("SPAN");
  });

  it("makes room for icons when an entry has one", () => {
    const { rerender } = render(<Timeline items={order} />);
    expect(screen.getByRole("list")).toHaveAttribute("data-marker", "dot");
    rerender(<Timeline items={[{ id: "1", title: "Signed", icon: <svg data-testid="pen" /> }]} />);
    expect(screen.getByRole("list")).toHaveAttribute("data-marker", "icon");
    expect(screen.getByTestId("pen").parentElement).toHaveAttribute("data-slot", "timeline-marker");
  });

  it("keeps a timeline inside an entry to its own looks", () => {
    render(
      <Timeline align="end">
        <TimelineItem state="done">
          <TimelineMarker />
          <TimelineContent>
            <TimelineTitle>Outer</TimelineTitle>
            <Timeline label="Inner" items={[{ id: "1", title: "Inner event" }]} />
          </TimelineContent>
        </TimelineItem>
      </Timeline>,
    );
    const inner = within(screen.getByRole("list", { name: "Inner" })).getByRole("listitem");
    const content = inner.querySelector("[data-slot=timeline-content]");
    // Each look is asked for one step at a time.
    expect(content?.matches("[data-align=end]>*>*")).toBe(false);
    expect(content?.matches("[data-align=start]>*>*")).toBe(true);
  });

  it("is in a box that scrolls when it is horizontal, with className on the box", () => {
    const ref = createRef<HTMLOListElement>();
    render(<Timeline ref={ref} orientation="horizontal" items={order} className="mt-4" />);
    const box = document.querySelector("[data-slot=timeline-box]");
    expect(box).toHaveClass("mt-4");
    expect(box).toContainElement(ref.current);
    expect(ref.current).toHaveAttribute("data-slot", "timeline");
    expect(ref.current).not.toHaveClass("mt-4");
  });

  it("passes on what an ol takes, merges className last, renders other elements and on a server", () => {
    render(
      <Timeline reversed className="gap-2" id="years">
        <TimelineItem>
          <TimelineMarker />
          <TimelineContent>
            <TimelineTitle render={<h3 />}>Opened</TimelineTitle>
            <TimelineTime dateTime="2019">2019</TimelineTime>
          </TimelineContent>
        </TimelineItem>
      </Timeline>,
    );
    expect(screen.getByRole("list")).toHaveAttribute("reversed");
    expect(screen.getByRole("list")).toHaveClass("gap-2");
    expect(screen.getByRole("list")).toHaveAttribute("id", "years");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Opened");
    expect(renderToString(<Timeline items={order} />)).toContain("Delivered");
  });
});
