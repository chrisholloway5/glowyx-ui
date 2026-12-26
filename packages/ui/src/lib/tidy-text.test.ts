import { describe, expect, it } from "vitest";
import { noOrphan, tidyQuotes, tidyText } from "./tidy-text.js";

/** The spaces that don't break, as signs one can see: ~ for the ordinary one, _ for the narrow one. */
const seen = (text: string) => text.replaceAll("\u00a0", "~").replaceAll("\u202f", "_");
const tidy = (text: string, locale?: string) => seen(tidyText(text, { locale }));

describe("quotes", () => {
  it.each([
    ["en", "“Tea,” she said, ‘is ready’"],
    ["en-GB", "“Tea,” she said, ‘is ready’"],
    ["de", "„Tea,“ she said, ‚is ready‘"],
    ["de-CH", "«Tea,» she said, ‹is ready›"],
    ["fr", "«_Tea,_» she said, “is ready”"],
    ["es", "«Tea,» she said, “is ready”"],
    ["es-MX", "“Tea,” she said, ‘is ready’"],
    ["it", "«Tea,» she said, “is ready”"],
    ["nl", "“Tea,” she said, ‘is ready’"],
    ["pl", "„Tea,” she said, «is ready»"],
    ["cs", "„Tea,“ she said, ‚is ready‘"],
    ["pt", "“Tea,” she said, ‘is ready’"],
    ["pt-PT", "«Tea,» she said, “is ready”"],
    ["sv", "”Tea,” she said, ’is ready’"],
    ["da", "”Tea,” she said, ’is ready’"],
    ["nb-NO", "«Tea,» she said, ‘is ready’"],
    ["fi", "”Tea,” she said, ’is ready’"],
    ["ru", "«Tea,» she said, „is ready“"],
    ["uk", "«Tea,» she said, „is ready“"],
  ])("are those of %s", (locale, expected) => {
    expect(seen(tidyQuotes(`"Tea," she said, 'is ready'`, locale))).toBe(expected);
  });

  it.each([
    [`"'Tea' is what she said," he said.`, "“‘Tea’ is what she said,” he said."],
    [`("Tea") ["milk"]`, "(“Tea”) [“milk”]"],
    [`He said--"tea"--and left.`, "He said—“tea”—and left."],
    [`"I thought--" "But no."`, "“I thought—” “But no.”"],
    [`"He said "tea" to me."`, "“He said ‘tea’ to me.”"],
    [`"1990" and "2000"`, "“1990” and “2000”"],
    [`"One"\n"Two"`, "“One”\n“Two”"],
    [`"\`code\`"`, "“`code`”"],
  ])("open and close by what stands beside them: %s", (text, expected) => {
    expect(tidy(text, "en")).toBe(expected);
  });

  it.each([
    ["fr", `L'"été" d'"Anna"`, "L’«_été_» d’«_Anna_»"],
    ["it", `dell'"arte" e un po' di "pane"`, "dell’«arte» e un po’ di «pane»"],
    ["es", `¿"Qué"? ¡"Sí"!`, "¿«Qué»? ¡«Sí»!"],
    ["en", `**"bold"** and _"it"_ and *'x'*`, "**“bold”** and _“it”_ and *‘x’*"],
    ["en", `"**bold**" and '*x*'`, "“**bold**” and ‘*x*’"],
  ])(
    "open after an apostrophe, a Spanish sign and the stars of Markdown: %s %s",
    (locale, text, expected) => {
      expect(tidy(text, locale)).toBe(expected);
    },
  );

  it.each([
    [
      `<p>"Tea"</p><p>"Milk" and <b>'sugar'</b></p>`,
      "<p>„Tea“</p><p>„Milk“ and <b>‚sugar‘</b></p>",
    ],
    [`"<b>Tea</b>",<br>"milk"<br>`, "„<b>Tea</b>“,<br>„milk“<br>"],
    [`<b>Klaus</b>'s and it'<i>s</i>`, "<b>Klaus</b>’s and it’<i>s</i>"],
  ])("see through the tags of a mail: %s", (text, expected) => {
    expect(tidy(text, "de")).toBe(expected);
  });

  it("start anew after an empty line, where speech over several paragraphs has no end", () => {
    expect(tidy(`"First.\n\n"Second."`, "en")).toBe("“First.\n\n“Second.”");
  });

  it("leave an option of a command between them", () => {
    expect(tidy('Add "--force"--or wait', "en")).toBe("Add “--force”—or wait");
  });

  it("leave a lone mark and marks that are right already", () => {
    expect(tidy(`a " b`, "en")).toBe(`a " b`);
    expect(tidy("“Tea” and ‘milk’", "de")).toBe("“Tea” and ‘milk’");
  });
});

describe("apostrophes and primes", () => {
  it.each([
    ["don't, Klaus' and the dogs' bowls", "don’t, Klaus’ and the dogs’ bowls"],
    ["the '90s and the 1990's", "the ’90s and the 1990’s"],
    ["rock 'n' roll", "rock ’n’ roll"],
    ["'Tis late, 'til six", "’Tis late, ’til six"],
    [`"'Tis late," he said`, "“’Tis late,” he said"],
    [`"Don't," he said`, "“Don’t,” he said"],
    ["'the dogs' bowl'", "‘the dogs’ bowl’"],
  ])("%s", (text, expected) => {
    expect(tidy(text, "en")).toBe(expected);
  });

  it("know the short words of Dutch", () => {
    expect(tidy("'s Morgens in 't bos", "nl")).toBe("’s Morgens in ’t bos");
  });

  it("know the short words of German", () => {
    expect(tidy("ein 'n' und ein 'm'", "de")).toBe("ein ‚n‘ und ein ‚m‘");
    expect(tidy("'nen Kaffee und 'ne Tasse, wenn's geht", "de")).toBe(
      "’nen Kaffee und ’ne Tasse, wenn’s geht",
    );
  });

  it.each([
    [`He is 5'10" tall`, "He is 5′10″ tall"],
    [`"He is 5'10"" they said`, "“He is 5′10″” they said"],
    [`40° 26' 46" N`, "40° 26′ 46″ N"],
    [`"The 6" pipe is long," he said`, "“The 6″ pipe is long,” he said"],
    [`'Room 12' is free`, "‘Room 12’ is free"],
  ])("tell a measure from a quote: %s", (text, expected) => {
    expect(tidy(text, "en")).toBe(expected);
  });
});

describe("dashes", () => {
  it.each([
    ["en", "one—two"],
    ["en-GB", "one~– two"],
    ["de", "one~– two"],
    ["fr", "one~– two"],
    ["ru", "one~— two"],
    ["pt-BR", "one~— two"],
  ])("have the spaces of %s", (locale, expected) => {
    expect(tidy("one--two", locale)).toBe(expected);
    expect(tidy("one -- two", locale)).toBe(expected);
  });

  it("stand by the words they enclose in Spanish", () => {
    expect(tidy("El puerto -- el viejo -- cierra. Luego -- dice -- abre.", "es")).toBe(
      "El puerto —el viejo— cierra. Luego —dice— abre.",
    );
  });

  it.each([
    ["Uno --dos-- tres --cuatro--.", "Uno —dos— tres —cuatro—."],
    ["-- Hola -- dijo ella.\n--¿Quién?-- dijo.", "—Hola —dijo ella.\n—¿Quién? —dijo."],
    ["--Hola --dijo ella--. Ven.", "—Hola —dijo ella—. Ven."],
    [
      "npm run build --watch --force\n--force\n-- \nAna",
      "npm run build --watch --force\n--force\n-- \nAna",
    ],
  ])("begin what somebody says in Spanish, and leave options: %s", (text, expected) => {
    expect(tidy(text, "es")).toBe(expected);
  });

  it("are for ranges of numbers", () => {
    expect(tidy("pages 10-12, 1998-2004, 2019-20, 8:30-10:00, 22:00-6:00, 1.5-2.5", "en")).toBe(
      "pages 10–12, 1998–2004, 2019–20, 8:30–10:00, 22:00–6:00, 1.5–2.5",
    );
    expect(tidy("10--12", "de")).toBe("10–12");
  });

  it.each([
    "2026-12-24 and 2026-12",
    "call 555-1234, 0170-123 or 1-800-555-0100",
    "12345-6789",
    "COVID-19, A4-2 and 10-year",
    "npm run build --watch (--force)",
    "a --- b",
    "one - two",
  ])("leave %s", (text) => {
    expect(tidy(text, "en")).toBe(text);
  });
});

describe("spaces that don't break", () => {
  it("are narrow before French signs", () => {
    expect(tidy("Vraiment ? Oui ! Voici : un, deux; trois", "fr")).toBe(
      "Vraiment_? Oui_! Voici_: un, deux_; trois",
    );
    expect(tidy("Quoi ?! À 12:30, « déjà »", "fr")).toBe("Quoi_?! À 12:30, «_déjà_»");
    expect(tidy('Il dit : "Venez !"', "fr")).toBe("Il dit_: «_Venez_!_»");
  });

  it("stand before signs at the end of a tag or of bold words", () => {
    expect(tidy("<p>Vraiment ?</p><p>Oui !<br>**Note :** non</p>", "fr")).toBe(
      "<p>Vraiment_?</p><p>Oui_!<br>**Note_:** non</p>",
    );
    expect(tidy("<p>W domu</p>", "pl")).toBe("<p>W~domu</p>");
    expect(tidy("<p>-- Ja -- nein --</p>", "de")).toBe("<p>-- Ja~– nein~–</p>");
  });

  it("stand only before a colon in Canada", () => {
    expect(tidy("Vraiment? Voici : un", "fr-CA")).toBe("Vraiment? Voici~: un");
  });

  it("hold one-letter words in Polish and Czech", () => {
    expect(tidy("Kot i pies w domu, a w ogrodzie", "pl")).toBe("Kot i~pies w~domu, a~w~ogrodzie");
    expect(tidy("V lese k domu", "cs")).toBe("V~lese k~domu");
    expect(tidy("a dog i know", "en")).toBe("a dog i know");
  });
});

describe("what isn't prose", () => {
  it.each([
    '`it\'s "code"` stays',
    "```\nconst a = '...';\n``` stays",
    "https://example.com/it's--here?q=a&n=10-12",
    "www.example.com/a--b",
    "mail o--brien@example.com",
    "report-10-12.pdf and ./10-12/a--b.txt",
    '<a title="10-12">here</a>',
  ])("is left as it is: %s", (text) => {
    expect(tidy(text, "en")).toBe(text);
  });

  it("doesn't take the sentence's own signs into an address", () => {
    expect(tidy(`He said "see https://example.com/a."`, "en")).toBe(
      "He said “see https://example.com/a.”",
    );
    expect(tidy("Voir https://example.com : oui", "fr")).toBe("Voir https://example.com_: oui");
  });
});

describe("tidyText", () => {
  const texts = [
    `"Don't," she said -- 'it's 5'10" tall...' in the '90s, pages 10-12 "and" so on`,
    `Il dit : "Venez !" -- « déjà » ? Non ; "jamais"...`,
    `"El puerto -- el viejo -- cierra", dice 'ella' -- y "nada"--.`,
    `Kot i pies w "domu" -- a 'w ogrodzie' o 8:30-10:00...`,
    `See https://example.com/a--b, "report.pdf" and \`it's\`; "'nested' here"....`,
    `"" ' " '' -- ... "`,
    `<p>L'"été" -- **"Note" :** ¿"Qué"? <br>--Hola --dijo-- 'nen</p>`,
    `Pages 10-12--or 13--15-17, a -- -- and '--b -- '--c`,
  ];

  it("changes nothing more the second time, in any language", () => {
    const locales = ["en", "en-GB", "de", "de-CH", "fr", "fr-CA", "es", "it", "nl", "pl", "cs"];
    for (const locale of [...locales, "pt", "pt-PT", "sv", "da", "nb", "fi", "ru", "uk", "tr"]) {
      for (const text of texts) {
        const once = tidyText(text, { locale, keepLast: true });
        expect(tidyText(once, { locale, keepLast: true }), `${locale}: ${text}`).toBe(once);
      }
    }
  });

  it("does only the ellipsis without a language, or in one it has no rules for", () => {
    const text = `"Wait..." -- it's 10-12`;
    expect(tidyText(text)).toBe(`"Wait…" -- it's 10-12`);
    expect(tidyText(text, { locale: "tr" })).toBe(`"Wait…" -- it's 10-12`);
    expect(tidyQuotes(text, "tr")).toBe(text);
  });

  it("leaves a row of dots", () => {
    expect(tidy("Contents ........ 3. And then....", "en")).toBe("Contents ........ 3. And then….");
  });

  it("leaves out what is switched off", () => {
    const text = `"Wait..." -- Kot i pies`;
    expect(tidyText(text, { locale: "pl", quotes: false })).toContain('"Wait…"');
    expect(tidyText(text, { locale: "pl", dashes: false })).toContain(" -- ");
    expect(tidyText(text, { locale: "pl", ellipsis: false })).toContain("...");
    expect(tidyText(text, { locale: "pl", spaces: false })).toBe("„Wait…” – Kot i pies");
  });

  it("gives an empty text back", () => {
    expect(tidyText("", { locale: "en", keepLast: true })).toBe("");
  });

  it("is quick with a long text", () => {
    const text = `${`"It's 5'10"... a--b 'n' ${"a".repeat(2000)} `.repeat(100)}${"'x ".repeat(20_000)}`;
    const began = performance.now();
    tidyText(text, { locale: "en", keepLast: true });
    expect(performance.now() - began).toBeLessThan(1500);
  });

  it.each(["'", `"'`, `x'"`, " "])("is quick with a long row of %j", (part) => {
    const began = performance.now();
    tidyText(`${part.repeat(120_000 / part.length)}(<b>`, { locale: "es" });
    expect(performance.now() - began).toBeLessThan(1500);
  });
});

describe("noOrphan", () => {
  it("ties the last two words of each line together", () => {
    expect(seen(noOrphan("Your order is on its way"))).toBe("Your order is on its~way");
    expect(seen(noOrphan("One two three \nfour five six\n"))).toBe(
      "One two~three \nfour five~six\n",
    );
  });

  it("never writes into a tag or into code, and measures only what people see", () => {
    const link = 'Read our <a class="link" href="/guide">guide</a>';
    expect(seen(noOrphan(link))).toBe('Read our~<a class="link" href="/guide">guide</a>');
    expect(seen(noOrphan("One two three<br>"))).toBe("One two~three<br>");
    expect(seen(noOrphan("Then run `npm run build`"))).toBe("Then run~`npm run build`");
    const far = "Then go to https://example.com/a/very/long/address";
    expect(noOrphan(far)).toBe(far);
    expect(tidyText(far, { locale: "en", keepLast: true })).toBe(far);
  });

  it("leaves two words alone, and long ones that would no longer fit a phone", () => {
    expect(noOrphan("Thank you")).toBe("Thank you");
    const long = "Read the Donaudampfschifffahrt Gesellschaftsordnung";
    expect(noOrphan(long)).toBe(long);
  });

  it("is done at once with a long row of spaces", () => {
    const began = performance.now();
    expect(seen(noOrphan(`Come and${" ".repeat(100_000)}see`))).toBe("Come and~see");
    expect(performance.now() - began).toBeLessThan(1000);
  });
});
