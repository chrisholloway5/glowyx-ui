// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, expect, it } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteHeaderOnePage, SiteHeaderOnePageBar } from "./site-header-one-page";
import * as data from "./site-header-one-page-data";

afterEach(cleanup);

testSectionContract(SiteHeaderOnePage, {
  landmark: "banner",
  level: 0,
  optional: { brand: null, action: null, parts: [] },
  data,
  // The bar at the foot says these.
  later: [data.labels.place, data.labels.start, data.labels.position(1, 5)],
});

it("has a link to each part, and the same ones in the list at the foot", async () => {
  render(
    <>
      <SiteHeaderOnePage />
      <SiteHeaderOnePageBar />
    </>,
  );
  const bar = screen.getByRole("navigation", { name: "Parts of this page" });
  const addresses = (root: HTMLElement) =>
    within(root)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
  expect(addresses(bar)).toEqual(data.parts.map(({ id }) => `#${id}`));
  fireEvent.click(screen.getByRole("button", { name: /On this page/ }));
  const list = await screen.findByRole("dialog", { name: "Parts of this page" });
  expect(addresses(list)).toEqual(addresses(bar));
});

it("shows the action at once when no button of the page does the same", () => {
  render(<SiteHeaderOnePage />);
  expect(screen.getByRole("link", { name: "Get a ticket" }).className).not.toContain("invisible");
});

it("keeps the action away until the opening's own button is out of sight", () => {
  installObserverMocks();
  render(
    <>
      <SiteHeaderOnePage opening="buy" />
      <a id="buy" href="#tickets">
        Buy
      </a>
    </>,
  );
  expect(screen.getByText("Get a ticket").className).toContain("invisible");
});

it("shows it when there is no such button", async () => {
  render(<SiteHeaderOnePage opening="nowhere" />);
  await waitFor(() =>
    expect(screen.getByText("Get a ticket").className).not.toContain("invisible"),
  );
});

/** The window from which on the links stand in the header, by its own word and by the class of the links. */
const linksFrom = (props: Partial<ComponentProps<typeof SiteHeaderOnePage>>) => {
  cleanup();
  render(<SiteHeaderOnePage {...props} />);
  const said = screen.getByRole("banner").getAttribute("data-links-from");
  const { classList } = screen.getByRole("navigation", { name: "Parts of this page" });
  if (said) expect(classList).toContain(`max-${said}:hidden`);
  else expect(classList).toContain("hidden");
  return said;
};

it("has the links in the header as soon as they fit beside the logo and the button", () => {
  const two = data.parts.slice(0, 2);
  expect(linksFrom({ parts: two, action: null })).toBe("md");
  expect(linksFrom({})).toBe("lg");
  expect(linksFrom({ logoWidth: 18 })).toBe("xl");
  const loud = data.parts.map(({ id, label }) => ({ id, label: `${label.toUpperCase()} TOO` }));
  expect(linksFrom({ parts: loud })).toBe("xl");
  const many = Array.from({ length: 12 }, (_, at) => ({
    id: `p${at}`,
    label: `Part number ${at}`,
  }));
  expect(linksFrom({ parts: many })).toBeNull();
});

it("has a bar in another language, with attributes of its own, and none without parts", async () => {
  const words = {
    parts: "Teile der Seite",
    place: "Wo Sie sind",
    start: "Auf dieser Seite",
    position: (at: number, count: number) => `${at} von ${count}`,
  };
  const { container, rerender } = render(
    <SiteHeaderOnePageBar labels={words} id="foot" className="mine" />,
  );
  const bar = screen.getByRole("navigation", { name: "Wo Sie sind" });
  expect(bar.id).toBe("foot");
  expect([...bar.classList].at(-1)).toBe("mine");
  fireEvent.click(within(bar).getByRole("button", { name: /Auf dieser Seite/ }));
  expect(await screen.findByRole("dialog", { name: "Teile der Seite" })).toBeTruthy();
  rerender(<SiteHeaderOnePageBar parts={[]} />);
  expect(container.childElementCount).toBe(0);
});
