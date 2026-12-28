import type { ReactNode } from "react";
import { movedSections } from "../content/moved.ts";
import { nameRegistry } from "../content/recipes.ts";
import { shadcnFiles } from "../content/shadcn-files.ts";
import { REGISTRY_URL } from "../content/site.ts";
import { OLDEST_TYPESCRIPT } from "../content/typescript.ts";
import { items } from "../lists/items.ts";
import { CodeBlock } from "../site/code-block";
import { A, GuideLink, List, Names, Snippet } from "../site/guide-parts";
import { CommandWords, InstallCommand } from "../site/install-command";
import { MovedSection } from "../site/moved-section";
import { InlineCode, P, PartLink, SubHeading } from "../site/prose";
import { EditProfile } from "../snippets/first-dialog";
import { DialogStill } from "./dialog-still";
import { prebuiltSize } from "./prebuilt-size";
import { ShadcnNames } from "./shadcn-names";
import type { Guide } from "./types";

/** Every component is in styles.css, so its weight is worth knowing. A build says it, a test has none. */
function PrebuiltWeight() {
  const size = prebuiltSize();
  return size ? ` It weighs ${size} gzipped, and more with each release.` : null;
}

/** Those classes make an app's CSS about as heavy as styles.css, which a build can weigh. */
function ThemeWeight() {
  const size = prebuiltSize();
  return size ? `: ${size} gzipped` : null;
}

/** What an app adds to the theme that it starts with: another one of ours, or a preset. */
const theme = items.find(({ id, kind }) => kind === "theme" && /^(?:theme|preset)-/.test(id));

/** Ours whose file has the name of one of shadcn/ui's. A piece's file is named after its id. */
const sameFile = items.filter(({ id }) => shadcnFiles.includes(id)).map(({ id }) => id);

/** A section that has a page now. Its old address stays here, on the line that leads there. */
function Moved({
  id,
  to,
  children,
}: {
  id: keyof typeof movedSections;
  to: string;
  children: ReactNode;
}) {
  return (
    <li id={id} className="target:font-semibold">
      <A href={movedSections[id]}>{to}</A>
      {children}
    </li>
  );
}

export const guide: Guide = {
  lead: (
    <>
      Glowyx UI works two ways. Install the package and import the components, or copy their source
      into your project with the shadcn CLI. The components and the theme are the same.
    </>
  ),
  sections: [
    {
      id: "copy-or-install",
      title: "Install or copy?",
      content: (
        <>
          <P>
            <strong className="font-semibold">Install the package</strong> to use the components as
            they are and get updates from npm. It works with Tailwind CSS v4 or without Tailwind.
            After this, <PartLink to="install-the-package">add the theme</PartLink>:
          </P>
          <InstallCommand
            command="npm install glowyx-ui"
            what="the command for the package"
            choice
          />
          <P>
            <strong className="font-semibold">Copy the source</strong> to change how a component
            works. It needs Tailwind CSS v4 and a <InlineCode>components.json</InlineCode>. The
            files are yours, and so are the updates: to get them,{" "}
            <PartLink to="versions">add your components again</PartLink>.{" "}
            <PartLink to="copy-with-the-shadcn-cli">Set it up</PartLink>, or start with one:
          </P>
          <InstallCommand
            command={`npx shadcn@latest add ${REGISTRY_URL}/dialog.json`}
            what="the command for a copy of Dialog"
          />
          <P>
            Starting from nothing? <GuideLink to="nextjs">Next.js</GuideLink> and{" "}
            <GuideLink to="vite">Vite</GuideLink> go from an empty folder to a finished page, by
            both routes. Either way, this is our Dialog, in the theme this page has now:
          </P>
          <DialogStill />
        </>
      ),
    },
    {
      id: "install-the-package",
      title: "Install the package",
      content: (
        <>
          <P>
            Glowyx UI needs React 18.2 or later, and TypeScript {OLDEST_TYPESCRIPT} or later if you
            use TypeScript. The oldest browsers it supports are Chrome and Edge 111, Safari 16.4 and
            Firefox 128, the same as Tailwind CSS v4.
          </P>
          <P>
            It is free for non-commercial use. For work, also inside a company, you need{" "}
            <A href="/docs/pricing/">a licence for commercial use</A>.
          </P>
          <InstallCommand command="npm install glowyx-ui" what="the npm command" />
          <P>
            Then it needs one stylesheet, and which one depends on your app:{" "}
            <PartLink to="with-tailwind">with Tailwind CSS v4</PartLink>,{" "}
            <PartLink to="without-tailwind">without Tailwind</PartLink>, or{" "}
            <PartLink to="prefix-or-v3">with a prefix or v3</PartLink>.
          </P>
          <SubHeading id="with-tailwind">With Tailwind CSS v4</SubHeading>
          <P>
            Add the theme to your main stylesheet, below Tailwind's own import. Tailwind then makes
            the classes the components use, and your own classes can use the theme too, such as{" "}
            <InlineCode>bg-primary</InlineCode>. Take Tailwind 4.1 or later if you can: 4.0 leaves
            out the larger targets for fingers.
          </P>
          <CodeBlock
            lang="css"
            code={`@import "tailwindcss";
@import "glowyx-ui/theme.css";

/* Your dark: classes follow .dark,
   as the components do. Leave this
   out if yours follow the system. */
@custom-variant dark {
  &:where(.dark, .dark *) {
    @slot;
  }
}`}
          />
          <P>
            The theme also sets <InlineCode>rounded-sm</InlineCode> to{" "}
            <InlineCode>rounded-xl</InlineCode> from its <InlineCode>--radius</InlineCode>, so your
            own corners with those classes change too, unless your <InlineCode>@theme</InlineCode>{" "}
            sets them.
          </P>
          <P>
            If you have shadcn/ui, your colours win over ours. Its themes from Tailwind CSS v3 may
            hold bare numbers, such as <InlineCode>142 76% 36%</InlineCode>, which leave our charts
            and some fills without a colour: move <InlineCode>hsl()</InlineCode> from{" "}
            <InlineCode>@theme</InlineCode> into the variables.
          </P>
          <SubHeading id="only-what-you-use">With Tailwind, only what you use</SubHeading>
          <P>
            <InlineCode>theme.css</InlineCode> brings the classes of every component, those you
            never use too. That is nearly as much CSS as the prebuilt stylesheet has
            <ThemeWeight />. <InlineCode>theme-only.css</InlineCode> has the same theme without
            them, and a command of the package names the ones your app needs. With Button alone, the
            whole stylesheet is then under 10 kB. It takes Tailwind 4.1. Put the command in front of
            your scripts, in <InlineCode>package.json</InlineCode>:
          </P>
          <CodeBlock
            lang="json"
            code={`"scripts": {
  "dev": "glowyx-ui sources app/glowyx-ui.css --all && next dev",
  "build": "glowyx-ui sources app/glowyx-ui.css && next build"
}`}
          />
          <P>
            The file goes next to your main stylesheet. If your app is in{" "}
            <InlineCode>src/app</InlineCode>, write <InlineCode>src/app/glowyx-ui.css</InlineCode>{" "}
            in both scripts: with a second <InlineCode>app</InlineCode> folder beside{" "}
            <InlineCode>src</InlineCode>, Next.js no longer finds your pages.
          </P>
          <P>Then import the file that it writes, below the theme:</P>
          <CodeBlock
            lang="css"
            code={`@import "tailwindcss";
@import "glowyx-ui/theme-only.css";
@import "./glowyx-ui.css";`}
          />
          <P>
            For a build, the command reads what your code imports from{" "}
            <InlineCode>glowyx-ui</InlineCode>. While you develop, <InlineCode>--all</InlineCode>{" "}
            names every component, so one that you add looks right at once. Both scripts write the
            file anew, so leave it to <InlineCode>.gitignore</InlineCode>. Is some of your code in
            another folder, as in a monorepo? Name each one:{" "}
            <InlineCode>--from . --from ../shared</InlineCode>.
          </P>
          <SubHeading id="without-tailwind">Without Tailwind</SubHeading>
          <P>
            Import the prebuilt stylesheet once, in <InlineCode>src/main.tsx</InlineCode> in Vite or{" "}
            <InlineCode>app/layout.tsx</InlineCode> in Next.js. It holds the theme and every class
            the components use, on the components only.
            <PrebuiltWeight />
          </P>
          <CodeBlock lang="tsx" code={`import "glowyx-ui/styles.css";`} />
          <P>
            Put it above your own stylesheet. Then the classes you pass with{" "}
            <InlineCode>className</InlineCode> win over ours. In a state, ours can still show: style
            it too, with <InlineCode>.mine:hover</InlineCode> or{" "}
            <InlineCode>.mine[data-checked]</InlineCode>.
          </P>
          <P>
            Never import it as it is beside shadcn/ui: it takes shadcn/ui's components for ours and
            restyles them. With Tailwind CSS v4 and no prefix, use the theme above, not this file.
          </P>
          <P>
            On elements of your own, the layout classes of our examples, such as{" "}
            <InlineCode>flex</InlineCode> and <InlineCode>gap-4</InlineCode>, are yours to write in
            your own CSS.
          </P>
          <SubHeading>The page's own colours</SubHeading>
          <P>
            The theme colours the components, not your page. To give the page the same colours and a
            font, which the components use too, put this below the lines above:
          </P>
          <CodeBlock
            lang="css"
            code={`body {
  background: var(--background);
  color: var(--foreground);
  font-family: system-ui, sans-serif;
}`}
          />
          <P>
            In a new app, replace the stylesheet it came with:{" "}
            <InlineCode>src/index.css</InlineCode> in Vite, <InlineCode>app/globals.css</InlineCode>{" "}
            in Next.js. Its colours have the same names as ours and would mix with them.
          </P>
          <SubHeading id="prefix-or-v3">With a Tailwind prefix, or Tailwind CSS v3</SubHeading>
          <P>
            <InlineCode>theme.css</InlineCode> works in neither. With a prefix, import the prebuilt
            stylesheet in its place, in a layer:
          </P>
          <CodeBlock
            lang="css"
            code={`@layer theme, base, glowyx,
  components, utilities;
@import "tailwindcss" prefix(tw);
@import "glowyx-ui/styles.css"
  layer(glowyx);

/* Your dark: classes follow .dark,
   as the components do. Leave this
   out if yours follow the system. */
@custom-variant dark {
  &:where(.dark, .dark *) {
    @slot;
  }
}`}
          />
          <P>
            Theme classes of your own, such as <InlineCode>tw:bg-primary</InlineCode>, make no CSS
            this way, unless your own <InlineCode>@theme</InlineCode> has the colour.
          </P>
          <P>
            In that layer, your own classes win over ours. So do shadcn/ui's components and the
            colours of its theme, if you have them. Colours inside{" "}
            <InlineCode>@layer base</InlineCode>, where the upgrade from Tailwind CSS v3 leaves
            them, don't: take them out of the layer.
          </P>
          <P>
            Your own colours and shadcn/ui's win over{" "}
            <GuideLink to="theming" hash="wireframe-mode">
              wireframe mode
            </GuideLink>{" "}
            as well. It turns them grey only if they are in <InlineCode>@layer glowyx</InlineCode>,
            below the import.
          </P>
          {theme ? (
            <>
              <P>A preset or another of our themes goes in the same layer, below the import:</P>
              <CodeBlock
                lang="css"
                code={`@import "glowyx-ui/themes/${theme.id}.css"\n  layer(glowyx);`}
              />
            </>
          ) : null}
          <P>
            With v3, import <InlineCode>glowyx-ui/styles.css</InlineCode> as in a project without
            Tailwind. Use 3.4.2 or later: the reset in older versions takes the colour off our
            buttons. If yours has shadcn/ui, move it to Tailwind CSS v4 first. The stylesheet would
            restyle its components, and the bare numbers in its v3 theme would leave ours without
            most of their colours.
          </P>
        </>
      ),
    },
    {
      id: "copy-with-the-shadcn-cli",
      title: "Copy the source",
      content: (
        <>
          <P>
            You need an app with Tailwind CSS v4 and an import alias such as{" "}
            <InlineCode>@/</InlineCode>. If it has no <InlineCode>components.json</InlineCode>, this
            creates it:
          </P>
          <InstallCommand
            command="npx shadcn@latest init"
            what="the command for components.json"
            choice
          />
          <P>Name our registry in that file. This does it:</P>
          <InstallCommand command={nameRegistry} what="the command for our registry" />
          <P>Then add the theme and the components you want:</P>
          <InstallCommand
            command="npx shadcn@latest add @glowyx/theme @glowyx/button @glowyx/dialog"
            what="the command for the components"
          />
          <P>
            The CLI copies each component, and any other it builds on, into your project, installs
            the packages they need and points their imports at your folders. It asks before it
            replaces a file.
          </P>
          <P>
            Before it adds the theme, the CLI warns that it overwrites variables and components.
            Answer <InlineCode>y</InlineCode>: only your stylesheet changes. Our colours take the
            place of yours, and your own corners with <InlineCode>rounded-sm</InlineCode> to{" "}
            <InlineCode>rounded-xl</InlineCode> change as well. No is the default, and it stops the
            whole command. To keep your own colours, leave <InlineCode>@glowyx/theme</InlineCode>{" "}
            out: the components use shadcn's names for colours, so they take yours, and each brings
            any extra colour it needs.
          </P>
          <P>
            A component's own page gives its full address instead of a short name. Both add the same
            files; the address works before you have named the registry.
          </P>
          <SubHeading>Find pieces from the command line or your editor</SubHeading>
          <P>Once the registry has its name, search it by words:</P>
          <InstallCommand
            command={'npx shadcn@latest search @glowyx -q "date picker"'}
            what="the command to search our registry"
          />
          <P>
            The shadcn CLI can also connect your editor to it. Run this, then ask for a piece by
            what it does. In place of <InlineCode>vscode</InlineCode> it takes{" "}
            <InlineCode>cursor</InlineCode> and the names of other editors, which its help lists.
          </P>
          <InstallCommand
            command="npx shadcn@latest mcp init --client vscode"
            what="the command that connects your editor"
          />
          <SubHeading>With an older components.json</SubHeading>
          <P>
            Most components bring files for your <InlineCode>lib</InlineCode> and{" "}
            <InlineCode>hooks</InlineCode> folders. Without an alias for each, the CLI writes
            imports that lead nowhere. <InlineCode>aliases</InlineCode> needs these three as well as
            the ones it has:
          </P>
          <CodeBlock
            lang="json"
            title="components.json"
            code={`{
  "aliases": {
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  }
}`}
          />
          <SubHeading>If your Tailwind has a prefix, or is v3</SubHeading>
          <P>
            Copied components don't work there. The CLI leaves most of our classes without your
            prefix, and v3 doesn't know all of them.{" "}
            <PartLink to="prefix-or-v3">Install the package</PartLink> instead.
          </P>
        </>
      ),
    },
    {
      id: "use-a-component",
      title: "Use a component",
      content: (
        <>
          <P>This makes the dialog in the picture above, and the button that opens it:</P>
          <div className="grid min-h-40 place-items-center rounded-lg border border-border bg-card p-6">
            <EditProfile />
          </div>
          <Snippet file="first-dialog.tsx" title="edit-profile.tsx" />
          <P>
            The code on this site is written for the package. If you copied the source, only the
            imports differ: each component comes from its own file, such as{" "}
            <InlineCode>@/components/ui/dialog</InlineCode>. The CLI tab on a component's page gives
            you the line to paste.
          </P>
          <P>
            In the package, each component has a path of its own as well, such as{" "}
            <InlineCode>glowyx-ui/dialog</InlineCode>. Both give you the same component.{" "}
            <GuideLink to="vite" hash="in-development">
              With Vite
            </GuideLink>{" "}
            its own path starts sooner. TypeScript finds these paths with{" "}
            <InlineCode>moduleResolution</InlineCode> set to <InlineCode>bundler</InlineCode>,{" "}
            <InlineCode>node16</InlineCode> or <InlineCode>nodenext</InlineCode>, not with the old{" "}
            <InlineCode>node</InlineCode>.
          </P>
          <P>
            One component isn't in <InlineCode>glowyx-ui</InlineCode> itself: the{" "}
            <A href="/docs/components/rich-text-editor/">Rich Text Editor</A>. Import it from{" "}
            <InlineCode>glowyx-ui/rich-text-editor</InlineCode>, with Lexical installed beside it.
          </P>
        </>
      ),
    },
    {
      id: "coming-from-shadcn-ui",
      title: "Coming from shadcn/ui",
      content: (
        <>
          <SubHeading>Names that differ</SubHeading>
          <P>Most parts have the names you know. These names, props and values differ:</P>
          <ShadcnNames />
          <SubHeading id="beside-shadcn-ui">Keep both</SubHeading>
          {/* Not a P, which can't hold a list that opens. */}
          <div className="max-w-[36rem] text-pretty leading-7">
            Some of our components have the same file name as one of shadcn/ui's:{" "}
            <Names ids={sameFile} />. Copied into the same folder, ours would replace yours.
          </div>
          <P>
            To keep both, give ours a folder. Change one alias in{" "}
            <InlineCode>components.json</InlineCode> before you add them:
          </P>
          <CodeBlock lang="json" title="components.json" code={`"ui": "@/components/glowyx-ui"`} />
          <P>
            Leave the other aliases as they are, and change this one back before you next add a
            shadcn/ui component.
          </P>
          <P>With the package there is nothing to replace, and your own colours win over ours.</P>
          <SubHeading id="one-at-a-time">Replace them one at a time</SubHeading>
          <P>
            Replace a Dialog, Sheet or Alert Dialog together with everything that opens inside it,
            and a menu together with the dialog it opens. In a shadcn/ui dialog that is built on
            Radix, our Select, Combobox, Menu and Popover don't work: Select's list doesn't open,
            and a press inside the others does nothing.
          </P>
          <P>
            If that dialog has to stay for now, give its <InlineCode>DialogContent</InlineCode> a
            ref, and pass the same ref to our <InlineCode>SelectContent</InlineCode>,{" "}
            <InlineCode>ComboboxContent</InlineCode>, <InlineCode>MenuContent</InlineCode> or{" "}
            <InlineCode>PopoverContent</InlineCode> as <InlineCode>container</InlineCode>.{" "}
            <InlineCode>SelectContent</InlineCode> also needs{" "}
            <InlineCode>{"alignItemWithTrigger={false}"}</InlineCode>, or its list opens in the
            wrong place. Two things it doesn't cure: Escape in an open list closes the dialog too,
            and so does a press on one of our toasts.
          </P>
        </>
      ),
    },
    {
      id: "next",
      title: "What next",
      content: (
        <>
          <SubHeading id="versions">Versions</SubHeading>
          <P>
            From 1.0.1 on, names and props keep working within one first number: what breaks
            something waits for 2.0.0. The <A href="/changelog/">changelog</A> lists every change
            and what to do about it.
          </P>
          <P>
            These docs follow the newest version. If you stay on an older one, open it in the
            changelog: its page leads to the code and the docs of that time on GitHub. The comments
            in your editor are always those of the version that you have.
          </P>
          <P>
            To update the package, run <CommandWords command="npm install glowyx-ui@latest" />.
            Components that you copied stay as they are until you add them again. Add all of yours
            in one command, because they share files.
          </P>
          <SubHeading>Look something up</SubHeading>
          <List>
            <li>
              <GuideLink to="using-icons">Using icons</GuideLink>: import one, give it a size, and
              say when it needs a name.
            </li>
            <li>
              <GuideLink to="using-templates">Using sections</GuideLink>: copy a part of a page, or
              a whole one, and put your own words in.
            </li>
            <Moved id="dark-mode" to="Dark mode">
              : put the class <InlineCode>dark</InlineCode> on the <InlineCode>html</InlineCode>{" "}
              element, follow the system, remember a choice.
            </Moved>
            <Moved id="change-the-theme" to="Theming by hand">
              : your own colours, corners and font.
            </Moved>
            <Moved id="wireframe-mode" to="Wireframe mode">
              : every component in grey, to settle what goes where.
            </Moved>
            <Moved id="reduced-motion" to="Motion">
              : effects hold still for people who ask for less motion.
            </Moved>
            <Moved id="pausing-motion" to="One button for a page">
              : stop every effect at once, as WCAG asks.
            </Moved>
            <Moved id="two-rules" to="Common tasks">
              : stop what a component does by itself, and give it a value that loads later.
            </Moved>
            <Moved id="style-a-part" to="Style one part">
              {" "}
              of a component from your own CSS.
            </Moved>
            <Moved id="scrolling-layouts" to="A layout that scrolls">
              : if the page grows a second scrollbar.
            </Moved>
            <Moved id="nextjs-with-webpack" to="Next.js with webpack">
              : one setting keeps unused components out of the browser.
            </Moved>
            <Moved id="tests-with-jest" to="Tests with Vitest or Jest">
              : the import that loads fast, and a line for Jest's config.
            </Moved>
            <Moved id="right-to-left" to="Right to left">
              : the arrow keys need a provider.
            </Moved>
            <Moved id="content-security-policy" to="Content Security Policy">
              : what a strict one has to allow.
            </Moved>
          </List>
        </>
      ),
    },
  ],
  foot: <MovedSection to={movedSections} />,
};
