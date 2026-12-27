import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoA11yViolations } from "../../../test/a11y.js";
import { Field, FieldLabel } from "./field.js";
import { LanguageSwitcher, type LanguageSwitcherProps } from "./language-switcher.js";

const eight = ["en", "de", "es", "fr", "pt-BR", "ar", "hi", "ja"];
const many = [...eight, "it", "nl", "pl", "ko", "tr", "sv", "hy", "sl"];
const at = (code: string) => `/${code}/tickets/`;

const Switcher = (props: Partial<LanguageSwitcherProps>) => (
  <LanguageSwitcher languages={eight} value="en" {...props} />
);

const trigger = () => screen.getByRole("button", { name: /^Language/ });
const openMenu = async () => {
  await userEvent.click(trigger());
  return screen.findByRole("menu");
};
const namesIn = (part: Element | null) =>
  [...(part?.querySelectorAll("[data-slot=language-switcher-name]") ?? [])].map(
    (name) => name.textContent,
  );
const namesOf = (languages: LanguageSwitcherProps["languages"], sort = false) => {
  const { container, unmount } = render(
    <Switcher variant="inline" languages={languages} sort={sort} />,
  );
  const names = namesIn(container);
  unmount();
  return names;
};

beforeEach(() => {
  // What the last test wanted to keep is written before it is thrown away.
  window.dispatchEvent(new Event("pagehide"));
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("the names", () => {
  it("names each language in itself, with a capital where it has one", () => {
    expect(namesOf(["de", "fr", "pt-BR", "tr", "ja", "el"])).toEqual([
      "Deutsch",
      "Français",
      "Português (Brasil)",
      "Türkçe",
      "日本語",
      "Ελληνικά",
    ]);
    // Its capitals are for whole words, and this one has a capital in the middle.
    expect(namesOf(["ka", "zu"])).toEqual(["ქართული", "isiZulu"]);
  });

  it("takes a name and a region of the caller's", () => {
    expect(
      namesOf([
        { code: "en-GB", name: "British" },
        { code: "es-419", region: "Latinoamérica" },
        { code: "pt-PT", name: "Português", region: "Europa" },
      ]),
    ).toEqual(["British", "Español (Latinoamérica)", "Português (Europa)"]);
  });

  it("shows a code that nobody knows, and doesn't throw", () => {
    expect(namesOf(["en", "xx", "not a language", "de_AT", ""])).toEqual([
      "English",
      "xx",
      "not a language",
      "Deutsch (Österreich)",
      "",
    ]);
  });

  it("puts them in the same order everywhere", () => {
    expect(namesOf(["ja", "ar", "fr", "cs", "de", "el", "en"], true)).toEqual([
      "Čeština",
      "Deutsch",
      "English",
      "Français",
      "Ελληνικά",
      "العربية",
      "日本語",
    ]);
  });

  it("says the language and the direction of each", async () => {
    render(<Switcher />);
    const menu = await openMenu();
    const names = [...menu.querySelectorAll("[data-slot=language-switcher-name]")];
    expect(names.map((name) => name.getAttribute("lang"))).toEqual(eight);
    expect(names.every((name) => name.getAttribute("dir") === "auto")).toBe(true);
  });

  it("writes the same on a server as in the browser", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const page = <Switcher languages={many} hrefFor={at} variant="inline" />;
    const container = document.createElement("div");
    container.innerHTML = renderToString(page);
    document.body.append(container);
    const { unmount } = render(page, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(namesIn(container)).toHaveLength(many.length);
    unmount();
    container.remove();
  });
});

describe("the current language", () => {
  const currentOf = (languages: string[], value: string) => {
    const { container, unmount } = render(
      <Switcher variant="inline" languages={languages} value={value} />,
    );
    const current = [...container.querySelectorAll("[aria-current=true]")].map(
      (item) => namesIn(item)[0],
    );
    unmount();
    return current;
  };

  it("is the closest one", () => {
    expect(currentOf(["en", "de"], "en-GB")).toEqual(["English"]);
    expect(currentOf(["en-US", "en-GB"], "en-GB")).toEqual(["English (United Kingdom)"]);
    expect(currentOf(["en-GB", "en-US"], "en")).toEqual(["English (United States)"]);
    expect(currentOf(["es-ES", "es-419"], "es-MX")).toEqual(["Español (Latinoamérica)"]);
    expect(currentOf(["de", "no"], "nb-NO")).toEqual(["Norsk"]);
    expect(currentOf(["zh-Hans", "zh-Hant"], "zh-TW")).toHaveLength(1);
    expect(currentOf(["de", "PT_br"], "pt-BR")).toEqual(["Português (Brasil)"]);
  });

  it("is none in another script or another language", () => {
    expect(currentOf(["en", "zh-Hans"], "zh-TW")).toEqual([]);
    expect(currentOf(["en", "de"], "fr")).toEqual([]);
    expect(currentOf(["en", "de"], "")).toEqual([]);
  });

  it("stands on the button, whether it is an entry or not", () => {
    const { rerender } = render(<Switcher />);
    expect(trigger()).toHaveAccessibleName("Language: English");
    rerender(<Switcher languages={["en", "de"]} value="fr" />);
    expect(trigger()).toHaveAccessibleName("Language: Français");
    rerender(<Switcher languages={["en", "de"]} value={undefined} />);
    expect(trigger()).toHaveAccessibleName("Language");
    rerender(<Switcher value="es" show="code" />);
    expect(trigger()).toHaveTextContent("ES");
    expect(trigger()).toHaveAccessibleName("Language: Español");
    rerender(<Switcher value="es" show="icon" labels={{ trigger: "Idioma" }} />);
    expect(screen.getByRole("button", { name: "Idioma: Español" })).toBeInTheDocument();
  });
});

describe("the menu", () => {
  it("has links, with the current one marked", async () => {
    const onValueChange = vi.fn();
    render(<Switcher value="de-AT" hrefFor={at} onValueChange={onValueChange} />);
    const menu = await openMenu();
    const items = within(menu).getAllByRole("menuitem");
    expect(items.map((item) => item.getAttribute("href"))).toEqual(eight.map(at));
    expect(items.map((item) => item.getAttribute("hreflang"))).toEqual(eight);
    const marked = items.filter((item) => item.getAttribute("aria-current") === "true");
    expect(marked.map((item) => item.getAttribute("hreflang"))).toEqual(["de"]);

    // In another tab: this page stays in its language.
    const french = within(menu).getByRole("menuitem", { name: "Français" });
    french.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(french, { ctrlKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
    fireEvent.click(french);
    expect(onValueChange.mock.calls).toEqual([["fr"]]);
  });

  it("lets a language's own address win", async () => {
    render(
      <Switcher languages={["en", { code: "de", href: "https://example.de/" }]} hrefFor={at} />,
    );
    const menu = await openMenu();
    expect(within(menu).getByRole("menuitem", { name: "Deutsch" })).toHaveAttribute(
      "href",
      "https://example.de/",
    );
  });

  it("checks one of several without links, and closes", async () => {
    const onValueChange = vi.fn();
    render(<Switcher value={undefined} defaultValue="en" onValueChange={onValueChange} />);
    const menu = await openMenu();
    expect(within(menu).getByRole("menuitemradio", { name: "English" })).toBeChecked();
    await userEvent.click(within(menu).getByRole("menuitemradio", { name: "日本語" }));
    expect(onValueChange.mock.calls).toEqual([["ja"]]);
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
    expect(trigger()).toHaveAccessibleName("Language: 日本語");
    // The same one again is no change.
    await userEvent.click(within(await openMenu()).getByRole("menuitemradio", { name: "日本語" }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
  });

  it("leaves the value to the page that keeps it", async () => {
    render(<Switcher />);
    await userEvent.click(within(await openMenu()).getByRole("menuitemradio", { name: "Deutsch" }));
    expect(trigger()).toHaveAccessibleName("Language: English");
  });

  it("has its links without a script too", () => {
    const html = renderToString(<Switcher hrefFor={at} />);
    const [, inside = ""] = /<noscript>(.*)<\/noscript>/s.exec(html) ?? [];
    for (const code of eight) expect(inside).toContain(`href="${at(code)}"`);
    expect(renderToString(<Switcher />)).not.toContain("<noscript>");
  });

  it("is out of use when it is disabled", async () => {
    render(<Switcher disabled />);
    expect(trigger()).toBeDisabled();
  });
});

describe("many languages", () => {
  const search = () => screen.findByPlaceholderText("Search");
  const options = () => screen.getAllByRole("option").map((option) => namesIn(option)[0]);
  const openList = async () => {
    await userEvent.click(screen.getByRole("combobox", { name: /^Language/ }));
    return search();
  };

  it("are found by their names, the page's names for them, and codes", async () => {
    render(<Switcher languages={many} value="de" />);
    const field = await openList();
    expect(options()).toHaveLength(many.length);
    // "en" stands in the English names of others too, but this one begins so.
    await userEvent.type(field, "en");
    expect(options()[0]).toBe("English");
    await userEvent.clear(field);
    await userEvent.type(field, "japanisch");
    expect(options()).toEqual(["日本語"]);
    await userEvent.clear(field);
    await userEvent.type(field, "armenian");
    expect(options()).toEqual(["Հայերեն"]);
    await userEvent.clear(field);
    await userEvent.type(field, "qqq");
    expect(await screen.findByText("Nothing found")).toBeInTheDocument();
  });

  it("are chosen, and the list begins anew", async () => {
    const onValueChange = vi.fn();
    render(
      <Switcher
        languages={many}
        value={undefined}
        defaultValue="en"
        onValueChange={onValueChange}
      />,
    );
    await userEvent.type(await openList(), "polski{Enter}");
    expect(onValueChange.mock.calls).toEqual([["pl"]]);
    const button = screen.getByRole("combobox", { name: /^Language/ });
    await waitFor(() => expect(button).toHaveAttribute("aria-expanded", "false"));
    expect(button).toHaveTextContent("Polski");
    await openList();
    expect(options()).toHaveLength(many.length);
    expect(screen.getByRole("option", { name: "Polski" })).toHaveAttribute("aria-selected", "true");
  });

  it("can be links", async () => {
    const onValueChange = vi.fn();
    const followed = vi.fn((event: Event) => event.preventDefault());
    render(<Switcher languages={many} hrefFor={at} onValueChange={onValueChange} />);
    const field = await openList();
    const korean = screen.getByRole("option", { name: "한국어" });
    expect(korean).toHaveAttribute("href", at("ko"));
    expect(korean).toHaveAttribute("hreflang", "ko");
    korean.addEventListener("click", followed);
    fireEvent.click(korean, { metaKey: true });
    expect(onValueChange).not.toHaveBeenCalled();
    await userEvent.type(field, "한국{Enter}");
    expect(followed).toHaveBeenCalledTimes(2);
    expect(onValueChange.mock.calls).toEqual([["ko"]]);
  });
});

describe("in a row", () => {
  it("is a list of links, with dots that nobody hears", async () => {
    const { container } = render(
      <Switcher variant="inline" languages={["en", "cy", "ga"]} hrefFor={at} />,
    );
    const list = screen.getByRole("list", { name: "Language" });
    const links = within(list).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["en", "cy", "ga"].map(at));
    expect(links[0]).toHaveAttribute("aria-current", "true");
    expect(container.querySelectorAll("[data-slot=language-switcher-dot]")).toHaveLength(2);
    expect(list).toHaveTextContent("English·Cymraeg·Gaeilge");
    await expectNoA11yViolations(container);
  });

  it("has buttons without addresses, and the codes keep their names", async () => {
    const onValueChange = vi.fn();
    render(
      <Switcher
        variant="inline"
        show="code"
        languages={["en", "de"]}
        onValueChange={onValueChange}
      />,
    );
    const german = screen.getByRole("button", { name: "Deutsch" });
    expect(german).toHaveTextContent("DE");
    await userEvent.click(german);
    await userEvent.click(screen.getByRole("button", { name: "English" }));
    expect(onValueChange.mock.calls).toEqual([["de"]]);
  });
});

describe("a field", () => {
  const sent = () =>
    new FormData(screen.getByRole<HTMLFormElement>("form", { name: "Settings" })).get("language");

  for (const [amount, languages] of [
    ["few", eight],
    ["many", many],
  ] as const) {
    it(`sends the code and goes back with its form, with ${amount} languages`, async () => {
      render(
        <form aria-label="Settings">
          <Field>
            <FieldLabel>Your language</FieldLabel>
            <LanguageSwitcher
              variant="select"
              name="language"
              languages={languages}
              defaultValue="de"
              hrefFor={at}
            />
          </Field>
          <button type="reset">Undo</button>
        </form>,
      );
      const field = screen.getByRole("combobox", { name: "Your language" });
      expect(field).toHaveTextContent("Deutsch");
      expect(sent()).toBe("de");
      await userEvent.click(field);
      const option = await screen.findByRole("option", { name: "Français" });
      expect(option).not.toHaveAttribute("href");
      await userEvent.click(option);
      await waitFor(() => expect(sent()).toBe("fr"));
      // With many languages the search field is a combobox too, and goes only after the choice.
      expect(await screen.findByRole("combobox", { name: "Your language" })).toHaveTextContent(
        "Français",
      );
      await userEvent.click(screen.getByRole("button", { name: "Undo", hidden: true }));
      await waitFor(() => expect(sent()).toBe("de"));
      expect(screen.getByRole("combobox", { name: "Your language" })).toHaveTextContent("Deutsch");
    });
  }

  it("has a name without a label around it", () => {
    render(<Switcher variant="select" />);
    expect(screen.getByRole("combobox", { name: "Language" })).toHaveTextContent("English");
  });
});

describe("the offer", () => {
  const prefer = (...languages: string[]) =>
    vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
  const languages = [
    { code: "da" },
    { code: "de", suggestion: "Auch auf Deutsch" },
    { code: "en" },
  ];
  const offer = () => screen.queryByRole("dialog", { name: "Language" });

  it("comes in the reader's language, and takes no focus", async () => {
    prefer("fr-FR", "de-AT", "en");
    render(<Switcher languages={languages} value="da" hrefFor={at} suggest />);
    const link = await screen.findByRole("link", { name: "Auch auf Deutsch" });
    expect(link).toHaveAttribute("href", at("de"));
    expect(link).toHaveAttribute("hreflang", "de");
    expect(link).toHaveAttribute("lang", "de");
    expect(document.body).toHaveFocus();
  });

  it("isn't there for readers of the page's language, nor where nothing fits", () => {
    prefer("da-DK", "de");
    const { rerender } = render(<Switcher languages={languages} value="da" suggest />);
    expect(offer()).toBeNull();
    prefer("ja", "ko");
    rerender(<Switcher languages={languages} value="de" suggest />);
    expect(offer()).toBeNull();
    prefer("de");
    rerender(<Switcher languages={languages} value="da" />);
    expect(offer()).toBeNull();
  });

  it("follows the browser's settings", async () => {
    prefer("da");
    render(<Switcher languages={languages} value="da" suggest />);
    expect(offer()).toBeNull();
    prefer("en");
    act(() => {
      window.dispatchEvent(new Event("languagechange"));
    });
    expect(await screen.findByRole("button", { name: "English" })).toBeInTheDocument();
  });

  it("follows them there and back, also when they change while the offer is switched on", async () => {
    prefer("da");
    const { rerender } = render(<Switcher languages={languages} value="de" />);
    prefer("en");
    rerender(<Switcher languages={languages} value="de" suggest />);
    expect(await screen.findByRole("button", { name: "English" })).toBeInTheDocument();
    prefer("da");
    act(() => {
      window.dispatchEvent(new Event("languagechange"));
    });
    expect(await screen.findByRole("button", { name: "Dansk" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "English" })).toBeNull();
  });

  for (const saveAs of [undefined, "shop-language"]) {
    it(`takes a no, ${saveAs ? "for good" : "until the tab is closed"}`, async () => {
      prefer("de");
      const page = <Switcher languages={languages} value="da" suggest saveAs={saveAs} />;
      const { unmount } = render(page);
      await userEvent.click(await screen.findByRole("button", { name: "Close" }));
      await waitFor(() => expect(offer()).toBeNull());
      expect(trigger()).toHaveFocus();
      unmount();
      window.dispatchEvent(new Event("pagehide"));
      expect(localStorage).toHaveLength(saveAs ? 1 : 0);
      expect(sessionStorage).toHaveLength(saveAs ? 0 : 1);
      render(page);
      expect(offer()).toBeNull();
    });
  }

  it("goes with a choice of one's own, and not with a press elsewhere", async () => {
    prefer("de");
    const onValueChange = vi.fn();
    render(
      <>
        <p>Text</p>
        <Switcher languages={languages} value="da" suggest onValueChange={onValueChange} />
      </>,
    );
    const button = await screen.findByRole("button", { name: "Auch auf Deutsch" });
    await userEvent.click(screen.getByText("Text"));
    await userEvent.keyboard("{Escape}");
    expect(offer()).toBeInTheDocument();
    await userEvent.click(button);
    expect(onValueChange.mock.calls).toEqual([["de"]]);
    await waitFor(() => expect(offer()).toBeNull());
  });

  it("makes room for the menu", async () => {
    prefer("de");
    render(<Switcher languages={languages} value="da" suggest />);
    await screen.findByRole("button", { name: "Auch auf Deutsch" });
    await openMenu();
    await waitFor(() => expect(offer()).toBeNull());
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(offer()).toBeInTheDocument());
  });
});

describe("the whole", () => {
  it("draws nothing for one language", () => {
    const { container, rerender } = render(<Switcher languages={["en"]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Switcher languages={[]} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<Switcher />);
    expect(trigger()).toBeInTheDocument();
  });

  it("hands its attributes and its ref on", () => {
    const ref = createRef<HTMLElement>();
    const { container } = render(
      <LanguageSwitcher ref={ref} languages={eight} id="languages" className="ms-auto" />,
    );
    expect(ref.current).toBe(container.firstChild);
    expect(ref.current).toHaveAttribute("id", "languages");
    expect(ref.current).toHaveClass("ms-auto");
  });

  it("has no faults for assistive technology", async () => {
    const { container } = render(<Switcher hrefFor={at} />);
    await expectNoA11yViolations(container);
    await expectNoA11yViolations(await openMenu());
  });
});
