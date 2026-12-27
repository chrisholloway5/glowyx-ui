// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { testSectionContract } from "../../../../../packages/ui/test/section-contract";
import { TeamLeaders } from "./team-leaders";
import * as data from "./team-leaders-data";

afterEach(cleanup);

const [maud, joris] = data.people;
if (!maud || !joris) throw new Error("They aren't there");

testSectionContract(TeamLeaders, {
  looks: [
    { people: data.people.slice(0, 2) },
    { people: [...data.people, { ...joris, id: "fourth", name: "Pim Aldercott" }] },
    { people: data.people.map(({ id, name, picture }) => ({ id, name, picture })) },
  ],
  optional: { description: null, people: [] },
  data,
});

it("gives each person an article, which begins with the name", () => {
  render(<TeamLeaders />);
  const articles = screen.getAllByRole("article");
  expect(articles).toHaveLength(3);
  articles.forEach((article, at) => {
    const name = within(article).getByRole("heading", { level: 3, name: data.people[at]?.name });
    const picture = article.querySelector("[data-slot=person-media]") as HTMLElement;
    // Whoever jumps by headings lands before both.
    expect(name.compareDocumentPosition(picture)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});

it("quotes only what somebody has said", () => {
  const { container } = render(
    <TeamLeaders
      people={[maud, { ...joris, said: false, words: "Draws windows, and few walls." }]}
    />,
  );
  const quotes = [...container.querySelectorAll("blockquote")];
  expect(quotes.map((quote) => quote.textContent)).toEqual([maud.words]);
  expect(screen.getByText("Draws windows, and few walls.").tagName).toBe("P");
});

it("takes paragraphs and links in the text about somebody", () => {
  render(
    <TeamLeaders
      people={[
        {
          ...maud,
          about: (
            <>
              <p>
                Began with a van. <a href="#van">The van</a>
              </p>
              <p>Still has it.</p>
            </>
          ),
        },
      ]}
    />,
  );
  expect(screen.getByRole("link", { name: "The van" }).closest("p")).not.toBeNull();
  // No paragraph around paragraphs.
  expect(screen.getByText("Still has it.").parentElement?.tagName).toBe("DIV");
});

it("loads the first photo at once only where it is asked to", () => {
  const people = [maud, joris].map((person) => ({ ...person, picture: `/${person.id}.jpg` }));
  const loadings = (priority: boolean) => {
    const { container } = render(<TeamLeaders people={people} priority={priority} />);
    const found = [...container.querySelectorAll("img")].map((image) =>
      image.getAttribute("loading"),
    );
    cleanup();
    return found;
  };
  expect(loadings(false)).toEqual(["lazy", "lazy"]);
  expect(loadings(true)).toEqual(["eager", "lazy"]);
});
