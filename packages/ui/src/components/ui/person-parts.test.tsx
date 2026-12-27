import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import {
  type Person,
  PersonCard,
  type PersonLink,
  PersonLinks,
  PersonMedia,
  PersonName,
  PersonRole,
  PersonText,
} from "./person-parts.js";
import { SamplePortrait } from "./sample-portraits.js";
import { Section, SectionTitle } from "./section-parts.js";

const ines: Person = {
  id: "ines",
  name: "Ines Farrow",
  role: "Head of boats",
  text: "Learned to bend planks from her aunt.",
  pronouns: "she/her",
  links: [
    { kind: "email", href: "ines@kelpworth.example" },
    { kind: "phone", href: "+44 20 7946 0018", label: "workshop" },
    { kind: "website", href: "https://www.kelpworth.example/ines/" },
    { kind: "profile", href: "https://social.example/@ines", label: "Harbour Social" },
  ],
  picture: <SamplePortrait seed={2} />,
};

const slot = (container: Element, name: string) =>
  container.querySelector<HTMLElement>(`[data-slot=${name}]`);
const slots = (container: Element, name: string) =>
  Array.from(container.querySelectorAll<HTMLElement>(`[data-slot=${name}]`));

describe("PersonCard", () => {
  it("draws the name, the role, the text and the links, and puts the name first", async () => {
    const { container } = render(<PersonCard person={ines} />);
    const heading = screen.getByRole("heading", { level: 3 });
    expect(heading.textContent).toBe("Ines Farrow she/her");
    expect(slot(container, "person-role")?.textContent).toBe("Head of boats");
    expect(slot(container, "person-text")?.textContent).toContain("her aunt");
    const media = slot(container, "person-media");
    if (!media) throw new Error("There is no picture");
    expect(heading.compareDocumentPosition(media)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // The name says who it is, so the picture is decoration.
    expect(screen.queryByRole("img")).toBeNull();
    await expectNoA11yViolations(container);
  });

  it("names every link with the person, so that a list of links makes sense", () => {
    render(<PersonCard person={ines} />);
    const links = screen.getAllByRole("link");
    expect(
      links.map((link) => [link.getAttribute("href"), link.getAttribute("aria-label")]),
    ).toEqual([
      ["mailto:ines@kelpworth.example", "Write to Ines Farrow"],
      ["tel:+442079460018", "Call Ines Farrow, workshop"],
      ["https://www.kelpworth.example/ines/", "Website of Ines Farrow"],
      ["https://social.example/@ines", "Ines Farrow on Harbour Social"],
    ]);
    // No icon says where a profile is, so its label stands beside it.
    expect(links[3]?.textContent).toBe("Harbour Social");
    expect(links[0]?.textContent).toBe("");
  });

  it("is a card that opens a page when it has an address, and the other links stay links", () => {
    const { rerender } = render(<PersonCard person={{ ...ines, href: "/team/ines" }} />);
    const name = screen.getByRole("link", { name: "Ines Farrow" });
    expect(name.getAttribute("href")).toBe("/team/ines");
    expect(name.dataset.slot).toBe("link-overlay");
    expect(name.closest("[data-link-area]")).toBeTruthy();
    expect(screen.getAllByRole("link")).toHaveLength(5);
    // The card's own address wins over the person's.
    rerender(<PersonCard person={{ ...ines, href: "/team/ines" }} href="#ines" cover={false} />);
    const own = screen.getByRole("link", { name: "Ines Farrow" });
    expect(own.getAttribute("href")).toBe("#ines");
    expect(own.closest("[data-link-area]")).toBeNull();
  });

  it("takes its heading's level from the section or from headingLevel, and is no heading with null", () => {
    const { rerender } = render(
      <Section headingLevel={3}>
        <SectionTitle>Crew</SectionTitle>
        <PersonCard person={ines} />
      </Section>,
    );
    expect(screen.getByRole("heading", { name: /Ines/, level: 4 })).toBeTruthy();
    rerender(<PersonCard person={ines} headingLevel={2} />);
    expect(screen.getByRole("heading", { name: /Ines/, level: 2 })).toBeTruthy();
    rerender(<PersonCard person={ines} headingLevel={null} />);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByText("Ines Farrow").closest("p")?.dataset.slot).toBe("person-name");
  });

  it("shows what is asked for, and nothing for what isn't known", () => {
    const { container, rerender } = render(<PersonCard person={ines} show={["role"]} />);
    expect(slot(container, "person-text")).toBeNull();
    expect(slot(container, "person-links")).toBeNull();
    rerender(<PersonCard person={{ id: "a", name: "Amara Osei" }} />);
    for (const part of ["person-role", "person-text", "person-links", "person-pronouns"])
      expect(slot(container, part), part).toBeNull();
    // On a picture there is no room for sentences unless somebody asks for them.
    rerender(<PersonCard person={ines} layout="over" />);
    expect(slot(container, "person-text")).toBeNull();
    expect(slot(container, "person-links")).toBeTruthy();
  });

  it("draws the initials without a picture, and a person without a name", () => {
    const { container, rerender } = render(<PersonCard person={{ id: "a", name: "Amara Osei" }} />);
    const media = () => slot(container, "person-media");
    expect(media()?.textContent).toBe("AO");
    expect(slot(container, "person-initials")?.getAttribute("aria-hidden")).toBe("true");
    expect(media()?.className).toContain("aspect-4/5");
    rerender(<PersonCard person={{ id: "b", name: "" }} />);
    expect(media()?.textContent).toBe("");
    expect(media()?.querySelector("svg")).toBeTruthy();
    rerender(<PersonCard person={ines} media={null} />);
    expect(media()).toBeNull();
  });

  it("draws an address as a photo with its focal point, and the initials when it can't be loaded", () => {
    const { container } = render(
      <PersonCard
        person={{ ...ines, picture: "/ines.jpg", focalPoint: { x: 0.5, y: 0.3 } }}
        media={<PersonMedia priority />}
      />,
    );
    const photo = container.querySelector("img");
    if (!photo) throw new Error("There is no photo");
    expect(photo.getAttribute("src")).toBe("/ines.jpg");
    expect(photo.getAttribute("alt")).toBe("");
    expect(photo.getAttribute("loading")).toBe("eager");
    expect(photo.style.objectPosition).toBe("50% 30%");
    fireEvent.error(photo);
    expect(container.querySelector("img")).toBeNull();
    expect(slot(container, "person-initials")?.textContent).toBe("IF");
  });

  it("cuts a circle from a square, and a picture beside the text is square too", () => {
    const { container, rerender } = render(<PersonCard person={ines} shape="circle" ratio="3/4" />);
    const classes = () => slot(container, "person-media")?.className ?? "";
    expect(classes()).toContain("aspect-square");
    expect(classes()).toContain("rounded-full");
    rerender(<PersonCard person={ines} layout="start" />);
    expect(classes()).toContain("aspect-square");
    rerender(<PersonCard person={ines} layout="start" ratio="3/4" />);
    expect(classes()).toContain("aspect-3/4");
  });

  it("takes parts of its own in place of the text, and an element of its own", async () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <ul>
        <PersonCard ref={ref} person={ines} render={<li />} className="p-4">
          <PersonName>Ines</PersonName>
          <PersonRole>Boats, Porto</PersonRole>
          <PersonText lines={2} />
          <PersonLinks show="text" />
        </PersonCard>
      </ul>,
    );
    expect(ref.current?.tagName).toBe("LI");
    expect(ref.current?.dataset.slot).toBe("person-card");
    expect(ref.current?.className).toContain("p-4");
    expect(screen.getByRole("heading").textContent).toBe("Ines");
    expect(slot(container, "person-role")?.textContent).toBe("Boats, Porto");
    expect(slot(container, "person-text")?.className).toContain("line-clamp-2");
    await expectNoA11yViolations(container);
  });

  it("keeps the two names apart that two people share", () => {
    const people: Person[] = [
      { id: "1", name: "Kim Lee", links: [{ kind: "email", href: "kim@one.example" }] },
      { id: "2", name: "Kim Lee", links: [{ kind: "email", href: "kim@two.example" }] },
    ];
    render(people.map((person) => <PersonCard key={person.id} person={person} />));
    expect(
      screen
        .getAllByRole("link", { name: "Write to Kim Lee" })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["mailto:kim@one.example", "mailto:kim@two.example"]);
  });
});

describe("PersonName", () => {
  it("isolates a name from the words around it, and asks browsers not to translate it", () => {
    render(<PersonName person={{ id: "s", name: "سارة الخطيب", pronouns: "she/her" }} />);
    const name = screen.getByText("سارة الخطيب");
    expect(name.tagName).toBe("BDI");
    expect(name.getAttribute("translate")).toBe("no");
  });

  it("links where it is told to, or nowhere", () => {
    const { rerender } = render(<PersonName person={{ ...ines, href: "/ines" }} />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/ines");
    rerender(<PersonName person={{ ...ines, href: "/ines" }} href="/crew/ines" />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/crew/ines");
    rerender(<PersonName person={{ ...ines, href: "/ines" }} href={null} />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("PersonLinks", () => {
  const links = (given: readonly PersonLink[]) =>
    render(<PersonLinks person={ines} links={given} show="text" />);

  it("writes out where each leads, in a list when there are several", () => {
    const { container } = links(ines.links ?? []);
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "ines@kelpworth.example",
      "+44\u00a020\u00a07946\u00a00018",
      "kelpworth.example/ines",
      "Harbour Social",
    ]);
    // A name that leaves out the words on the link would fail people who speak what they see.
    expect(screen.getByRole("link", { name: "Ines Farrow on Harbour Social" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "ines@kelpworth.example" })).toBeTruthy();
    expect(container.textContent).toContain("workshop");
  });

  it("is no list with one link, and nothing with none", () => {
    const { container, rerender } = links([
      { kind: "email", href: "mailto:a@b.example?subject=Hi" },
    ]);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByRole("link").textContent).toBe("a@b.example");
    expect(screen.getByRole("link").getAttribute("href")).toBe("mailto:a@b.example?subject=Hi");
    rerender(<PersonLinks person={{ id: "a", name: "A" }} />);
    expect(container.innerHTML).toBe("");
  });

  it("leaves out what leads nowhere, and never runs what a stranger wrote", () => {
    links([
      { kind: "website", href: "javascript:alert(1)" },
      { kind: "phone", href: "0800 FLOWERS" },
      { kind: "email", href: "" },
      { kind: "phone", href: "tel:+351220123456" },
    ]);
    const all = screen.getAllByRole("link");
    expect(all.map((link) => link.getAttribute("href"))).toEqual(["tel:+351220123456"]);
  });

  it("writes out an address at once, however many question marks a stranger puts behind it", () => {
    const href = `a@b.example${"?".repeat(100_000)}\nx`;
    const began = performance.now();
    const html = renderToString(
      <PersonLinks person={ines} links={[{ kind: "email", href }]} show="text" />,
    );
    expect(performance.now() - began).toBeLessThan(1000);
    expect(html).toContain(">a@b.example<");
  });

  it("draws a kind that it doesn't know as a profile", () => {
    const unknown = { kind: "fax", href: "https://fax.example/ines", label: "Fax" };
    render(<PersonLinks person={ines} links={[unknown as unknown as PersonLink]} />);
    expect(screen.getByRole("link", { name: "Ines Farrow on Fax" })).toBeTruthy();
  });

  it("speaks another language, and takes an icon in place of its own", () => {
    const { container } = render(
      <PersonLinks
        person={ines}
        labels={{ email: (name) => `${name} schreiben` }}
        links={[
          { kind: "email", href: "ines@kelpworth.example" },
          {
            kind: "profile",
            href: "https://social.example/@ines",
            label: "Harbour Social",
            icon: <svg data-testid="mark" aria-hidden="true" />,
          },
        ]}
      />,
    );
    expect(screen.getByRole("link", { name: "Ines Farrow schreiben" })).toBeTruthy();
    expect(screen.getByTestId("mark")).toBeTruthy();
    // The mark says where it leads, so the words are in its name and its tooltip alone.
    expect(container.textContent).toBe("");
    expect(screen.getByRole("link", { name: "Ines Farrow on Harbour Social" })).toBeTruthy();
  });
});

it("is the same from a server as in the browser", () => {
  const page = (
    <>
      <PersonCard person={ines} />
      <PersonCard person={{ ...ines, href: "/ines", picture: "/ines.jpg" }} layout="over" />
      <PersonCard person={{ id: "a", name: "Amara Osei" }} layout="start" size="lg" />
    </>
  );
  const errors: unknown[] = [];
  const container = document.createElement("div");
  container.innerHTML = renderToString(page);
  expect(slots(container, "person-card")).toHaveLength(3);
  render(page, {
    container,
    hydrate: true,
    onRecoverableError: (error: unknown) => errors.push(error),
  });
  expect(errors).toEqual([]);
});
