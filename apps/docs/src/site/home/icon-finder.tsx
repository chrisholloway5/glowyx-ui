"use client";

import { Button, Input, Label } from "glowyx-ui";
import { useEffect, useId, useRef, useState } from "react";
import { iconCategory } from "../../content/icon-word.ts";
import type { NameRow } from "../find-pieces";
import { type Art, type IconStyle, iconStyles, inside } from "../icons/art";
import { findIcons } from "../icons/find-icons";
import { iconHere, loadIcon, loadNames, loadShapes, loadTags } from "../icons/load";
import { iconRows, suggestions } from "../icons/rows";
import { SiteLink } from "../site-link";

type Arts = Readonly<Record<IconStyle, Art>>;

/** A drawing that this part of the page has at the start. */
export interface FirstIcon {
  id: string;
  title: string;
  category: string;
  art: Art | undefined;
}
interface Found {
  id: string;
  title: string;
  category: string;
  /** Outline alone at the start, and every style once its file is here. */
  arts: Partial<Arts>;
}

const MOST = 12;
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

let list: Promise<readonly NameRow[]> | undefined;
/** Every icon by its names and jobs, fetched when somebody is about to look for one. */
function loadList(): Promise<readonly NameRow[]> {
  list ??= Promise.all([loadNames(), loadTags()]).then(([icons, tags]) => iconRows(icons, tags));
  list.catch(() => {
    list = undefined;
  });
  return list;
}

function Drawing({ art }: { art: Art | undefined }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: paths of our own drawings
      dangerouslySetInnerHTML={{ __html: art ? inside(art) : "" }}
    />
  );
}

/** A field, the twelve drawings that answer it best, and the one in hand in all five styles. */
export function IconFinder({ first, sample }: { first: readonly FirstIcon[]; sample?: Arts }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<readonly Found[]>(() =>
    first.map(({ art, ...icon }, at) => ({
      ...icon,
      arts: at === 0 && sample ? sample : art ? { outline: art } : {},
    })),
  );
  const [start] = useState(found);
  /** What the field asked for when these came, and how many icons answer it. */
  const [answer, setAnswer] = useState<{
    query: string;
    count: number;
    instead: readonly string[];
  }>();
  const [failed, setFailed] = useState(false);
  /** The one in hand, once its styles are here. */
  const [shown, setShown] = useState<Found | undefined>(found[0]);
  const wanted = useRef("");

  const asked = query.trim();
  useEffect(() => {
    wanted.current = "";
    setFailed(false);
    if (asked === "") {
      setFound(start);
      setShown(start[0]);
      setAnswer(undefined);
      return;
    }
    let gone = false;
    (async () => {
      const rows = await loadList();
      if (gone) return;
      const hits = findIcons(rows, asked);
      const icons = await Promise.all(
        hits.slice(0, MOST).map(async ([id, title, , group], at) => {
          const category = iconCategory(group);
          // The first one is shown in every style, and the others once somebody points at them.
          if (at === 0) return { id, title, category, arts: await loadIcon(id, category) };
          const outline = (await loadShapes("outline", category))[id];
          return { id, title, category, arts: outline ? { outline } : {} };
        }),
      );
      if (gone) return;
      setAnswer({
        query: asked,
        count: hits.length,
        instead: hits.length > 0 ? [] : suggestions(rows, asked),
      });
      // What was there stays while nothing answers, so that the page doesn't jump at every letter.
      if (icons.length > 0) {
        setFound(icons);
        setShown(icons[0]);
      }
    })().catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
    };
  }, [asked, start]);

  /** Shows an icon in all its styles, as soon as they are here. */
  function hold(icon: Found) {
    wanted.current = icon.id;
    const arts = icon.arts.solid ? icon.arts : iconHere(icon.id, icon.category);
    if (arts) {
      setShown({ ...icon, arts });
      return;
    }
    loadIcon(icon.id, icon.category).then(
      (arts) => {
        if (wanted.current === icon.id) setShown({ ...icon, arts });
      },
      () => {},
    );
  }

  const none = answer?.count === 0;
  return (
    <div>
      <div data-needs-script="" className="home-field">
        <Label htmlFor={id}>Icon</Label>
        <Input
          id={id}
          type="search"
          value={query}
          placeholder="calendar, delete, money"
          autoComplete="off"
          spellCheck={false}
          onFocus={() => loadList().catch(() => {})}
          onChange={(event) => setQuery(event.currentTarget.value)}
        />
      </div>
      {shown ? (
        <figure className="home-styles" aria-label={`${shown.title} in five styles`}>
          {iconStyles.map((style) => (
            <div key={style}>
              <Drawing art={shown.arts[style]} />
              <span>{capital(style)}</span>
            </div>
          ))}
        </figure>
      ) : null}
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops a list's role with its bullets */}
      <ul role="list" className="home-icons" aria-label="Icons" data-stale={none ? "" : undefined}>
        {found.map((icon) => (
          <li key={icon.id}>
            <SiteLink
              href={`/docs/icons/?icon=${icon.id}`}
              data-in-hand={icon.id === shown?.id ? "" : undefined}
              onPointerEnter={() => hold(icon)}
              onFocus={() => hold(icon)}
            >
              <Drawing art={icon.arts.outline} />
              <span>{icon.title}</span>
            </SiteLink>
          </li>
        ))}
      </ul>
      <div data-needs-script="" className="home-answer">
        <p role="status">
          {failed
            ? "The icons couldn't be loaded. Try another letter, or open the page of all icons."
            : none
              ? `No icon answers “${answer.query}”.`
              : answer
                ? `${answer.count.toLocaleString("en")} ${answer.count === 1 ? "icon answers" : "icons answer"} “${answer.query}”.`
                : ""}
        </p>
        {answer?.instead.map((word) => (
          <Button key={word} variant="outline" size="sm" onClick={() => setQuery(word)}>
            {word}
          </Button>
        ))}
      </div>
    </div>
  );
}
