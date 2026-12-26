import { dataPictures, frames, pageData, styleElements } from "../content/what-pieces-do.ts";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List, Names, Snippet } from "../site/guide-parts";
import { InstallCommand } from "../site/install-command";
import { InlineCode, P, SubHeading } from "../site/prose";
import type { Guide } from "./types";

const drawnWithData = dataPictures();

export const guide: Guide = {
  lead: (
    <>
      Allow inline styles, and give Slider's script your nonce. Nothing here needs eval, or another
      site that you haven't named yourself.
    </>
  ),
  sections: [
    {
      id: "the-policy",
      title: "The policy",
      content: (
        <>
          <CodeBlock
            wrap
            lang="tsx"
            code={`Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline'`}
          />
          <P>
            Write <InlineCode>'unsafe-inline'</InlineCode> in <InlineCode>style-src</InlineCode>{" "}
            without a nonce or a hash beside it. Browsers ignore{" "}
            <InlineCode>'unsafe-inline'</InlineCode> when either is there.
          </P>
          <P>
            A nonce can't replace it. It never applies to <InlineCode>style</InlineCode> attributes,
            and React doesn't put one on the style elements the effects add.
          </P>
        </>
      ),
    },
    {
      id: "what-uses-inline-code",
      title: "What uses inline code",
      content: (
        <>
          <SubHeading>Style elements</SubHeading>
          <List>
            <li>
              Nearly every effect, for its keyframes. React puts one copy of each in the page's
              head.
            </li>
            <li>
              <Names ids={styleElements()} />, for what moves in them, or what a class can't say.
              Progress has one only while its value is unknown (
              <InlineCode>{"value={null}"}</InlineCode>).
            </li>
            <li>Scroll Area, and Select while it is open, to hide the browser's scrollbar.</li>
          </List>
          <SubHeading>Style attributes</SubHeading>
          <P>
            Charts, Slider, Progress and others set positions and sizes this way. It matters only in
            HTML that comes from a server or a static build. In the browser, React sets them in a
            way the policy allows.
          </P>
          <SubHeading>Scripts</SubHeading>
          <P>
            Slider's HTML from a server holds a short script that places the thumb before React
            starts. If the policy blocks it, the thumb stays hidden until React does.
          </P>
          <P>
            <InlineCode>ThemeScript</InlineCode>, which belongs to{" "}
            <Names ids={["theme-provider"]} />, turns the page dark before it is drawn. Give it your
            nonce: <InlineCode>{"<ThemeScript nonce={nonce} />"}</InlineCode>.
          </P>
          <P>
            <Names ids={pageData()} /> can write data for search engines in a script element. It
            never runs, so no policy blocks it.
          </P>
          <SubHeading>Frames</SubHeading>
          <P>
            <Names ids={frames()} /> show a page or a player that you name. If it belongs to another
            site, allow that site in <InlineCode>frame-src</InlineCode>.
          </P>
          <P>
            The page that you hand to <Names ids={["sandbox-preview"]} /> as{" "}
            <InlineCode>html</InlineCode> is under your policy too. Its own scripts run only with{" "}
            <InlineCode>'unsafe-inline'</InlineCode> for scripts, which a nonce switches off. Serve
            such a page from another domain, and give its address to <InlineCode>src</InlineCode>.
          </P>
          <SubHeading>Pictures</SubHeading>
          {drawnWithData.length > 0 ? (
            <P>
              <Names ids={drawnWithData} /> {drawnWithData.length > 1 ? "draw" : "draws"} with lines
              that are pictures in the CSS. They need <InlineCode>data:</InlineCode> in{" "}
              <InlineCode>img-src</InlineCode>, or they don't show.
            </P>
          ) : null}
          <P>
            A file that a visitor has chosen, shown before it is sent, has a{" "}
            <InlineCode>blob:</InlineCode> address, as{" "}
            <A href="/docs/hooks/use-object-url/">useObjectUrl</A> gives it. That needs{" "}
            <InlineCode>blob:</InlineCode> in <InlineCode>img-src</InlineCode>.
          </P>
        </>
      ),
    },
    {
      id: "nextjs",
      title: "In Next.js",
      content: (
        <>
          <P>Make a nonce for each request, and send it with the policy:</P>
          <Snippet file="csp-proxy.ts" title="proxy.ts" />
          <P>Then hand it to the components, through Base UI's provider:</P>
          <Snippet file="csp-layout.tsx" title="app/layout.tsx" />
          <P>If you installed the package, add Base UI to your project for this import:</P>
          <InstallCommand
            command="npm install @base-ui/react"
            what="the command for Base UI"
            choice
          />
          <P>If you copied the source, the CLI has installed it.</P>
          <P>
            Keep what your own layout has, such as fonts and metadata. A nonce needs a page made for
            each request, so these pages can't be static. The{" "}
            <GuideLink to="nextjs" hash="dark-mode">
              dark mode script
            </GuideLink>{" "}
            needs the nonce too: <InlineCode>{"<script nonce={nonce}>"}</InlineCode>. The{" "}
            <A href="https://nextjs.org/docs/app/guides/content-security-policy">Next.js guide</A>{" "}
            has the rest.
          </P>
        </>
      ),
    },
    {
      id: "without-unsafe-inline",
      title: "Without 'unsafe-inline'",
      content: (
        <>
          <P>
            An app drawn wholly in the browser, such as one made with Vite, can send{" "}
            <InlineCode>style-src 'self'</InlineCode> if it can live with this:
          </P>
          <List>
            <li>
              Aurora doesn't show, and Gradient Text stands still. Expect the same of other effects.
            </li>
            <li>Progress with an unknown value doesn't move.</li>
            <li>Scroll Area and an open Select may show the browser's own scrollbar.</li>
          </List>
          <P>
            We tried it: Slider, Dialog, Toast, Select and Line Chart work. HTML from a server or a
            static build loses its style attributes too, so there you need{" "}
            <InlineCode>'unsafe-inline'</InlineCode>.
          </P>
        </>
      ),
    },
  ],
};
