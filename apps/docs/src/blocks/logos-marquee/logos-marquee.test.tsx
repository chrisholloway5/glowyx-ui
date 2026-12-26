// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, expect, it } from "vitest";
import { installObserverMocks } from "../../../../../packages/ui/test/observers";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { LogosMarquee } from "./logos-marquee";
import * as data from "./logos-marquee-data";

beforeAll(installObserverMocks);
afterEach(cleanup);

const linked = data.logos.map((one) => ({ ...one, href: `#${one.name}` }));

testSectionContract(LogosMarquee, {
  landmark: "none",
  level: 0,
  looks: [{ rows: 2 }, { bleed: false }, { logos: data.logos.slice(0, 3) }, { logos: linked }],
  data,
  later: [data.labels.start, data.labels.leadsTo],
});

const names = () => screen.getAllByRole("listitem").map((one) => one.textContent);

it("reads each mark once, in a list that its sentence names", () => {
  render(<LogosMarquee />);
  expect(screen.getByRole("list", { name: data.text.title })).toBeDefined();
  expect(names()).toEqual(data.logos.map(({ name }) => name));
});

it("stops and goes on by one button, for both rows", async () => {
  const { container } = render(<LogosMarquee rows={2} />);
  const rows = () =>
    Array.from(container.querySelectorAll("[data-glowyx-marquee]"), (row) =>
      row.getAttribute("data-paused"),
    );
  expect(screen.getAllByRole("list")).toHaveLength(2);
  expect(rows()).not.toContain("asked");
  await userEvent.click(screen.getByRole("button", { name: data.labels.stop }));
  expect(rows()).toEqual(["asked", "asked"]);
  await userEvent.click(screen.getByRole("button", { name: data.labels.start }));
  expect(rows()).not.toContain("asked");
});

it("lets fewer than five marks stand, without a button", () => {
  const { container } = render(<LogosMarquee logos={data.logos.slice(0, 4)} />);
  expect(names()).toHaveLength(4);
  expect(container.querySelector("[data-glowyx-marquee]")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

it("makes two rows only of ten marks and more", () => {
  render(<LogosMarquee rows={2} logos={data.logos.slice(0, 9)} />);
  expect(screen.getAllByRole("list")).toHaveLength(1);
});

it("says Sample as long as one client is invented", () => {
  render(<LogosMarquee logos={data.logos.map(({ sample: _, ...one }) => one)} />);
  expect(screen.queryByText(data.labels.sample)).toBeNull();
});
