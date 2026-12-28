// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderEmail } from "glowyx-ui";
import { afterEach, describe, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { EmailDigest, type EmailDigestProps, isWorthSending } from "./email-digest";
import * as data from "./email-digest-data";

const quiet = { things: [], figures: [], dates: [] };

testSectionContract(EmailDigest, {
  landmark: "none",
  level: 1,
  looks: [quiet, { to: data.from }],
  optional: {
    figures: [],
    things: [],
    dates: [],
    description: null,
    reason: null,
    allHref: null,
    lessHref: null,
    settings: null,
  },
  data,
});

afterEach(cleanup);
const show = (props: EmailDigestProps = {}) => render(<EmailDigest {...props} />).container;
const send = (props: EmailDigestProps = {}) => renderEmail(<EmailDigest {...props} />);
const thing = (n: number, waits = false) => ({
  title: `Thing ${n}`,
  href: `https://tolmere.example/${n}`,
  waits,
});
const leadsTo = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
/** The rows with the days that come, and not those that only place something. */
const days = (mail: Element) =>
  [...mail.querySelectorAll("[data-slot=email-facts-fact]")].map((row) =>
    [...row.children].map((cell) => cell.textContent),
  );
/** What stands in the list, in its order. */
const listed = () =>
  screen.getAllByRole("link", { name: /^Thing/ }).map((link) => link.textContent);

describe("EmailDigest", () => {
  it("begins with where and when, and how much waits", () => {
    const mail = show();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Harlow office");
    expect(mail.textContent).toContain("4–10 January 2027");
    expect(mail.textContent).toContain("Ana, 3 things wait for you. The rest is good to know.");
  });

  it("puts what waits first, however the list is ordered", () => {
    show({ things: [thing(1), thing(2, true), thing(3), thing(4, true)] });
    expect(listed()).toEqual(["Thing 2", "Thing 4", "Thing 1", "Thing 3"]);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Waits for you",
      "Good to know",
      "What comes next",
    ]);
  });

  it("shows five things and counts the others, and what waits is left out last", () => {
    show({ things: [...[1, 2, 3, 4, 5, 6, 7].map((n) => thing(n)), thing(8, true)] });
    expect(listed()).toEqual(["Thing 8", "Thing 1", "Thing 2", "Thing 3", "Thing 4"]);
    expect(leadsTo("and 3 more")).toBe(data.allHref);
  });

  it("shows a sixth one in place of a line that would count it", () => {
    show({ things: [1, 2, 3, 4, 5, 6].map((n) => thing(n)) });
    expect(listed()).toHaveLength(6);
    expect(document.body.textContent).not.toMatch(/and \d more/);
  });

  it.each<[string, EmailDigestProps]>([
    ["Ana, one thing waits for you.", { things: [thing(1, true)] }],
    ["Ana, nothing waits for you. This has changed.", { things: [thing(1)] }],
    ["Ana, nothing waits for you, and nothing has changed.", quiet],
    // Twelve tasks done are a change, though none of them is told by its name.
    ["Ana, nothing waits for you. This has changed.", { ...quiet, figures: data.figures }],
    [
      "Ana, nothing waits for you, and nothing has changed.",
      { ...quiet, figures: [{ value: 0, label: "tasks done" }] },
    ],
  ])("says %s", (sentence, props) => {
    show(props);
    expect(screen.queryByText(sentence, { selector: "p" })).not.toBeNull();
  });

  it("writes a large figure short, so that it has room in a third of a phone", () => {
    const figures = [1204567, 9999, 0].map((value, at) => ({ value, label: `figure ${at}` }));
    const mail = show({ figures });
    expect([...mail.querySelectorAll("strong")].map((one) => one.textContent)).toEqual([
      "1.2m",
      "9,999",
      "0",
    ]);
  });

  it("tells of one day by its name", () => {
    const mail = show({ from: "2027-01-05", to: "2027-01-05" });
    // With a comma or without, as the engine's table of languages has it.
    expect(mail.textContent).toMatch(/Tuesday,? 5 January 2027/);
  });

  it("writes the days that come in the language of the email, with their time if they have one", () => {
    expect(days(show())).toEqual([
      ["Tue 12 Jan, 10:00", "Meeting of the whole office"],
      ["Thu 14 Jan", "Ines is back from leave"],
    ]);
    cleanup();
    expect(days(show({ locale: "de-DE" }))[0]?.[0]).toMatch(/^Di.*12\. Jan.*10:00/);
  });

  it("has a way to get it less often beside the way out", () => {
    show();
    expect(leadsTo("Get it once a month instead")).toBe(data.lessHref);
    expect(leadsTo("Unsubscribe")).toBe(data.unsubscribe);
  });

  it("isn't worth sending when there is nothing to tell", () => {
    expect(isWorthSending(quiet)).toBe(false);
    expect(isWorthSending({ ...quiet, figures: [{ value: 0, label: "tasks done" }] })).toBe(false);
    expect(isWorthSending({ ...quiet, figures: data.figures })).toBe(true);
    expect(isWorthSending({ things: [thing(1)] })).toBe(true);
    expect(isWorthSending({ dates: data.dates })).toBe(true);
  });

  it("shows what can't wait in a list of emails", async () => {
    const lineOf = async (props?: EmailDigestProps) => {
      const mail = new DOMParser().parseFromString((await send(props)).html, "text/html");
      return mail.querySelector("[style*='display:none']")?.textContent ?? "";
    };
    expect(await lineOf()).toMatch(/^Approve the order for eight chairs · Choose a day/);
    expect(await lineOf(quiet)).toMatch(/^Ana, nothing waits for you/);
    expect(await lineOf({ preview: "Your week" })).toMatch(/^Your week/);
  });

  it.each<[string, EmailDigestProps]>([
    ["a busy week", { things: Array.from({ length: 40 }, (_, n) => thing(n, n < 20)) }],
    ["a quiet week", quiet],
    ["one figure", { figures: data.figures.slice(0, 1) }],
    ["two figures", { figures: data.figures.slice(0, 2) }],
    ["another language and direction", { lang: "ar", dir: "rtl", locale: "ar-EG" }],
  ])("is sent without a problem: %s", async (_, props) => {
    const { html, problems } = await send(props);
    expect(problems).toEqual([]);
    // Gmail cuts a mail off at 102 kB.
    expect(html.length).toBeLessThan(60_000);
  });

  it("begins its figures at the edge of the text, from right to left too", async () => {
    const rooms = async (dir: "ltr" | "rtl") => {
      const mail = new DOMParser().parseFromString((await send({ dir })).html, "text/html");
      const { style } = mail.querySelector("td:has(> p > strong)") as HTMLElement;
      return [
        Number.parseInt(style.paddingLeft, 10) || 0,
        Number.parseInt(style.paddingRight, 10) || 0,
      ];
    };
    expect(await rooms("ltr")).toEqual([0, 8]);
    expect(await rooms("rtl")).toEqual([8, 0]);
  });

  it("is a whole mail as text", async () => {
    const { text } = await send();
    expect(text).toMatchInlineSnapshot(`
      "Tolmere (https://tolmere.example/)

      Harlow office

      4–10 January 2027

      Ana, 3 things wait for you. The rest is good to know.

      12 tasks done

      5 new comments

      2 people joined

      Waits for you

      Approve the order for eight chairs (https://tolmere.example/harlow/orders/118)
      Bilal needs a yes by Wednesday, or the price goes up.

      Choose a day for the move upstairs (https://tolmere.example/harlow/polls/9)
      Four of six have answered. The 21st suits most.

      Read the new visitor rules (https://tolmere.example/harlow/pages/visitors)
      One page. They hold from February.

      Good to know

      The meeting room has a new screen (https://tolmere.example/harlow/notes/screen)
      Ines wrote down how to connect to it.

      The heating on the first floor is mended (https://tolmere.example/harlow/tasks/402)
      It was a valve. Tell Bilal if a room stays cold.

      What comes next

      Tue 12 Jan, 10:00  Meeting of the whole office (https://tolmere.example/harlow/calendar/12)
      Thu 14 Jan  Ines is back from leave
      Open Harlow office (https://tolmere.example/harlow)

      Too often? Get it once a month instead (https://tolmere.example/mails/monthly?token=c41e7d)

      You get this once a week because you are in Harlow office on tolmere.example.

      Unsubscribe (https://tolmere.example/mails/stop?token=c41e7d) · Choose which emails you get (https://tolmere.example/settings/mails)

      Tolmere Ltd
      4 Quay Row, Harlow
      "
    `);
  });
});
