import { sourceUrl } from "../content/site.ts";
import { WORDS } from "../content/words.ts";
import { withBasePath } from "../site/base-path";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List, Names, Snippet } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";
import { WordList } from "./word-list";
import { WordsPanel } from "./words-panel";

export const guide: Guide = {
  lead: (
    <>
      The components speak English until you give them other words. Each word is a prop, so you can
      keep all of yours in one file.
    </>
  ),
  sections: [
    {
      id: "who-writes-what",
      title: "Who writes what",
      content: (
        <>
          <List>
            <li>
              You write most of it: headings, labels, buttons and messages are the text you put in.
            </li>
            <li>
              A component writes what it needs itself. Some of it is seen, such as “Next” in a list
              of pages. Some is only heard by people with a screen reader, such as the name of a
              button with a cross. Translate both.
            </li>
            <li>
              The browser writes dates, numbers, prices and the names of months. For these you only
              say which language you want.
            </li>
          </List>
          <P>Choose a language to see what changes. The words come from the files below.</P>
          <WordsPanel />
        </>
      ),
    },
    {
      id: "your-words-in-one-file",
      title: "Your words in one file",
      content: (
        <>
          <P>
            Take the components that you use, and write down their words. With these types,
            TypeScript tells you which one is missing, also when an update brings a new one.
          </P>
          <Snippet file="words.ts" title="components/words.ts" />
          <P>
            If you have a file of translations already, build the same object from it. Then your
            translators need to know one place only.
          </P>
        </>
      ),
    },
    {
      id: "say-the-language-once",
      title: "Say the language once",
      content: (
        <>
          <P>
            This provider hands the words to your app. It also tells{" "}
            <A href="/docs/hooks/use-date-settings/">all date components</A> and{" "}
            <A href="/docs/hooks/use-money/">all prices</A> which language to write in.
          </P>
          <Snippet file="words-provider.tsx" title="components/words-provider.tsx" />
          <P>
            Put it in the layout, with the same language on the <InlineCode>html</InlineCode>{" "}
            element. Screen readers choose their voice by it.
          </P>
          <CodeBlock
            lang="tsx"
            title="app/layout.tsx"
            code={`import type { ReactNode } from "react";
import { WordsProvider } from "../components/words-provider";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="de">
      <body>
        <WordsProvider language="de">{children}</WordsProvider>
      </body>
    </html>
  );
}`}
          />
          <P>
            The layout hands over the name of the language and not the words. Some words are
            functions, and a server component can't send a function to the browser.
          </P>
          <P>
            For several languages, take the name from the address of the page, such as{" "}
            <InlineCode>/de/</InlineCode>. <Names ids={["language-switcher"]} /> lets people change
            it.
          </P>
        </>
      ),
    },
    {
      id: "give-them-to-the-components",
      title: "Give them to the components",
      content: (
        <>
          <P>
            Wrap each component once, and import it from here in the rest of your app. A prop that
            you set in one place still wins.
          </P>
          <Snippet file="with-words.tsx" title="components/with-words.tsx" />
          <P>
            If you use a component only once, you need no wrapper:{" "}
            <InlineCode>{"<LoadMore {...de.loadMore} />"}</InlineCode> does it.
          </P>
          <P>
            If you copied the source, you can also change the English words in the component's file.
            They are gone when you copy a newer version over it, so the wrapper is easier to keep.
          </P>
        </>
      ),
    },
    {
      id: "words-with-a-number",
      title: "Words with a number",
      content: (
        <>
          <P>
            Where a sentence holds a number, a name or a date, the word is a function. It gets the
            parts and gives back the whole sentence, so you can put them in any order. Many
            languages have more than two forms for a number.{" "}
            <InlineCode>Intl.PluralRules</InlineCode> knows which one to take, here in Polish:
          </P>
          <Snippet file="words-with-numbers.ts" title="components/words-pl.ts" />
        </>
      ),
    },
    {
      id: "dates-and-numbers",
      title: "Dates and numbers",
      content: (
        <>
          <P>
            Whatever writes a date or a number has a <InlineCode>locale</InlineCode> prop, such as{" "}
            <InlineCode>"de-DE"</InlineCode> or <InlineCode>"ar-EG"</InlineCode>. Set it on every
            page that comes from a server, and don't leave it to the visitor's browser:
          </P>
          <List>
            <li>
              Without it, the server writes American English, and the visitor's own language follows
              when the page is ready. People see the text change.
            </li>
            <li>A visitor with a French browser would read French dates on your German page.</li>
          </List>
          <P>
            The language also decides on which day a week begins and whether the clock has 12 or 24
            hours. <A href="/docs/hooks/use-date-settings/">DateSettingsProvider</A> has a prop for
            each, if your readers are used to something else.
          </P>
        </>
      ),
    },
    {
      id: "all-words",
      title: "All words",
      content: (
        <>
          <P>
            These pieces write something themselves. Open a group to see what each says in English,
            and which prop takes your word. A prop such as <InlineCode>labels</InlineCode> holds
            several.
          </P>
          <WordList />
          <P>
            They are in one file too, for your translators:{" "}
            <a href={withBasePath(WORDS)} className="prose-link">
              words.json
            </a>
            . Where a word is a function, the file has an example of what it writes, or its code.
          </P>
          <P>
            Sections and templates aren't in the list. You copy them into your project, and their
            texts stand in their files.
          </P>
        </>
      ),
    },
    {
      id: "scripts-and-direction",
      title: "Scripts and direction",
      content: (
        <P>
          Arabic, Hebrew and Persian run from right to left, and some scripts need more room between
          the lines. <GuideLink to="right-to-left">Right to left</GuideLink> has both.
        </P>
      ),
    },
    {
      id: "what-is-missing",
      title: "What is missing",
      content: (
        <P>
          We have no ready translations yet, and no provider of our own that takes the words of all
          components. The <A href={sourceUrl("ROADMAP.md")}>roadmap</A> has them. Until then, the
          files above do that part.
        </P>
      ),
    },
  ],
};
