"use client";

import { cn } from "cn";
import { type ComponentPropsWithoutRef, forwardRef, useRef } from "react";
import { useInView } from "../../hooks/use-in-view.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useWebFont } from "../../hooks/use-web-font.js";
import type { FontPairing } from "../../lib/font-list.js";
import {
  fallbackOf,
  loadWebFont,
  nearestWeight,
  type WebFont,
  type WebFontSource,
} from "../../lib/load-web-font.js";
import { Button } from "./button.js";
import {
  ChoiceCardDescription,
  ChoiceCardGroup,
  type ChoiceCardGroupOwnProps,
  ChoiceCardMedia,
  ChoiceCardMeta,
  ChoiceCardTitle,
  RadioCard,
} from "./choice-card.js";
import { RadioGroup, type RadioGroupProps } from "./radio-group.js";

/** A font that pairings name by its id. */
type ListedFont = WebFont & { id: string };

const fontOf = (fonts: readonly ListedFont[], id: string): WebFont =>
  fonts.find((font) => font.id === id) ?? { family: id };

/** The font that a pairing has for one script besides its Latin ones, and what the script is called. */
function otherOf({ arabic, script }: FontPairing, fonts: readonly ListedFont[]) {
  const id = arabic ?? script;
  if (!id) return undefined;
  const font = fontOf(fonts, id);
  return { id, font, script: font.scripts?.[0] ?? (arabic ? "Arabic" : undefined) };
}

export interface FontPairingWords {
  title: string;
  text: string;
  /** A line of code, in the pairing's third font. */
  code?: string | undefined;
  /** The word on the button. */
  action?: string | undefined;
}

const samples = {
  article: {
    title: "Sunday bread",
    text: "Mix the dough tonight and let it rest. Time does most of the work.",
    action: "Read on",
  },
  interface: {
    title: "Share this project",
    text: "Twelve people can open it. Three of them can change it.",
    code: "/harbour?key=7Q2",
    action: "Copy link",
  },
  product: {
    title: "The reading lamp",
    text: "Warm light, a heavy foot and one large switch. Posted in two days.",
    action: "Add to basket",
  },
};

export interface FontPairingPreviewOwnProps {
  /** An entry of `fontPairings`, or one of your own. */
  pairing: FontPairing;
  /** The fonts that the pairing names by their ids, such as `fontList`. */
  fonts: readonly ListedFont[];
  /** Where the fonts' files are, as in useWebFont. Without it, only fonts that the page has are drawn. */
  source?: WebFontSource | undefined;
  /** What the small page shows, or words of your own. Default `"article"`. */
  sample?: "article" | "interface" | "product" | FontPairingWords | undefined;
  /** Default `"md"`. */
  size?: "sm" | "md" | undefined;
  /** The language of your own words. Default: English, as the samples are. */
  lang?: string | undefined;
}
export interface FontPairingPreviewProps
  extends FontPairingPreviewOwnProps,
    Omit<ComponentPropsWithoutRef<"div">, keyof FontPairingPreviewOwnProps | "children"> {}

interface FontsOptions extends Pick<FontPairingPreviewOwnProps, "pairing" | "fonts" | "source"> {
  hasCode: boolean;
  /** The script of the words, when it may be one that the pairing has a font of its own for. */
  script: string | undefined;
  when: boolean;
}

/** All fonts of a pairing, which come together or not at all. */
function usePairing(options: FontsOptions) {
  const { pairing, fonts, source, hasCode, script, when } = options;
  // Text in Arabic or in Hindi and its title have one font, which stands beside the Latin ones.
  const other = script ? otherOf(pairing, fonts) : undefined;
  const own = other?.script === script ? other?.font : undefined;
  const heading = own ?? fontOf(fonts, pairing.heading);
  const body = own ?? fontOf(fonts, pairing.body);
  const mono = fontOf(fonts, pairing.mono);
  const web = {
    heading: useWebFont(heading, { source, weights: [600], when }),
    body: useWebFont(body, { source, weights: [400, 600], when }),
    mono: useWebFont(mono, { source, when: when && hasCode }),
  };
  const needed = [web.heading, web.body, ...(hasCode ? [web.mono] : [])];
  const isReady = needed.every(({ status }) => status === "ready");
  const familyOf = (job: keyof typeof web, font: WebFont) =>
    isReady ? web[job].fontFamily : fallbackOf(font, undefined);
  return {
    status: isReady
      ? ("ready" as const)
      : needed.some(({ status }) => status === "error")
        ? ("error" as const)
        : ("loading" as const),
    heading: {
      fontFamily: familyOf("heading", heading),
      fontWeight: nearestWeight(heading, 600),
      // A font that has no bold shows itself as it is.
      fontSynthesis: "none",
    },
    body: { fontFamily: familyOf("body", body) },
    action: { fontWeight: nearestWeight(body, 600) },
    mono: { fontFamily: familyOf("mono", mono) },
    retry: () => {
      for (const { status, retry } of needed) if (status === "error") retry();
    },
  };
}

const wordsOf = (sample: NonNullable<FontPairingPreviewOwnProps["sample"]>): FontPairingWords =>
  typeof sample === "string" ? samples[sample] : sample;

type PairingLook = Omit<ReturnType<typeof usePairing>, "retry">;

interface SheetProps extends Omit<ComponentPropsWithoutRef<"div">, "children"> {
  look: PairingLook;
  sample: NonNullable<FontPairingPreviewOwnProps["sample"]>;
  size: "sm" | "md";
}

/** The small page. Each of its lines has its height before the fonts are there, so that none moves. */
const Sheet = forwardRef<HTMLDivElement, SheetProps>(function Sheet(
  { look, sample, size, className, style, ...props },
  ref,
) {
  const { title, text, code, action } = wordsOf(sample);
  const isShop = sample === "product";
  return (
    <div
      ref={ref}
      data-slot="font-pairing-preview"
      data-size={size}
      data-status={look.status}
      className={cn(
        "flex min-w-0 flex-col items-start bg-background text-start text-foreground",
        size === "sm"
          ? "gap-1.5 p-(--glowyx-font-pairing-picker-pad,--spacing(4))"
          : "gap-2 p-(--glowyx-font-pairing-picker-pad,--spacing(5))",
        className,
      )}
      style={{ ...look.body, ...style }}
      {...props}
    >
      {isShop && (
        <span
          data-slot="font-pairing-preview-mark"
          aria-hidden="true"
          className={cn(
            "mb-1 block rounded-md bg-primary/15",
            size === "sm" ? "size-8" : "size-10",
          )}
        />
      )}
      <p
        data-slot="font-pairing-preview-title"
        className={cn(
          "h-[1lh] max-w-full truncate",
          size === "sm" ? "text-lg/tight" : "text-[1.375rem]/tight",
          sample === "interface" && (size === "sm" ? "text-base/tight" : "text-lg/tight"),
        )}
        style={look.heading}
      >
        {title}
      </p>
      <p
        data-slot="font-pairing-preview-text"
        className={cn(
          "line-clamp-2 h-[2lh] text-muted-foreground",
          size === "sm" ? "text-[0.8125rem]/normal" : "text-sm/normal",
        )}
      >
        {text}
      </p>
      {code && (
        <p
          data-slot="font-pairing-preview-code"
          className="h-[calc(1lh+0.5rem)] max-w-full truncate rounded-sm bg-muted px-2 py-1 text-foreground text-xs/normal"
          style={look.mono}
        >
          {code}
        </p>
      )}
      {action &&
        (sample === "article" ? (
          <span
            data-slot="font-pairing-preview-action"
            className={cn(
              "mt-1 h-[1lh] max-w-full truncate text-primary underline underline-offset-4",
              size === "sm" ? "text-[0.8125rem]/normal" : "text-sm/normal",
            )}
            style={look.action}
          >
            {action}
          </span>
        ) : (
          // Only drawn: something to press in here would take the focus and do nothing.
          <span
            data-slot="font-pairing-preview-action"
            className={cn(
              "mt-1 max-w-full truncate rounded-md bg-primary text-primary-foreground forced-colors:border",
              size === "sm" ? "px-2.5 py-1 text-xs/normal" : "px-3 py-1.5 text-[0.8125rem]/normal",
            )}
            style={look.action}
          >
            {action}
          </span>
        ))}
    </div>
  );
});

/** Our own words are English on every page. Yours are in the language that you say, or in the page's. */
function languageOf(sample: SheetProps["sample"], lang: string | undefined) {
  if (typeof sample === "string") return { lang: "en", dir: "ltr" };
  const script = scriptOf(lang);
  return { lang, dir: script && (rightToLeft.has(script) ? "rtl" : "ltr") };
}

/** A small page in the fonts of a pairing. It loads them when it comes near the window. */
export const FontPairingPreview = forwardRef<HTMLDivElement, FontPairingPreviewProps>(
  function FontPairingPreview(
    { pairing, fonts, source, sample = "article", size = "md", lang, className, ...props },
    forwardedRef,
  ) {
    const box = useRef<HTMLDivElement>(null);
    const ref = useMergedRefs(box, forwardedRef);
    const when = useInView(box, { rootMargin: "200px", once: true });
    const look = usePairing({
      ...{ pairing, fonts, source, when },
      hasCode: Boolean(wordsOf(sample).code),
      script: typeof sample === "string" ? undefined : scriptOf(lang),
    });
    return (
      <Sheet
        ref={ref}
        look={look}
        sample={sample}
        size={size}
        {...languageOf(sample, lang)}
        className={cn(
          "rounded-(--glowyx-font-pairing-picker-radius,--theme(--radius-lg)) border border-border",
          className,
        )}
        {...props}
      />
    );
  },
);

const scripts: Readonly<Record<string, string>> = {
  Latn: "Latin",
  Cyrl: "Cyrillic",
  Grek: "Greek",
  Arab: "Arabic",
  Hebr: "Hebrew",
  Deva: "Devanagari",
  Beng: "Bengali",
  Gujr: "Gujarati",
  Guru: "Gurmukhi",
  Orya: "Odia",
  Taml: "Tamil",
  Telu: "Telugu",
  Knda: "Kannada",
  Mlym: "Malayalam",
  Sinh: "Sinhala",
  Thai: "Thai",
  Laoo: "Lao",
  Khmr: "Khmer",
  Mymr: "Myanmar",
  Armn: "Armenian",
  Geor: "Georgian",
  Ethi: "Ethiopic",
  Hans: "Simplified Chinese",
  Hant: "Traditional Chinese",
  Jpan: "Japanese",
  Kore: "Korean",
};
const rightToLeft: ReadonlySet<string> = new Set(["Arabic", "Hebrew"]);

/** The script of a language, by the name that Font List has for it. */
function scriptOf(lang: string | undefined): string | undefined {
  if (!lang) return undefined;
  try {
    const { language, script } = new Intl.Locale(lang).maximize();
    // Its letters are Latin with marks that many fonts lack.
    return language === "vi" ? "Vietnamese" : scripts[script ?? ""];
  } catch {
    return undefined;
  }
}

export interface FontPairingPickerLabels {
  /**
   * The line below the title. Both names are the same when one font does it all. `other` is a font that
   * the pairing has for another script.
   */
  fonts: (heading: string, body: string, other?: { family: string; script: string }) => string;
  /** On a pairing that can't write the language. */
  only: (scripts: readonly string[]) => string;
  /** On a pairing whose fonts couldn't be had. */
  failed: string;
  retry: string;
}

const english: FontPairingPickerLabels = {
  fonts: (heading, body, other) =>
    (heading === body ? heading : `${heading} with ${body}`) +
    (other ? `, ${other.family} for ${other.script}` : ""),
  only: (scripts) => `${scripts.join(" and ")} only`,
  failed: "Shown in a stand-in font",
  retry: "Try again",
};

export interface FontPairingPickerOwnProps
  extends Pick<FontPairingPreviewOwnProps, "fonts" | "source" | "sample" | "size"> {
  /** What there is to choose from: entries of `fontPairings`, or your own. */
  pairings: readonly FontPairing[];
  /** The most columns there are. Fewer when there is no room for them. Default `2`. */
  columns?: ChoiceCardGroupOwnProps["columns"] | undefined;
  /** The language of the page that is to be set. A pairing that can't write it says so. */
  lang?: string | undefined;
  /** The words, for another language. Each one that is left out stays English. */
  labels?: Partial<FontPairingPickerLabels> | undefined;
}

/** `value` is a pairing's id. */
export type FontPairingPickerProps = Omit<
  RadioGroupProps<string>,
  keyof FontPairingPickerOwnProps | "children"
> &
  FontPairingPickerOwnProps;

interface CardProps extends Pick<FontPairingPickerOwnProps, "fonts" | "source" | "lang"> {
  pairing: FontPairing;
  sample: SheetProps["sample"];
  size: SheetProps["size"];
  labels: FontPairingPickerLabels;
}

function PairingCard({ pairing, fonts, source, sample, size, lang, labels }: CardProps) {
  const box = useRef<HTMLDivElement>(null);
  const when = useInView(box, { rootMargin: "200px", once: true });
  const heading = fontOf(fonts, pairing.heading);
  const body = fontOf(fonts, pairing.body);
  const script = scriptOf(lang);
  const other = otherOf(pairing, fonts);
  const shared = (body.scripts ?? []).filter((name) => heading.scripts?.includes(name));
  // Nothing is known of a font without a list.
  const canWrite =
    !script || shared.length === 0 || shared.includes(script) || other?.script === script;
  // Words that its fonts can't write would be shown in another font, under the name of these.
  const shown = canWrite || typeof sample === "string" ? sample : "article";
  const { retry, ...look } = usePairing({
    ...{ pairing, fonts, source, when },
    hasCode: Boolean(wordsOf(shown).code),
    script: typeof shown === "string" ? undefined : script,
  });
  const hasFailed = look.status === "error";
  return (
    <RadioCard value={pairing.id} size={size} layout="stack" indicator="end">
      <ChoiceCardMedia
        variant="picture"
        render={<div />}
        aria-hidden="true"
        className="aspect-auto border-border border-b"
      >
        {/* The media stretches what stands in it as a picture, which the small page isn't. */}
        <div data-slot="font-pairing-picker-sample">
          <Sheet ref={box} look={look} sample={shown} size={size} {...languageOf(shown, lang)} />
        </div>
      </ChoiceCardMedia>
      <ChoiceCardTitle>{pairing.title}</ChoiceCardTitle>
      <ChoiceCardDescription className="text-xs">
        <span data-slot="font-pairing-picker-line" className="block">
          {labels.fonts(
            heading.family,
            body.family,
            other?.script ? { family: other.font.family, script: other.script } : undefined,
          )}
        </span>
        {!canWrite && (
          <span data-slot="font-pairing-picker-line" className="block">
            {labels.only(shared.filter((name) => name !== "Vietnamese"))}
          </span>
        )}
        {hasFailed && (
          <span data-slot="font-pairing-picker-line" className="block">
            {labels.failed}
          </span>
        )}
      </ChoiceCardDescription>
      {hasFailed && source && (
        <ChoiceCardMeta interactive>
          <Button size="sm" variant="outline" onClick={retry}>
            {labels.retry}
          </Button>
        </ChoiceCardMeta>
      )}
    </RadioCard>
  );
}

/** Fonts that go together, each pair shown as a small page. A radio group underneath: give it a name. */
export const FontPairingPicker = forwardRef<HTMLDivElement, FontPairingPickerProps>(
  function FontPairingPicker(
    {
      pairings,
      fonts,
      source,
      sample = "article",
      size = "md",
      columns = 2,
      lang,
      labels: ownLabels,
      ...props
    },
    ref,
  ) {
    const labels = { ...english, ...ownLabels };
    return (
      <RadioGroup ref={ref} data-slot="font-pairing-picker" data-size={size} {...props}>
        <ChoiceCardGroup columns={columns}>
          {pairings.map((pairing) => (
            <PairingCard
              key={pairing.id}
              {...{ pairing, fonts, source, sample, size, lang, labels }}
            />
          ))}
        </ChoiceCardGroup>
      </RadioGroup>
    );
  },
);

export interface ApplyFontPairingOptions
  extends Pick<FontPairingPreviewOwnProps, "source" | "fonts"> {
  /** What code is set in as well. `false` leaves `--font-mono` as it is. Default `true`. */
  mono?: boolean | undefined;
}

const variables = ["--font-heading", "--font-sans", "--font-serif", "--font-mono"] as const;
interface Dressed {
  /** What was asked for last: an earlier pairing may take longer to come. */
  asked: object;
  /** What the element wears, which stays when the next one fails. */
  worn?: object | undefined;
  /** Its own values, from before the first pairing. */
  own: Partial<Record<(typeof variables)[number], string>>;
}
const dressed = new WeakMap<HTMLElement, Dressed>();

/**
 * Sets the fonts of a pairing on an element, for the variables that Tailwind and this library read. With a
 * `source` it loads them first, and changes nothing when one fails. Gives back a function that takes them
 * off, and puts back what the element had before the first pairing.
 */
export async function applyFontPairing(
  pairing: FontPairing,
  element: HTMLElement,
  { source, fonts, mono: hasMono = true }: ApplyFontPairingOptions,
): Promise<() => void> {
  const turn = {};
  const state: Dressed = dressed.get(element) ?? { asked: turn, own: {} };
  state.asked = turn;
  dressed.set(element, state);
  const stackOf = async (id: string, weights: readonly number[], fallback?: string) => {
    const font = fontOf(fonts, id);
    if (source || font.source === "system") return loadWebFont(font, { source, weights, fallback });
    // The packages of variable fonts add a word to the name.
    return `"${font.family}", "${font.family} Variable", ${fallbackOf(font, fallback)}`;
  };
  // The font for another script stands behind the Latin one, which lacks its letters.
  const other = otherOf(pairing, fonts);
  const behind = other && (await stackOf(other.id, [400, 600]));
  const [heading, body, mono] = await Promise.all([
    stackOf(pairing.heading, [600], behind),
    stackOf(pairing.body, [400, 600], behind),
    hasMono ? stackOf(pairing.mono, [400]) : null,
  ]);
  const isSerif = ["serif", "slab"].includes(fontOf(fonts, pairing.body).class ?? "");
  const values = {
    "--font-heading": heading,
    // The name says sans, but it is what the text of a page is set in.
    "--font-sans": body,
    "--font-serif": isSerif ? body : null,
    "--font-mono": mono,
  };
  const { style } = element;
  if (state.asked === turn) {
    if (!state.worn) for (const name of variables) state.own[name] = style.getPropertyValue(name);
    state.worn = turn;
    // An empty value takes a variable off.
    for (const name of variables) style.setProperty(name, values[name] ?? state.own[name] ?? "");
  }
  return () => {
    if (state.worn !== turn) return;
    state.worn = undefined;
    for (const name of variables) style.setProperty(name, state.own[name] ?? "");
  };
}
