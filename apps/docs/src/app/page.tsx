import { cn } from "cn";
import { buttonVariants } from "glowyx-ui";
import { Fragment } from "react";
import { counts } from "../lists/counts.ts";
import { FontsDoor, IconsDoor, iconsAreThere, TemplatesDoor, ThemesDoor } from "../site/home/doors";
import { facts, inDigits, isThere, npm } from "../site/home/facts";
import { HomeScript } from "../site/home/home-script";
import { Footer, firstRelease, Install, npmCommand } from "../site/home/install";
import { Lamp } from "../site/home/lamp";
import { stripColors } from "../site/home/lamp-color";
import { Later } from "../site/home/later";
import { To } from "../site/home/links";
import { MotionToggle } from "../site/home/motion-toggle";
import { numberWord, onShow } from "../site/home/on-show";
import { Wall } from "../site/home/wall";
import { InstallCommand } from "../site/install-command";
import { pageMetadata } from "../site/page-metadata";
import { SiteHeader } from "../site/site-header";
import { SiteLink } from "../site/site-link";
import { StructuredData } from "../site/structured-data";
import "./home.css";

export const metadata = pageMetadata("/");

/** What the page says first, and what it asks for. */
function Words() {
  return (
    <div className="home-words">
      <h1>{inDigits(counts.looks)} React components and variants in your colour</h1>
      <p>
        <To href="/docs/components/">{inDigits(counts.components)} components</To> in all their
        sizes, styles and states: forms, charts, effects and more, tested from the keyboard and{" "}
        <To href="/docs/accessibility/">built to WCAG 2.2 AA</To>. Free for non-commercial use,{" "}
        <To href="/docs/pricing/">from $49 for work</To>.
      </p>
      <div className="home-acts">
        <SiteLink
          href="/docs/components/"
          className={cn(
            buttonVariants({ size: "lg" }),
            // At twice the text size a phone has no room for the words on one line.
            "h-auto min-h-11 max-w-full whitespace-normal py-2 text-center",
          )}
        >
          Browse components
        </SiteLink>
        <InstallCommand command={npmCommand} what="the npm command" />
      </div>
      {npm.released ? null : <p className="home-small">{firstRelease}</p>}
      {npm.newest > 0 ? (
        <p className="home-small">
          {inDigits(npm.published)} components on npm today, all {inDigits(counts.components)} to
          copy.
        </p>
      ) : null}
    </div>
  );
}

/** Everything else there is, each number a way in. */
function Numbers() {
  return (
    <p className="home-numbers">
      {/* The largest first. One of a kind is nothing to count yet. */}
      {facts
        .filter(({ count }) => count > 1)
        .sort((one, other) => other.count - one.count)
        .map(({ count, one, several, href }) => {
          const words = (
            <>
              <b>{inDigits(count)}</b> {count === 1 ? one : several}
            </>
          );
          return (
            <Fragment key={several}>
              {isThere(href) ? <SiteLink href={href}>{words}</SiteLink> : <span>{words}</span>}{" "}
            </Fragment>
          );
        })}
    </p>
  );
}

function MadeOf() {
  return (
    <div className="home-made-of">
      <p>
        {numberWord(onShow.length)} components, working together:{" "}
        {onShow.map(({ title, href }, at) => (
          <Fragment key={title}>
            {at > 0 ? ", " : ""}
            <SiteLink href={href}>{title}</SiteLink>
          </Fragment>
        ))}
        .
      </p>
      <noscript>
        <p>Scripts are off, so this form is only a picture.</p>
      </noscript>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <StructuredData path="/" />
      <SiteHeader tools={<MotionToggle />} />
      <main id="content" tabIndex={-1} className="home outline-none">
        <HomeScript />
        <div className="home-top">
          <Lamp strip={stripColors()} />
          <div className="home-first">
            <Words />
            <div className="home-show">
              <div data-light="" aria-hidden="true" className="home-pool">
                <i />
              </div>
              <Later part="form" props={{}} className="empty:min-h-92" />
            </div>
            <Numbers />
            <MadeOf />
          </div>
        </div>
        <Wall />
        <TemplatesDoor />
        {iconsAreThere ? <IconsDoor /> : null}
        <FontsDoor />
        <ThemesDoor />
        <Install />
        <Footer />
      </main>
    </>
  );
}
