import { afterEach, describe, expect, expectTypeOf, it } from "vitest";
import {
  type Article,
  articleDay,
  formatArticleDate,
  groupArticles,
  neighbours,
  readingMinutes,
  relatedArticles,
  sortArticles,
  type Topic,
} from "./article-data.js";

const { TZ, NODE_ENV } = process.env;
afterEach(() => {
  if (TZ === undefined) delete process.env.TZ;
  else process.env.TZ = TZ;
  process.env.NODE_ENV = NODE_ENV;
});

const topic = (id: string): Topic => ({ id, name: id, href: `/topics/${id}` });
function article(id: string, published: string, more: Partial<Article> = {}): Article {
  return {
    id,
    href: `/${id}`,
    title: id,
    summary: "",
    topics: [],
    authors: [],
    published,
    ...more,
  };
}
const ids = (articles: readonly Article[]) => articles.map(({ id }) => id).join(" ");
const titled = (...titles: string[]) =>
  titles.map((title) => article(title, "2026-03-01", { title }));

describe("the day of an article", () => {
  it("is the same for a day in every zone, of the site and of the machine", () => {
    for (const zone of ["Pacific/Kiritimati", "America/Los_Angeles", "UTC", "Asia/Kolkata"]) {
      process.env.TZ = zone;
      for (const timeZone of [undefined, "Pacific/Kiritimati", "Pacific/Pago_Pago"]) {
        expect(articleDay("2026-03-01", { timeZone }), `${zone} ${timeZone}`).toBe("2026-03-01");
      }
      expect(formatArticleDate("2026-03-01")).toBe("Mar 1, 2026");
    }
  });

  it("follows the site's zone for a moment, and never the machine's", () => {
    process.env.TZ = "America/Los_Angeles";
    const late = "2026-03-01T23:30:00Z";
    expect(articleDay(late)).toBe("2026-03-01");
    expect(articleDay(late, { timeZone: "Europe/Vienna" })).toBe("2026-03-02");
    expect(articleDay("2026-03-01T00:30:00+01:00", { timeZone: "UTC" })).toBe("2026-02-28");
    expect(articleDay("2026-03-01T00:30:00+0100", { timeZone: "Europe/Vienna" })).toBe(
      "2026-03-01",
    );
    // Without a zone it is the site's.
    expect(articleDay("2026-03-01T23:30", { timeZone: "Asia/Tokyo" })).toBe("2026-03-01");
  });

  it("is written in the language and style that is asked for", () => {
    expect(formatArticleDate("2026-03-01", { locale: "de-DE", dateStyle: "long" })).toBe(
      "1. März 2026",
    );
    expect(
      formatArticleDate("2026-03-01", {
        locale: "en-GB",
        parts: { day: "numeric", month: "short" },
      }),
    ).toBe("1 Mar");
  });

  it("throws for a date that can't be read, and is empty where people read", () => {
    const wrong = [
      "1 March 2026",
      "2026-02-30",
      "2026-03-01T25:00Z",
      "2026-3-1",
      "",
      "Invalid Date",
    ];
    for (const date of wrong) {
      expect(() => articleDay(date), date).toThrow(/"2026-03-01"/);
    }
    // What a reader of front matter makes of a date.
    expect(() => articleDay(new Date(0) as never)).toThrow(/not of type object/);
    process.env.NODE_ENV = "production";
    for (const date of wrong) {
      expect(articleDay(date), date).toBe("");
      expect(formatArticleDate(date), date).toBe("");
    }
  });
});

describe("readingMinutes", () => {
  const words = (count: number) => "word ".repeat(count);

  it("counts 230 words a minute, and at least one minute", () => {
    expect(readingMinutes(words(2300))).toBe(10);
    expect(readingMinutes(2300)).toBe(10);
    expect(readingMinutes(words(300))).toBe(1);
    for (const nothing of ["", " \n", 0, -5, Number.NaN]) expect(readingMinutes(nothing)).toBe(1);
  });

  it("gives Japanese, Chinese and Thai a sensible time", () => {
    expect(readingMinutes("古い舟を直すのは時間がかかる。".repeat(200), { lang: "ja" })).toBe(6);
    expect(readingMinutes("修理一条旧船需要时间".repeat(250), { lang: "zh" })).toBe(5);
    // Eight words without a space.
    const thai = readingMinutes("การซ่อมเรือเก่าต้องใช้เวลา".repeat(200), { lang: "th" });
    expect(thai).toBeGreaterThanOrEqual(5);
    expect(thai).toBeLessThanOrEqual(8);
  });

  it("adds both up in a mixed text", () => {
    expect(readingMinutes("船".repeat(1000) + words(690))).toBe(5);
  });

  it("counts code half, in Markdown and in HTML", () => {
    expect(readingMinutes(`${words(460)}\n\`\`\`ts\n${words(920)}\n\`\`\`\n${words(460)}`)).toBe(6);
    expect(
      readingMinutes(`<p>${words(460)}</p><pre class="ts"><code>${words(920)}</code></pre>`),
    ).toBe(4);
    // A block that never ends is code up to the end, as Markdown has it.
    expect(readingMinutes(`~~~\n${words(1840)}`)).toBe(4);
  });

  it("leaves out tags and the addresses of links", () => {
    const link = '<a class="link of ours" href="https://example.com/one/two/three">word</a> ';
    expect(readingMinutes(link.repeat(460))).toBe(2);
    expect(readingMinutes("[word](https://example.com/one/two/three) ".repeat(460))).toBe(2);
    // Not everything behind < is a tag.
    expect(readingMinutes("3 < 5 and 7 > 2 ".repeat(115))).toBe(3);
  });

  it("stays quick with a text that is broken on purpose", () => {
    const start = Date.now();
    for (const bit of ["<a", "<pre ", "](", "```", "\t", "\n "]) readingMinutes(bit.repeat(20_000));
    expect(Date.now() - start).toBeLessThan(2000);
  });
});

describe("sortArticles", () => {
  it("puts the newest or the oldest first, and leaves the list alone", () => {
    const list = [
      article("b", "2026-03-01"),
      article("c", "2026-03-01T14:00:00Z"),
      article("a", "2025-12-31"),
    ];
    expect(ids(sortArticles(list))).toBe("c b a");
    expect(ids(sortArticles(list, "oldest"))).toBe("a b c");
    expect(ids(list)).toBe("b c a");
  });

  it("keeps the order of equal dates, both ways", () => {
    const list = ["x", "b", "a", "m"].map((id) => article(id, "2026-03-01"));
    expect(ids(sortArticles(list))).toBe("x b a m");
    expect(ids(sortArticles(list, "oldest"))).toBe("x b a m");
  });

  it("compares moments, whatever zone each is written in", () => {
    const list = [
      article("later", "2026-03-01T10:00:00-05:00"),
      article("earlier", "2026-03-01T14:00:00+01:00"),
      // 23:30 in Tokyo is 14:30 in UTC.
      article("local", "2026-03-01T23:30:00"),
    ];
    expect(ids(sortArticles(list, "oldest", { timeZone: "Asia/Tokyo" }))).toBe(
      "earlier local later",
    );
  });

  it("reads a local time on both sides of a change of the clocks", () => {
    // In New York, 8 March 2026 has no 2:30. UTC is five hours ahead before it, and four after.
    const timeZone = "America/New_York";
    const list = [
      article("6:59 UTC", "2026-03-08T06:59:00Z"),
      article("1:58", "2026-03-08T01:58:00"),
      article("3:01", "2026-03-08T03:01:00"),
      article("7:02 UTC", "2026-03-08T07:02:00Z"),
    ];
    expect(ids(sortArticles(list, "oldest", { timeZone }))).toBe("1:58 6:59 UTC 3:01 7:02 UTC");
  });

  it("sorts titles by the alphabet of the language, with numbers as numbers", () => {
    const list = titled("Zebra", "Part 10", "“Quoted”", "Part 9", "Ärger", "apple");
    expect(ids(sortArticles(list, "title"))).toBe("apple Ärger Part 9 Part 10 “Quoted” Zebra");
    expect(ids(sortArticles(list, "title", { locale: "sv" }))).toBe(
      "apple Part 9 Part 10 “Quoted” Zebra Ärger",
    );
  });

  it("puts what has no readable date last, both ways", () => {
    process.env.NODE_ENV = "production";
    const list = [article("none", "soon"), article("a", "2025-01-01"), article("b", "2026-01-01")];
    expect(ids(sortArticles(list))).toBe("b a none");
    expect(ids(sortArticles(list, "oldest"))).toBe("a b none");
  });

  it("keeps the type of a longer article", () => {
    const [first] = sortArticles([{ ...article("a", "2026-03-01"), likes: 3 }]);
    expectTypeOf(first?.likes).toEqualTypeOf<number | undefined>();
    expect(first?.likes).toBe(3);
  });
});

describe("groupArticles", () => {
  it("groups by year on the site's calendar", () => {
    const list = [article("eve", "2025-12-31T23:30:00Z"), article("day", "2025-12-31")];
    expect(groupArticles(list, "year", { timeZone: "Europe/Vienna" })).toEqual([
      { key: "2026", label: "2026", articles: [list[0]] },
      { key: "2025", label: "2025", articles: [list[1]] },
    ]);
    expect(groupArticles(list, "year")).toHaveLength(1);
  });

  it("groups by month, in the order of the list, one group for each", () => {
    const list = [
      article("a", "2026-03-02"),
      article("b", "2025-03-20"),
      article("c", "2026-03-01"),
    ];
    const groups = groupArticles(list, "month", { locale: "de" });
    expect(groups.map(({ key, label, articles }) => [key, label, ids(articles)])).toEqual([
      ["2026-03", "März 2026", "a c"],
      ["2025-03", "März 2025", "b"],
    ]);
  });

  it("groups by the letters that the language has", () => {
    const letters = (locale: string, ...titles: string[]) =>
      groupArticles(titled(...titles), "letter", { locale }).map(({ key }) => key);
    expect(letters("fr", "Été", "eau", "« Encore »")).toEqual(["E"]);
    expect(letters("da", "Ål", "Aal", "And")).toEqual(["Å", "A"]);
    expect(letters("es", "Ñu", "nube")).toEqual(["Ñ", "N"]);
    expect(letters("tr", "ırmak", "iz")).toEqual(["I", "İ"]);
    expect(letters("en", "7 knots", "…", "")).toEqual(["#"]);
  });

  it("has no group for nothing, and puts unreadable dates into the last", () => {
    expect(groupArticles([], "year")).toEqual([]);
    process.env.NODE_ENV = "production";
    const list = [article("none", "soon"), article("a", "2025-01-01")];
    expect(groupArticles(list, "month").map(({ key, label }) => [key, label])).toEqual([
      ["2025-01", "January 2025"],
      ["", ""],
    ]);
  });
});

describe("relatedArticles", () => {
  const [boats, wood, tools] = [topic("boats"), topic("wood"), topic("tools")];
  const series = { id: "barn", title: "The boat in the barn", part: 1, parts: 3 };
  const own = article("own", "2026-03-01", { topics: [boats, wood], series });
  const list = [
    own,
    article("unrelated", "2026-03-01", { topics: [tools] }),
    article("far", "2020-01-01", { topics: [boats] }),
    article("near", "2026-02-20", { topics: [wood, tools] }),
    article("both", "2019-01-01", { topics: [wood, boats] }),
    article("series", "2018-01-01", { series: { ...series, part: 2 } }),
    article("series-and-topic", "2017-01-01", { topics: [boats], series: { ...series, part: 3 } }),
  ];

  it("goes by topics, then by series, then by nearness in time", () => {
    expect(ids(relatedArticles(own, list, 9))).toBe("both series-and-topic near far series");
    expect(ids(relatedArticles(own, list))).toBe("both series-and-topic near");
  });

  it("never holds the article itself, nor one that has nothing to do with it", () => {
    expect(ids(relatedArticles({ ...own }, list, 99))).not.toMatch(/own|unrelated/);
    expect(relatedArticles(article("alone", "2026-03-01"), list)).toEqual([]);
    expect(relatedArticles(own, list, 0)).toEqual([]);
  });

  it("counts a topic once, and gives the same each time", () => {
    const twice = article("twice", "2016-01-01", { topics: [boats, boats] });
    expect(ids(relatedArticles(own, [twice, ...list], 9))).toBe(
      "both series-and-topic near far twice series",
    );
  });

  it("works without readable dates", () => {
    process.env.NODE_ENV = "production";
    const undated = list.map((each) => ({ ...each, published: "soon" }));
    expect(ids(relatedArticles(undated[0] as Article, undated, 9))).toBe(
      "both series-and-topic far near series",
    );
  });
});

describe("neighbours", () => {
  const list = [article("c", "2026-03-01"), article("a", "2024-03-01"), article("b", "2025-03-01")];
  const around = (own: Article, all = list) => {
    const { previous, next } = neighbours(own, all);
    return [previous?.id ?? null, next?.id ?? null];
  };

  it("gives the one before and the one after in time, whatever the list's order", () => {
    expect(around(article("b", "2025-03-01"))).toEqual(["a", "c"]);
    expect(around(article("a", "2024-03-01"))).toEqual([null, "b"]);
    expect(around(article("c", "2026-03-01"))).toEqual(["b", null]);
  });

  it("finds the place of one that isn't in the list", () => {
    expect(around(article("draft", "2025-09-01"))).toEqual(["b", "c"]);
    expect(around(article("alone", "2025-09-01"), [])).toEqual([null, null]);
  });
});
