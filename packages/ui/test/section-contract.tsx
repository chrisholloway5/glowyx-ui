import { act, cleanup, render as mount, within } from "@testing-library/react";
import { type ComponentType, createElement, isValidElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "./a11y.js";
import { installObserverMocks, resetObserverMocks } from "./observers.js";

export interface SectionContract<Props> {
  /**
   * What it is to a screen reader. A region has a name; a page has only one banner and one contentinfo.
   * `"none"` for a section without a title, which belongs to what stands above it. Default `"region"`.
   */
  landmark?: "region" | "banner" | "contentinfo" | "none" | undefined;
  /** The level that its headings begin with, `0` for one without headings. Default `2`. */
  level?: 0 | 1 | 2 | undefined;
  /** Its other looks, as props. Each is held to the same as the first. */
  looks?: readonly Partial<Props>[] | undefined;
  /** What may be left out, with what stands for nothing there: `{ note: null, places: [] }`. */
  optional?: Partial<Props> | undefined;
  /**
   * Its data file, `import * as data`. Every word of the section stands there and nowhere else: in `text`
   * what people read, by the names of the props; in `labels` the words of controls and of states; and each
   * list or picture under the name of its prop. `locale` is the language of its prices and dates.
   */
  data?: object | undefined;
  /**
   * Ids of its data that are places in the page's address, such as a question's. A page has each of them
   * once, so the two copies here may share them. An id that the section writes by itself is no such one.
   */
  addresses?: readonly string[] | undefined;
  /** Texts of its data that only another state shows. A test of the section's own has to look for them. */
  later?: readonly string[] | undefined;
  /**
   * A selector for what says something else once the script is there, as only the browser knows it, such as
   * the time that is left: `"[data-slot=delivery-estimate-left]"`. Say why beside it.
   */
  changing?: string | undefined;
}

function stringsIn(data: unknown): string[] {
  if (typeof data === "string") return [data];
  if (typeof data !== "object" || data === null || isValidElement(data)) return [];
  // Nobody reads the id of a time zone.
  return Object.entries(data).flatMap(([name, one]) => (name === "timeZone" ? [] : stringsIn(one)));
}

/** Whether people read it: it has a space in it, or begins with a capital letter and goes on small. */
const isText = (text: string) => /\S\s+\S|^\p{Lu}.*\p{Ll}/u.test(text);

/**
 * `"The day"` and `"Room"`, and neither `"#start"` nor `"USD"`, `"free"` or `"2026-05-01"`. An empty line in
 * a text begins a new paragraph, which is a text of its own.
 */
export const textsIn = (data: unknown) =>
  stringsIn(data)
    .flatMap((text) => text.split(/\n\s*\n/))
    .filter(isText);

/** Each letter as one of another alphabet, so that no two words become the same. */
const foreign = (text: string) =>
  text.replace(/[a-z]/gi, (letter) => {
    const small = letter >= "a";
    return String.fromCharCode(letter.charCodeAt(0) + (small ? 0x430 - 97 : 0x410 - 65));
  });

/**
 * The same data in another language: every text and what a function says, and a name that people read, such as
 * that of an option: `{ Colour: "Moss" }`. A picture says nothing.
 */
export function abroad(data: unknown): unknown {
  if (typeof data === "string") return isText(data) ? foreign(data) : data;
  if (typeof data === "function") {
    return (...given: unknown[]) => {
      const said: unknown = data(...given);
      return typeof said === "string" ? foreign(said) : abroad(said);
    };
  }
  if (typeof data !== "object" || data === null) return data;
  if (isValidElement(data)) return <svg aria-hidden="true" />;
  if (Array.isArray(data)) return data.map(abroad);
  return Object.fromEntries(
    Object.entries(data).map(([name, one]) => [
      isText(name) ? foreign(name) : name,
      // "Europe/Lisbon" is the name of a clock, in every language.
      name === "locale" ? "ru-RU" : name === "timeZone" ? one : abroad(one),
    ]),
  );
}

/** What a data file holds, as props. */
const propsFrom = ({ text, ...more }: { text?: object }) => ({ ...text, ...more });

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** Names and hints that only a screen reader gets, or the pointer. */
const hidden = (root: Element) =>
  ["aria-label", "aria-description", "aria-valuetext", "alt", "title", "placeholder"].flatMap(
    (name) => {
      const all = Array.from(root.querySelectorAll(`[${name}]`));
      // The name of stars that are hidden, because words beside them say the same, reaches nobody.
      const read = /^aria/.test(name) ? all.filter((el) => !el.closest("[aria-hidden=true]")) : all;
      return read.map((el) => oneLine(el.getAttribute(name) ?? ""));
    },
  );

/** All that the element says, in one line. */
export const wordsOf = (root: Element) =>
  oneLine([root.textContent ?? "", ...hidden(root)].join(" "));

/** Every text of its own in the element, in the order of the alphabet: a panel may lie elsewhere later. */
export function textsOf(root: Element): string[] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found = hidden(root);
  while (walker.nextNode()) found.push(oneLine(walker.currentNode.textContent ?? ""));
  return found.filter(Boolean).sort();
}

/** What the library prints on the keys of a shortcut, in every language. */
const onKeys = /^(?:Ctrl|Alt|Shift|Meta|Enter|Esc|Tab|Space|Backspace|Del|Ins|Home|End|PgUp|PgDn)$/;

/**
 * Each text of the element that has an English word in it, but for what is in a `known` one. A known code,
 * such as the "NY" of an address, may stand in a line with other words. The name of a key is no word of the
 * section where it stands on a key. Anything else in a `kbd` is, and so is a name that only a screen reader gets.
 * Lines of code in a `pre` aren't.
 */
export function leftInEnglish(root: Element, known: readonly string[] = []): string[] {
  // Every language says "GMT+1" for the clock of a place.
  const codes = ["GMT", ...known.filter((one) => /^\p{Lu}[\p{Lu}\d]+$/u.test(one))];
  const isEnglish = (text: string) =>
    /[a-z]{2}/i.test(codes.reduce((rest, code) => rest.split(code).join(""), text));
  const copy = root.cloneNode(true) as Element;
  for (const key of copy.querySelectorAll("kbd")) {
    if (onKeys.test(oneLine(key.textContent ?? ""))) key.textContent = "";
  }
  // Code is the same in every language.
  for (const code of copy.querySelectorAll("pre")) code.remove();
  return [...new Set(textsOf(copy))].filter(
    (text) => isEnglish(text) && !known.some((one) => one.includes(text)),
  );
}

/**
 * The texts that stay as they are. A counter knows only in the browser how much is typed already. What stands
 * in a drawing is a picture and no text, and the picture of a closed panel may come with the script: some weigh
 * more than all the words of their section. A script that a server sends along, as with a slider, is code.
 */
export function lastingTextsOf(root: Element, changing?: string): string[] {
  const copy = root.cloneNode(true) as Element;
  const own = changing ? `, ${changing}` : "";
  for (const part of copy.querySelectorAll(`[data-slot=character-count], [role=img], script${own}`))
    part.remove();
  return textsOf(copy);
}

const speaks = "img, svg, picture, video, canvas, iframe, input, select, textarea, hr, br";

/** The start tags of what has nothing in it, without what lies inside such a one. */
export function emptyBoxes(root: Element): string[] {
  return Array.from(root.children).flatMap((el) => {
    if (el.matches(speaks)) return [];
    if (el.textContent?.trim() || el.querySelector(speaks)) return emptyBoxes(el);
    const shell = el.cloneNode(false) as Element;
    for (const name of ["id", "aria-labelledby", "aria-describedby"]) shell.removeAttribute(name);
    return [shell.outerHTML];
  });
}

/** What the second list has more of than the first. */
function added(before: readonly string[], after: readonly string[]): string[] {
  const left = [...before];
  return after.filter((one) => {
    const at = left.indexOf(one);
    if (at >= 0) left.splice(at, 1);
    return at < 0;
  });
}

const levelsIn = (root: Element) =>
  Array.from(root.querySelectorAll("h1, h2, h3, h4, h5, h6, [role=heading]"), (heading) =>
    Number(heading.getAttribute("aria-level") ?? heading.tagName.slice(1)),
  );

/** What names other elements by their ids. */
const references = ["aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "for"];

/** An id that is there twice, or a name that leads out of its own copy or to nothing. */
export function mixedUp(copies: readonly Element[], addresses: readonly string[] = []): string[] {
  const ids = copies.flatMap((copy) =>
    [copy, ...copy.querySelectorAll("[id]")].flatMap(({ id }) => id || []),
  );
  const twice = ids
    .filter((id, index) => ids.indexOf(id) !== index && !addresses.includes(id))
    .map((id) => `twice: ${id}`);
  const lost = copies.flatMap((copy) =>
    references.flatMap((name) =>
      [copy, ...copy.querySelectorAll(`[${name}]`)].flatMap((el) =>
        (el.getAttribute(name) ?? "")
          .split(/\s+/)
          .filter((id) => id && !copy.querySelector(`[id="${id}"]`))
          .map((id) => `${name} of a ${el.tagName.toLowerCase()} finds no ${id} beside it`),
      ),
    ),
  );
  return [...twice, ...lost];
}

/**
 * Makes German the language of the machine, until the function it gives is called: a number, a price or
 * a date that is written without a `locale` turns into the visitor's own when the script arrives, amid
 * texts that stay. On a machine that speaks American English nobody would see it.
 */
export function speakGerman(): () => void {
  const real = { NumberFormat: Intl.NumberFormat, DateTimeFormat: Intl.DateTimeFormat };
  const ask = <Format extends object>(format: Format) =>
    new Proxy(format, {
      construct: (target, [locale, ...more]) =>
        Reflect.construct(target as never, [locale ?? "de-DE", ...more]),
      apply: (target, that, [locale, ...more]) =>
        Reflect.apply(target as never, that, [locale ?? "de-DE", ...more]),
    });
  Object.assign(Intl, {
    NumberFormat: ask(real.NumberFormat),
    DateTimeFormat: ask(real.DateTimeFormat),
  });
  return () => void Object.assign(Intl, real);
}

/**
 * The rules that every section of a page keeps, as unit tests, for the test file of a block. The docs'
 * own checks look at its page in a browser; these look at what that page doesn't show: other props,
 * two copies, another language, and what is left where something is left out.
 */
export function testSectionContract<Props extends object>(
  Section: ComponentType<Props>,
  {
    landmark = "region",
    level = 2,
    looks = [],
    optional = {},
    data,
    addresses,
    later = [],
    changing,
  }: SectionContract<Props> = {},
): void {
  const draw = (props: object = {}) => createElement(Section, props as Props);
  const show = (props?: object) => {
    cleanup();
    return mount(draw(props)).container;
  };
  const all = [{}, ...looks];

  describe(`what every section does (${Section.displayName ?? Section.name})`, () => {
    beforeAll(() => {
      installObserverMocks();
      return speakGerman();
    });

    afterEach(() => {
      cleanup();
      // What a server sent and a failure left behind.
      document.body.replaceChildren();
      vi.restoreAllMocks();
      resetObserverMocks();
    });

    it("is one element of its role, and hands id, className and attributes on to it", () => {
      for (const look of all) {
        const { children } = show({ ...look, id: "mine", className: "caller", "data-mine": "yes" });
        expect(children).toHaveLength(1);
        const root = children[0] as HTMLElement;
        expect(root.id).toBe("mine");
        expect([...root.classList].at(-1)).toBe("caller");
        expect(root.getAttribute("data-mine")).toBe("yes");
        const roles = (["region", "banner", "contentinfo"] as const).filter((role) =>
          within(document.body)
            .queryAllByRole(role, role === "region" ? { name: /\S/ } : {})
            .includes(root),
        );
        expect(roles).toEqual(landmark === "none" ? [] : [landmark]);
      }
    });

    it("begins its headings at the level it is given, and leaves out none below it", () => {
      for (const look of all) {
        const levels = levelsIn(show(look));
        expect(levels.slice(0, 1)).toEqual(level === 0 ? [] : [level]);
        const jumps = levels.filter((one, at) => one < level || one > (levels[at - 1] ?? one) + 1);
        expect(jumps, `the levels are ${levels}`).toEqual([]);
        const lower = levelsIn(show({ ...look, headingLevel: level + 1 }));
        expect(lower).toEqual(levels.map((one) => one + 1));
      }
    });

    it("sends its texts from the server, and stays as it is when the script arrives", async () => {
      for (const look of all) {
        const said = [vi.spyOn(console, "error"), vi.spyOn(console, "warn")];
        const app = <StrictMode>{draw(look)}</StrictMode>;
        const container = document.createElement("div");
        container.innerHTML = renderToString(app);
        document.body.append(container);
        const sent = lastingTextsOf(container, changing);
        if (data && look === all[0]) {
          const words = wordsOf(container);
          const texts = textsIn({ ...data, labels: undefined });
          expect(
            texts.filter((text) => !words.includes(oneLine(text)) && !later.includes(text)),
          ).toEqual([]);
        }
        const onRecoverableError = vi.fn();
        const root = await act(async () => hydrateRoot(container, app, { onRecoverableError }));
        // In the whole page, as a closed panel may have gone to its end.
        expect(lastingTextsOf(document.body, changing)).toEqual(sent);
        // jsdom has a document, so React 18 warns of each layout effect on this server. A real one has none.
        const calls = said
          .flatMap((spy) => spy.mock.calls)
          .filter(([text]) => !/^Warning: useLayoutEffect does nothing/.test(String(text)));
        expect(calls).toEqual([]);
        expect(onRecoverableError).not.toHaveBeenCalled();
        await act(async () => root.unmount());
        container.remove();
        vi.restoreAllMocks();
      }
    });

    it.runIf(data)("has all its words in its data file, for another language", () => {
      const said = vi.spyOn(console, "error");
      const same = stringsIn(data).filter((text) => !isText(text));
      for (const look of all) {
        const other = { ...propsFrom(abroad(data) as object), ...look };
        show(other);
        expect(leftInEnglish(document.body, [...same, ...stringsIn(look)])).toEqual([]);
      }
      // Such as an attribute that no element has: the file has something that is no prop.
      expect(said.mock.calls).toEqual([]);
    });

    it("can stand twice on a page", () => {
      for (const look of all) {
        cleanup();
        const { container } = mount(
          <>
            {draw(look)}
            {draw(look)}
          </>,
        );
        expect(mixedUp([...container.children], addresses)).toEqual([]);
      }
    });

    it("leaves no empty box where something is left out", () => {
      for (const look of all) {
        const before = emptyBoxes(show(look));
        const each = Object.entries(optional).map(([name, nothing]) => ({ [name]: nothing }));
        for (const without of [...each, optional]) {
          const after = emptyBoxes(show({ ...look, ...without }));
          expect(added(before, after), `without ${Object.keys(without)}`).toEqual([]);
        }
      }
    });

    it("keeps an empty place for news in the page, or a screen reader won't read what comes there", () => {
      for (const look of all) {
        const places = show(look).querySelectorAll("[aria-live], [role=alert], [role=status]");
        const gone = [...places].filter(({ classList }) => classList.contains("empty:hidden"));
        expect(gone.map(({ outerHTML }) => outerHTML)).toEqual([]);
      }
    });

    it("has nothing that axe objects to", async () => {
      for (const props of [...all, optional]) await expectNoA11yViolations(show(props));
    });
  });
}
