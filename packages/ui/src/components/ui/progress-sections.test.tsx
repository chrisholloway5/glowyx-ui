import { render, screen, within } from "@testing-library/react";
import { createRef, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  ProgressLegend,
  ProgressMarker,
  ProgressSection,
  ProgressSections,
  type ProgressSectionsProps,
} from "./progress-sections.js";

const Storage = (props: Partial<ProgressSectionsProps>) => (
  <ProgressSections label="Storage" locale="en-GB" {...props}>
    <ProgressSection value={40} label="Photos" />
    <ProgressSection value={25} label="Videos" />
    <ProgressSection value={5} label="Mail" />
    {props.children}
  </ProgressSections>
);

const sections = () => [
  ...document.querySelectorAll<HTMLElement>("[data-slot=progress-section]:not([hidden])"),
];
/** The share of the track, as the browser is told it. */
const shares = () => sections().map(({ style }) => Number(style.flexGrow));
const legend = () =>
  screen.getAllByRole("listitem").map((item) => item.textContent?.replace(/\s/g, " "));

const Photos = ({ value }: { value: number }) => <ProgressSection value={value} label="Photos" />;

afterEach(() => vi.restoreAllMocks());

describe("ProgressSections", () => {
  it("is one image whose name holds every section and its share", () => {
    render(<Storage />);
    expect(
      screen.getByRole("img", { name: "Storage, Photos 40%, Videos 25%, Mail 5%" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    expect(shares()).toEqual([0.4, 0.25, 0.05]);
  });

  it("says the figures in a legend, and then only the label in the bar's name", () => {
    render(<Storage legend="below" />);
    expect(screen.getByRole("img", { name: "Storage" })).toBeInTheDocument();
    expect(legend()).toEqual(["Photos 40%", "Videos 25%", "Mail 5%"]);
  });

  it("writes figures in a unit and a language, against a max of its own", () => {
    const unit = { style: "unit", unit: "gigabyte" } as const;
    render(<Storage legend="end" max={200} format={unit} locale="de" />);
    expect(legend()).toEqual(["Photos 40 GB", "Videos 25 GB", "Mail 5 GB"]);
    expect(shares()).toEqual([0.2, 0.125, 0.025]);
  });

  it("makes sections that are over the maximum fit, keeps their figures and warns once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { rerender } = render(<Storage max={50} legend="below" />);
    expect(shares().reduce((sum, share) => sum + share)).toBeCloseTo(1);
    expect(legend()).toEqual(["Photos 80%", "Videos 50%", "Mail 10%"]);
    rerender(<Storage max={50} legend="below" size="lg" />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"Storage" add up to 70');
  });

  it("says nothing of tenths that don't add up exactly", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <ProgressSections label="Votes" max={0.3}>
        <ProgressSection value={0.1} label="Yes" />
        <ProgressSection value={0.2} label="No" />
      </ProgressSections>,
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it("gives a little a share that isn't nothing", () => {
    render(
      <ProgressSections label="Storage" legend="below" locale="en-GB">
        <ProgressSection value={0.24} label="Notes" />
        <ProgressSection value={0} label="Music" />
        <ProgressSection value={-3} label="Wrong" />
        <ProgressSection value={Number.NaN} label="Unknown" />
      </ProgressSections>,
    );
    expect(legend()).toEqual(["Notes 0.2%", "Music 0%", "Wrong 0%", "Unknown 0%"]);
    // The others leave neither a piece nor a gap.
    expect(sections()).toHaveLength(1);
    expect(sections()[0]).toHaveClass("min-w-0.5");
  });

  it("keeps the place of a section that is empty, so that the others keep their colours", () => {
    render(
      <ProgressSections label="Storage" legend="below">
        <ProgressSection value={0} label="Photos" />
        <ProgressMarker value={80} label="Limit" />
        <ProgressSection value={20} label="Videos" />
      </ProgressSections>,
    );
    const places = (selector: string) =>
      [...(document.querySelector(selector)?.children ?? [])].map((one) => one.tagName);
    expect(places("[data-slot=progress-sections-track]")).toHaveLength(3);
    expect(places("[data-slot=progress-legend]")).toHaveLength(3);
  });

  it("puts a marker where it belongs, and says what it is", () => {
    const { rerender } = render(
      <Storage>
        <ProgressMarker value={80} label="Limit" />
      </Storage>,
    );
    const marker = () => document.querySelector<HTMLElement>("[data-slot=progress-marker]");
    expect(marker()?.style.insetInlineStart).toBe("80%");
    expect(screen.getByRole("img").getAttribute("aria-labelledby")).not.toBeNull();
    expect(screen.getByRole("img")).toHaveAccessibleName(/, Limit 80%$/);
    rerender(
      <Storage legend="below">
        <ProgressMarker value={250} label="Limit" />
      </Storage>,
    );
    expect(marker()?.style.insetInlineStart).toBe("100%");
    expect(legend()).toContain("Limit 250%");
  });

  it("moves a marker along with sections that are over the maximum", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <Storage max={35}>
        <ProgressMarker value={35} label="Limit" />
      </Storage>,
    );
    // 70 in all are drawn, so 35 is in the middle.
    expect(
      document.querySelector<HTMLElement>("[data-slot=progress-marker]")?.style.insetInlineStart,
    ).toBe("50%");
  });

  it("shows words in the bar only when it is high enough for them", () => {
    const bar = (size: "md" | "lg") => (
      <ProgressSections label="Votes" size={size}>
        <ProgressSection value={62} label="For">
          62%
        </ProgressSection>
      </ProgressSections>
    );
    const { rerender } = render(bar("md"));
    expect(screen.queryByText("62%")).toBeNull();
    rerender(bar("lg"));
    expect(screen.getByText("62%")).toBeInTheDocument();
  });

  it("counts a section that a component of the caller's draws, and follows it", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const bar = (value: number) => (
      <ProgressSections label="Storage" max={20} legend="below" locale="en-GB">
        <Photos value={value} />
        <ProgressMarker value={20} label="Limit" />
      </ProgressSections>
    );
    const marker = () => document.querySelector<HTMLElement>("[data-slot=progress-marker]");
    const { rerender } = render(bar(10));
    expect(shares()).toEqual([0.5]);
    expect(marker()?.style.insetInlineStart).toBe("100%");
    rerender(bar(40));
    expect(shares()).toEqual([1]);
    expect(marker()?.style.insetInlineStart).toBe("50%");
    expect(legend()).toEqual(["Photos 200%", "Limit 100%"]);
  });

  it("takes a legend of the caller's own, in a place of its own", () => {
    const ref = createRef<HTMLElement>();
    render(
      <ProgressSections label="Storage" locale="en-GB">
        <ProgressSection value={40} label="Photos" tone="success" />
        <ProgressSection value={60} label="Free" tone="empty" />
        <ProgressLegend ref={ref} className="mt-4" aria-label="By kind" />
      </ProgressSections>,
    );
    const list = screen.getByRole("list", { name: "By kind" });
    expect(list).toBe(ref.current);
    expect(list).toHaveClass("mt-4");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(list.closest("[role=img]")).toBeNull();
  });

  it("hands refs, classes and attributes to the section and the marker in the bar", () => {
    const section = createRef<HTMLDivElement>();
    const marker = createRef<HTMLDivElement>();
    render(
      <ProgressSections label="Storage" className="max-w-sm" data-testid="all">
        <ProgressSection ref={section} value={40} label="Photos" className="opacity-50" />
        <ProgressMarker ref={marker} value={80} label="Limit" className="bg-error" />
      </ProgressSections>,
    );
    expect(section.current).toHaveClass("opacity-50");
    expect(marker.current).toHaveClass("bg-error");
    expect(screen.getByTestId("all")).toHaveClass("max-w-sm");
  });

  it("is drawn whole by a server, and has no violations", async () => {
    const html = renderToString(<Storage legend="below" />);
    expect(html).toContain("flex-grow:0.4");
    expect(html).toContain("Photos");
    const { container } = render(
      <StrictMode>
        <Storage legend="end">
          <ProgressMarker value={80} label="Limit" />
        </Storage>
      </StrictMode>,
    );
    await expectNoA11yViolations(container);
  });
});
