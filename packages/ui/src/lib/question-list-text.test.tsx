import { describe, expect, it } from "vitest";
import { matchQuestions, type Question, questionText } from "./question-list-text.js";

const ask = (id: string, question: string, answer: Question["answer"], more = {}): Question => ({
  id,
  question,
  answer,
  ...more,
});

const questions = [
  ask("late", "What does it cost to bring a book back late?", "20 cents a day.", {
    keywords: "fine, fee",
  }),
  ask("card", "How do I get a card?", "Bring a letter with your address to any desk."),
  ask("café", "Is there a Café?", "On the second floor, and you may bring a book."),
];
/** As a router's. */
const Link = ({ to, children }: { to: string; children: string }) => <a href={to}>{children}</a>;

const ids = (query: string, locale?: string) =>
  matchQuestions(questions, query, locale).map(({ question }) => question.id);

describe("matchQuestions", () => {
  it("finds words in any case, with accents or without", () => {
    expect(ids("CAFE")).toEqual(["café"]);
    expect(ids("café")).toEqual(["café"]);
    expect(ids("sécond")).toEqual(["café"]);
  });

  it("wants every word, wherever it stands, in any order", () => {
    expect(ids("desk card")).toEqual(["card"]);
    expect(ids("desk book")).toEqual([]);
    expect(ids("book bring")).toEqual(["late", "café"]);
  });

  it("puts a question with the words before an answer with them", () => {
    // "bring" stands in the first question, and only in the answers of the other two.
    expect(ids("bring")).toEqual(["late", "card", "café"]);
    expect(matchQuestions([...questions].reverse(), "bring").at(0)?.question.id).toBe("late");
  });

  it("looks at the keywords, and tells no place for them", () => {
    const [hit] = matchQuestions(questions, "fee");
    expect(hit?.question.id).toBe("late");
    expect(hit?.inQuestion).toEqual([]);
    expect(hit?.inAnswer).toEqual([]);
  });

  it("tells where the words are", () => {
    const [hit] = matchQuestions(questions, "late day");
    const cut = (text: string, ranges: { start: number; end: number }[] = []) =>
      ranges.map(({ start, end }) => text.slice(start, end));
    expect(cut(questions[0]?.question ?? "", hit?.inQuestion)).toEqual(["late"]);
    expect(cut("20 cents a day.", hit?.inAnswer)).toEqual(["day"]);
  });

  it("leaves the signs around a word aside", () => {
    expect(ids("“late”?")).toEqual(["late"]);
    expect(ids("¿card?")).toEqual(["card"]);
    expect(ids('late "!')).toEqual(["late"]);
    // But not those that are a part of it.
    expect(matchQuestions([ask("c", "Do you teach C#?", "No.")], "c#")).toHaveLength(1);
    expect(matchQuestions([ask("c", "Do you teach C?", "No.")], "c#")).toHaveLength(0);
  });

  it("reads a long row of signs at once", () => {
    const began = performance.now();
    expect(ids(`${"!".repeat(100_000)}a`)).toEqual([]);
    expect(performance.now() - began).toBeLessThan(1000);
  });

  it("gives all of them for an empty query, and nothing for no questions", () => {
    expect(ids("")).toEqual(["late", "card", "café"]);
    expect(ids("  ? ")).toEqual(["late", "card", "café"]);
    expect(matchQuestions([], "late")).toEqual([]);
  });

  it("knows the letters of a language", () => {
    const list = [ask("tr", "ILIK SU VAR MI?", "Evet.")];
    expect(matchQuestions(list, "ılık", "tr")).toHaveLength(1);
  });
});

describe("questionText", () => {
  it("gives a text as it is, and `text` before anything else", () => {
    expect(questionText(ask("a", "?", "Yes, always."))).toBe("Yes, always.");
    expect(questionText(ask("a", "?", <p>No.</p>, { text: "Yes." }))).toBe("Yes.");
    expect(questionText(ask("a", "?", null))).toBe("");
  });

  it("reads the words out of elements and keeps blocks apart", () => {
    const answer = (
      <>
        <p>
          Yes, <em>al</em>ways, within {14} days. See <Link to="/terms">our terms</Link>.
        </p>
        <ul>
          <li>One</li>
          <li>
            Two (<Link to="/two">more</Link>)
          </li>
        </ul>
        {false}
      </>
    );
    expect(questionText(ask("a", "?", answer))).toBe(
      "Yes, always, within 14 days. See our terms. One Two (more)",
    );
  });
});
