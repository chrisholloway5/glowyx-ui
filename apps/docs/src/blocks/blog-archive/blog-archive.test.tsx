// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { BlogArchive } from "./blog-archive";
import * as data from "./blog-archive-data";

const years = Array.from({ length: 11 }, (_, at) => `year-${2016 + at}`);

testSectionContract(BlogArchive, {
  level: 1,
  optional: { description: null, topics: [], gaps: {} },
  data,
  addresses: years,
  later: [
    data.labels.none,
    data.labels.empty,
    data.labels.clear,
    data.labels.findInside,
    data.labels.noneInside,
    data.labels.opening,
    data.labels.failed,
    data.labels.retry,
  ],
});

afterEach(() => {
  // What was typed last is still on its way into the address.
  fireEvent.click(document.body);
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});
const about = [{ id: "boats", name: "Boats", href: "#boats" }];
const one = (published: string, title: string): data.ArchivePiece => ({
  id: title,
  href: `#${title}`,
  title,
  published,
  topics: about,
});
const heads = (level: number) =>
  screen.getAllByRole("heading", { level }).map((heading) => heading.textContent);

describe("BlogArchive", () => {
  it("keeps every piece in its year and its month, in every zone", () => {
    render(
      <BlogArchive
        gaps={{}}
        pieces={[
          one("2019-01-01", "New Year"),
          one("2018-12-31", "Old Year"),
          one("2018-03-02", "March"),
        ]}
      />,
    );
    expect(heads(2)).toEqual(["2019", "2018"]);
    // No month without a piece.
    expect(heads(3)).toEqual(["January", "December", "March"]);
    const newest = screen.getByRole("region", { name: "2019" });
    expect(within(newest).getByRole("listitem").textContent).toContain("New Year");
    expect(newest.querySelector("time")?.dateTime).toBe("2019-01-01");
  });

  it("says why a year is empty, and doesn't mention one of which nothing is known", () => {
    const pieces = [one("2021-03-07", "We are back"), one("2018-12-15", "The highest water")];
    render(<BlogArchive pieces={pieces} />);
    expect(heads(2)).toEqual(["2021", "2020", "2018"]);
    expect(screen.getByText(data.gaps["2020"] as string)).toBeTruthy();
  });

  it("finds words in the titles, and leaves out the years without one", () => {
    render(<BlogArchive />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "boat kitchen" } });
    expect(screen.getByText("1 piece", { selector: "[role=status]" })).toBeTruthy();
    expect(heads(2)).toEqual(["2025"]);
    expect(screen.getByRole("link", { name: "A boat in the kitchen" })).toBeTruthy();
    // The years stay where they are, and only one of them still leads anywhere.
    const nav = screen.getByRole("navigation", { name: "Years" });
    expect(within(nav).getAllByRole("listitem")).toHaveLength(11);
    expect(within(nav).getAllByRole("link")).toHaveLength(1);
  });

  it("shows one subject, and everything again", () => {
    render(<BlogArchive />);
    const all = document.querySelectorAll("main time, time").length;
    expect(all).toBe(data.pieces.length);
    fireEvent.click(screen.getByRole("radio", { name: "Books" }));
    const books = data.pieces.filter(({ topics }) => topics[0]?.id === "books").length;
    expect(document.querySelectorAll("time")).toHaveLength(books);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zebra" } });
    expect(screen.getByText(data.labels.none, { selector: "[role=status]" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: data.labels.clear }));
    expect(document.querySelectorAll("time")).toHaveLength(all);
  });

  it("says one sentence before the first piece, and offers nothing to look for", () => {
    render(<BlogArchive pieces={[]} />);
    expect(screen.getByText(data.labels.empty)).toBeTruthy();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  // Firefox warns of an address without a name in its console.
  it("looks for no year on the page when none is left", () => {
    const look = vi.spyOn(document, "getElementById");
    render(<BlogArchive />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zebra" } });
    expect(look).toHaveBeenCalledWith("year-2026");
    expect(look).not.toHaveBeenCalledWith("");
    look.mockRestore();
  });

  it("speaks of words only when there are some", () => {
    render(<BlogArchive pieces={[one("2021-03-07", "We are back")]} gaps={{}} />);
    fireEvent.click(screen.getByRole("radio", { name: "Books" }));
    expect(screen.getByText(data.labels.empty, { selector: "[role=status]" })).toBeTruthy();
    expect(screen.queryByText(data.labels.none)).toBeNull();
  });

  it("leaves the drawing of far years to later, also among many answers", () => {
    const pieces = Array.from({ length: 450 }, (_, at) => ({
      ...one(`${2000 + (at % 20)}-03-07`, `The ${at}th boat`),
      id: `p${at}`,
    }));
    render(<BlogArchive pieces={pieces} gaps={{}} />);
    const far = () => document.querySelectorAll('section[class*="content-visibility:auto"]').length;
    expect(far()).toBe(20);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "boat" } });
    expect(screen.getByText("450 pieces", { selector: "[role=status]" })).toBeTruthy();
    expect(far()).toBe(20);
    // Asked where a title inside is, a browser draws the year after all.
    expect(document.getElementById("year-2007")?.tagName).toBe("SECTION");
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "11th" } });
    expect(far()).toBe(0);
  });

  describe("with the words of the pieces", () => {
    const pieces = [
      one("2026-04-09", "Two new planks"),
      one("2026-06-05", "Back in the water"),
      one("2016-05-15", "Steam"),
    ];
    const words = {
      "Two new planks": `${"Oak is patient. ".repeat(40)}A box of “steam” makes it bend.`,
      "Back in the water": "She drank for two days, and then she floated.",
    };
    const archive = <BlogArchive pieces={pieces} gaps={{}} inside="/words.json" />;
    const look = (value: string) =>
      fireEvent.change(screen.getByRole("searchbox"), { target: { value } });

    it("asks for them once somebody goes into the field, and shows the place", async () => {
      const fetched = vi.fn(async () => Response.json(words));
      vi.stubGlobal("fetch", fetched);
      render(archive);
      expect(fetched).not.toHaveBeenCalled();
      const field = screen.getByRole("searchbox", { name: data.labels.findInside });
      fireEvent.focus(field);
      look("box steam");
      expect(screen.getByText(data.labels.opening)).toBeTruthy();
      expect(await screen.findByText("1 piece", { selector: "[role=status]" })).toBeTruthy();
      expect(fetched).toHaveBeenCalledTimes(1);
      const [row] = screen.getAllByRole("listitem").filter((item) => item.querySelector("time"));
      expect(row?.textContent).toContain("A box of “steam” makes it bend.");
      expect(Array.from(row?.querySelectorAll("mark") ?? [], (mark) => mark.textContent)).toEqual([
        "box",
        "steam",
      ]);
      // Two are found by one word, of which the second has it in its title and shows nothing more.
      look("steam");
      expect(await screen.findByText("2 pieces", { selector: "[role=status]" })).toBeTruthy();
      expect(
        screen.getByRole("link", { name: "Steam" }).closest("li")?.querySelector("p"),
      ).toBeNull();
      look("zebra");
      expect(await screen.findByText(data.labels.noneInside)).toBeTruthy();
    });

    it("looks in the titles when they don't come, says so, and asks again", async () => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const fetched = vi.fn(async () => new Response(null, { status: 503 }));
      vi.stubGlobal("fetch", fetched);
      render(archive);
      look("steam");
      expect(await screen.findByText(data.labels.failed, { exact: false })).toBeTruthy();
      expect(screen.getByText("1 piece", { selector: "[role=status]" })).toBeTruthy();
      fetched.mockImplementation(async () => Response.json(words));
      fireEvent.click(screen.getByRole("button", { name: data.labels.retry }));
      expect(await screen.findByText("2 pieces", { selector: "[role=status]" })).toBeTruthy();
      expect(screen.queryByText(data.labels.failed, { exact: false })).toBeNull();
    });
  });
});
