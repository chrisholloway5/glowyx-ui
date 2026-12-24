import { Aurora, buttonVariants, GradientText } from "glowyx-ui";
import Image from "next/image";
import Link from "next/link";
import dark from "../../../../.github/assets/components-dark.png";
import light from "../../../../.github/assets/components-light.png";
import { componentDocs } from "../content/components";
import { CodeBlock } from "../site/code-block";
import { REGISTRY_URL } from "../site/install-tabs";
import { SubHeading, TextLink } from "../site/prose";

const picture =
  "A pottery studio's page for a kiln, built with Glowyx UI: the temperature over a soft glow, a line chart of the firing against its plan, and a table of the next firings with progress bars and status badges. A popover is open in front, with toggles, a slider, a number field, a switch and two buttons.";

export default function Home() {
  return (
    <main id="content" tabIndex={-1} className="outline-none">
      <section className="relative isolate overflow-hidden border-border border-b">
        <Aurora />
        <div className="mx-auto flex max-w-5xl flex-col items-start gap-8 px-4 py-24 sm:px-6 sm:py-36">
          <h1 className="max-w-4xl font-extrabold font-stretch-expanded text-5xl leading-none tracking-tight sm:text-7xl">
            Build something <GradientText>brilliant</GradientText>
          </h1>
          <p className="max-w-2xl text-foreground text-lg sm:text-xl">
            Accessible React components, charts and animated effects, free and MIT licensed. Install
            the package, or copy the source into your project with the shadcn CLI.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/docs/getting-started/" className={buttonVariants({ size: "lg" })}>
              Get started
            </Link>
            <Link
              href="/docs/components/"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              Browse components
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="components" className="mx-auto max-w-5xl px-4 pt-20 sm:px-6">
        <h2
          id="components"
          className="font-extrabold font-stretch-expanded text-3xl tracking-tight sm:text-4xl"
        >
          {componentDocs.length} components
        </h2>
        <p className="mt-4 max-w-2xl text-muted-foreground">
          Form controls, dialogs, menus, tables, charts and effects, in light and dark mode. Try
          them together in the{" "}
          <TextLink href="/docs/blocks/analytics-dashboard/" className="text-foreground">
            Analytics dashboard
          </TextLink>
          , a whole page you can copy.
        </p>
        {/* A picture that isn't shown isn't loaded either: next/image loads them lazily. */}
        <Image src={light} alt={picture} className="mt-10 h-auto w-full dark:hidden" />
        <Image src={dark} alt={picture} className="mt-10 hidden h-auto w-full dark:block" />
      </section>

      <section aria-labelledby="install" className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
        <h2
          id="install"
          className="font-extrabold font-stretch-expanded text-3xl tracking-tight sm:text-4xl"
        >
          Two ways to install
        </h2>
        <p className="mt-4 text-muted-foreground">
          <TextLink href="/docs/getting-started/" className="text-foreground">
            Getting started
          </TextLink>{" "}
          has the rest: the styles to import, dark mode and a first component.
        </p>
        <div className="mt-10 grid gap-10 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-3">
            <SubHeading>Install the package</SubHeading>
            <p className="text-muted-foreground">
              Import every component from one place and update them all with npm.
            </p>
            <CodeBlock lang="bash" code="npm install glowyx-ui" />
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <SubHeading>Copy the source</SubHeading>
            <p className="text-muted-foreground">
              Own every line. The shadcn CLI copies a component into your project, ready to edit.
            </p>
            <CodeBlock lang="bash" code={`npx shadcn@latest add ${REGISTRY_URL}/button.json`} />
          </div>
        </div>
      </section>
    </main>
  );
}
