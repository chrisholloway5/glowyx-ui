import { render } from "@testing-library/react";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { MatchText, matchScore, rankItems } from "./match-score.js";

/** The text with its marked letters in brackets. */
function marked(text: string, query: string, keywords?: string[]) {
  const match = matchScore(text, query, keywords);
  if (!match) return null;
  let [shown, at] = ["", 0];
  for (const [start, end] of match.ranges) {
    shown += `${text.slice(at, start)}[${text.slice(start, end)}]`;
    at = end;
  }
  return shown + text.slice(at);
}

describe("matchScore", () => {
  it("goes from the whole text down to letters in their order", () => {
    const texts = ["Team", "Team settings", "Your team", "Tidy every attic monthly", "Steam"];
    const scores = texts.map((text) => matchScore(text, "team")?.score ?? 0);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set(scores).size).toBe(5);
    expect(matchScore("Traceable mail", "team")?.score).toBeLessThan(scores.at(-1) as number);
  });

  it.each([
    ["Settings", "sett", "[Sett]ings"],
    ["Reset settings", "set", "Reset [set]tings"],
    ["Reset", "set", "Re[set]"],
    ["General settings", "gs", "[G]eneral [s]ettings"],
    ["Settings", "stngs", "[S]e[t]ti[ngs]"],
    ["Équipe", "equipe", "[Équipe]"],
    ["Mon équipe", "EQUI", "Mon [équi]pe"],
    ["Cafe\u0301 menu", "cafe", "[Cafe\u0301] menu"],
    ["Straße", "strasse", "[Straße]"],
    ["Straße", "stras", "[Straß]e"],
    ["İstanbul", "ist", "[İst]anbul"],
    ["Łódź", "lodz", "[Łódź]"],
    ["Rocket 🚀 launch", "launch", "Rocket 🚀 [launch]"],
    ["設定を開く", "開く", "設定を[開く]"],
    ["Team settings", "  settings   team ", "[Team] [settings]"],
    ["Invite people to the team", "team inv", "[Inv]ite people to the [team]"],
  ])("%s, %s", (text, query, shown) => {
    expect(marked(text, query)).toBe(shown);
  });

  it("doesn't match letters that are too few or out of order", () => {
    expect(matchScore("Settings", "sg")).toBeNull();
    expect(matchScore("Settings", "gnittes")).toBeNull();
    expect(matchScore("Resettle", "stl")).toBeNull();
    expect(matchScore("Team settings", "team billing")).toBeNull();
    expect(matchScore("", "a")).toBeNull();
  });

  it("matches a keyword without a mark, for a little less than the name", () => {
    expect(marked("Appearance", "dark", ["Dark mode", "theme"])).toBe("Appearance");
    const keyword = matchScore("Appearance", "dark", ["dark"])?.score as number;
    expect(keyword).toBeLessThan(matchScore("Dark", "dark")?.score as number);
    expect(keyword).toBeGreaterThan(matchScore("Endarken", "dark")?.score as number);
    // One word in the name, the other in a keyword.
    expect(marked("Change appearance", "dark change", ["dark"])).toBe("[Change] appearance");
  });

  it("matches everything with an empty query", () => {
    expect(matchScore("Team", "  ")).toEqual({ score: 0, ranges: [] });
  });

  it("doesn't take a vowel sign for the end of a word", () => {
    // Both hold "न": one inside its only word, one at the start of the second.
    const inside = matchScore("किनारा", "न")?.score as number;
    expect(inside).toBeLessThan(matchScore("मेरा नाम", "न")?.score as number);
  });

  it("takes signs that mean something elsewhere as they are", () => {
    expect(marked("C++ (new)", "c++ (")).toBe("[C++ (]new)");
    expect(matchScore("Team", ".*")).toBeNull();
  });
});

describe("rankItems", () => {
  const pages = { label: "Pages", items: ["Billing", "Team", "Team settings"] };
  const actions = { label: "Actions", items: ["Invite to team", "Settings", "Sign out"] };

  it("returns the list untouched without a query", () => {
    expect(rankItems([pages, actions], " ")).toEqual([pages, actions]);
    expect(rankItems([pages, actions], "")[0]).toBe(pages);
  });

  it("puts the best group and the best item first, and leaves out groups without a match", () => {
    expect(rankItems([pages, actions], "settings")).toEqual([
      { label: "Actions", items: ["Settings"] },
      { label: "Pages", items: ["Team settings"] },
    ]);
    expect(rankItems([pages, actions], "sign")).toEqual([
      { label: "Actions", items: ["Sign out"] },
    ]);
    expect(rankItems([pages, actions], "xyz")).toEqual([]);
  });

  it("keeps the order of equal ones", () => {
    const items = ["Report 9", "Report 1", "Report 5", "Report 3"];
    expect(rankItems([{ items }], "report")[0]?.items).toEqual(items);
  });

  it("cuts after the best ones over all groups, with and without a query", () => {
    expect(rankItems([pages, actions], "team", { limit: 2 })).toEqual([
      { label: "Pages", items: ["Team", "Team settings"] },
    ]);
    expect(rankItems([pages, actions], "", { limit: 4 })).toEqual([
      pages,
      { label: "Actions", items: ["Invite to team"] },
    ]);
  });

  it("reads names and keywords from objects", () => {
    const items = [
      { id: 1, name: "Appearance", also: ["dark mode"] },
      { id: 2, name: "Darkroom", also: [] },
    ];
    const [group] = rankItems([{ items }], "dark", {
      itemToStringLabel: ({ name }) => name,
      itemToKeywords: ({ also }) => also,
    });
    expect(group?.items.map(({ id }) => id)).toEqual([2, 1]);
  });
});

describe("MatchText", () => {
  it("marks the letters that matched, in one element", () => {
    const text = "General settings";
    const { container } = render(
      createElement(MatchText, {
        text,
        ranges: matchScore(text, "gs")?.ranges,
        className: "truncate",
      }),
    );
    const root = container.firstElementChild;
    expect(root).toHaveClass("truncate");
    expect(root).toHaveTextContent(text);
    expect(Array.from(root?.querySelectorAll("mark") ?? [], (el) => el.textContent)).toEqual([
      "G",
      "s",
    ]);
  });

  it("is only the text without ranges", () => {
    const { container } = render(createElement(MatchText, { text: "Team" }));
    expect(container.innerHTML).toBe('<span data-slot="match-text">Team</span>');
  });
});
