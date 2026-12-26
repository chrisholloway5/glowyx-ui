// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { CvPage } from "./cv-page";
import * as data from "./cv-page-data";
import { address, phone } from "./cv-page-private";

afterEach(cleanup);

const { labels, posts } = data;

testSectionContract(CvPage, {
  level: 1,
  looks: [{ full: 2 }],
  optional: {
    trade: "",
    place: null,
    summary: null,
    email: null,
    site: null,
    skills: [],
    languages: [],
    training: [],
    papers: [],
    references: null,
  },
  data,
  // Shows once there are more posts than are told in full.
  later: [labels.earlier],
});

const post = (from: data.Month, to?: data.Month): data.CvPost => ({
  from,
  ...(to && { to }),
  role: `Post of ${from}`,
  firm: "A bakery",
});

it("works out from the months how long a post lasted, and says nothing of one that goes on", () => {
  const { container } = render(
    <CvPage
      posts={[
        post("2024-02"),
        post("2023-02", "2024-01"),
        post("2020-11", "2023-01"),
        post("2020-10", "2020-10"),
      ]}
    />,
  );
  const said = [...container.querySelectorAll("li > div:first-child")].map((years) =>
    years.textContent?.replace(/\u00a0/g, " "),
  );
  expect(said).toEqual([
    "Since 2024",
    "2023–20241 year",
    "2020–20232 years 3 months",
    "20201 month",
  ]);
  expect(container.querySelector("time")?.dateTime).toBe("2024-02");
});

it("gives older posts a line each, and leaves out the gaps between those", () => {
  render(
    <CvPage
      full={1}
      posts={[
        post("2024-01"),
        { from: "2023-01", to: "2023-12", gap: "At sea." },
        post("2020-01", "2022-12"),
        { from: "2019-01", to: "2019-12", gap: "At home." },
        post("2015-01", "2018-12"),
      ]}
    />,
  );
  expect(screen.getByText("At sea.")).toBeTruthy();
  expect(screen.queryByText("At home.")).toBeNull();
  const list = screen.getByRole("heading", { name: labels.earlier, level: 3 }).nextElementSibling;
  expect(list?.querySelectorAll("li")).toHaveLength(2);
  expect(list?.textContent).toContain("Post of 2015-01, A bakery");
});

it("can give every post a line, and loses none", () => {
  render(<CvPage full={0} posts={[post("2021-01"), post("2015-01", "2020-12")]} />);
  const list = screen.getByRole("heading", { name: labels.earlier }).nextElementSibling;
  expect(list?.querySelectorAll("li")).toHaveLength(2);
});

it("writes telephone and address in their own direction, on a page from right to left too", () => {
  render(<CvPage showPrivate />);
  expect(screen.getByText(phone ?? "").closest("bdi")?.dir).toBe("ltr");
  expect(screen.getByText(address.join(", ")).tagName).toBe("BDI");
});

it("keeps telephone and address out of the page, but for paper", () => {
  const isIn = (html: string) => [phone ?? "", address[0] ?? ""].map((line) => html.includes(line));
  expect(isIn(renderToString(<CvPage />))).toEqual([false, false]);
  expect(isIn(renderToString(<CvPage showPrivate />))).toEqual([true, true]);

  render(<CvPage />);
  expect(screen.queryByText(phone ?? "")).toBeNull();
  act(() => void window.dispatchEvent(new Event("beforeprint")));
  expect(screen.getByRole("link", { name: phone ?? "" }).getAttribute("href")).toBe(
    "tel:+441134960142",
  );
  act(() => void window.dispatchEvent(new Event("afterprint")));
  expect(screen.queryByText(phone ?? "")).toBeNull();
});

it("saves a contact that has them", async () => {
  const files: Blob[] = [];
  const { createObjectURL, revokeObjectURL } = URL;
  URL.createObjectURL = (file) => {
    files.push(file as Blob);
    return "blob:contact";
  };
  URL.revokeObjectURL = () => {};
  const press = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  render(<CvPage name="Ana; Silva, Jr." />);
  fireEvent.click(screen.getByRole("button", { name: labels.save }));
  await waitFor(() => expect(files).toHaveLength(1));
  const text = await files[0]?.text();
  expect(text?.split("\r\n")).toEqual([
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;Ana\\; Silva\\, Jr.;;;",
    "FN:Ana\\; Silva\\, Jr.",
    `TITLE:${data.text.trade}`,
    `EMAIL;TYPE=INTERNET:${data.email}`,
    `TEL;TYPE=CELL:${phone}`,
    "ADR;TYPE=HOME:;;18 Mill Row\\, Leeds;;;;",
    `URL:${data.site}`,
    "END:VCARD",
    "",
  ]);
  press.mockRestore();
  Object.assign(URL, { createObjectURL, revokeObjectURL });
});

it("has each post under its heading, and the newest first", () => {
  render(<CvPage />);
  const roles = posts.flatMap((entry) => ("role" in entry ? entry.role : []));
  expect(
    screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
  ).toEqual(roles.map((role) => expect.stringContaining(role)));
});
