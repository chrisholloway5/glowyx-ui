// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { SamplePicture } from "glowyx-ui";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { ContactMap } from "./contact-map";
import * as data from "./contact-map-data";

afterEach(cleanup);

const { labels, place, plan } = data;
const service = { src: "https://maps.example/embed?place=26" };
const { hours: _, ...withoutHours } = place;
const { phone: __, ...withoutPhone } = place;

testSectionContract(ContactMap, {
  looks: [
    { service },
    { plan: null },
    { place: withoutHours },
    { place: withoutPhone },
    { stepFree: null },
    {
      plan: {
        size: [960, 480],
        door: [590, 188],
        picture: <SamplePicture scene="plan" label="" />,
      },
    },
  ],
  optional: { where: "", stepFree: null, ways: [] },
  data,
  later: [
    ...[plan?.blocks, plan?.green, plan?.water, plan?.bridges].map(String),
    "Europe/London",
    place.url,
    "ZZ4 7TN",
  ],
});

it("asks a map service for nothing until somebody presses", () => {
  render(<ContactMap service={service} />);
  expect(document.querySelector("iframe")).toBeNull();
  expect(document.body.innerHTML).not.toContain("<img");
  fireEvent.click(screen.getByRole("button", { name: labels.show(place.name) }));
  expect(document.querySelector("iframe")?.getAttribute("src")).toBe(service.src);
});

it("leads to the address, without a word on where somebody comes from", () => {
  render(<ContactMap />);
  const way = new URL(screen.getByRole("link", { name: labels.way }).getAttribute("href") ?? "");
  expect(way.href).toContain(encodeURIComponent("26 Tern Street"));
  expect(way.searchParams.has("origin")).toBe(false);
  expect(screen.getByRole("link", { name: "Call +44 1632 960 172" }).getAttribute("href")).toBe(
    "tel:+441632960172",
  );
});

it("calls the number and not its extension, which is dialled after it", () => {
  render(<ContactMap place={{ ...place, phone: "+44 (0)1632 960 172 ext. 5" }} />);
  const call = screen.getByRole("link", { name: /^Call / });
  expect(call.getAttribute("href")).toBe("tel:+441632960172;ext=5");
});

it("names the map after the place where nobody has said where it is, and has no empty list", () => {
  const { address: _, ...nowhere } = place;
  render(<ContactMap place={nowhere} where="" />);
  expect(screen.getByRole("figure", { name: labels.map(place.name) })).toBeTruthy();
  expect(document.querySelector("dl:empty")).toBeNull();
});

it("says whether it is open by the clock of the place, and on a holiday that it isn't", () => {
  const { rerender } = render(<ContactMap at="2027-03-11T18:45:00Z" />);
  expect(screen.getByText(/^Closes soon, at 19:00/)).toBeTruthy();
  rerender(<ContactMap at="2027-03-26T10:00:00Z" />);
  expect(screen.getByText(/^Closed, opens Monday at 08:00/)).toBeTruthy();
  const today = document.querySelector("[aria-current=date]");
  expect(today?.textContent).toContain("26");
});

it("says what the map shows, also in words, and always something about steps", () => {
  const { rerender } = render(<ContactMap />);
  const { where } = data.text;
  expect(screen.getByRole("figure", { name: labels.map(where) })).toBeTruthy();
  expect(screen.getByText(where)).toBeTruthy();
  rerender(<ContactMap stepFree={null} />);
  expect(screen.getByText(labels.ask(place.phone ?? null))).toBeTruthy();
});

it("opens a note on the pin with the name", () => {
  render(<ContactMap />);
  fireEvent.click(within(screen.getByRole("figure")).getByRole("button", { name: place.name }));
  expect(screen.getByRole("dialog", { name: place.name })).toBeTruthy();
  expect(plan?.door).toHaveLength(2);
});
