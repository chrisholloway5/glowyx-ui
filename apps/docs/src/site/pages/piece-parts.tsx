import { serverSafe } from "../../../../../scripts/package/server-safe-list.ts";
import type { DrawnItem, HookItem, PageItem } from "../../content/item.ts";
import { categories, isDrawn, itemHref, kinds } from "../../content/kinds.ts";
import { files } from "../../lists/files.ts";
import { ComponentLinks } from "../component-links";
import { Picture } from "../picture";
import { builtWith, categoryHref, moreLike, usedIn } from "../piece-links";
import { sizeOf } from "../piece-sizes";
import { TextLink } from "../prose";
import { SiteLink } from "../site-link";

/** What stands round the sections of a component's or a hook's page, all of it by rule. */

const quiet = "no-underline hover:text-foreground hover:underline";

/** Where the page is: "Components / Dates and times". */
export function PiecePath({ item }: { item: DrawnItem | HookItem }) {
  return (
    <nav aria-label="Path">
      <TextLink href={`/docs/${kinds[item.kind].page}/`} className={quiet}>
        {item.kind === "hook" ? "Hooks" : "Components"}
      </TextLink>
      {item.kind === "hook" ? null : (
        <>
          <span aria-hidden="true" className="px-1.5">
            /
          </span>
          <TextLink href={categoryHref(item.category)} className={quiet}>
            {categories[item.category]}
          </TextLink>
        </>
      )}
    </nav>
  );
}

const oneDigit = new Intl.NumberFormat("en", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** As many pieces as a line has room for. */
const NAMED = 3;

/** What somebody wants to know before they take it: its weight, where it runs, and what it brings. */
export function PieceFacts({ item }: { item: DrawnItem | HookItem }) {
  const size = sizeOf(item.id);
  const [own] = files[item.id] ?? [];
  // Hooks that a component brings are its own business.
  const brings = builtWith(item.id).filter((part) => isDrawn(part) || item.kind === "hook");
  const named = brings.length > NAMED + 1 ? brings.slice(0, NAMED) : brings;
  const facts = [
    size === undefined ? null : `Its own code is ${oneDigit.format(size / 1000)} kB gzipped`,
    // A hook with state or effects can't run on a server, which goes without saying.
    item.kind === "hook"
      ? null
      : serverSafe.includes(`dist/${own}.js`)
        ? "Server component"
        : "Client component",
    named.length === 0 ? null : (
      <>
        Brings{" "}
        <ComponentLinks
          slugs={named.map(({ id }) => id)}
          last={named.length < brings.length ? ", " : " and "}
        />
        {named.length < brings.length ? (
          <>
            {" "}
            and{" "}
            <a href="#built-with" className="underline underline-offset-4">
              {brings.length - named.length} more
            </a>
          </>
        ) : null}
      </>
    ),
  ].filter((fact) => fact !== null);
  if (facts.length === 0) return null;
  return (
    <ul className="flex gap-x-2 max-sm:flex-col sm:flex-wrap [&_a]:decoration-border [&_a]:hover:text-foreground [&_a]:hover:decoration-current">
      {facts.map((fact, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed list, never reordered
        <li key={index}>
          {fact}
          {index < facts.length - 1 ? (
            <span aria-hidden="true" className="ps-2 max-sm:hidden">
              ·
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** So many links are in view. The others are one press away. */
const SHOWN = 8;

function Links({ pieces }: { pieces: readonly PageItem[] }) {
  return pieces.map((piece) => (
    <li key={piece.id}>
      <SiteLink href={itemHref(piece)}>{piece.title}</SiteLink>
    </li>
  ));
}

const linkList =
  "flex flex-wrap gap-x-5 gap-y-1 [&_a]:block [&_a]:rounded-sm [&_a]:py-1 [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 [&_a]:hover:decoration-current [&_a]:focus-visible:outline-hidden [&_a]:focus-visible:ring-[3px] [&_a]:focus-visible:ring-ring";

/** A row of links under a small heading, with the rest of them folded away. */
function Related({
  id,
  title,
  pieces,
  after,
}: {
  id: string;
  title: string;
  pieces: readonly PageItem[];
  /** Goes on after the links. */
  after?: string | undefined;
}) {
  if (pieces.length === 0 && !after) return null;
  // One or two more aren't worth a press.
  const shown = pieces.length > SHOWN + 2 ? SHOWN : pieces.length;
  const rest = pieces.slice(shown);
  return (
    <section
      aria-labelledby={id}
      className="grid gap-x-8 gap-y-1 border-border border-t py-4 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]"
    >
      <h2 id={id} className="py-1 font-semibold">
        {title}
      </h2>
      <div className="min-w-0">
        <ul className={linkList}>
          <Links pieces={pieces.slice(0, shown)} />
          {after ? <li className="py-1 text-muted-foreground">{after}</li> : null}
        </ul>
        {rest.length > 0 ? (
          <details className="pt-1">
            <summary className="w-fit cursor-pointer rounded-sm py-1 text-muted-foreground focus-visible:outline-hidden hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring">
              All {pieces.length}
            </summary>
            <ul className={linkList}>
              <Links pieces={rest} />
            </ul>
          </details>
        ) : null}
      </div>
    </section>
  );
}

/** The four pieces that follow in the category, by picture: it is by eye that people find what they can't name. */
function More({ item }: { item: DrawnItem | HookItem }) {
  const more = moreLike(item, 4);
  if (more.length === 0) return null;
  const title = item.kind === "hook" ? "More hooks" : `More in ${categories[item.category]}`;
  if (item.kind === "hook") return <Related id="more" title={title} pieces={more} />;
  return (
    <section aria-labelledby="more" className="flex flex-col gap-3 border-border border-t pt-5">
      <h2 id="more" className="font-semibold text-sm">
        {title}
      </h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {more.map((piece) => (
          <li key={piece.id} className="relative flex flex-col gap-2">
            <Picture
              id={piece.id}
              className="overflow-clip rounded-lg border border-border bg-background"
            />
            <SiteLink
              href={itemHref(piece)}
              className="rounded-sm font-medium text-sm after:absolute after:inset-0 after:rounded-lg hover:underline hover:underline-offset-4 focus-visible:outline-hidden focus-visible:after:ring-[3px] focus-visible:after:ring-ring"
            >
              {piece.title}
            </SiteLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What it is made of, where else it is, and what is like it. */
export function PieceNeighbours({ item }: { item: DrawnItem | HookItem }) {
  const users = usedIn(item.id);
  const templates = users.filter(({ kind }) => kind === "block");
  const others = users.filter(({ kind }) => kind !== "block");
  // A template says itself what it is built with. Where nothing else uses the piece, some of them do.
  const shown = others.length > 0 ? others : templates.slice(0, SHOWN);
  const left = templates.length - (others.length > 0 ? 0 : shown.length);
  const word = left === 1 ? "template" : "templates";
  return (
    <div className="flex flex-col">
      <Related id="built-with" title="Built with" pieces={builtWith(item.id)} />
      <Related
        id="used-in"
        title="Used in"
        pieces={shown}
        after={left > 0 ? `and ${left} ${others.length > 0 ? word : `more ${word}`}` : undefined}
      />
      <More item={item} />
    </div>
  );
}
