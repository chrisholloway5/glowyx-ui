// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { sampleShop } from "glowyx-ui";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { SiteFooterShop } from "./site-footer-shop";
import * as data from "./site-footer-shop-data";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

testSectionContract(SiteFooterShop, {
  landmark: "contentinfo",
  looks: [{ variant: "muted" }, { delivery: null, help: null }],
  optional: {
    brand: null,
    delivery: null,
    returns: null,
    payment: null,
    help: null,
    groups: [],
    rights: null,
    legal: [],
  },
  data,
  // Whether somebody is there now, only a clock knows.
  changing: "[data-slot=status]",
});

const answer = (question: string) =>
  within(screen.getByRole("heading", { name: question }).parentElement as HTMLElement);

it("says what each way costs, and writes what costs nothing as a word", () => {
  render(<SiteFooterShop />);
  const ways = answer("When does it come?").getAllByRole("listitem");
  expect(ways.map((way) => way.textContent)).toEqual([
    "Standard 1 to 3 working days €5.90 Free from €60",
    "Express The next working day, before noon €12.50 ",
    "Collect it In our shop, after 1 to 2 days Free ",
  ]);
});

it("writes prices and numbers in the language and the currency it is given", () => {
  render(
    <SiteFooterShop
      locale="de-AT"
      currency="CHF"
      delivery={{ ways: [{ label: "Post", time: "Drei Tage", price: "1234.50" }] }}
      returns={{ days: 1000, text: "Ohne Grund" }}
    />,
  );
  const [way] = answer("When does it come?").getAllByRole("listitem");
  expect(way?.textContent).toMatch(/CHF\s1[.\s]234,50/);
  expect(answer("Can I send it back?").getByText(/days/).textContent).toMatch(/^1\s000 days$/);
});

it("names the ways to pay in words, without a picture", () => {
  render(<SiteFooterShop />);
  const paying = answer("How can I pay?");
  expect(paying.getAllByRole("listitem").map((way) => way.textContent)).toEqual([
    ...(data.payment?.ways ?? []),
  ]);
  expect(paying.queryAllByRole("img")).toEqual([]);
});

it("calls the number without its spaces", () => {
  render(<SiteFooterShop help={{ phone: "+44 (1632) 960-014" }} />);
  const help = answer("Who helps me?");
  expect(help.getAllByRole("link")).toHaveLength(1);
  expect(help.getByRole("link").getAttribute("href")).toBe("tel:+441632960014");
  expect(help.queryByRole("table")).toBeNull();
  cleanup();
  // The 0 in brackets is for people at home, and an extension comes after the call.
  render(<SiteFooterShop help={{ phone: "+43 (0)1 234 56 ext. 7" }} />);
  expect(answer("Who helps me?").getByRole("link").getAttribute("href")).toBe(
    "tel:+43123456;ext=7",
  );
});

it("asks no question that it has no answer to, and has no heading over nothing", () => {
  render(
    <SiteFooterShop
      delivery={{ ways: [] }}
      payment={{ ways: [], link: { label: "Paying", href: "/paying" } }}
      help={{}}
      groups={[{ heading: "Shop", links: [] }]}
    />,
  );
  expect(screen.getAllByRole("heading").map((one) => one.textContent)).toEqual([
    "Can I send it back?",
    "How can I pay?",
  ]);
});

it("sends the hours from the server, and says in the browser whether somebody is there", () => {
  const status = (root: ParentNode) => root.querySelector("[data-slot=status]");
  vi.useFakeTimers({ now: new Date("2026-03-03T10:00:00+01:00") });
  const sent = document.createElement("div");
  sent.innerHTML = renderToString(<SiteFooterShop />);
  expect(status(sent)?.textContent?.trim()).toBe("");
  expect(within(sent).getByRole("table").textContent).toContain("Monday to Friday");

  render(<SiteFooterShop />);
  expect(status(document.body)?.textContent).toMatch(/^Open now, until 17:00/);
  cleanup();
  vi.setSystemTime(new Date("2026-03-07T10:00:00+01:00"));
  render(<SiteFooterShop />);
  expect(status(document.body)?.textContent).toMatch(/^Back Monday at 09:00/);
});

it("takes some of the words of the hours, and keeps the others", () => {
  render(
    <SiteFooterShop
      labels={{ hours: { ...data.labels.hours, closedDay: "Nobody there" }, help: "Ask us" }}
    />,
  );
  expect(answer("Ask us").getByRole("table", { name: "When we answer the phone" })).toBeTruthy();
  expect(answer("Ask us").getByText("Nobody there")).toBeTruthy();
});

it("leaves an answer out, with its heading", () => {
  render(<SiteFooterShop returns={null} help={null} />);
  expect(screen.queryByRole("heading", { name: "Can I send it back?" })).toBeNull();
  expect(screen.queryByRole("heading", { name: "Who helps me?" })).toBeNull();
  expect(screen.getByRole("heading", { name: "How can I pay?" })).toBeTruthy();
});

it("promises what the rest of the sample shop does", () => {
  expect(data.returns?.days).toBe(sampleShop.returnDays);
  expect(data.delivery?.ways.map(({ price }) => price)).toEqual(
    sampleShop.delivery.map(({ price }) => price),
  );
  expect(data.delivery?.ways[0]?.time).toContain(sampleShop.delivery[0]?.days.join(" to "));
});
