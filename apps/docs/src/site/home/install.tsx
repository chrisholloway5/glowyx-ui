import type { ReactNode } from "react";
import { CHANGELOG } from "../../content/changelog.ts";
import { company } from "../../content/licence.ts";
import { npmVersion } from "../../content/on-npm.ts";
import { GITHUB_URL, REGISTRY_URL } from "../../content/site.ts";
import { counts } from "../../lists/counts.ts";
import { InstallCommand } from "../install-command";
import { TextLink } from "../prose";
import { inDigits, npm } from "./facts";
import { To } from "./links";
import { MakerLink } from "./maker-link";

const all = inDigits(counts.components);

export const npmCommand = "npm install glowyx-ui";
/** Said instead of numbers and a version as long as npm has none. */
export const firstRelease = `The package comes to npm with its first release. All ${all} can be copied today.`;
const add = (id: string) => `npx shadcn@latest add ${REGISTRY_URL}/${id}.json`;

function Route({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="home-route">
      <h3>{title}</h3>
      {children}
    </div>
  );
}

const needs = [
  ["React", "18.2 or later, and 19."],
  [
    "Tailwind CSS",
    "Version 4 for copied source. The package brings its own stylesheet, so there it is optional.",
  ],
  [
    "shadcn/ui",
    "The variables have shadcn's names, so copied components take the theme you already have.",
  ],
] as const;

/** The package and the source, and what each asks for. */
export function Install() {
  return (
    <section id="install" aria-labelledby="install-title" className="home-section">
      <div className="home-say-side">
        <h2 id="install-title">Two ways to install</h2>
        <p>Both come from the same files, so you can start with one and move to the other.</p>
        {npm.newest > 0 ? (
          <p>
            The newest {inDigits(npm.newest)} can be copied today and come to npm with the next
            version. <To href="/docs/components/?new=1">See what is new</To>
          </p>
        ) : null}
      </div>
      <div className="home-do">
        <Route title="Install the package">
          <p>
            {npm.released
              ? `${inDigits(npm.published)} components in one package, updated by npm. Today that is version ${npmVersion()}.`
              : firstRelease}{" "}
            With Tailwind CSS you add our theme to your stylesheet. Without it you import a
            ready-made one. <TextLink href="/docs/getting-started/">Getting started</TextLink> has
            both.
          </p>
          <InstallCommand command={npmCommand} what="the npm command" choice />
        </Route>
        <Route title="Copy the source">
          <p>
            All {all}, and every section. The shadcn CLI puts the component in your project, with
            anything it builds on. Edit every line.
          </p>
          <InstallCommand command={add("dialog")} what="the Dialog command" />
          <p>
            Needs Tailwind CSS 4 and a <code className="font-mono">components.json</code>. Set up
            for <To href="/docs/nextjs/">Next.js</To> or <To href="/docs/vite/">Vite</To>.
          </p>
          <p>
            It takes your project's colours. For ours, add the theme as well. It changes your own
            corners too.
          </p>
          <InstallCommand command={add("theme")} what="the theme command" />
        </Route>
        <dl className="home-facts">
          {needs.map(([name, words]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{words}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const outside =
  "rounded-sm underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring";

export function Footer() {
  return (
    <footer className="home-footer">
      <p>
        © 2026 {company.name}, registered in England and Wales, number {company.number}. Glowyx UI
        is free for non-commercial use.
      </p>
      <nav aria-label="Footer">
        <To href="/docs/getting-started/">Guides</To>
        <To href="/docs/components/">All components</To>
        <MakerLink>Theme maker</MakerLink>
        <To href="/docs/accessibility/">Accessibility</To>
        <To href={CHANGELOG}>Changelog</To>
        <To href="/docs/pricing/">Licence and prices</To>
        <To href="/docs/terms/">Terms of sale</To>
        <To href="/docs/refunds/">Refunds</To>
        <To href="/docs/privacy/">Privacy</To>
        <a href={`mailto:${company.email}`} className={outside}>
          {company.email}
        </a>
        <a href={GITHUB_URL} className={outside}>
          GitHub
        </a>
      </nav>
    </footer>
  );
}
