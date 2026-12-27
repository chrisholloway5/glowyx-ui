import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";
import {
  Section,
  SectionDescription,
  SectionHeader,
  SectionItemTitle,
  type SectionProps,
  SectionTitle,
} from "../src/components/ui/section-parts.js";
import {
  abroad,
  emptyBoxes,
  lastingTextsOf,
  leftInEnglish,
  mixedUp,
  speakGerman,
  testSectionContract,
  textsIn,
  textsOf,
  wordsOf,
} from "./section-contract.js";

const holds = (html: string) => {
  const root = document.createElement("div");
  root.innerHTML = html;
  return root;
};

describe("textsIn", () => {
  it("finds what people read, and leaves out ids, addresses and what a script goes by", () => {
    const plan = {
      id: "room",
      name: "Room",
      href: "/start?plan=room",
      currency: "USD",
      price: "free",
      since: "2026-05-01",
      icon: <b>Not this</b>,
      more: [{ text: "two a year" }, { text: "Élan" }, 3, null, () => "Nor this"],
    };
    expect(textsIn({ plan })).toEqual(["Room", "two a year", "Élan"]);
  });

  it("takes the paragraphs of a text one by one", () => {
    expect(textsIn({ answer: "Yes, at once.\n\nAnd later too." })).toEqual([
      "Yes, at once.",
      "And later too.",
    ]);
  });
});

describe("abroad", () => {
  it("writes every text with other letters, and leaves the rest", () => {
    const more = (count: number) => `Show ${count} more`;
    const data = { id: "room", name: "Room", locale: "en-US", many: [2, "2", null], more };
    const { more: other, ...rest } = abroad(data) as typeof data;
    expect(rest).toEqual({
      id: "room",
      name: "\u0421\u043e\u043e\u043c",
      locale: "ru-RU",
      many: [2, "2", null],
    });
    expect(other(3)).toMatch(/^[А-я]+ 3 [А-я]+$/);
  });
});

describe("leftInEnglish", () => {
  it("names the texts that nobody can reach, for the eye and for a screen reader", () => {
    const html = '<p>Цена <b>per month</b></p><p>48 $</p><i aria-label="Close"></i><p>/open</p>';
    expect(leftInEnglish(holds(html), ["/open"])).toEqual(["Close", "per month"]);
  });

  it("lets a code of the data stand in a line of other words", () => {
    const html = "<p>Москва, NY 10013</p><p>Any NY</p>";
    expect(leftInEnglish(holds(html), ["NY"])).toEqual(["Any NY"]);
    expect(leftInEnglish(holds(html))).toEqual(["Any NY", "Москва, NY 10013"]);
  });

  it("leaves out the name of a key on a key, and nothing else that stands there", () => {
    expect(leftInEnglish(holds("<button>Искать <kbd>Ctrl</kbd></button>"))).toEqual([]);
    const html = '<p>Ctrl</p><kbd aria-label="Control key">Ctrl</kbd><kbd>Press space</kbd>';
    expect(leftInEnglish(holds(html))).toEqual(["Control key", "Ctrl", "Press space"]);
  });

  it("leaves out lines of code, and not the words beside them", () => {
    const html = "<p>Request</p><pre><code>const paid = true;</code></pre>";
    expect(leftInEnglish(holds(html))).toEqual(["Request"]);
  });

  it("knows that the clock of a place is written the same everywhere", () => {
    expect(leftInEnglish(holds("<p>13:02 GMT+1</p><p>13:02 local time</p>"))).toEqual([
      "13:02 local time",
    ]);
  });
});

describe("speakGerman", () => {
  it("is what a number says without a language of its own", () => {
    const write = (locale?: string) => new Intl.NumberFormat(locale).format(1234.5);
    const back = speakGerman();
    expect([write(), write("en-US"), Intl.NumberFormat("en-US").format(1.5)]).toEqual([
      "1.234,5",
      "1,234.5",
      "1.5",
    ]);
    back();
    expect(new Intl.NumberFormat("en-US").format(1.5)).toBe("1.5");
  });
});

describe("wordsOf", () => {
  it("holds the names that only a screen reader gets", () => {
    const html = '<p>One\n  <b>two</b></p><button aria-label="Three"></button><img alt="Four">';
    expect(wordsOf(holds(html))).toBe("One two Three Four");
  });
});

describe("lastingTextsOf", () => {
  it("leaves out a drawing with its name, and a counter, and changes nothing on the page", () => {
    const root = holds(
      '<p>Read</p><div role="img" aria-label="A board"><b>Drawn</b></div><img alt="A photo">' +
        '<span data-slot="character-count">0 of 200</span>',
    );
    expect(lastingTextsOf(root)).toEqual(["A photo", "Read"]);
    expect(textsOf(root)).toEqual(["0 of 200", "A board", "A photo", "Drawn", "Read"]);
  });

  it("leaves out what a section names as changing, and that alone", () => {
    const root = holds("<p>Order within <time>5 minutes</time></p><time>Thursday</time>");
    expect(lastingTextsOf(root, "p time")).toEqual(["Order within", "Thursday"]);
  });
});

describe("emptyBoxes", () => {
  it("names the outermost box with nothing in it, and no picture or line", () => {
    const html =
      '<div class="mt-8" id="a"><p></p></div><ul><li>One</li><li></li></ul><hr><p><svg></svg></p>';
    expect(emptyBoxes(holds(html))).toEqual(['<div class="mt-8"></div>', "<li></li>"]);
  });
});

describe("mixedUp", () => {
  const copy = (id: string, label: string) =>
    holds(`<h2 id="${id}">One</h2><ul aria-labelledby="${label}"></ul>`);

  it("says nothing of two copies with ids of their own", () => {
    expect(mixedUp([copy("a", "a"), copy("b", "b")])).toEqual([]);
  });

  it("finds an id that is there twice, and a name that leads into the other copy", () => {
    expect(mixedUp([copy("a", "a"), copy("a", "a")])).toEqual(["twice: a"]);
    expect(mixedUp([copy("a", "a"), copy("a", "a")], ["a"])).toEqual([]);
    expect(mixedUp([copy("a", "a"), copy("b", "a")])).toEqual([
      "aria-labelledby of a ul finds no a beside it",
    ]);
  });
});

/** The smallest section that keeps every rule: if the contract is wrong, this fails with it. */
function Sample({
  look = "plain",
  title = "One plan for all",
  description = "Who comes sees what is next.",
  points = ["Shifts", "Swaps"],
  ...props
}: Omit<SectionProps, "title" | "children"> & {
  look?: "plain" | "listed";
  title?: ReactNode;
  description?: ReactNode;
  points?: readonly string[];
}) {
  return (
    <Section {...props}>
      <SectionHeader>
        <SectionTitle>{title}</SectionTitle>
        {description && <SectionDescription>{description}</SectionDescription>}
      </SectionHeader>
      {points.length > 0 && (
        <ul>
          {points.map((point) => (
            <li key={point}>
              {look === "listed" ? point : <SectionItemTitle>{point}</SectionItemTitle>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

testSectionContract(Sample, {
  looks: [{ look: "listed" }],
  optional: { description: null, points: [] },
  data: {
    text: { title: "One plan for all", description: "Who comes sees what is next." },
    points: ["Shifts", "Swaps"],
  },
});

testSectionContract((props: SectionProps) => <Section {...props}>A line without a title</Section>, {
  landmark: "none",
  level: 0,
});
