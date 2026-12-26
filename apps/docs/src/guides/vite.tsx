import { GuideLink, Recipe } from "../site/guide-parts";
import { CommandWords } from "../site/install-command";
import { InlineCode, P, TextLink } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: <>From an empty folder to a page that glows, with or without Tailwind CSS.</>,
  sections: [
    {
      id: "install-the-package",
      title: "Install the package",
      content: (
        <>
          <P>
            To look at such an app first, open{" "}
            <TextLink href="https://stackblitz.com/github/chrisholloway5/glowyx-ui/tree/main/examples/vite?file=src/App.tsx">
              ours in StackBlitz
            </TextLink>
            . It runs in your browser, and you install nothing.
          </P>
          <Recipe name="vite-package" />
        </>
      ),
    },
    {
      id: "without-tailwind",
      title: "Without Tailwind CSS",
      content: (
        <>
          <Recipe name="vite-plain" again />
        </>
      ),
    },
    {
      id: "copy-the-source",
      title: "Copy the source",
      content: (
        <>
          <Recipe name="vite-copy" again />
        </>
      ),
    },
    {
      id: "an-app-you-have",
      title: "Copy into an app you have",
      content: (
        <>
          <P>The CLI needs Tailwind CSS v4 and an import alias. Vite sets up neither.</P>
          <Recipe name="vite-existing" again />
        </>
      ),
    },
    {
      id: "in-development",
      title: "A slow first start",
      content: (
        <>
          <P>
            An import from <InlineCode>glowyx-ui</InlineCode> makes Vite read every component the
            first time you run <CommandWords command="npm run dev" />, which takes some seconds.
            From a path of its own, such as <InlineCode>glowyx-ui/button</InlineCode>, it reads only
            what that one needs. The build keeps what you use and no more, whichever you write.
          </P>
          <P>
            For a smaller stylesheet too, let a command name the components you use:{" "}
            <GuideLink to="getting-started" hash="only-what-you-use">
              only what you use
            </GuideLink>
            .
          </P>
        </>
      ),
    },
    {
      id: "dark-mode",
      title: "Dark mode",
      content: (
        <>
          <P>
            The app that <InlineCode>shadcn init -t vite</InlineCode> makes has dark mode set up:
            call <InlineCode>setTheme</InlineCode> from the <InlineCode>useTheme</InlineCode> in{" "}
            <InlineCode>src/components/theme-provider.tsx</InlineCode>. In any other, put the script
            from <GuideLink to="dark-mode">Dark mode</GuideLink> in the{" "}
            <InlineCode>head</InlineCode> of <InlineCode>index.html</InlineCode>.
          </P>
        </>
      ),
    },
  ],
};
