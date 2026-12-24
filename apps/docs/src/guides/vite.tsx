import { GuideLink, Recipe } from "../site/guide-parts";
import { InlineCode, P } from "../site/prose";
import type { Guide } from "./types";

export const guide: Guide = {
  lead: <>From an empty folder to a page that glows, with or without Tailwind CSS.</>,
  sections: [
    {
      id: "install-the-package",
      title: "Install the package",
      content: (
        <>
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
