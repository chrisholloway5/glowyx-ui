import { cn } from "cn";
import { Hero, type HeroProps, HeroTitle, LocalTime } from "glowyx-ui";
import { ArrowRightIcon } from "lucide-react";
import { type CSSProperties, Fragment, type ReactNode, useId } from "react";
import {
  action as ourAction,
  locale as ourLocale,
  pictures as ourPictures,
  place as ourPlace,
  text,
} from "./hero-statement-data";

export interface HeroStatementProps extends Omit<HeroProps, "title" | "children"> {
  /** `2` for a page that has its h1 already. */
  headingLevel?: 1 | 2;
  /** One sentence. `{1}` and `{2}` are the places of the pictures, each after the word it goes with. */
  title?: string;
  pictures?: readonly ReactNode[];
  description?: ReactNode;
  place?: { name: string; timeZone: string } | null;
  action?: { label: string; href: string } | null;
  locale?: string;
}

/** A letter of Chinese, Japanese or Korean fills a whole square, and a line may end after each. */
const square = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uff60]/;

/**
 * Arabic, the scripts of India and South East Asia, and Vietnamese have signs above and below their letters
 * that need higher lines. Where letters are joined, closer ones would lie on each other.
 */
const tall = /[\u0600-\u109f\u1780-\u17ff\u1ea0-\u1ef9]/;

/** Korean words are parted by spaces, and a headline doesn't cut them. */
const korean = /[\uac00-\ud7af]/;

/** About how wide a text is in the headline's weight, in em. */
const widthOf = (words: string) =>
  Array.from(words).reduce((sum, letter) => sum + (square.test(letter) ? 1 : 0.56), 0);

/** A word with more letters may be cut. */
const longest = 14;

/** How wide a picture is with the space beside it, in em. The class below has the same number. */
const pictureWidth = 1.5;

interface Phrase {
  words: string;
  /** What stays on one line with its pictures: the last word, or the end of a long one. */
  end: string;
  pictures: ReactNode[];
  /** A comma right after a picture stays with it as well. */
  mark: string;
  /** The next word follows without a space, as in Chinese and Japanese. */
  close: boolean;
}

/** Cuts the sentence at its marks. Read from end to end, its parts are the sentence without them. */
function phrasesOf(title: string, pictures: readonly ReactNode[]): Phrase[] {
  const [first = "", ...rest] = title.split(/\s*\{(\d+)\}/);
  const phrases = [{ words: first, pictures: [] as ReactNode[] }];
  for (let at = 0; at < rest.length; at += 2) {
    const picture = pictures[Number(rest[at]) - 1];
    const words = rest[at + 1] ?? "";
    const before = phrases[phrases.length - 1];
    if (picture && before) before.pictures.push(picture);
    // Two pictures side by side belong to one word, and a mark without a picture to none.
    if (before && (!picture || (!words && at + 2 < rest.length))) before.words += words;
    else phrases.push({ words, pictures: [] });
  }
  return phrases.map(({ words, pictures: own }, at) => {
    // The mark that follows a picture was taken by the phrase before.
    // French has a narrow space before some, at which no line may end.
    const mark = (text = "") => /^[\u00a0\u202f]?[^\s\p{L}\p{N}]+/u.exec(text)?.[0] ?? "";
    const said = at > 0 ? words.slice(mark(words).length) : words;
    const last = own.length > 0 ? (/\S+$/.exec(said)?.[0] ?? "") : "";
    // A long word may break before its end. `\P{M}` keeps an accent with its letter.
    const isLong = square.test(last) || last.length > longest;
    const end = isLong ? (/\P{M}\p{M}*(?:\P{M}\p{M}*)?$/u.exec(last)?.[0] ?? last) : last;
    // It gets a hyphen there, where the script has one.
    const hyphen = isLong && !square.test(last) && !tall.test(last) ? "\u00ad" : "";
    const next = own.length > 0 ? phrases[at + 1]?.words : undefined;
    return {
      words: said.slice(0, said.length - end.length) + hyphen,
      end,
      pictures: own,
      mark: mark(next),
      close: !mark(next) && /^\S/.test(next ?? ""),
    };
  });
}

/** One sentence as large as the page, with small pictures between its words. */
export function HeroStatement({
  headingLevel = 1,
  title = text.title,
  pictures = ourPictures,
  description = text.description,
  place = ourPlace,
  action = ourAction,
  locale = ourLocale,
  ...props
}: HeroStatementProps) {
  const titleId = useId();
  const phrases = phrasesOf(title, pictures);
  const shown = phrases.reduce((sum, phrase) => sum + phrase.pictures.length, 0);
  const plain = phrases.map(({ words, end, mark }) => words + end + mark).join("");
  // Four lines or so on a wide page, however long the sentence is.
  const share = Math.min(8, Math.max(4.4, 290 / (widthOf(plain) + shown * pictureWidth)));
  // The widest thing that can't be broken.
  const widest = Math.max(
    ...plain.split(/\s+/).map((word) => Math.min(widthOf(word), longest * 0.56)),
    ...phrases.map(({ end, pictures: own }) => widthOf(end) + own.length * pictureWidth),
  );

  return (
    <Hero align="start" size="lg" aria-labelledby={titleId} {...props}>
      <HeroTitle
        id={titleId}
        headingLevel={headingLevel}
        style={
          { "--share": share.toFixed(2), "--widest": (widest * 1.1).toFixed(2) } as CSSProperties
        }
        className={cn(
          // The lines' height stands after the size, which would take it back.
          "[--size:calc(min(1rem_+_var(--share)*min(1cqi,0.8rem),(100cqi_-_2*var(--glowyx-hero-gutter))/var(--widest))*var(--glowyx-type-scale,1)*var(--glowyx-type-base,1))] text-(length:--size)!",
          tall.test(title)
            ? "tracking-normal leading-[1.25]!"
            : "tracking-[-0.035em] leading-[1.04]!",
          korean.test(title) && "break-keep",
        )}
      >
        {phrases.map(({ words, end, pictures: own, mark, close }, at) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a sentence's parts have no other name, and never move
          <Fragment key={at}>
            {words}
            {own.length > 0 && (
              // The picture never begins a line: it hangs on the word before it.
              <span className={cn("whitespace-nowrap", close && "me-[0.18em]")}>
                {end}
                {own.map((picture, one) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: as said above
                    key={one}
                    aria-hidden="true"
                    className="relative z-0 ms-[0.18em] inline-block h-[0.7em] w-[1.26em] overflow-hidden rounded-[calc(var(--radius)*4.5)] bg-muted align-[-0.02em] transition-[scale] delay-75 duration-300 *:absolute *:inset-0 *:size-full *:object-cover hover:z-1 hover:scale-250 motion-reduce:transition-none"
                  >
                    {picture}
                  </span>
                ))}
                {mark}
              </span>
            )}
          </Fragment>
        ))}
      </HeroTitle>

      {(description || place || action) && (
        <div className="grid grid-cols-1 border-foreground border-t @5xl:mt-6 @5xl:grid-cols-12 @5xl:items-start @5xl:gap-x-8 @5xl:pt-6">
          {description && (
            <p className={cn(cell, "max-w-[46ch] text-pretty @5xl:col-span-5")}>{description}</p>
          )}
          {place && (
            <p className={cn(cell, "text-muted-foreground @5xl:col-span-4 @5xl:col-start-6")}>
              <span className="block text-foreground">{place.name}</span>
              <LocalTime
                live
                timeZone={place.timeZone}
                showZone="never"
                locale={locale}
                className="tabular-nums"
              />
            </p>
          )}
          {action && (
            <p className={cn(cell, "@5xl:col-span-3 @5xl:col-start-10 @5xl:justify-self-end")}>
              <a
                href={action.href}
                className="group/way flex min-w-0 items-center justify-between gap-4 rounded-full font-semibold text-lg outline-ring focus-visible:outline-(length:--glowyx-ring-width,3px) focus-visible:outline-offset-4"
              >
                <span className="min-w-0 underline-offset-4 group-hover/way:underline">
                  {action.label}
                </span>
                <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors duration-150 group-hover/way:bg-primary-hover motion-reduce:transition-none forced-colors:border">
                  <ArrowRightIcon
                    aria-hidden="true"
                    className="size-6 transition-[translate] duration-150 group-hover/way:translate-x-1 motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover/way:-translate-x-1"
                  />
                </span>
              </a>
            </p>
          )}
        </div>
      )}
    </Hero>
  );
}

/** One below the other they are parted by lines, and side by side by the room between them. */
const cell = "min-w-0 border-border py-5 not-first:border-t @5xl:border-t-0! @5xl:py-0";
