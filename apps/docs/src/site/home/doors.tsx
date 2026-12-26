import type { ReactNode } from "react";
import { counts } from "../../lists/counts.ts";
import { withBasePath } from "../base-path";
import { type Screen, screens } from "../block-screens";
import { LiveFrames } from "../block-thumbnail";
import { Picture } from "../picture";
import { SiteLink } from "../site-link";
import { fontCount, inDigits, isThere, pick, sections } from "./facts";
import { firstIcons, firstSample } from "./icon-picks";
import { Later } from "./later";
import { AllOf, allOf } from "./links";
import { LiveScreen } from "./live-screen";
import { MakerLink } from "./maker-link";
import { hasFinished, themeTiles } from "./theme-tiles";
import { typefaces } from "./typefaces";

/** Words beside a thing: four columns and seven. */
export function Door({
  id,
  title,
  words,
  all,
  children,
}: {
  id: string;
  title: string;
  words: ReactNode;
  /** Where the rest is. */
  all: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="home-section">
      <div className="home-say-side">
        <h2 id={id}>{title}</h2>
        <p>{words}</p>
        <p>{all}</p>
      </div>
      <div className="home-do">{children}</div>
    </section>
  );
}

/** Two rows of the same height, a desktop beside a tablet and a phone, and the same turned round. */
const rowsOfScreens: readonly (readonly Screen[])[] = [
  ["desktop", "tablet", "phone"],
  ["phone", "tablet", "desktop"],
];

export function TemplatesDoor() {
  const count = sections.length;
  const sites: number = isThere("/docs/templates/") ? counts.kinds.template : 0;
  const shown = pick(
    [
      "landing-restaurant",
      "sign-in-split",
      "shop-home",
      "analytics-dashboard",
      "pricing-page",
      "chat-app",
    ],
    sections,
    6,
  ).map((id) => sections.find((item) => item.id === id) ?? sections[0]);
  // With fewer than six, one shows itself at all three widths.
  const alone = shown.length < 6;
  const rows = rowsOfScreens
    .slice(0, alone ? 1 : 2)
    .map((row, down) =>
      row.map((screen, at) => ({ screen, item: shown[down * 3 + at] ?? shown[0] })),
    );
  return (
    <Door
      id="whole-page"
      title="Start from a whole page"
      words={
        count === 1
          ? "An analytics dashboard, put together from the charts and the controls. See it at phone, tablet and desktop width, then copy it."
          : `${inDigits(count)} sections, from a sign-in form to a shop. See one at phone, tablet and desktop width, then copy it.${
              sites > 0 ? " Or begin with a whole site, its pages already linked." : ""
            }`
      }
      all={
        <>
          <AllOf href="/docs/blocks/">
            {count === 1 ? "The section" : `All ${inDigits(count)} sections`}
          </AllOf>{" "}
          {sites > 0 ? (
            <AllOf href="/docs/templates/">
              {sites === 1 ? "The template" : `All ${inDigits(sites)} templates`}
            </AllOf>
          ) : null}
        </>
      }
    >
      {/* A row at a time. With two, a picture in cobalt would stand between two in the visitor's colour. */}
      <LiveFrames most={3}>
        <div className="home-screens">
          {rows.map((row) => (
            // biome-ignore lint/a11y/noRedundantRoles: Safari drops a list's role with its bullets
            <ul key={row.map(({ screen }) => screen).join()} role="list">
              {row.map(({ screen, item }) =>
                item ? (
                  <li key={screen} data-screen={screen}>
                    <SiteLink href={`/docs/blocks/${item.id}/`}>
                      <LiveScreen id={item.id} screen={screen} className="home-screen">
                        <Picture id={item.id} width={screens[screen].width} />
                      </LiveScreen>
                      <span>
                        <span className={alone ? "sr-only" : undefined}>{item.title}</span>
                        {alone ? ` ${screens[screen].title}` : null}
                      </span>
                    </SiteLink>
                  </li>
                ) : null,
              )}
            </ul>
          ))}
        </div>
      </LiveFrames>
    </Door>
  );
}

export function IconsDoor() {
  return (
    <Door
      id="icons"
      title="What icon do you need?"
      words={
        <>
          {inDigits(counts.drawings)} drawings, each in five styles.
          <span data-needs-script=""> Type a thing or a job.</span>
        </>
      }
      all={<AllOf href="/docs/icons/">All {inDigits(counts.drawings)} icons</AllOf>}
    >
      <Later part="icons" props={{ first: firstIcons(), sample: firstSample() }} />
    </Door>
  );
}

export function FontsDoor() {
  return (
    <Door
      id="fonts"
      title="Your words, four typefaces"
      words="Open fonts, served from this site."
      all={<AllOf href="/docs/fonts/">All {inDigits(fontCount)} fonts</AllOf>}
    >
      <noscript>
        {typefaces.map(({ id }) => (
          <link key={id} rel="stylesheet" href={withBasePath(`/fonts/${id}.css`)} />
        ))}
      </noscript>
      <Later part="words" props={{ fonts: typefaces }} />
    </Door>
  );
}

export function ThemesDoor() {
  const count = counts.themes.theme;
  return (
    <Door
      id="themes"
      title="Or take a finished theme"
      words={
        <>
          {hasFinished
            ? `${inDigits(count)} themes, each in light and dark.`
            : "Eight colours, each worked out into a whole theme, in light and dark."}
          <span data-needs-script=""> Click one and this page wears it.</span>
        </>
      }
      all={
        <>
          {hasFinished ? <AllOf href="/docs/themes/">All {inDigits(count)} themes</AllOf> : null}{" "}
          <MakerLink className={allOf}>Make your own</MakerLink>
        </>
      }
    >
      <Later part="themes" props={{ tiles: themeTiles() }} />
    </Door>
  );
}

export const iconsAreThere = isThere("/docs/icons/");
