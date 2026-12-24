import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  SceneBoard,
  SceneCalendar,
  SceneChart,
  SceneChat,
  SceneChecklist,
  SceneEditor,
  SceneFlow,
  SceneInbox,
  SceneMap,
  SceneProfile,
  SceneTable,
} from "./sample-scenes.js";

const screens = {
  SceneInbox,
  SceneBoard,
  SceneChart,
  SceneCalendar,
  SceneChecklist,
  SceneChat,
  SceneTable,
  SceneMap,
  SceneProfile,
  SceneFlow,
  SceneEditor,
};
const phones = { SceneChecklist, SceneChat, SceneChart, SceneCalendar };

const lit = () => document.querySelectorAll("[data-lit]");
const parts = () => document.querySelectorAll('[data-slot="sample-scenes-part"]');
const drawing = () =>
  document.querySelector<HTMLElement>('[data-slot="sample-scenes-drawing"]') as HTMLElement;

afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(Object.entries(screens))("%s", (_name, Scene) => {
  it("is one named image with one part lit, and nothing in it that takes focus", () => {
    render(<Scene />);
    const image = screen.getByRole("img");
    expect(image).toHaveAccessibleName(/^An? .+ (with|and) one .+marked$/);
    expect(lit()).toHaveLength(1);
    expect(image.children).toHaveLength(1);
    expect(drawing()).toHaveAttribute("aria-hidden", "true");
    expect(
      image.querySelectorAll("a, button, input, select, textarea, [tabindex], [role]"),
    ).toHaveLength(0);
  });

  it("lights each of its parts in turn, in every picture", () => {
    for (const ratio of ["standard", "wide"] as const) {
      for (const density of ["full", "compact"] as const) {
        const look = { ratio, density };
        const { rerender, unmount } = render(<Scene {...look} highlight={null} />);
        const count = parts().length;
        expect(count).toBeGreaterThan(2);
        // The numbers run from 0 without a hole, whatever a smaller picture leaves out.
        expect(
          [...parts()].map((el) => Number(el.getAttribute("data-part"))).sort((a, b) => a - b),
        ).toEqual(Array.from({ length: count }, (_, i) => i));
        rerender(<Scene {...look} highlight={count - 1} />);
        expect(lit()).toHaveLength(1);
        expect(lit()[0]).toHaveAttribute("data-part", String(count - 1));
        rerender(<Scene {...look} highlight={count} />);
        expect(lit()).toHaveLength(0);
        unmount();
      }
    }
  });

  it("doesn't say that something is marked when nothing is", () => {
    const { rerender } = render(<Scene highlight={null} />);
    for (const highlight of [null, -1, 99, 1.5, Number.NaN]) {
      rerender(<Scene highlight={highlight} />);
      expect(lit()).toHaveLength(0);
      expect(screen.getByRole("img")).not.toHaveAccessibleName(/marked/);
    }
  });

  it("renders on a server without a word, and hydrates as it is", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const root = document.body.appendChild(document.createElement("div"));
    root.innerHTML = renderToString(<Scene />);
    const { unmount } = render(<Scene />, { container: root, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    unmount();
    root.remove();
  });
});

describe.each(Object.entries(phones))("%s on a phone", (_name, Scene) => {
  it("has the same name and lights the same way", () => {
    render(<Scene ratio="phone" />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/marked$/);
    expect(screen.getByRole("img")).toHaveAttribute("data-ratio", "phone");
    expect(lit()).toHaveLength(1);
  });
});

describe("Sample Scenes", () => {
  it("takes a label, and an empty one hides it", () => {
    const { rerender, container } = render(<SceneBoard label="The plan for the open house" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("The plan for the open house");
    rerender(<SceneBoard label="" />);
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(container.firstElementChild).not.toHaveAttribute("aria-label");
  });

  it("keeps its name when it is cropped", () => {
    render(<SceneBoard crop="end" />);
    expect(screen.getByRole("img")).toHaveAccessibleName("A planning board with one card marked");
  });

  it("warns once of a crop on a phone, and doesn't crop it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<SceneChat ratio="phone" crop="start" />);
    rerender(<SceneChat ratio="phone" crop="end" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.lastCall?.[0]).toContain('"chat"');
    expect(screen.getByRole("img").className).not.toContain("scenes-crop:1");
    expect(drawing().className).not.toContain("scale-");
  });

  it("draws a scene without a phone screen at 4:3 when asked for one", () => {
    // @ts-expect-error: only four scenes have it.
    render(<SceneBoard ratio="phone" />);
    expect(screen.getByRole("img")).toHaveAttribute("data-ratio", "standard");
  });

  it("merges className last, takes the props of a div and forwards ref", () => {
    const ref = createRef<HTMLElement>();
    render(<SceneMap ref={ref} className="aspect-auto h-full" id="map" data-testid="map" />);
    const map = screen.getByTestId("map");
    expect(ref.current).toBe(map);
    expect(map).toHaveAttribute("id", "map");
    expect(map.className).toMatch(/(^|\s)aspect-auto h-full$/);
    expect(map.className).not.toContain("aspect-4/3");
  });

  it("opens the message that is lit", () => {
    render(<SceneInbox highlight={3} />);
    expect(screen.getAllByText("Lunch on the roof")).toHaveLength(2);
  });

  it("marks everything it styles as ours", () => {
    render(
      <>
        {Object.entries(screens).map(([name, Scene]) => (
          <Scene key={name} />
        ))}
        <SceneChat ratio="phone" />
      </>,
    );
    expect(document.querySelectorAll("body > div [class]:not([data-slot])")).toHaveLength(0);
  });

  it("has no axe violations", async () => {
    render(
      <>
        <SceneBoard />
        <SceneEditor label="" />
      </>,
    );
    await expectNoA11yViolations(document.body);
  });
});
