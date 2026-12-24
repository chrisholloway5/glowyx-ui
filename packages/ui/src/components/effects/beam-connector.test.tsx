import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testEffectContract } from "../../../test/effect-contract.js";
import { setReducedMotion, triggerResize } from "../../../test/observers.js";
import {
  BeamConnector,
  BeamConnectorLine,
  type BeamConnectorLineProps,
  BeamConnectorNode,
  type BeamConnectorProps,
} from "./beam-connector.js";

testEffectContract({
  slug: "beam-connector",
  continuous: true,
  render: (props) => (
    <BeamConnector {...props}>
      <BeamConnectorNode id="mail">Mail</BeamConnectorNode>
      <BeamConnectorNode id="hub">Hub</BeamConnectorNode>
      <BeamConnectorLine from="mail" to="hub" />
    </BeamConnector>
  ),
});

function Picture({
  lines = [{ from: "mail", to: "hub", shape: "straight" }],
  ...props
}: BeamConnectorProps & { lines?: BeamConnectorLineProps[] }) {
  return (
    <BeamConnector {...props}>
      <BeamConnectorNode id="mail">Mail</BeamConnectorNode>
      <BeamConnectorNode id="hub" render={<a href="#hub">Hub</a>} />
      <BeamConnectorNode id="far" label="Archive">
        Far
      </BeamConnectorNode>
      {lines.map((line, i) => (
        <BeamConnectorLine key={`${line.from}-${line.to}-${String(i)}`} {...line} />
      ))}
    </BeamConnector>
  );
}

describe("Beam Connector", () => {
  /** Where each node lies, by its text. All are 100 by 40. */
  let places: Record<string, [x: number, y: number] | null>;

  beforeEach(() => {
    places = { Mail: [0, 0], Hub: [300, 0], Far: [1300, 0] };
    const place = (el: HTMLElement) => places[el.textContent ?? ""];
    const mock = (name: "offsetLeft" | "offsetTop" | "offsetWidth" | "offsetHeight") =>
      vi.spyOn(HTMLElement.prototype, name, "get").mockImplementation(function (this: HTMLElement) {
        const at = place(this);
        if (!at) return 0;
        return { offsetLeft: at[0], offsetTop: at[1], offsetWidth: 100, offsetHeight: 40 }[name];
      });
    mock("offsetLeft");
    mock("offsetTop");
    mock("offsetWidth");
    mock("offsetHeight");
    vi.spyOn(HTMLElement.prototype, "offsetParent", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.parentElement;
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const show = async (props: Parameters<typeof Picture>[0] = {}) => {
    const view = render(<Picture {...props} />);
    await act(async () => {});
    return {
      ...view,
      update: async (next: Parameters<typeof Picture>[0]) => {
        view.rerender(<Picture {...next} />);
        await act(async () => {});
      },
    };
  };
  const root = () => document.querySelector("[data-glowyx-beam-connector]") as HTMLElement;
  const paths = () =>
    [...document.querySelectorAll("[data-beam-connector-line]")].map((line) =>
      [...line.querySelectorAll("path")].map((path) => path.getAttribute("d")),
    );
  const lanes = () => [...document.querySelectorAll<HTMLElement>("[data-pulse-lane]")];
  const secondsOf = (lane: HTMLElement | undefined) =>
    Number.parseFloat(lane?.style.getPropertyValue("--glowyx-path-pulse-duration") ?? "");

  it("joins the edges of two nodes, and nothing before a script has measured them", async () => {
    expect(renderToString(<Picture label="Tools" />)).not.toMatch(/<svg|<ul/);
    await show();
    expect(paths()).toEqual([["M100 20L300 20"]]);
    expect(lanes()).toHaveLength(1);
  });

  it("takes its lines along when a node moves", async () => {
    await show();
    places.Hub = [0, 200];
    act(() => triggerResize(root(), 120, 240));
    expect(paths()).toEqual([["M50 40L50 200"]]);
    expect(lanes()[0]).toHaveAttribute("data-pulse-lane", "y");
    places.Hub = [0, 300];
    await act(async () => {
      screen.getByText("Hub").style.marginTop = "100px";
    });
    expect(paths()).toEqual([["M50 40L50 300"]]);
  });

  it("hides the lines of a node that is hidden or gone", async () => {
    const lines: BeamConnectorLineProps[] = [
      { from: "mail", to: "hub" },
      { from: "hub", to: "far" },
    ];
    await show({ lines, label: "Tools" });
    expect(paths()).toHaveLength(2);
    places.Mail = null;
    act(() => triggerResize(root(), 900, 40));
    expect(paths()).toHaveLength(1);
    expect(screen.getAllByRole("listitem").map((el) => el.textContent)).toEqual(["Hub to Archive"]);
  });

  it("warns once of a node that never comes", async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<Picture lines={[{ from: "mail", to: "hbu" }]} />);
    act(() => vi.advanceTimersByTime(5000));
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain("hbu");
  });

  it("runs at one pace on a short line and on a long one", async () => {
    await show({
      lines: [
        { from: "mail", to: "hub", shape: "straight" },
        { from: "hub", to: "far", shape: "straight" },
      ],
    });
    const pace = lanes().map((lane) => {
      const light = Number.parseFloat(lane.style.getPropertyValue("--glowyx-path-pulse-length"));
      return (Number.parseFloat(lane.style.width) + light) / secondsOf(lane);
    });
    for (const one of pace) expect(one / 140).toBeCloseTo(1, 0.8);
    expect(secondsOf(lanes()[1])).toBeGreaterThan(2 * secondsOf(lanes()[0]));
  });

  it("goes faster for all, and for one", async () => {
    const { update } = await show();
    const plain = secondsOf(lanes()[0]);
    await update({ speed: 2 });
    expect(secondsOf(lanes()[0])).toBeCloseTo(plain / 2, 3);
    await update({ speed: 2, lines: [{ from: "mail", to: "hub", shape: "straight", speed: 2 }] });
    expect(secondsOf(lanes()[0])).toBeCloseTo(plain / 4, 3);
    await update({ lines: [{ from: "mail", to: "hub", speed: 0 }] });
    expect(lanes()).toHaveLength(0);
    expect(paths()).toHaveLength(1);
  });

  it.each([
    ["forward", [false]],
    ["back", [true]],
    ["both", [false, true]],
    ["none", []],
  ] as const)("sends the light %s", async (flow, back) => {
    await show({ lines: [{ from: "mail", to: "hub", flow }] });
    expect(lanes().map((lane) => lane.hasAttribute("data-pulse-back"))).toEqual(back);
  });

  it("sets two lines between the same nodes apart, whichever way they run", async () => {
    await show({
      lines: [
        { from: "mail", to: "hub", shape: "straight" },
        { from: "hub", to: "mail", shape: "straight" },
      ],
    });
    const [there, back] = paths().map(([d]) => d);
    expect(there).toMatch(/^M100 13\.3L300 13\.3$/);
    expect(back).toMatch(/^M300 26\.7L100 26\.7$/);
  });

  it("mirrors start and end from right to left", async () => {
    const lines: BeamConnectorLineProps[] = [
      { from: "mail", to: "hub", shape: "straight", fromSide: "end", toSide: "start" },
    ];
    const { unmount } = await show({ lines });
    expect(paths()).toEqual([["M100 20L300 20"]]);
    unmount();
    await show({ lines, style: { direction: "rtl" } });
    expect(paths()).toEqual([["M0 20L400 20"]]);
  });

  it("says its lines in words, and leaves the links in its nodes alone", async () => {
    await show({
      label: "Tools",
      lines: [
        { from: "mail", to: "hub" },
        { from: "hub", to: "far", flow: "back" },
        { from: "mail", to: "far", flow: "both" },
        { from: "mail", to: "hub", label: "New mail lands in the hub" },
      ],
    });
    expect(screen.getByRole("group", { name: "Tools" })).toBe(root());
    expect(screen.getAllByRole("listitem").map((el) => el.textContent)).toEqual([
      "Mail to Hub",
      "Archive to Hub",
      "Mail and Archive",
      "New mail lands in the hub",
    ]);
    expect(screen.getByRole("link", { name: "Hub" })).toBeVisible();
    expect(document.querySelector("svg")?.closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("says them in another language, and nothing at all without a label", async () => {
    const { unmount } = await show({
      label: "Werkzeuge",
      lineLabel: ({ from, to }) => `${from} an ${to}`,
    });
    expect(screen.getByRole("listitem")).toHaveTextContent("Mail an Hub");
    unmount();
    await show();
    expect(screen.queryByRole("group")).toBeNull();
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("shows arrows in place of the light with reduced motion", async () => {
    setReducedMotion(true);
    await show({ lines: [{ from: "mail", to: "hub", shape: "straight" }] });
    expect(lanes()).toHaveLength(0);
    expect(paths()).toEqual([["M100 20L297 20", "M292 24L297 20L292 16"]]);
  });

  it("does no more work for each line when there are many", async () => {
    const lines = Array.from({ length: 60 }, () => ({ from: "mail", to: "hub" }));
    const { update } = await show({ lines });
    const stringify = vi.spyOn(JSON, "stringify");
    await update({ lines });
    expect(stringify.mock.calls.length).toBeGreaterThan(0);
    expect(stringify.mock.calls.length).toBeLessThan(300);
    expect(paths()).toHaveLength(60);
  });

  it("writes no id into the page, so two pictures share none", async () => {
    render(
      <>
        <Picture />
        <Picture />
      </>,
    );
    await act(async () => {});
    expect(paths()).toHaveLength(2);
    expect(document.querySelectorAll("[data-glowyx-beam-connector] [id]")).toHaveLength(0);
  });
});
