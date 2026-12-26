import { CodeBlock } from "../site/code-block";
import { GuideLink, List, Recipe, Snippet } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: <>From an empty folder to a page that glows, with the App Router and Tailwind CSS v4.</>,
  sections: [
    {
      id: "install-the-package",
      title: "Install the package",
      content: (
        <>
          <Recipe name="next-package" />
        </>
      ),
    },
    {
      id: "copy-the-source",
      title: "Copy the source",
      content: (
        <>
          <Recipe name="next-copy" again />
        </>
      ),
    },
    {
      id: "an-app-you-have",
      title: "An app you have",
      content: (
        <>
          <P>
            Follow <GuideLink to="getting-started">Getting started</GuideLink>. Next.js gives you
            the <InlineCode>@/</InlineCode> alias, so{" "}
            <InlineCode>npx shadcn@latest init</InlineCode> runs as it is. Your stylesheet is{" "}
            <InlineCode>app/globals.css</InlineCode>, or{" "}
            <InlineCode>src/app/globals.css</InlineCode>. If it sets{" "}
            <InlineCode>--background</InlineCode> and <InlineCode>--foreground</InlineCode>, take
            those lines out, along with the dark ones, or they win over the theme.
          </P>
        </>
      ),
    },
    {
      id: "server-components",
      title: "Server components",
      content: (
        <>
          <P>
            You can render every component from a server component. Those that need the browser say{" "}
            <InlineCode>"use client"</InlineCode> themselves. Your own file needs it only when it
            passes a function, such as <InlineCode>onClick</InlineCode>, or uses a hook.
          </P>
          <P>
            For a link that looks like a button, call <InlineCode>buttonVariants</InlineCode>. It is
            a plain function, so it works on the server too:
          </P>
          <CodeBlock
            lang="tsx"
            code={`import { buttonVariants } from "glowyx-ui";
import Link from "next/link";

<Link href="/pricing" className={buttonVariants({ variant: "outline" })}>
  See prices
</Link>`}
          />
        </>
      ),
    },
    {
      id: "links-that-fetch-ahead",
      title: "Links that fetch ahead",
      content: (
        <>
          <P>
            <InlineCode>next/link</InlineCode> fetches a page ahead as soon as its link is in view.
            In Next.js 16.5 the new page stays empty if that breaks off or is refused just after the
            click, as it does on a weak connection. In a static export that was built on Windows it
            is always refused, because the files have other names there. With{" "}
            <InlineCode>prefetch={"{false}"}</InlineCode> a link asks when it is followed, and the
            page comes:
          </P>
          <CodeBlock
            lang="tsx"
            code={`<Link href="/pricing" prefetch={false}>
  See prices
</Link>`}
          />
        </>
      ),
    },
    {
      id: "with-webpack",
      title: "With webpack",
      content: (
        <>
          <P>
            Turbopack, the default in Next.js 16, needs nothing. With webpack, a server component
            that imports an interactive component, such as Button, sends every component to the
            browser, unless you add this. The build is slow without it as well, and can run out of
            memory:
          </P>
          <Snippet file="next-config.ts" title="next.config.ts" />
          <P>
            If your config has other settings, as a new app's does, keep them and add the{" "}
            <InlineCode>experimental</InlineCode> line.
          </P>
          <P>
            Or leave the config alone and import everything from a path of its own, such as{" "}
            <InlineCode>glowyx-ui/button</InlineCode> and{" "}
            <InlineCode>glowyx-ui/button-variants</InlineCode>. A single import from{" "}
            <InlineCode>glowyx-ui</InlineCode> in a server component can bring the rest back. Copied
            source needs neither.
          </P>
          <P>
            Tailwind CSS needs the package <InlineCode>@tailwindcss/postcss</InlineCode> with
            webpack, and this <InlineCode>postcss.config.mjs</InlineCode>, because a new app is set
            up for Turbopack only:
          </P>
          <Snippet file="postcss.config.mjs" title="postcss.config.mjs" />
        </>
      ),
    },
    {
      id: "dark-mode",
      title: "Dark mode",
      content: (
        <>
          <P>
            The app that <InlineCode>shadcn init -t next</InlineCode> makes has dark mode set up:
            call <InlineCode>setTheme</InlineCode> from the <InlineCode>useTheme</InlineCode> of{" "}
            <InlineCode>next-themes</InlineCode>. In any other, choose the theme in the layout,
            before the page is drawn:
          </P>
          <Snippet file="next-layout.tsx" title="app/layout.tsx" />
          <P>
            Keep your own fonts and metadata. The script changes a class before React starts, and{" "}
            <InlineCode>suppressHydrationWarning</InlineCode> tells React to expect that.{" "}
            <GuideLink to="dark-mode">Dark mode</GuideLink> has a button to go with it.
          </P>
        </>
      ),
    },
    {
      id: "good-to-know",
      title: "Good to know",
      content: (
        <>
          <List>
            <li>
              A static export (<InlineCode>output: "export"</InlineCode>) works. This site is one.
            </li>
            <li>
              If you send a strict policy, Next.js has to render the page for each request to put a
              nonce in it. See{" "}
              <GuideLink to="content-security-policy">Content Security Policy</GuideLink>.
            </li>
            <li>
              For a smaller stylesheet, let a command name the components you use:{" "}
              <GuideLink to="getting-started" hash="only-what-you-use">
                Getting started
              </GuideLink>{" "}
              shows how.
            </li>
          </List>
        </>
      ),
    },
  ],
};
